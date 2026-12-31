import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 3000),
  APP_URL: (process.env.APP_URL || 'https://blumecondolencias.cloud').replace(/\/$/, ''),
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || 'https://blumecondolencias.cloud,http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',

  MP_PUBLIC_KEY: process.env.MP_PUBLIC_KEY || '',
  MP_ACCESS_TOKEN: process.env.MP_ACCESS_TOKEN || '',
  MP_CLIENT_ID: process.env.MP_CLIENT_ID || '',
  MP_CLIENT_SECRET: process.env.MP_CLIENT_SECRET || '',
  MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET || '',

  SMTP_HOST: process.env.SMTP_HOST || 'smtp.hostinger.com',
  SMTP_PORT: Number(process.env.SMTP_PORT || 465),
  SMTP_SECURE: (process.env.SMTP_SECURE || 'true') === 'true',
  SMTP_USER: process.env.SMTP_USER || 'contacto@blumecondolencias.cloud',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM_NAME: process.env.SMTP_FROM_NAME || 'Blume Condolencias',
  ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL || 'contacto@blumecondolencias.cloud',

  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4.1-nano',

  EVOLUTION_API_URL: (process.env.EVOLUTION_API_URL || '').replace(/\/$/, ''),
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY || '',
  EVOLUTION_INSTANCE: process.env.EVOLUTION_INSTANCE || 'BLUME',
  WHATSAPP_WEBHOOK_TOKEN: process.env.WHATSAPP_WEBHOOK_TOKEN || '',
};
