// Bulletproof API URL builder:
// 1. Strip ALL trailing slashes
// 2. Strip any stray trailing /api so we never double-append it
// 3. Append exactly one /api
const _raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:5000';
const _stripped = _raw.replace(/\/+$/, '').replace(/\/api$/, '');
const API_BASE_URL = `${_stripped}/api`;

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface DocumentItem {
  _id: string;
  title: string;
  originalFileName: string;
  fileSize: number;
  extractedText?: string;
  documentType?: string;
  status: 'processing' | 'completed' | 'failed';
  createdAt: string;
}

export interface AnalysisMeta {
  modelUsed: string;
  truncated: boolean;
  chunksProcessed: number;
  totalChunks: number;
  originalCharCount: number;
}

export interface AnalysisData {
  summary: string;
  riskScore: number;
  keyPoints: string[];
  legalIssues: string[];
  recommendations: string[];
  documentType: string;
  parties: string[];
  dates: string[];
  jurisdiction: string;
  meta?: AnalysisMeta;
}

export interface ChatHistoryMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export class ApiError extends Error {
  status: number;
  document?: DocumentItem;

  constructor(message: string, status: number, document?: DocumentItem) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.document = document;
  }
}

function getAuthHeaders(includeJson = false): Record<string, string> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function parseError(response: Response, fallback: string): Promise<ApiError> {
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    document?: DocumentItem;
  };
  return new ApiError(data.error || fallback, response.status, data.document);
}

export const apiService = {
  // Health check to verify backend connectivity (works logged out)
  checkHealth: async (): Promise<{ status: string; aiConfigured?: boolean }> => {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new ApiError('Backend health check failed', response.status);
    }
    return response.json();
  },

  // Upload and analyze PDF document on the secure Express backend
  uploadAndAnalyze: async (
    file: File
  ): Promise<{ document: DocumentItem; analysis: AnalysisData; analysisId: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/documents/upload`, {
      method: 'POST',
      headers: getAuthHeaders(false),
      body: formData,
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to upload and analyze document');
    }

    return response.json();
  },

  // Re-run backend Groq AI analysis for an existing document
  reanalyzeDocument: async (
    id: string
  ): Promise<{ document: DocumentItem; analysis: AnalysisData; analysisId: string }> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}/reanalyze`, {
      method: 'POST',
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to re-analyze document');
    }

    return response.json();
  },

  // Fetch authenticated user's document history from MongoDB
  getDocuments: async (): Promise<DocumentItem[]> => {
    const response = await fetch(`${API_BASE_URL}/documents`, {
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to fetch document history');
    }

    const data = await response.json();
    return data.documents;
  },

  // Fetch single document & analysis
  getDocumentById: async (
    id: string
  ): Promise<{ document: DocumentItem & { extractedText: string }; analysis: AnalysisData | null }> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to fetch document details');
    }

    return response.json();
  },

  // Delete document, analysis, chat history, and uploaded PDF
  deleteDocument: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to delete document');
    }
  },

  // Ask question about a stored document (ownership-checked on server)
  askQuestion: async (params: { documentId: string; question: string }): Promise<string> => {
    const response = await fetch(`${API_BASE_URL}/chat/ask`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to get answer from AI');
    }

    const data = await response.json();
    return data.answer;
  },

  // Get chat history for document
  getChatHistory: async (documentId: string): Promise<ChatHistoryMessage[]> => {
    const response = await fetch(`${API_BASE_URL}/chat/history/${documentId}`, {
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      return [];
    }
    const data = await response.json();
    return data.messages || [];
  },

  // Permanently clear chat history in MongoDB
  clearChatHistory: async (documentId: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/chat/history/${documentId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false),
    });

    if (!response.ok) {
      throw await parseError(response, 'Failed to clear chat history');
    }
  },

  // Auth API
  register: async (name: string, email: string, password: string): Promise<{ token: string; user: User }> => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    if (!response.ok) {
      throw await parseError(response, 'Registration failed');
    }
    return response.json();
  },

  login: async (email: string, password: string): Promise<{ token: string; user: User }> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      throw await parseError(response, 'Login failed');
    }
    return response.json();
  },

  getCurrentUser: async (): Promise<User | null> => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.status === 401) {
      localStorage.removeItem('token');
      return null;
    }
    if (!response.ok) return null;
    const data = await response.json();
    return data.user;
  },
};
