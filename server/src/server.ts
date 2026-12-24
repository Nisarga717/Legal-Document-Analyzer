import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import authRoutes from './routes/authRoutes';
import docRoutes from './routes/docRoutes';
import chatRoutes from './routes/chatRoutes';
import { errorHandler } from './middleware/errorHandler';
import { getJwtSecret } from './middleware/authMiddleware';

dotenv.config();

// Validate critical secrets at startup so we never run insecurely
getJwtSecret();

if (!process.env.GROQ_API_KEY?.trim()) {
  console.warn('[Startup Warning] GROQ_API_KEY is not set in server/.env. AI analysis & Q&A will fail until configured.');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Basic security headers (no extra dependency needed)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ── CORS ──────────────────────────────────────────────────────────────────────
// In production set FRONTEND_URL=https://your-app.netlify.app on Render.
// Multiple origins can be comma-separated: "https://a.netlify.app,https://b.com"
const allowedOrigins: string[] = [];

if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(',').forEach((u) => {
    const trimmed = u.trim().replace(/\/+$/, '');
    if (trimmed) allowedOrigins.push(trimmed);
  });
}

// Always allow localhost in non-production for local development
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173');
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, Postman, health probes)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin "${origin}" is not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Middleware
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// NOTE: Uploaded PDFs are intentionally NOT served publicly via /uploads.
// All document access goes through authenticated, ownership-checked API routes.

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', docRoutes);
app.use('/api/chat', chatRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'LegalDoc AI Express Backend',
    aiProvider: 'GroqCloud',
    aiConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Error handling middleware
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`=================================`);
  console.log(`🚀 LegalDoc AI Server running on port ${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🤖 AI Provider: GroqCloud (${process.env.GROQ_MODEL || 'openai/gpt-oss-120b'})`);
  console.log(`🌐 Allowed origins: ${allowedOrigins.join(', ')}`);
  console.log(`=================================`);
});
