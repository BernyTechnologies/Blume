# 🕊️ Blume Condolencias v2.0

Plataforma web y backend en **Arquitectura Hexagonal** (`React + Vite + Node.js + TypeScript`), respaldada por **Supabase autoalojado**, **Mercado Pago**, **Hostinger SMTP**, **OpenAI (`gpt-4.1-nano`)** y **Evolution API**, lista para desplegarse con un solo `Dockerfile` en **Easypanel**.

## Despliegue en Easypanel (Ubuntu VPS)

1. **Base de datos Supabase autoalojada:**
   - Ejecuta `supabase/migrations/001_initial_schema.sql` en el SQL Editor de tu Supabase Studio.
   - Crea el usuario administrador de tu clienta en **Authentication > Users > Add User** (correo y contraseña para entrar a `/admin`).

2. **Servicio App en Easypanel:**
   - Crea una nueva **App** conectada a `https://github.com/BernyTechnologies/Blume` (rama `main`, Build: **Dockerfile**).
   - Puerto interno: `3000`.
   - Dominio: `blumecondolencias.cloud` (con SSL automático).
   - Copia las variables de `.env.example` en **Environment** de Easypanel con tus valores reales de producción.

3. **Webhooks a apuntar al nuevo dominio:**
   - **Mercado Pago Developers:**
     - Webhook URL: `https://blumecondolencias.cloud/api/webhooks/mercadopago` (evento: `payment`)
     - OAuth Redirect URI: `https://blumecondolencias.cloud/donaciones`
   - **Evolution API (Instancia `BLUME`):**
     - Webhook URL: `https://blumecondolencias.cloud/api/webhooks/whatsapp` (o `?token=TU_TOKEN` si configuraste `WHATSAPP_WEBHOOK_TOKEN`)
     - Evento: `MESSAGES_UPSERT`

## Desarrollo Local

```bash
npm install
npm run dev:api   # http://localhost:3000
npm run dev:web   # http://localhost:5173 (proxy automático a /api)
```
