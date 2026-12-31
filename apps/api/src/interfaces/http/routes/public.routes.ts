import { Router } from 'express';
import multer from 'multer';
import {
  createDonationPreferenceSchema,
  registerDifuntoSchema,
  registerFunerariaSchema,
} from '@blume/shared';
import { blumeUseCases } from '../../../container';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se permiten archivos de imagen (PNG, JPG, WEBP).'));
  },
});

export const publicRouter = Router();

// Bootstrap público (settings + catálogo de coronas + MP public key)
publicRouter.get('/bootstrap', async (_req, res, next) => {
  try {
    const data = await blumeUseCases.getPublicBootstrap();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Lista de difuntos disponibles para donar
publicRouter.get('/difuntos/donaciones', async (_req, res, next) => {
  try {
    const data = await blumeUseCases.listPublicDonacionesDifuntos();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Lista de memoriales con velorio activo
publicRouter.get('/memoriales', async (_req, res, next) => {
  try {
    const data = await blumeUseCases.listPublicMemoriales();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Detalle de un memorial + coronas pagadas
publicRouter.get('/memoriales/:difuntoId', async (req, res, next) => {
  try {
    const data = await blumeUseCases.getPublicMemorialDetail(req.params.difuntoId);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Registro público de nueva funeraria (multipart con logo)
publicRouter.post('/funerarias/registro', upload.single('logo'), async (req, res, next) => {
  try {
    const parsed = registerFunerariaSchema.parse(req.body);
    const created = await blumeUseCases.registerFuneraria(parsed, req.file);
    res.status(201).json({
      result: 'success',
      id: created.id,
      codigo_funeraria: created.codigo_funeraria,
    });
  } catch (err) {
    next(err);
  }
});

// Alta pública de difunto (validado por codigo_funeraria)
publicRouter.post('/difuntos/alta', upload.single('foto'), async (req, res, next) => {
  try {
    const parsed = registerDifuntoSchema.parse(req.body);
    const created = await blumeUseCases.registerDifunto(parsed, req.file);
    res.status(201).json({
      result: 'success',
      id: created.id,
      codigo_difunto: created.codigo_difunto,
    });
  } catch (err) {
    next(err);
  }
});

// Crear preferencia de pago en Mercado Pago
publicRouter.post('/donaciones/preferencia', async (req, res, next) => {
  try {
    const parsed = createDonationPreferenceSchema.parse({
      ...req.body,
      monto_base: Number(req.body?.monto_base),
    });
    const origin = req.headers.origin || undefined;
    const pref = await blumeUseCases.createDonationPreference(parsed, origin);
    res.json(pref);
  } catch (err) {
    next(err);
  }
});

// Intercambio de código OAuth de Mercado Pago
publicRouter.post('/mercadopago/oauth', async (req, res, next) => {
  try {
    const code = String(req.body?.code || '').trim();
    if (!code) {
      res.status(400).json({ error: 'Código OAuth requerido.' });
      return;
    }
    const result = await blumeUseCases.exchangeMercadoPagoOAuth(code);
    res.json({ user_id: result.user_id });
  } catch (err) {
    next(err);
  }
});
