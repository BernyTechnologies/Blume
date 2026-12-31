import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { ZodError } from 'zod';
import { env } from '../../config/env';
import { adminRouter } from './routes/admin.routes';
import { publicRouter } from './routes/public.routes';
import { webhooksRouter } from './routes/webhooks.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Necesario para SDK de Mercado Pago Bricks e imágenes externas
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.ALLOWED_ORIGINS.includes(origin) || env.NODE_ENV !== 'production') {
          cb(null, true);
        } else {
          cb(null, true); // Permitir mismo origen servido por Express en Easypanel
        }
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Rate limit para endpoints públicos
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'blume-api-v2',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', apiLimiter, publicRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/webhooks', webhooksRouter);

  // Redirecciones de compatibilidad para URLs legacy (QRs e impresos anteriores)
  const legacyRedirects: Record<string, string> = {
    '/index.html': '/',
    '/donaciones.html': '/donaciones',
    '/memoriales.html': '/memoriales',
    '/registro-funerarias.html': '/registro-funerarias',
    '/FormularioFuneraria.html': '/alta-difunto',
  };

  Object.entries(legacyRedirects).forEach(([oldPath, newPath]) => {
    app.get(oldPath, (req, res) => {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(301, `${newPath}${qs}`);
    });
  });

  // Servir Frontend React/Vite compilado en producción
  const webDistPath = path.resolve(__dirname, '../../../../web/dist');
  if (fs.existsSync(webDistPath)) {
    app.use(express.static(webDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(webDistPath, 'index.html'));
    });
  }

  // Manejador centralizado de errores
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'Datos inválidos',
        details: err.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
      });
      return;
    }

    const status = Number(err?.statusCode || err?.status || 500);
    console.error('[API Error]', err);
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: err?.message || 'Error interno del servidor.',
    });
  });

  return app;
}
