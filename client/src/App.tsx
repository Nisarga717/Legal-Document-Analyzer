import { useState, useEffect, useCallback } from 'react';
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Grid,
  Card,
  CardContent,
  Button,
  Chip,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Divider,
  Paper,
  Alert,
  IconButton,
  Tooltip,
  ListItem,
} from '@mui/material';
import {
  Upload,
  Description,
  Psychology,
  Chat,
  Scale,
  Storage,
  History,
  FolderOpen,
  DeleteOutline,
  Lock,
} from '@mui/icons-material';
import { PDFUpload } from './components/PDFUpload';
import { DocumentAnalysis } from './components/DocumentAnalysis';
import { ChatInterface } from './components/ChatInterface';
import { AuthModal } from './components/auth/AuthModal';
import { apiService, ApiError, type DocumentItem, type AnalysisData, type User } from './services/api';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#90caf9',
    },
    secondary: {
      main: '#f48fb1',
    },
    background: {
      default: '#121212',
      paper: '#1e1e1e',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e1e1e',
          borderRadius: 12,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e1e1e',
        },
      },
    },
  },
});

function App() {
  const [activeDoc, setActiveDoc] = useState<{
    id?: string;
    fileName: string;
    fileSize: number;
  } | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  // Auth & User State
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // History & Backend Status
  const [savedDocs, setSavedDocs] = useState<DocumentItem[]>([]);
  const [isServerConnected, setIsServerConnected] = useState<boolean>(true);
  const [aiConfigured, setAiConfigured] = useState<boolean>(true);

  const loadDocumentHistory = useCallback(async () => {
    try {
      const docs = await apiService.getDocuments();
      setSavedDocs(docs);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setSavedDocs([]);
        return;
      }
      setAppError(err instanceof Error ? err.message : 'Failed to load document history');
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const health = await apiService.checkHealth();
        setIsServerConnected(true);
        setAiConfigured(health.aiConfigured !== false);
      } catch {
        setIsServerConnected(false);
        return;
      }

      try {
        const currentUser = await apiService.getCurrentUser();
        setUser(currentUser);
        if (currentUser) {
          await loadDocumentHistory();
        }
      } catch (e) {
        console.warn('Auth check skipped:', e);
      }
    };
    init();
  }, [loadDocumentHistory]);

  const resetWorkspace = () => {
    setActiveDoc(null);
    setExtractedText('');
    setAnalysis(null);
    setAnalysisError(null);
    setAppError(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setSavedDocs([]);
    resetWorkspace();
  };

  const handleFileUpload = (file: File) => {
    setActiveDoc({ fileName: file.name, fileSize: file.size });
    setAnalysis(null);
    setAnalysisError(null);
    setAppError(null);
  };

  const handleTextExtracted = async (file: File, text: string) => {
    if (!user) {
      setAuthModalOpen(true);
      setAppError('Please sign in to upload and analyze legal documents.');
      return;
    }

    setActiveDoc({ fileName: file.name, fileSize: file.size });
    setExtractedText(text);
    setAnalysis(null);
    setAnalysisError(null);
    setAppError(null);
    setIsAnalyzing(true);

    try {
      const res = await apiService.uploadAndAnalyze(file);
      setActiveDoc({
        id: res.document._id,
        fileName: res.document.originalFileName,
        fileSize: res.document.fileSize,
      });
      setExtractedText(res.document.extractedText || text);
      setAnalysis(res.analysis);
      await loadDocumentHistory();
    } catch (err) {
      if (err instanceof ApiError && err.document) {
        // Upload succeeded and text was stored, AI step failed — keep doc open so user can retry!
        setActiveDoc({
          id: err.document._id,
          fileName: err.document.originalFileName,
          fileSize: err.document.fileSize,
        });
        setExtractedText(err.document.extractedText || text);
        setAnalysisError(err.message);
        await loadDocumentHistory();
      } else if (err instanceof ApiError && err.status === 401) {
        setAuthModalOpen(true);
        setAppError('Your session expired. Please sign in again.');
      } else {
        setAnalysisError(err instanceof Error ? err.message : 'Failed to analyze document.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReanalyze = async () => {
    if (!activeDoc?.id) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await apiService.reanalyzeDocument(activeDoc.id);
      setAnalysis(res.analysis);
      await loadDocumentHistory();
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to re-analyze document.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectHistoryDoc = async (docItem: DocumentItem) => {
    setAppError(null);
    setAnalysisError(null);
    try {
      const data = await apiService.getDocumentById(docItem._id);
      setActiveDoc({
        id: data.document._id,
        fileName: data.document.originalFileName,
        fileSize: data.document.fileSize,
      });
      setExtractedText(data.document.extractedText || '');
      setAnalysis(data.analysis);
    } catch (err) {
      setAppError(err instanceof Error ? err.message : 'Failed to load document details');
    }
  };

  const handleDeleteDoc = async (e: React.MouseEvent, docItem: DocumentItem) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Delete "${docItem.title}" and all its analysis and chat history?`);
    if (!confirmed) return;

    try {
      await apiService.deleteDocument(docItem._id);
      if (activeDoc?.id === docItem._id) {
        resetWorkspace();
      }
      await loadDocumentHistory();
    } catch (err) {
      setAppError(err instanceof Error ? err.message : 'Failed to delete document');
    }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        {/* Navigation */}
        <AppBar position="static" elevation={1}>
          <Toolbar sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Scale sx={{ mr: 1 }} />
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              LegalDoc AI <Chip label="Groq AI" color="primary" size="small" sx={{ ml: 1 }} />
            </Typography>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Chip
                icon={<Storage />}
                label={isServerConnected ? 'Backend Connected' : 'Backend Offline'}
                color={isServerConnected ? 'success' : 'error'}
                variant="outlined"
                size="small"
              />
              {user ? (
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip label={user.name} color="primary" variant="filled" size="small" />
                  <Button variant="outlined" size="small" color="inherit" onClick={handleLogout}>
                    Logout
                  </Button>
                </Box>
              ) : (
                <Button variant="contained" size="small" onClick={() => setAuthModalOpen(true)}>
                  Sign In / Register
                </Button>
              )}
            </Box>
          </Toolbar>
        </AppBar>

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={(u) => {
            setUser(u);
            setAppError(null);
            loadDocumentHistory();
          }}
        />

        {/* Main Workspace */}
        <Container maxWidth="xl" sx={{ py: 5 }}>
          <Box textAlign="center" mb={5}>
            <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
              AI-Powered Legal Document{' '}
              <Box component="span" color="primary.main">
                Analysis Platform
              </Box>
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 740, mx: 'auto' }}>
              Securely upload legal PDFs, extract clauses & risks via Groq Llama 3.3, handle large documents automatically with chunking, and keep private history in MongoDB.
            </Typography>
          </Box>

          {!isServerConnected && (
            <Alert severity="error" sx={{ mb: 3 }}>
              Cannot reach the Express backend server. Start the server (`npm run dev:server`) and refresh.
            </Alert>
          )}

          {isServerConnected && !aiConfigured && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              The backend is missing <code>GROQ_API_KEY</code> in <code>server/.env</code>. Add your GroqCloud API key and restart the server to enable analysis & Q&A.
            </Alert>
          )}

          {appError && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => setAppError(null)}>
              {appError}
            </Alert>
          )}

          <Grid container spacing={4}>
            {/* Sidebar: Document History */}
            <Grid size={{ xs: 12, md: 3 }}>
              <Paper sx={{ p: 2, height: '100%', minHeight: 400 }}>
                <Box display="flex" alignItems="center" mb={2} gap={1}>
                  <History color="primary" />
                  <Typography variant="h6">Your Documents</Typography>
                </Box>
                <Divider sx={{ mb: 2 }} />

                {!user ? (
                  <Box textAlign="center" py={4}>
                    <Lock sx={{ fontSize: 36, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary" mb={2}>
                      Sign in to access your private document history.
                    </Typography>
                    <Button variant="outlined" size="small" onClick={() => setAuthModalOpen(true)}>
                      Sign In
                    </Button>
                  </Box>
                ) : savedDocs.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
                    No saved documents yet. Upload a PDF to start.
                  </Typography>
                ) : (
                  <List disablePadding>
                    {savedDocs.map((doc) => (
                      <ListItem
                        key={doc._id}
                        disablePadding
                        sx={{ mb: 0.5 }}
                        secondaryAction={
                          <Tooltip title="Delete document">
                            <IconButton
                              edge="end"
                              size="small"
                              aria-label={`Delete ${doc.title}`}
                              onClick={(e) => handleDeleteDoc(e, doc)}
                            >
                              <DeleteOutline fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        }
                      >
                        <ListItemButton
                          selected={activeDoc?.id === doc._id}
                          onClick={() => handleSelectHistoryDoc(doc)}
                          sx={{ borderRadius: 1, pr: 5 }}
                        >
                          <ListItemIcon sx={{ minWidth: 34 }}>
                            <FolderOpen color="primary" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText
                            primary={doc.title}
                            secondary={`${new Date(doc.createdAt).toLocaleDateString()} • ${doc.status}`}
                            primaryTypographyProps={{ variant: 'body2', noWrap: true }}
                            secondaryTypographyProps={{ variant: 'caption' }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                )}

                {activeDoc && (
                  <Button fullWidth variant="outlined" sx={{ mt: 2 }} onClick={resetWorkspace}>
                    + Upload New Document
                  </Button>
                )}
              </Paper>
            </Grid>

            {/* Main Section */}
            <Grid size={{ xs: 12, md: 9 }}>
              {!activeDoc ? (
                <Box sx={{ maxWidth: 800, mx: 'auto' }}>
                  <Card>
                    <CardContent sx={{ p: 4 }}>
                      <Box display="flex" alignItems="center" mb={2}>
                        <Upload sx={{ mr: 1 }} />
                        <Typography variant="h6">Upload Legal Document</Typography>
                      </Box>
                      {!user ? (
                        <Alert
                          severity="info"
                          action={
                            <Button color="inherit" size="small" onClick={() => setAuthModalOpen(true)}>
                              Sign In
                            </Button>
                          }
                        >
                          Documents are private and encrypted per account. Sign in or register to upload and analyze PDFs.
                        </Alert>
                      ) : (
                        <>
                          <Typography variant="body2" color="text.secondary" mb={3}>
                            PDF text extraction & Groq AI analysis run securely on the server (API keys are never exposed in the browser).
                          </Typography>
                          <PDFUpload
                            onFileUpload={handleFileUpload}
                            onTextExtracted={handleTextExtracted}
                          />
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Feature Badges */}
                  <Grid container spacing={3} sx={{ mt: 2 }}>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Card sx={{ height: '100%', textAlign: 'center', p: 2 }}>
                        <CardContent>
                          <Description sx={{ fontSize: 36, color: 'primary.main', mb: 1 }} />
                          <Typography variant="subtitle1" fontWeight="bold">
                            Big PDF Chunking
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Map-reduce synthesis & passage retrieval for large contracts
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Card sx={{ height: '100%', textAlign: 'center', p: 2 }}>
                        <CardContent>
                          <Psychology sx={{ fontSize: 36, color: 'primary.main', mb: 1 }} />
                          <Typography variant="subtitle1" fontWeight="bold">
                            Secure Server-Side AI
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Groq Llama 3.3 key protected strictly on backend
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                      <Card sx={{ height: '100%', textAlign: 'center', p: 2 }}>
                        <CardContent>
                          <Chat sx={{ fontSize: 36, color: 'primary.main', mb: 1 }} />
                          <Typography variant="subtitle1" fontWeight="bold">
                            Multi-Turn Private Q&A
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Ownership-verified chat history persisted in MongoDB
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>
                </Box>
              ) : (
                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, lg: 6 }}>
                    <DocumentAnalysis
                      fileName={activeDoc.fileName}
                      fileSize={activeDoc.fileSize}
                      extractedText={extractedText}
                      analysis={analysis}
                      isAnalyzing={isAnalyzing}
                      error={analysisError}
                      onReanalyze={activeDoc.id ? handleReanalyze : undefined}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, lg: 6 }}>
                    <ChatInterface
                      extractedText={extractedText}
                      fileName={activeDoc.fileName}
                      documentId={activeDoc.id}
                    />
                  </Grid>
                </Grid>
              )}
            </Grid>
          </Grid>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
