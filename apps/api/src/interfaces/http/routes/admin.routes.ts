import { Router } from 'express';
import multer from 'multer';
import {
  FUNERARIA_STATUSES,
  FunerariaStatus,
  updateSettingsSchema,
  upsertCoronaSchema,
} from '@blume/shared';
import { blumeUseCases, repositories } from '../../../container';
import { requireAdminAuth } from '../../../infrastructure/auth/SupabaseAuthMiddleware';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se permiten imágenes.'));
  },
});

export const adminRouter = Router();
adminRouter.use(requireAdminAuth);

// Dashboard KPIs
adminRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const metrics = await blumeUseCases.getDashboardMetrics();
    res.json(metrics);
  } catch (err) {
    next(err);
  }
});

// Funerarias
adminRouter.get('/funerarias', async (_req, res, next) => {
  try {
    res.json(await repositories.funerarias.findAll());
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/funerarias/:id/status', async (req, res, next) => {
  try {
    const status = String(req.body?.status || '').toUpperCase() as FunerariaStatus;
    if (!FUNERARIA_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Estatus inválido.' });
      return;
    }
    const updated = await blumeUseCases.changeFunerariaStatus(req.params.id, status);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Difuntos
adminRouter.get('/difuntos', async (_req, res, next) => {
  try {
    res.json(await repositories.difuntos.findAllAdmin());
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/difuntos/:id', async (req, res, next) => {
  try {
    const patch: { velorio_activo?: boolean; donaciones_abiertas?: boolean; mp_beneficiary_id?: string | null } = {};
    if (typeof req.body.velorio_activo === 'boolean') patch.velorio_activo = req.body.velorio_activo;
    if (typeof req.body.donaciones_abiertas === 'boolean') patch.donaciones_abiertas = req.body.donaciones_abiertas;
    if (req.body.mp_beneficiary_id !== undefined) patch.mp_beneficiary_id = req.body.mp_beneficiary_id;

    const updated = await repositories.difuntos.updateFlags(req.params.id, patch);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/difuntos/:id/liquidar-pendientes', async (req, res, next) => {
  try {
    const count = await repositories.donaciones.markBatchLiquidado(req.params.id);
    res.json({ updated_count: count });
  } catch (err) {
    next(err);
  }
});

// Coronas (CRUD + Subida de imagen)
adminRouter.get('/coronas', async (_req, res, next) => {
  try {
    res.json(await repositories.coronas.findAll());
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/coronas', upload.single('imagen'), async (req, res, next) => {
  try {
    const parsed = upsertCoronaSchema.parse(req.body);
    const created = await blumeUseCases.createCorona(parsed, req.file);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/coronas/:id', upload.single('imagen'), async (req, res, next) => {
  try {
    const parsed = upsertCoronaSchema.partial().parse(req.body);
    const updated = await blumeUseCases.updateCorona(String(req.params.id), parsed, req.file);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/coronas/:id', async (req, res, next) => {
  try {
    await blumeUseCases.deleteCorona(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// Donaciones
adminRouter.get('/donaciones', async (req, res, next) => {
  try {
    const difunto_id = req.query.difunto_id ? String(req.query.difunto_id) : undefined;
    const estado = req.query.estado ? String(req.query.estado) : undefined;
    res.json(await repositories.donaciones.findAllAdmin({ difunto_id, estado }));
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/donaciones/:id', async (req, res, next) => {
  try {
    const patch: { visible_memorial?: boolean; liquidado_familia?: boolean } = {};
    if (typeof req.body.visible_memorial === 'boolean') patch.visible_memorial = req.body.visible_memorial;
    if (typeof req.body.liquidado_familia === 'boolean') patch.liquidado_familia = req.body.liquidado_familia;
    const updated = await repositories.donaciones.updateModeration(req.params.id, patch);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Bot de WhatsApp
adminRouter.get('/bot/contacts', async (_req, res, next) => {
  try {
    res.json(await repositories.bot.findAllContacts());
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/bot/contacts/:id', async (req, res, next) => {
  try {
    const patch: { es_spam?: boolean; bot_pausado?: boolean } = {};
    if (typeof req.body.es_spam === 'boolean') patch.es_spam = req.body.es_spam;
    if (typeof req.body.bot_pausado === 'boolean') patch.bot_pausado = req.body.bot_pausado;
    res.json(await repositories.bot.updateContactFlags(req.params.id, patch));
  } catch (err) {
    next(err);
  }
});

// Configuración global
adminRouter.get('/settings', async (_req, res, next) => {
  try {
    res.json(await repositories.settings.get());
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/settings', async (req, res, next) => {
  try {
    const parsed = updateSettingsSchema.parse(req.body);
    res.json(await blumeUseCases.updateSettings(parsed));
  } catch (err) {
    next(err);
  }
});
