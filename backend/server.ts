import 'dotenv/config';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { connectDB } from './src/config/db';
import { authMiddleware } from './src/middleware/auth';
import { errorHandler } from './src/middleware/errorHandler';

import ticketRoutes from './src/routes/ticketRoutes';
import serviceCatalogueRoutes from './src/routes/serviceCatalogueRoutes';
import formSchemaRoutes from './src/routes/formSchemaRoutes';
import portalRoutes from './src/routes/portalRoutes';

const app = express();
const PORT = Number(process.env.PORT ?? 5000);

// ─── Security middleware ─────────────────────────────────────────────────────

// helmet sets secure HTTP headers
app.use(helmet());

// CORS: allow the local Vite dev server only
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);

// Rate limiting — 100 requests per minute per IP
app.use(
  rateLimit({
    windowMs: 60_000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
  }),
);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (static)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Auth stub (inject tenantId + userId on every request) ──────────────────

app.use(authMiddleware);

// ─── API routes ──────────────────────────────────────────────────────────────

app.use('/tickets', ticketRoutes);
app.use('/service-catalogue', serviceCatalogueRoutes);
// knowledge suggestions lives under service-catalogue router at /knowledge/suggestions
app.use('/knowledge', serviceCatalogueRoutes);
app.use('/form-schemas', formSchemaRoutes);
app.use('/portal', portalRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Error handler (must be last) ────────────────────────────────────────────

app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────────────────────

connectDB().then(() => {
  // Bind to localhost only — never 0.0.0.0
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[Server] Running at http://127.0.0.1:${PORT}`);
  });
});

export default app;
