-- ============================================================================
-- BLUME v2.0 — Esquema Inicial para Supabase Self-Hosted (PostgreSQL)
-- Ejecutar en SQL Editor de Supabase Studio o vía CLI de migraciones
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. FUNERARIAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.funerarias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_funeraria TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL,
  telefono TEXT NOT NULL,
  direccion TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  estado TEXT NOT NULL,
  logo_url TEXT,
  banco TEXT NOT NULL,
  titular_cuenta TEXT NOT NULL,
  clabe TEXT NOT NULL CHECK (char_length(clabe) = 18),
  mp_collector_id TEXT,
  status TEXT NOT NULL DEFAULT 'PENDIENTE'
    CHECK (status IN ('PENDIENTE', 'VALIDADA', 'RECHAZADA', 'INACTIVA')),
  aprobada_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_funerarias_status ON public.funerarias(status);
CREATE INDEX IF NOT EXISTS idx_funerarias_codigo ON public.funerarias(codigo_funeraria);

-- ----------------------------------------------------------------------------
-- 2. DIFUNTOS (Servicios Fúnebres)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.difuntos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_difunto TEXT NOT NULL UNIQUE,
  funeraria_id UUID NOT NULL REFERENCES public.funerarias(id) ON DELETE RESTRICT,
  nombre_completo TEXT NOT NULL,
  familia TEXT NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  fecha_deceso DATE NOT NULL,
  foto_url TEXT,
  beneficiario_nombre TEXT NOT NULL,
  banco_familia TEXT NOT NULL,
  clabe_familia TEXT NOT NULL CHECK (char_length(clabe_familia) = 18),
  mp_beneficiary_id TEXT,
  velorio_activo BOOLEAN NOT NULL DEFAULT true,
  donaciones_abiertas BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_difuntos_funeraria ON public.difuntos(funeraria_id);
CREATE INDEX IF NOT EXISTS idx_difuntos_activos ON public.difuntos(velorio_activo, donaciones_abiertas);

