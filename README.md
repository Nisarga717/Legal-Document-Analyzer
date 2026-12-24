# LegalDoc AI - Intelligent Legal Document Analyzer

[![React 19](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![GroqCloud](https://img.shields.io/badge/AI-GroqCloud-F55036)](https://groq.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**LegalDoc AI** is a full-stack, account-based legal document analysis platform. It accepts text-based PDF documents, extracts their content, generates structured legal analysis through GroqCloud models, and provides document-grounded conversational Q&A. Users can manage private document history, rerun analysis, review extracted text, and clear or delete persisted chat sessions.

> **Important:** This application provides AI-assisted document review, not legal advice. Analysis should be checked by a qualified legal professional.

---

## Table of Contents

- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Core Workflows](#core-workflows)
- [Data Models](#data-models)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Security and Limitations](#security-and-limitations)
- [Resume and Interview Highlights](#resume-and-interview-highlights)

---

## Key Features

- **Secure PDF upload:** React dropzone and PDF.js validate and extract text from PDFs up to 15 MB; the Express backend repeats MIME, extension, and size checks with Multer.
- **Structured AI analysis:** Produces an executive summary, 1-10 risk score, key points, legal issues/red flags, recommendations, document type, parties, dates, and jurisdiction.
- **Large-document handling:** Splits text into overlap-aware chunks, processes representative sections, deduplicates partial findings, and returns chunk/truncation metadata.
- **Grounded document Q&A:** Retrieves relevant text passages, maintains the latest six conversation turns, and persists chat history in MongoDB.
- **Groq provider resilience:** Supports a configurable primary model, fallback models, two retries per attempt, exponential wait logic, retry-after handling, 45-second request timeouts, and JSON normalization.
- **Private document history:** JWT-authenticated users can list, open, reanalyze, and delete their own documents.
- **Cascading cleanup:** Deleting a document removes its analysis, chat history, and server-side PDF file.
- **Reanalysis recovery:** If initial AI analysis fails after PDF persistence, the UI keeps the document open and exposes a reanalysis action.
- **Responsive dark UI:** Material UI and Framer Motion provide document cards, text preview, document history, upload feedback, and chat controls.
- **Backend health feedback:** The UI checks server reachability and whether `GROQ_API_KEY` is configured.

---

## System Architecture

```text
React 19 + TypeScript (Vite)
        |
        | REST API + Bearer JWT
        v
Express 4 + TypeScript
  |-- Authentication middleware
  |-- PDF upload and server-side extraction
  |-- Ownership and rate-limit middleware
  |-- Groq map/reduce and passage retrieval
        |
        +--> MongoDB / Mongoose
        |    Users, Documents, Analyses, Chats
        |
        +--> GroqCloud OpenAI-compatible API
             gpt-oss-120b with configured/fallback models
```

### Processing flow

1. The client validates the PDF and extracts text with PDF.js.
2. The PDF is uploaded to the authenticated Express endpoint.
3. Multer stores the PDF and `pdf-parse` extracts text on the server as an independent verification/source of truth.
4. Short documents receive one structured analysis request.
5. Large documents are chunked with overlap; representative chunks are analyzed and synthesized into one deduplicated report.
6. Document metadata, extracted text, and structured analysis are persisted.
7. Document-specific questions use keyword-scored relevant excerpts and recent chat context before calling Groq.

---

## Technology Stack

### Frontend

| Technology | Use |
|---|---|
| React 19 | Component-based application UI |
| TypeScript | Static application and API types |
| Vite 7 | Development server and production build |
| Material UI 7 | Responsive components and dark theme |
| Framer Motion | Interface transitions |
| PDF.js | Browser-side PDF text extraction and progress |
| React Dropzone | Drag-and-drop and file validation |
| Fetch API | REST and JWT integration |

### Backend

| Technology | Use |
|---|---|
| Node.js and Express 4 | REST API and middleware |
| TypeScript | Typed server implementation |
| Mongoose 8 | MongoDB schemas and persistence |
| Multer | Multipart uploads and 15 MB limit |
| `pdf-parse` | Server-side PDF text extraction |
| JSON Web Tokens | Stateless authentication |
| bcryptjs | Password hashing with 12 salt rounds |
| GroqCloud API | Structured analysis and document Q&A |

### Infrastructure

| Artifact | Purpose |
|---|---|
| `render.yaml` | Render backend deployment configuration |
| Vercel project settings | Frontend build and deployment configuration |
| `server/.env.example` | Backend environment template |
| `client/.env` | Frontend API base URL |

---

## Project Structure

```text
legal-doc-analyzer/
├── package.json                 # Concurrent development and monorepo build scripts
├── render.yaml                  # Render backend deployment
├── netlify.toml                 # Legacy Netlify configuration (not used by current deployment)
├── client/
│   ├── src/
│   │   ├── App.tsx              # Application state and workspace
│   │   ├── components/
│   │   │   ├── PDFUpload.tsx    # PDF.js extraction and dropzone
│   │   │   ├── DocumentAnalysis.tsx
│   │   │   ├── ChatInterface.tsx
│   │   │   └── auth/AuthModal.tsx
│   │   ├── services/api.ts      # Typed REST API and auth headers
│   │   └── lib/utils.ts
│   └── vite.config.ts
└── server/
    ├── src/
    │   ├── server.ts            # CORS, security headers, routes, health
    │   ├── config/db.ts
    │   ├── controllers/         # Auth, documents, chat
    │   ├── middleware/          # JWT, uploads, rate limits, errors
    │   ├── models/              # User, Document, Analysis, Chat
    │   ├── routes/
    │   └── services/
    │       ├── aiService.ts      # Groq models, chunking, retry, retrieval
    │       └── pdfService.ts
    └── uploads/
```

---

## Core Workflows

### Authentication

- Registration validates name, email, password length, and duplicate email.
- Passwords are hashed using `bcryptjs` with 12 salt rounds.
- Login issues a JWT with a seven-day expiry.
- Protected routes require `Authorization: Bearer <token>`.
- Document and chat operations verify ownership against `req.userId`.

### PDF Analysis

- PDF limits: 15 MB, PDF MIME type, and `.pdf` extension.
- Password-protected, corrupted, scanned/image-only PDFs may not produce enough text.
- Analysis records include model name, original character count, chunks processed, total chunks, and whether chunk selection was truncated.

### Context-Aware Chat

- Questions are limited to 2,000 characters.
- The server loads only the user's owned document.
- Relevant passages are selected within a 9,500-character budget.
- The most recent six stored turns are passed to the model.
- Chat answers and questions are persisted and can be cleared independently.

---

## Data Models

### `User`

- `name`, `email`, `password`, `createdAt`
- Email is unique, trimmed, and normalized to lowercase.

### `LegalDocument`

- `userId`, `title`, `originalFileName`, `filePath`, `fileSize`
- `extractedText`, `documentType`, `status`, `createdAt`
- Status values: `processing`, `completed`, `failed`

### `Analysis`

- `documentId`, `summary`, `riskScore`
- `keyPoints`, `redFlags`, `recommendations`
- `documentType`, `partiesInvolved`, `dates`, `jurisdiction`
- `analysisMeta`, `rawAnalysisText`, `createdAt`

### `Chat`

- `documentId`, `userId`
- `messages`: sender (`user` or `ai`), text, timestamp
- Mongoose timestamps track chat creation and updates.

---

## API Reference

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create an account | Public |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT | Public |
| `GET` | `/api/auth/me` | Fetch the current user | Private |

### Documents

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/documents/upload` | Upload and analyze a PDF | Private |
| `POST` | `/api/documents/:id/reanalyze` | Repeat analysis for an existing document | Private |
| `GET` | `/api/documents` | List documents owned by the user | Private |
| `GET` | `/api/documents/:id` | Fetch document details and analysis | Private |
| `DELETE` | `/api/documents/:id` | Delete document and related records/files | Private |

### Chat

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/chat/ask` | Ask a document-grounded question | Private |
| `GET` | `/api/chat/history/:documentId` | Retrieve persisted chat history | Private |
| `DELETE` | `/api/chat/history/:documentId` | Clear chat history | Private |

### System

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/health` | Report server, AI configuration, and environment state | Public |

---

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB local instance or MongoDB Atlas
- GroqCloud API key

### Installation

```bash
git clone https://github.com/Nisarga717/Legal-Document-Analyzer.git
cd Legal-Document-Analyzer
npm run install:all
```

### Backend environment

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/legaldoc
JWT_SECRET=replace_with_a_random_secret_at_least_16_characters
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
FRONTEND_URL=http://localhost:5173
```

The primary model defaults to `openai/gpt-oss-120b`. The built-in fallbacks are `openai/gpt-oss-20b` and `qwen/qwen3.8-27b`.

### Frontend environment

Create `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Run locally

```bash
npm run dev
```

Or run each service separately:

```bash
npm run dev:server  # http://localhost:5000
npm run dev:client  # http://localhost:5173
```

### Build

```bash
npm run build
```

---

## Deployment

### Backend: Render

[`render.yaml`](render.yaml) defines the Express service with:

- Build: `npm install --include=dev && npm run build`
- Start: `npm start`
- Required secrets: `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`
- Production origin: `FRONTEND_URL`

Set `NODE_ENV=production` and `FRONTEND_URL` to the deployed Vercel origin before starting the backend. The backend accepts comma-separated origins if you need to allow more than one.

### Frontend: Vercel

The frontend is deployed on Vercel from the `client/` directory. Configure the Vercel project with:

- **Framework preset:** Vite
- **Root directory:** `client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL`, set to the deployed backend base URL, for example:

```text
https://legaldoc-backend.onrender.com/api
```

Redeploy the frontend after changing its environment variables. Set the backend's `FRONTEND_URL` to the Vercel production domain (for example, `https://your-project.vercel.app`) so production CORS allows the deployed client.

Do not place `GROQ_API_KEY` or `JWT_SECRET` in a `VITE_*` variable.

---

## Security and Limitations

- JWT verification protects private endpoints and document/chat resources are ownership-checked.
- Passwords are never returned by the authentication service.
- API JSON and URL-encoded payloads are limited to 2 MB.
- PDF uploads are limited to 15 MB and checked by MIME type, extension, and the `%PDF-` file signature before parsing.
- Uploads use server-generated UUID filenames, remain unmounted from static serving, and are path-checked against the upload directory before file access or deletion.
- Invalid file types and malformed PDF signatures receive JSON `415` responses; oversized uploads receive JSON `413` responses without stack traces or filesystem paths.
- CORS is restricted to configured origins in production.
- Security headers include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- PowerShell-style in-memory rate limiting applies to auth, upload/reanalysis, and chat endpoints.
- Uploaded PDFs are not publicly served; document access remains behind authenticated APIs.
- Document extraction is text-based and does not include OCR support.
- AI output can be incomplete or incorrect and must not replace legal review.
- The in-memory rate limiter is process-local and should be replaced by Redis-backed shared limiting for horizontally scaled deployments.

---


