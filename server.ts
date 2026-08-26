import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

// Load environment variables
dotenv.config();

// Route imports
import aiRouter from './server/routes/ai';
import conversationsRouter from './server/routes/conversations';
import goalsRouter from './server/routes/goals';
import memoriesRouter from './server/routes/memories';
import insightsRouter from './server/routes/insights';
import documentsRouter from './server/routes/documents';
import settingsRouter from './server/routes/settings';
import reflectionsRouter from './server/routes/reflections';
import searchRouter from './server/routes/search';
import accountRouter from './server/routes/account';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 1. Top-Level Request Deserialization Middleware
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Request ID & Logging middleware
  app.use((req, res, next) => {
    const start = Date.now();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const duration = Date.now() - start;
      if (req.path.startsWith('/api')) {
        console.log(`[API] ${req.method} ${req.path} -> ${res.statusCode} (${duration}ms) [${requestId}]`);
      }
    });
    next();
  });

  // 2. Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Reflection AI API',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
    });
  });

  // 3. Mount API Routers
  app.use('/api/ai', aiRouter);
  app.use('/api/conversations', conversationsRouter);
  app.use('/api/goals', goalsRouter);
  app.use('/api/memories', memoriesRouter);
  app.use('/api/insights', insightsRouter);
  app.use('/api/documents', documentsRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/reflections', reflectionsRouter);
  app.use('/api/search', searchRouter);
  app.use('/api', accountRouter);

  // Global 404 for API routes
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Endpoint ${req.method} ${req.path} does not exist.`,
      },
    });
  });

  // 4. Vite Frontend Middleware / Static Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Vite] Development middleware mounted');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Production] Static assets served from dist/');
  }

  // 5. Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Unhandled Server Error]:', err);
    res.status(err.status || 500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : err?.message || 'Server error',
      },
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Reflection AI] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
