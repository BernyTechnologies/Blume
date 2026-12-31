import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, RefreshCw, Tv, Loader2 } from 'lucide-react';
import type { PublicDifuntoDTO, PublicDonacionMemorialDTO } from '@blume/shared';
import { apiGet } from '../../lib/api';

export function MemorialesPage() {
  const { difuntoId } = useParams();
  const navigate = useNavigate();

  const [memoriales, setMemoriales] = useState<PublicDifuntoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modo Presentación
  const [activeDifunto, setActiveDifunto] = useState<PublicDifuntoDTO | null>(null);
  const [donaciones, setDonaciones] = useState<PublicDonacionMemorialDTO[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<PublicDifuntoDTO[]>('/api/public/memoriales');
      setMemoriales(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await apiGet<{ difunto: PublicDifuntoDTO; donaciones: PublicDonacionMemorialDTO[] }>(
        `/api/public/memoriales/${id}`
      );
      setActiveDifunto(res.difunto);
      setDonaciones(res.donaciones);
    } catch {
      setActiveDifunto(null);
    }
  }, []);

  useEffect(() => {
    if (difuntoId) {
      loadDetail(difuntoId);
      // Auto-actualización cada 30s para mostrar nuevas coronas en pantalla en vivo
      const poll = setInterval(() => loadDetail(difuntoId), 30000);
      return () => clearInterval(poll);
    } else {
      setActiveDifunto(null);
      loadList();
    }
  }, [difuntoId, loadDetail, loadList]);

  // Total slides: 1 portada del difunto + N donaciones
  const totalSlides = 1 + donaciones.length;

  useEffect(() => {
    if (!activeDifunto || totalSlides <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % totalSlides);
    }, 9000);
    return () => clearInterval(timer);
  }, [activeDifunto, totalSlides]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // MODO PRESENTACIÓN TV
  if (difuntoId && activeDifunto) {
    const currentDonation = slideIdx > 0 ? donaciones[slideIdx - 1] : null;

    return (
      <div className="min-h-screen bg-[#152e23] text-white flex flex-col justify-between p-6 sm:p-10 relative overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Blume" className="h-12 w-auto brightness-0 invert" />
            {activeDifunto.funeraria_logo_url && (
              <img
                src={activeDifunto.funeraria_logo_url}
                alt={activeDifunto.funeraria_nombre}
                className="h-12 w-auto rounded bg-white/90 px-2 py-1"
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadDetail(difuntoId)}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-2"
              title="Actualizar coronas"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-2"
              title="Pantalla completa"
            >
              <Maximize2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSlideIdx(0);
                navigate('/memoriales');
              }}
              className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Slide Content */}
        <div className="my-auto py-8 flex flex-col items-center justify-center text-center max-w-4xl mx-auto z-10">
          {slideIdx === 0 || !currentDonation ? (
            <div className="space-y-5">
              <p className="text-blume-oro uppercase tracking-[0.25em] text-sm font-semibold">En Memoria de</p>
              {activeDifunto.foto_url && (
                <img
                  src={activeDifunto.foto_url}
                  alt={activeDifunto.nombre_completo}
                  className="mx-auto h-64 w-64 sm:h-80 sm:w-80 object-cover rounded-full border-4 border-blume-oro shadow-2xl"
                />
              )}
              <h1 className="font-serif text-4xl sm:text-6xl font-bold text-blume-claro">
                {activeDifunto.nombre_completo}
              </h1>
              <p className="text-xl text-blume-oro">
                {activeDifunto.fecha_nacimiento} — {activeDifunto.fecha_deceso}
              </p>
              <p className="text-white/75 text-base">
                Familia {activeDifunto.familia} · {activeDifunto.funeraria_nombre}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 bg-white/5 backdrop-blur-md rounded-3xl p-8 sm:p-12 border border-blume-oro/30 shadow-2xl w-full">
              <div className="flex flex-col items-center">
                <img
                  src={currentDonation.corona_imagen_url}
                  alt={currentDonation.corona_nombre}
                  className="h-56 sm:h-72 w-auto object-contain drop-shadow-2xl"
                />
                <span className="mt-3 text-xs uppercase tracking-widest text-blume-oro font-semibold">
                  {currentDonation.corona_nombre}
                </span>
              </div>
              <div className="text-left space-y-4">
                <p className="text-xs uppercase tracking-widest text-white/60">
                  En honor a {activeDifunto.nombre_completo}
                </p>
                <blockquote className="font-serif text-2xl sm:text-3xl italic text-blume-claro leading-relaxed">
                  “{currentDonation.mensaje}”
                </blockquote>
                <p className="text-lg font-bold text-blume-oro pt-2">— {currentDonation.nombre_donante}</p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom controls */}
        <div className="flex items-center justify-between text-xs text-white/70 z-10">
          <span>
            Diapositiva {slideIdx + 1} de {totalSlides} ({donaciones.length} coronas recibidas)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev - 1 + totalSlides) % totalSlides)}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-2"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % totalSlides)}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-2"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // GALERÍA DE MEMORIALES ACTIVOS
  const filtered = memoriales.filter((m) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      m.nombre_completo.toLowerCase().includes(q) ||
      m.familia.toLowerCase().includes(q) ||
      m.funeraria_nombre.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-blume-claro py-10 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-blume-oscuro/70 hover:text-blume-oscuro">
              <ArrowLeft className="h-4 w-4" /> Volver a Inicio
            </Link>
            <h1 className="text-3xl font-bold mt-2">🕊️ Memoriales en Vivo</h1>
            <p className="text-sm text-blume-oscuro/75">Selecciona un homenaje para iniciar la proyección en pantalla.</p>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar difunto o funeraria..."
            className="rounded-xl border border-blume-oscuro/20 bg-white px-4 py-2.5 text-sm w-full sm:w-72"
          />
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-blume-oscuro" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="font-bold text-lg">No hay velorios activos en este momento</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((m) => (
              <div key={m.id} className="rounded-2xl bg-white p-6 shadow-md border border-blume-oscuro/10 flex flex-col justify-between">
                <div className="text-center">
                  <img
                    src={m.foto_url || 'https://placehold.co/400x300/f2ede0/1f4d38?text=En+Memoria'}
                    alt={m.nombre_completo}
                    className="h-48 w-48 object-cover rounded-full mx-auto border-4 border-blume-claro shadow"
                  />
                  <h2 className="mt-4 text-xl font-bold">{m.nombre_completo}</h2>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blume-purpura mt-1">
                    Familia {m.familia}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {m.fecha_nacimiento} — {m.fecha_deceso}
                  </p>
                  <p className="text-sm font-semibold text-blume-oscuro mt-2">{m.funeraria_nombre}</p>
                  <p className="text-xs text-gray-500 mt-1">{m.donaciones_count || 0} corona(s) recibida(s)</p>
                </div>
                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSlideIdx(0);
                      navigate(`/memoriales/${m.id}`);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blume-oscuro py-2.5 text-sm font-semibold text-white hover:bg-blume-purpura transition-colors"
                  >
                    <Tv className="h-4 w-4" /> Ver Presentación en Vivo
                  </button>
                  {m.donaciones_abiertas && (
                    <Link
                      to={`/donaciones?difunto=${m.id}`}
                      className="w-full text-center rounded-xl bg-blume-acento/10 py-2 text-xs font-bold text-blume-acento hover:bg-blume-acento hover:text-white transition-colors"
                    >
                      Enviar Corona a esta Familia
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
