import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Flower2, Tv, Building2, MessageCircle, Menu, X } from 'lucide-react';
import { apiGet } from '../../lib/api';

export function HomePage() {
  const [whatsapp, setWhatsapp] = useState('8714082090');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    apiGet<{ settings: { whatsapp_numero: string } }>('/api/public/bootstrap')
      .then((res) => {
        if (res?.settings?.whatsapp_numero) setWhatsapp(res.settings.whatsapp_numero);
      })
      .catch(() => {});
  }, []);

  const waClean = whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/52${waClean}?text=${encodeURIComponent('Quiero enviar una corona digital.')}`;

  return (
    <div className="min-h-screen bg-blume-claro text-blume-oscuro">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-blume-claro/90 backdrop-blur-md shadow-sm">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="Blume" className="h-16 w-auto" />
          </Link>

          <div className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            <Link to="/donaciones" className="hover:text-blume-acento transition-colors">
              Enviar Corona
            </Link>
            <Link to="/memoriales" className="hover:text-blume-acento transition-colors">
              Memoriales en Vivo
            </Link>
            <Link to="/alta-difunto" className="hover:text-blume-acento transition-colors">
              Alta de Difunto
            </Link>
            <Link
              to="/registro-funerarias"
              className="rounded-lg px-4 py-2 ring-1 ring-blume-oscuro/40 hover:ring-blume-oscuro transition-all"
            >
              Soy Funeraria
            </Link>
            <Link
              to="/donaciones"
              className="rounded-lg bg-blume-acento px-5 py-2.5 text-white shadow-sm hover:bg-blume-acento-hover transition-colors"
            >
              Donar Ahora
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden rounded-lg p-2 text-blume-oscuro"
            aria-label="Abrir menú"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </nav>

        {menuOpen && (
          <div className="lg:hidden border-t border-blume-oscuro/10 bg-white px-4 py-4 space-y-3 shadow-lg">
            <Link to="/donaciones" onClick={() => setMenuOpen(false)} className="block py-2 font-semibold">
              Enviar Corona Digital
            </Link>
            <Link to="/memoriales" onClick={() => setMenuOpen(false)} className="block py-2 font-semibold">
              Memoriales en Vivo
            </Link>
            <Link to="/alta-difunto" onClick={() => setMenuOpen(false)} className="block py-2 font-semibold">
              Alta de Difunto (Funerarias)
            </Link>
            <Link to="/registro-funerarias" onClick={() => setMenuOpen(false)} className="block py-2 font-semibold">
              Registrar mi Funeraria
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-14 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-blume-oro/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blume-oscuro">
              Coronas Digitales y Apoyo Solidario
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl leading-tight">
              Acompañamos el duelo transformando flores en apoyo real.
            </h1>
            <p className="mt-5 text-lg text-blume-oscuro/80 leading-relaxed">
              Envía una corona digital con un mensaje de cariño que se proyecta en vivo en la sala velatoria,
              mientras tu donación llega directamente a la familia que más lo necesita.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/donaciones"
                className="rounded-xl bg-blume-acento px-7 py-3.5 text-base font-semibold text-white shadow-md hover:bg-blume-acento-hover transition-colors"
              >
                Enviar Corona Digital
              </Link>
              <Link
                to="/memoriales"
                className="rounded-xl bg-white px-6 py-3.5 text-base font-semibold text-blume-oscuro shadow-sm ring-1 ring-blume-oscuro/20 hover:ring-blume-oscuro transition-all"
              >
                Ver Memoriales en Vivo
              </Link>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blume-oscuro/75 hover:text-blume-oscuro"
            >
              <MessageCircle className="h-4 w-4 text-green-700" />
              <span>Gestión y atención vía WhatsApp ({whatsapp})</span>
            </a>
          </div>

          <div className="flex justify-center">
            <div className="w-full max-w-md rounded-3xl bg-blume-oscuro/5 p-6 shadow-inner">
              <img
                src="/corona-tv.jpg"
                alt="Visualización de corona digital Blume en pantalla"
                className="w-full rounded-2xl shadow-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold">¿Cómo funciona Blume?</h2>
            <p className="mt-3 text-blume-oscuro/75">
              Un gesto moderno, ecológico y profundamente humano en tres simples pasos.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="rounded-2xl bg-blume-claro/60 p-7 border border-blume-oscuro/10">
              <Flower2 className="h-9 w-9 text-blume-acento" />
              <h3 className="mt-4 text-xl font-bold">1. Elige a la familia</h3>
              <p className="mt-2 text-sm text-blume-oscuro/80">
                Selecciona al ser querido desde el catálogo digital o escaneando el código QR en la sala velatoria.
              </p>
            </div>
            <div className="rounded-2xl bg-blume-claro/60 p-7 border border-blume-oscuro/10">
              <Heart className="h-9 w-9 text-blume-acento" />
              <h3 className="mt-4 text-xl font-bold">2. Selecciona tu corona</h3>
              <p className="mt-2 text-sm text-blume-oscuro/80">
                Define el monto de apoyo, escribe tus condolencias y realiza tu pago seguro con Mercado Pago.
              </p>
            </div>
            <div className="rounded-2xl bg-blume-claro/60 p-7 border border-blume-oscuro/10">
              <Tv className="h-9 w-9 text-blume-acento" />
              <h3 className="mt-4 text-xl font-bold">3. Homenaje en vivo</h3>
              <p className="mt-2 text-sm text-blume-oscuro/80">
                Tu corona y dedicatoria aparecen en la pantalla memorial en tiempo real y el apoyo llega a la familia.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Funerarias CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 lg:px-8">
        <div className="rounded-3xl bg-blume-oscuro p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blume-oro">
              <Building2 className="h-4 w-4" />
              Red de Funerarias Aliadas
            </div>
            <h2 className="mt-4 text-3xl font-bold">¿Tienes una funeraria?</h2>
            <p className="mt-3 text-white/80">
              Integra Coronas Digitales Blume en tus salas velatorias sin costo de instalación y ofrece un servicio
              innovador y empático a las familias.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/registro-funerarias"
              className="rounded-xl bg-blume-acento px-6 py-3.5 font-semibold text-white hover:bg-blume-acento-hover transition-colors"
            >
              Registrar mi Funeraria
            </Link>
            <Link
              to="/alta-difunto"
              className="rounded-xl bg-white/10 px-6 py-3.5 font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Dar de Alta Difunto
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-blume-purpura text-blume-claro py-10">
        <div className="mx-auto max-w-6xl px-4 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <p className="font-bold text-lg">🕊️ Blume Condolencias</p>
            <p className="text-xs text-blume-claro/70 mt-1">
              © {new Date().getFullYear()} Blume Condolencias. Todos los derechos reservados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm text-blume-claro/80">
            <Link to="/donaciones" className="hover:text-white">
              Donaciones
            </Link>
            <Link to="/memoriales" className="hover:text-white">
              Memoriales
            </Link>
            <Link to="/registro-funerarias" className="hover:text-white">
              Funerarias
            </Link>
            <Link to="/admin" className="hover:text-white underline underline-offset-4">
              Portal Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