-- ----------------------------------------------------------------------------
-- 3. CATÁLOGO DE CORONAS DIGITALES (100% administrable desde Panel Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coronas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  precio_min NUMERIC(10, 2) NOT NULL CHECK (precio_min > 0),
  precio_max NUMERIC(10, 2) NOT NULL CHECK (precio_max >= precio_min),
  imagen_url TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  activa BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coronas_orden ON public.coronas(orden, precio_min);

-- ----------------------------------------------------------------------------
-- 4. DONACIONES Y PAGOS (Mercado Pago + Control de Dispersión a Familias)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donacion_ref TEXT NOT NULL UNIQUE,
  difunto_id UUID NOT NULL REFERENCES public.difuntos(id) ON DELETE RESTRICT,
  corona_id UUID REFERENCES public.coronas(id) ON DELETE SET NULL,
  corona_nombre TEXT NOT NULL,
  corona_imagen_url TEXT NOT NULL,
  nombre_donante TEXT NOT NULL,
  email_donante TEXT,
  mensaje TEXT NOT NULL,
  monto_base NUMERIC(10, 2) NOT NULL CHECK (monto_base > 0),
  comision NUMERIC(10, 2) NOT NULL DEFAULT 0,
  iva NUMERIC(10, 2) NOT NULL DEFAULT 0,
  monto_total NUMERIC(10, 2) NOT NULL CHECK (monto_total > 0),
  mp_preference_id TEXT,
  mp_payment_id TEXT UNIQUE,
  estado TEXT NOT NULL DEFAULT 'PENDIENTE'
    CHECK (estado IN ('PENDIENTE', 'PAGADO', 'FALLIDO', 'REEMBOLSADO')),
  fecha_pago TIMESTAMPTZ,
  liquidado_familia BOOLEAN NOT NULL DEFAULT false,
  fecha_liquidacion TIMESTAMPTZ,
  visible_memorial BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donaciones_difunto_estado ON public.donaciones(difunto_id, estado);
CREATE INDEX IF NOT EXISTS idx_donaciones_ref ON public.donaciones(donacion_ref);
CREATE INDEX IF NOT EXISTS idx_donaciones_created ON public.donaciones(created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. BOT DE WHATSAPP (Contactos, Anti-Spam y Memoria Persistente)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bot_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  remote_jid TEXT NOT NULL UNIQUE,
  telefono TEXT NOT NULL,
  nombre TEXT,
  es_spam BOOLEAN NOT NULL DEFAULT false,
  bot_pausado BOOLEAN NOT NULL DEFAULT false,
  ultimo_mensaje TEXT,
  ultimo_mensaje_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bot_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.bot_contacts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bot_messages_contact ON public.bot_messages(contact_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. CONFIGURACIÓN GLOBAL DE LA PLATAFORMA (Singleton id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_numero TEXT NOT NULL DEFAULT '8714082090',
  comision_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
  iva_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 16.00,
  bot_activo BOOLEAN NOT NULL DEFAULT true,
  bot_system_prompt TEXT NOT NULL DEFAULT 'Eres el asistente oficial de Blume 🕊️, un servicio digital diseñado para acompañar a las familias y funerarias en la gestión de homenajes, donaciones y coronas digitales. Mantén siempre un tono empático, respetuoso y profesional. Entrega los enlaces directos de blumecondolencias.cloud cuando corresponda: Donar (/donaciones), Registrar funeraria (/registro-funerarias), Dar de alta difunto (/alta-difunto), Ver memoriales (/memoriales).',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. TRIGGER DE updated_at AUTOMÁTICO
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['funerarias', 'difuntos', 'coronas', 'donaciones', 'bot_contacts', 'platform_settings']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS)
-- El backend usa SUPABASE_SERVICE_ROLE_KEY (bypassa RLS) y controla acceso fino.
-- Bloqueamos acceso directo anónimo a datos sensibles (CLABEs, correos, teléfonos).
-- ----------------------------------------------------------------------------
ALTER TABLE public.funerarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.difuntos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coronas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Solo usuarios autenticados (Admin) pueden leer desde Supabase client si se requiere Realtime
DROP POLICY IF EXISTS "admin_all_funerarias" ON public.funerarias;
CREATE POLICY "admin_all_funerarias" ON public.funerarias FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_difuntos" ON public.difuntos;
CREATE POLICY "admin_all_difuntos" ON public.difuntos FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_coronas" ON public.coronas;
CREATE POLICY "public_read_coronas" ON public.coronas FOR SELECT TO anon, authenticated USING (activa = true);
DROP POLICY IF EXISTS "admin_all_coronas" ON public.coronas;
CREATE POLICY "admin_all_coronas" ON public.coronas FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_donaciones" ON public.donaciones;
CREATE POLICY "admin_all_donaciones" ON public.donaciones FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_bot_contacts" ON public.bot_contacts;
CREATE POLICY "admin_all_bot_contacts" ON public.bot_contacts FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_bot_messages" ON public.bot_messages;
CREATE POLICY "admin_all_bot_messages" ON public.bot_messages FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_settings" ON public.platform_settings;
CREATE POLICY "admin_all_settings" ON public.platform_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 9. STORAGE BUCKETS (Fotos de coronas, logos de funerarias y fotos de difuntos)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('coronas', 'coronas', true),
  ('funerarias-logos', 'funerarias-logos', true),
  ('difuntos-fotos', 'difuntos-fotos', true)
ON CONFLICT (id) DO NOTHING;

-- Lectura pública de imágenes en los 3 buckets
DROP POLICY IF EXISTS "public_read_blume_buckets" ON storage.objects;
CREATE POLICY "public_read_blume_buckets"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id IN ('coronas', 'funerarias-logos', 'difuntos-fotos'));

-- ----------------------------------------------------------------------------
-- 10. SEED INICIAL: 6 CORONAS DIGITALES DE BLUME
-- (Pamela podrá cambiar fotos y precios en cualquier momento desde /admin/coronas)
-- ----------------------------------------------------------------------------
INSERT INTO public.coronas (nombre, descripcion, precio_min, precio_max, imagen_url, orden, activa)
SELECT * FROM (VALUES
  ('Recuerdo Eterno', 'Corona de paz', 100.00, 499.00, '/coronas/Recuerdo_Eterno-removebg-preview.png', 1, true),
  ('Luz Celestial', 'Corona de esperanza', 500.00, 799.00, '/coronas/Luz_Celestial-removebg-preview.png', 2, true),
  ('Serenidad Eterna', 'Corona de serenidad', 800.00, 999.00, '/coronas/Serenidad_Eterna-removebg-preview.png', 3, true),
  ('Homenaje Celestial', 'Corona de homenaje', 1000.00, 1499.00, '/coronas/Homenaje_Celestial-removebg-preview.png', 4, true),
  ('Despedida Celestial', 'Corona de despedida', 1500.00, 2499.00, '/coronas/Despedida_Celestial-removebg-preview.png', 5, true),
  ('Paz Celestial', 'Corona de tributo', 2500.00, 99999.00, '/coronas/Paz_Celestial-removebg-preview.png', 6, true)
) AS v(nombre, descripcion, precio_min, precio_max, imagen_url, orden, activa)
WHERE NOT EXISTS (SELECT 1 FROM public.coronas LIMIT 1);
