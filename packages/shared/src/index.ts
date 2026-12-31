import { z } from 'zod';

// ============================================================================
// ENUMS & CONSTANTS
// ============================================================================
export const FUNERARIA_STATUSES = ['PENDIENTE', 'VALIDADA', 'RECHAZADA', 'INACTIVA'] as const;
export type FunerariaStatus = (typeof FUNERARIA_STATUSES)[number];

export const DONACION_ESTADOS = ['PENDIENTE', 'PAGADO', 'FALLIDO', 'REEMBOLSADO'] as const;
export type DonacionEstado = (typeof DONACION_ESTADOS)[number];

// ============================================================================
// VALIDATION SCHEMAS (ZOD)
// ============================================================================
export const registerFunerariaSchema = z.object({
  nombre: z.string().trim().min(2, 'Nombre de funeraria requerido').max(150),
  correo: z.string().trim().email('Correo electrónico inválido'),
  telefono: z.string().trim().regex(/^[0-9]{10}$/, 'El teléfono debe tener 10 dígitos'),
  direccion: z.string().trim().min(3, 'Dirección requerida').max(250),
  ciudad: z.string().trim().min(2, 'Ciudad requerida').max(100),
  estado: z.string().trim().min(2, 'Estado requerido').max(100),
  banco: z.string().trim().min(2, 'Banco requerido').max(100),
  titular_cuenta: z.string().trim().min(3, 'Titular de la cuenta requerido').max(150),
  clabe: z.string().trim().regex(/^[0-9]{18}$/, 'La CLABE debe tener exactamente 18 dígitos'),
});
export type RegisterFunerariaInput = z.infer<typeof registerFunerariaSchema>;

export const registerDifuntoSchema = z.object({
  codigo_funeraria: z.string().trim().min(3, 'ID de funeraria requerido'),
  nombre_completo: z.string().trim().min(3, 'Nombre del difunto requerido').max(150),
  familia: z.string().trim().min(2, 'Nombre de la familia requerido').max(150),
  fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de nacimiento inválida'),
  fecha_deceso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de deceso inválida'),
  beneficiario_nombre: z.string().trim().min(3, 'Beneficiario requerido').max(150),
  banco_familia: z.string().trim().min(2, 'Banco requerido').max(100),
  clabe_familia: z.string().trim().regex(/^[0-9]{18}$/, 'La CLABE debe tener exactamente 18 dígitos'),
});
export type RegisterDifuntoInput = z.infer<typeof registerDifuntoSchema>;

export const createDonationPreferenceSchema = z.object({
  difunto_id: z.string().uuid('Difunto inválido'),
  monto_base: z.number().min(100, 'El monto mínimo es $100 MXN').max(100000),
  nombre_donante: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  email_donante: z.string().trim().email('Correo inválido').optional().or(z.literal('')),
  mensaje: z.string().trim().min(3, 'Escribe un mensaje de condolencia').max(300),
});
export type CreateDonationPreferenceInput = z.infer<typeof createDonationPreferenceSchema>;

export const upsertCoronaSchema = z.object({
  nombre: z.string().trim().min(2).max(100),
  descripcion: z.string().trim().max(250).default(''),
  precio_min: z.coerce.number().positive(),
  precio_max: z.coerce.number().positive(),
  imagen_url: z.string().trim().url().optional(),
  orden: z.coerce.number().int().min(0).default(0),
  activa: z.coerce.boolean().default(true),
});
export type UpsertCoronaInput = z.infer<typeof upsertCoronaSchema>;

export const updateSettingsSchema = z.object({
  whatsapp_numero: z.string().trim().regex(/^[0-9]{10,13}$/, 'Número de WhatsApp inválido'),
  comision_porcentaje: z.coerce.number().min(0).max(50),
  iva_porcentaje: z.coerce.number().min(0).max(50),
  bot_activo: z.coerce.boolean(),
  bot_system_prompt: z.string().trim().min(20),
});
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

// ============================================================================
// PUBLIC & ADMIN DTOs
// ============================================================================
export interface PublicSettingsDTO {
  whatsapp_numero: string;
  comision_porcentaje: number;
  iva_porcentaje: number;
}

export interface PlatformSettingsDTO extends PublicSettingsDTO {
  bot_activo: boolean;
  bot_system_prompt: string;
  updated_at: string;
}

export interface CoronaDTO {
  id: string;
  nombre: string;
  descripcion: string;
  precio_min: number;
  precio_max: number;
  imagen_url: string;
  orden: number;
  activa: boolean;
}

export interface PublicDifuntoDTO {
  id: string;
  codigo_difunto: string;
  nombre_completo: string;
  familia: string;
  fecha_nacimiento: string;
  fecha_deceso: string;
  foto_url: string | null;
  funeraria_nombre: string;
  funeraria_logo_url: string | null;
  velorio_activo: boolean;
  donaciones_abiertas: boolean;
  donaciones_count?: number;
}

export interface PublicDonacionMemorialDTO {
  id: string;
  nombre_donante: string;
  corona_nombre: string;
  corona_imagen_url: string;
  mensaje: string;
  fecha_pago: string | null;
}

export interface FunerariaAdminDTO {
  id: string;
  codigo_funeraria: string;
  nombre: string;
  correo: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  estado: string;
  logo_url: string | null;
  banco: string;
  titular_cuenta: string;
  clabe: string;
  mp_collector_id: string | null;
  status: FunerariaStatus;
  aprobada_at: string | null;
  created_at: string;
}

export interface DifuntoAdminDTO extends PublicDifuntoDTO {
  funeraria_id: string;
  beneficiario_nombre: string;
  banco_familia: string;
  clabe_familia: string;
  mp_beneficiary_id: string | null;
  total_recaudado: number;
  total_pendiente_liquidar: number;
  created_at: string;
}

export interface DonacionAdminDTO {
  id: string;
  donacion_ref: string;
  difunto_id: string;
  difunto_nombre: string;
  difunto_familia: string;
  funeraria_nombre: string;
  corona_nombre: string;
  corona_imagen_url: string;
  nombre_donante: string;
  email_donante: string | null;
  mensaje: string;
  monto_base: number;
  comision: number;
  iva: number;
  monto_total: number;
  mp_payment_id: string | null;
  estado: DonacionEstado;
  fecha_pago: string | null;
  liquidado_familia: boolean;
  fecha_liquidacion: string | null;
  visible_memorial: boolean;
  created_at: string;
}

export interface BotContactDTO {
  id: string;
  remote_jid: string;
  telefono: string;
  nombre: string | null;
  es_spam: boolean;
  bot_pausado: boolean;
  ultimo_mensaje: string | null;
  ultimo_mensaje_at: string;
}

export interface DashboardMetricsDTO {
  total_recaudado_base: number;
  total_comisiones: number;
  donaciones_pagadas: number;
  velorios_activos: number;
  funerarias_validadas: number;
  funerarias_pendientes: number;
  monto_pendiente_liquidar: number;
}
