# LegalDoc AI — Intelligent Legal Document Analyzer

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-blue.svg)](https://www.mongodb.com/)
[![React 19](https://img.shields.io/badge/React-v19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Google Gemini](https://img.shields.io/badge/AI-Google%20Gemini%202.0%20%2F%201.5-8E75B2?logo=google&logoColor=white)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**LegalDoc AI** is an enterprise-grade legal document analysis and intelligence platform developed on the **MERN (MongoDB, Express.js, React, Node.js) Monorepo architecture** with **TypeScript**. Powered by **Google Gemini Generative AI**, the platform transforms dense legal PDFs into structured executive summaries, critical clause breakdowns, risk evaluations, and actionable recommendations while enabling context-aware conversational Q&A with real-time database persistence.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [System Architecture](#-system-architecture)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Repository & Folder Structure](#-repository--folder-structure)
- [Database Schema Design](#-database-schema-design)
- [API Reference](#-api-reference)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
  - [Running Locally](#running-locally)
- [Production Deployment](#-production-deployment)
- [Security & Compliance](#-security--compliance)
- [Contributing & License](#-contributing--license)

---

## 🔎 Overview

Navigating legal contracts, non-disclosure agreements (NDAs), master services agreements (MSAs), and court filings often presents significant challenges due to dense legalese, concealed liabilities, and time-sensitive obligations. 

**LegalDoc AI** automates legal due diligence by:
- Ingesting PDF legal documents through high-performance binary extraction engines.
- Performing structured semantic extraction via multi-model fallback LLM pipelines (Gemini 2.0 Flash / Gemini 1.5 Flash / Pro).
- Highlighting actionable insights: key clauses, liabilities, legal risks, identified jurisdictions, dates, and contracting parties.
- Enabling an interactive chat interface grounded strictly in document context to answer nuanced queries.
- Persisting document metadata, extracted corpus, multi-dimensional analyses, and chat threads in a scalable MongoDB database.

---

## 🏛 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (React 19 + MUI)                  │
│  - Drag-and-Drop PDF Uploader (react-dropzone + pdfjs-dist) │
│  - Document History & Navigation Sidebar                    │
│  - Structured Multi-Card Analysis Dashboard                 │
│  - Interactive AI Chat Interface with Context Persistence   │
│  - JWT Authentication Modal (Login / Register)              │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS / REST API
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 Express.js / Node.js Backend                │
│  - Multer File Upload Middleware (Disk Storage)             │
│  - Server-Side PDF Parser (`pdf-parse`)                     │
│  - JWT Authentication & RBAC Middleware                     │
│  - Model Fallback Controller (gemini-2.0-flash -> 1.5)      │
│  - Centralized Error Handling & CORS Management             │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
                ▼                             ▼
┌──────────────────────────────┐  ┌───────────────────────────┐
│     MongoDB Atlas / Local    │  │    Google Gemini Generative │
│  - Users Collection          │  │    AI API                 │
│  - LegalDocuments Collection │  │  - JSON Schema Analysis   │
│  - AnalysisResults Collection│  │  - Context-Aware Chat Q&A │
│  - ChatHistory Collection    │  │  - Multi-tier Fallback    │
└──────────────────────────────┘  └───────────────────────────┘
```

---

## ✨ Key Features

### 1. 📄 Dual-Layer PDF Ingestion & Parsing
- **Hybrid Text Extraction**: Robust text extraction executed on the Express server via `pdf-parse` with fallback extraction capabilities directly within the browser using `pdfjs-dist`.
- **Drag-and-Drop File Upload**: Smooth drag-and-drop interface powered by `react-dropzone` with instant client-side file size and format validation.

### 2. 🧠 Automated AI Legal Analysis
- **Executive Summary**: Generates clear, concise synopses eliminating complex legalese.
- **Key Terms & Obligations**: Extracts key contractual provisions, deadlines, deliverables, and payment obligations.
- **Legal Risk & Issue Detection**: Flags ambiguous clauses, termination traps, indemnification exposure, and compliance bottlenecks.
- **Contract Metadata Tagging**: Detects and extracts Document Type, Contracting Parties, Relevant Dates, and Governing Jurisdictions.
- **Strategic Recommendations**: Offers advisory action items to guide negotiations or reviews.
- **Model Fallback Resilience**: Automated multi-tier fallback mechanism cascading across `gemini-2.0-flash`, `gemini-2.0-flash-lite`, `gemini-1.5-flash`, and `gemini-1.5-pro` to prevent downtime during upstream rate-limiting.

### 3. 💬 Context-Aware Document Q&A (Chat)
- **Interactive Conversational AI**: Query specific clauses, clarify ambiguous definitions, or demand cross-references directly against document text.
- **Multi-Turn Context Continuity**: Maintains conversational context for sequential questions.
- **Database Backed History**: Automatically saves chat history per document and user to MongoDB, restoring past discussions upon document reload.

### 4. 🗄 Document Management & Persistent Storage
- **Document Repository**: Access previously analyzed documents organized by timestamp and file title.
- **Audit-Ready Persistence**: Stores parsed document text, raw metadata, JSON structured analysis, and timestamps.
- **Cascading Deletion**: Clean deletion of documents, associated AI analyses, and linked conversation threads.

### 5. 🔐 Secure Authentication & Session Management
- **JWT Authentication**: Token-based authentication using HTTP Authorization headers (`Bearer <token>`).
- **Credential Protection**: Passwords salted and hashed with `bcryptjs`.
- **Protected Endpoints**: Secures document uploads, history retrieval, and AI interactions per registered user account.

### 6. 🎨 Sleek Dark-Mode User Interface
- **Modern Design System**: Styled with Material UI (MUI v7), Emotion, and Framer Motion.
- **Responsive Layout**: Two-column responsive workspace with collapsible history, quick-action chips, and text preview accordions.

---

## 🛠 Technology Stack

### Frontend
| Technology | Description |
| :--- | :--- |
| **React 19** | Modern UI component rendering with advanced hook ecosystem |
| **TypeScript** | Static typing ensuring end-to-end type safety |
| **Vite** | Next-generation frontend build tool with hot module replacement (HMR) |
| **Material UI (MUI v7)** | Comprehensive dark-mode component and theming library |
| **Framer Motion** | Micro-interactions and smooth transitions |
| **PDF.js (`pdfjs-dist`)** | In-browser PDF text stream extraction |
| **React Dropzone** | Declarative file drag-and-drop file inputs |
| **Lucide React** | Clean, modern UI icon collection |

### Backend
| Technology | Description |
| :--- | :--- |
| **Node.js (v20+)** | Asynchronous event-driven JavaScript runtime environment |
| **Express.js** | RESTful routing, middleware orchestration, and static asset delivery |
| **TypeScript** | Strongly typed server runtime compiled to clean ES standards |
| **Mongoose ODM** | Schema modeling and business logic for MongoDB |
| **Multer** | Multipart/form-data upload handling with file type filtering |
| **`pdf-parse`** | High-speed server-side PDF text extraction library |
| **`jsonwebtoken` (JWT)** | Stateless authentication token creation and verification |
| **`bcryptjs`** | Salted hashing for user password storage |

### Artificial Intelligence & Database
| Technology | Description |
| :--- | :--- |
| **Google Gemini API** | Advanced LLM models (`gemini-2.0-flash`, `gemini-1.5-flash`) for reasoning |
| **MongoDB** | NoSQL document database for document metadata, analysis, and chat logs |

---

## 📁 Repository & Folder Structure

```text
legal-doc-analyzer/
├── .env.example                 # Root configuration blueprint
├── netlify.toml                 # Netlify static site SPA routing configuration
├── render.yaml                  # Render Infrastructure-as-Code deployment spec
├── package.json                 # Monorepo scripts (concurrent execution & builds)
│
├── client/                      # Frontend Application (React + Vite + TS)
│   ├── index.html               # Entry HTML template
│   ├── package.json             # Frontend dependencies & scripts
│   ├── tsconfig.json            # Client TypeScript configuration
│   ├── vite.config.ts           # Vite bundler configuration
│   └── src/
│       ├── App.tsx              # Root application layout & state orchestrator
│       ├── main.tsx             # Application bootstrap & entry DOM mount
│       ├── index.css            # Base stylesheet & typography rules
│       ├── components/          # Reusable UI component modules
│       │   ├── PDFUpload.tsx        # Drag-and-drop PDF ingestion component
│       │   ├── DocumentAnalysis.tsx # Multi-metric analysis cards & breakdown
│       │   ├── ChatInterface.tsx    # Conversational Q&A chat window
│       │   ├── auth/
│       │   │   └── AuthModal.tsx    # Sign-in & registration dialog modal
│       │   └── ui/                  # Alert, modal, and button primitives
│       ├── services/            # Client-side API abstraction layer
│       │   ├── api.ts               # Backend REST API integration service
│       │   └── gemini.ts            # Client-side fallback AI service
│       └── lib/
│           └── utils.ts             # Formatters, file size helpers, date parsers
│
└── server/                      # Backend API Application (Express + Mongoose + TS)
    ├── package.json             # Server dependencies & build scripts
    ├── tsconfig.json            # Server TypeScript compiler configuration
    ├── uploads/                 # Local directory for uploaded legal documents
    └── src/
        ├── server.ts            # Express server initialization, CORS & middlewares
        ├── config/
        │   └── db.ts                # MongoDB connection handler via Mongoose
        ├── controllers/         # Request handlers & application logic
        │   ├── authController.ts    # Authentication (signup, signin, token verification)
        │   ├── docController.ts     # Document upload, extraction, analysis, CRUD
        │   └── chatController.ts    # Contextual document chat handler
        ├── middleware/          # Express middleware pipeline
        │   ├── authMiddleware.ts    # JWT token validator & user injector
        │   ├── uploadMiddleware.ts  # Multer disk-storage & file-type whitelist
        │   └── errorHandler.ts      # Global centralized API exception handler
        ├── models/              # Mongoose Data Schemas
        │   ├── User.ts              # User credentials & profile schema
        │   ├── Document.ts          # Document entity, storage path & extracted text
        │   ├── Analysis.ts          # Structured legal intelligence result schema
        │   └── Chat.ts              # Document-linked message threads schema
        ├── routes/              # Express API route endpoints
        │   ├── authRoutes.ts        # /api/auth endpoints
        │   ├── docRoutes.ts         # /api/documents endpoints
        │   └── chatRoutes.ts        # /api/chat endpoints
        └── services/            # Core backend logic & third-party integrations
            ├── geminiService.ts     # Gemini SDK client with multi-model fallback
            └── pdfService.ts        # PDF parsing helper leveraging `pdf-parse`
```

---

## 🗄 Database Schema Design

The MongoDB database contains 4 interconnected collections:

1. **Users (`User`)**:
   - `name`: Full name of the user.
   - `email`: Unique user email address (indexed).
   - `password`: Hashed password string (via bcryptjs).
   - `createdAt`: Registration timestamp.

2. **LegalDocuments (`LegalDocument`)**:
   - `userId`: Optional reference to `User` for authenticated document ownership.
   - `title`: User-friendly document title.
   - `originalFileName`: Source filename of the uploaded PDF.
   - `filePath`: Server storage path for the original binary.
   - `fileSize`: File byte length.
   - `extractedText`: Complete raw parsed text corpus used for context feeding.
   - `documentType`: Inferred category (e.g., *Contract*, *NDA*, *Court Brief*).
   - `status`: Processing state (`processing` | `completed` | `failed`).

3. **AnalysisResults (`AnalysisResult`)**:
   - `documentId`: Foreign reference to `LegalDocument`.
   - `summary`: Concise document synopsis.
   - `keyPoints`: Array of essential terms and clauses.
   - `legalIssues`: Array of flagged potential liabilities and legal risks.
   - `recommendations`: Actionable steps for contract negotiation or resolution.
   - `parties`: Detected contract participants or entities.
   - `dates`: Crucial deadlines and execution milestones.
   - `jurisdiction`: Applicable court or governing law.

4. **ChatHistory (`ChatHistory`)**:
   - `documentId`: Foreign reference to `LegalDocument`.
   - `userId`: Foreign reference to `User`.
   - `messages`: Array of conversational turns with `sender` (`user` | `assistant`), `text`, and `timestamp`.

---

## 🔌 API Reference

### Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a new user account | Public |
| `POST` | `/api/auth/login` | Authenticate credentials and receive a JWT | Public |
| `GET` | `/api/auth/me` | Fetch profile information for the authenticated user | Private |

### Document Management Endpoints (`/api/documents`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/documents/upload` | Upload PDF (multipart/form-data), extract text & trigger AI analysis | Private |
| `GET` | `/api/documents` | Retrieve all documents belonging to the user | Private |
| `GET` | `/api/documents/:id` | Fetch specific document data including analysis results | Private |
| `DELETE` | `/api/documents/:id` | Delete document, analysis, and conversation records | Private |

### Conversational Q&A Endpoints (`/api/chat`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chat/ask` | Submit document-specific query and receive Gemini AI response | Private |
| `GET` | `/api/chat/history/:documentId` | Retrieve saved chat history for a specific document | Private |

### System Health
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service status, runtime environment, and timestamp | Public |

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed on your machine:
- **Node.js**: v20.0.0 or later
- **npm**: v10.0.0 or later
- **MongoDB**: Local MongoDB instance (`mongodb://127.0.0.1:27017`) or a [MongoDB Atlas Cloud Database](https://www.mongodb.com/atlas)
- **Google Gemini API Key**: Obtain a free API key from [Google AI Studio](https://aistudio.google.com/)

---

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Nisarga717/Legal-Document-Analyzer.git
   cd Legal-Document-Analyzer
   ```

2. **Install all dependencies (Root, Client, and Server):**
   ```bash
   npm run install:all
   ```
   *This command installs root development packages (`concurrently`) and triggers dependency installation within `/client` and `/server` respectively.*

---

### Environment Configuration

#### 1. Backend Configuration (`server/.env`)
Create a `.env` file inside the `server/` directory:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/legaldoc
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
GEMINI_API_KEY=your_google_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash
FRONTEND_URL=http://localhost:5173
```

#### 2. Frontend Configuration (`client/.env`)
Create a `.env` file inside the `client/` directory:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

### Running Locally

To run both the **Express Server** and the **Vite React Client** concurrently:

```bash
npm run dev
```

Alternatively, you can run services independently:
- **Server only:** `npm run dev:server` (Starts at `http://localhost:5000`)
- **Client only:** `npm run dev:client` (Starts at `http://localhost:5173`)

Visit **`http://localhost:5173`** in your browser.

---

## 🚢 Production Deployment

The repository includes preconfigured deployment descriptors for cloud deployment:

### Backend (Render / Railway / AWS EC2)
- Preconfigured with [`render.yaml`](render.yaml) for zero-configuration deployment on [Render](https://render.com/).
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- Set `NODE_ENV=production` and supply `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `FRONTEND_URL`.

### Frontend (Netlify / Vercel)
- Preconfigured with [`netlify.toml`](netlify.toml) featuring client-side Single Page Application (SPA) redirects.
- **Base Directory:** `client`
- **Build Command:** `npm run build`
- **Publish Directory:** `client/dist`
- Set `VITE_API_BASE_URL` to your production backend URL (e.g., `https://legaldoc-backend.onrender.com/api`).

---

## 🔒 Security & Compliance

- **CORS Allowlist Enforcement**: Restricts cross-origin resource requests strictly to designated origins in production.
- **Payload Limits**: Safeguards against Denial-of-Service (DoS) attacks with strict `10mb` express request limits.
- **MIME & Extension Filtering**: Limits file uploads exclusively to verified PDF documents.
- **Token Expiration**: JWT tokens expire systematically, enforcing authenticated state verification.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
