import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2, Search } from 'lucide-react';
import type { CoronaDTO, PublicDifuntoDTO, PublicSettingsDTO } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

declare global {
  interface Window {
    MercadoPago?: any;
  }
}

export function DonacionesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [difuntos, setDifuntos] = useState<PublicDifuntoDTO[]>([]);
  const [coronas, setCoronas] = useState<CoronaDTO[]>([]);
  const [settings, setSettings] = useState<PublicSettingsDTO>({
    whatsapp_numero: '8714082090',
    comision_porcentaje: 10,
    iva_porcentaje: 16,
  });
  const [mpPublicKey, setMpPublicKey] = useState<string>(import.meta.env.VITE_MP_PUBLIC_KEY || '');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifunto, setSelectedDifunto] = useState<PublicDifuntoDTO | null>(null);
  const [montoBase, setMontoBase] = useState<number>(500);
  const [nombreDonante, setNombreDonante] = useState('');
  const [emailDonante, setEmailDonante] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [preparingPay, setPreparingPay] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const walletContainerRef = useRef<HTMLDivElement>(null);

  const [banner, setBanner] = useState<{ type: 'success' | 'error' | 'info'; title: string; body: string } | null>(null);

  useEffect(() => {
    const loadAll = async () => {
      try {
        setLoading(true);
        const [boot, difs] = await Promise.all([
          apiGet<{ settings: PublicSettingsDTO; coronas: CoronaDTO[]; mp_public_key: string }>('/api/public/bootstrap'),
          apiGet<PublicDifuntoDTO[]>('/api/public/difuntos/donaciones'),
        ]);
        setSettings(boot.settings);
        setCoronas(boot.coronas);
        if (boot.mp_public_key) setMpPublicKey(boot.mp_public_key);
        setDifuntos(difs);

        // Preselección si viene por QR (?difunto=UUID)
        const preId = searchParams.get('difunto');
        if (preId) {
          const found = difs.find((d) => d.id === preId && d.donaciones_abiertas);
          if (found) setSelectedDifunto(found);
        }
      } catch (err: any) {
        setError(err.message || 'No se pudieron cargar los datos.');
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, []);

  // Procesar retorno de Mercado Pago (?status=...) o OAuth (?code=...)
  useEffect(() => {
    const code = searchParams.get('code');
    const status = searchParams.get('status');
    const paymentId = searchParams.get('payment_id');

    if (code) {
      setBanner({ type: 'info', title: 'Vinculando cuenta...', body: 'Obteniendo tu ID de Mercado Pago...' });
      apiJson<{ user_id: string }>('/api/public/mercadopago/oauth', 'POST', { code })
        .then((res) => {
          setBanner({
            type: 'success',
            title: '¡Cuenta de Mercado Pago vinculada!',
            body: `Tu User ID es: ${res.user_id}. Compártelo con el administrador de Blume.`,
          });
          setSearchParams({});
        })
        .catch((err: any) => {
          setBanner({ type: 'error', title: 'Error de vinculación OAuth', body: err.message });
        });
      return;
    }

    if (status === 'success') {
      setBanner({
        type: 'success',
        title: '¡Donación completada!',
        body: `Gracias por tu apoyo. Tu corona y mensaje aparecerán en el memorial en vivo.${paymentId ? ` (Pago #${paymentId})` : ''}`,
      });
    } else if (status === 'failure') {
      setBanner({
        type: 'error',
        title: 'El pago no se completó',
        body: 'Hubo un problema al procesar el pago. Puedes intentarlo nuevamente.',
      });
    } else if (status === 'pending') {
      setBanner({
        type: 'info',
        title: 'Pago pendiente de confirmación',
        body: 'Tu pago está en proceso. En cuanto Mercado Pago lo apruebe aparecerá en el memorial.',
      });
    }
  }, [searchParams, setSearchParams]);

  const selectedCorona = useMemo(() => {
    if (coronas.length === 0) return null;
    const match = coronas.find((c) => montoBase >= c.precio_min && montoBase <= c.precio_max);
    if (match) return match;
    if (montoBase > coronas[coronas.length - 1].precio_max) return coronas[coronas.length - 1];
    return coronas[0];
  }, [coronas, montoBase]);

  const totals = useMemo(() => {
    const base = Number(montoBase || 0);
    const comision = Number(((base * settings.comision_porcentaje) / 100).toFixed(2));
    const iva = Number(((comision * settings.iva_porcentaje) / 100).toFixed(2));
    const total = Number((base + comision + iva).toFixed(2));
    return { base, comision, iva, total };
  }, [montoBase, settings]);

  const filteredDifuntos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return difuntos;
    return difuntos.filter(
      (d) =>
        d.nombre_completo.toLowerCase().includes(q) ||
        d.familia.toLowerCase().includes(q) ||
        d.funeraria_nombre.toLowerCase().includes(q)
    );
  }, [difuntos, searchTerm]);

  const prepararPago = async () => {
    if (!selectedDifunto) return;
    setPreparingPay(true);
    setPayError(null);
    if (walletContainerRef.current) walletContainerRef.current.innerHTML = '';

    try {
      const pref = await apiJson<{ preference_id: string }>('/api/public/donaciones/preferencia', 'POST', {
        difunto_id: selectedDifunto.id,
        monto_base: totals.base,
        nombre_donante: nombreDonante.trim(),
        email_donante: emailDonante.trim(),
        mensaje: mensaje.trim(),
      });

      if (!window.MercadoPago || !mpPublicKey) {
        throw new Error('El SDK de Mercado Pago no está disponible o falta MP_PUBLIC_KEY.');
      }

      const mp = new window.MercadoPago(mpPublicKey, { locale: 'es-MX' });
      const bricks = mp.bricks();
      await bricks.create('wallet', 'wallet_container', {
        initialization: {
          preferenceId: pref.preference_id,
          redirectMode: 'self',
        },
      });
    } catch (err: any) {
      setPayError(err.message || 'Error preparando el botón de pago.');
    } finally {
      setPreparingPay(false);
    }
  };

  useEffect(() => {
    if (step === 4) {
      prepararPago();
    }
  }, [step]);

  return (
    <div className="min-h-screen bg-blume-claro py-8 px-4">
      <div className="mx-auto max-w-4xl rounded-3xl bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blume-oscuro text-white p-6 sm:p-8 text-center relative">
          <Link to="/" className="absolute left-5 top-6 text-white/80 hover:text-white inline-flex items-center gap-1 text-sm">
            <ArrowLeft className="h-5 w-5" /> Inicio
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold">🕊️ Enviar Corona Digital</h1>
          <p className="text-white/80 text-sm mt-1">Tu gesto solidario llega directamente a la familia</p>

          {/* Stepper */}
          <div className="mt-6 flex justify-center gap-2 sm:gap-4 text-xs font-semibold">
            {(['1. Difunto', '2. Corona', '3. Mensaje', '4. Pago'] as const).map((label, idx) => {
              const num = (idx + 1) as 1 | 2 | 3 | 4;
              const active = step === num;
              const done = step > num;
              return (
                <span
                  key={label}
                  className={`rounded-full px-3 py-1 ${
                    active ? 'bg-blume-acento text-white' : done ? 'bg-blume-oro text-blume-oscuro' : 'bg-white/15 text-white/70'
                  }`}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {banner && (
            <div
              className={`mb-6 rounded-xl p-4 flex items-start gap-3 border ${
                banner.type === 'success'
                  ? 'bg-green-50 border-green-200 text-green-900'
                  : banner.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
              )}
              <div>
                <p className="font-bold">{banner.title}</p>
                <p className="text-sm mt-0.5">{banner.body}</p>
              </div>
            </div>
          )}

          {/* PASO 1: SELECCIONAR DIFUNTO */}
          {step === 1 && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <h2 className="text-xl font-bold">Selecciona a quién deseas honrar</h2>
                <div className="relative">
                  <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar difunto, familia o funeraria..."
                    className="w-full sm:w-72 rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-blume-oscuro focus:outline-none"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-16 text-center text-gray-500">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-blume-oscuro" />
                  <p className="mt-2 text-sm">Cargando servicios activos...</p>
                </div>
              ) : error ? (
                <div className="rounded-xl bg-red-50 p-4 text-red-700 text-sm">{error}</div>
              ) : filteredDifuntos.length === 0 ? (
                <div className="py-14 text-center text-gray-500">
                  <p className="font-semibold text-lg text-blume-oscuro">No hay campañas activas en este momento</p>
                  <p className="text-sm mt-1">Vuelve más tarde o verifica el enlace con la funeraria.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredDifuntos.map((d) => {
                    const isSelected = selectedDifunto?.id === d.id;
                    return (
                      <button
                        type="button"
                        key={d.id}
                        disabled={!d.donaciones_abiertas}
                        onClick={() => setSelectedDifunto(d)}
                        className={`text-center rounded-2xl border-2 p-4 transition-all ${
                          !d.donaciones_abiertas
                            ? 'opacity-60 grayscale cursor-not-allowed border-gray-200'
                            : isSelected
                              ? 'border-blume-acento bg-blume-claro/40 shadow-md'
                              : 'border-gray-200 hover:border-blume-oscuro hover:shadow-md'
                        }`}
                      >
                        <img
                          src={d.foto_url || 'https://placehold.co/400x300/f2ede0/1f4d38?text=En+Memoria'}
                          alt={d.nombre_completo}
                          className="w-full h-44 object-cover rounded-xl mb-3 bg-gray-100"
                        />
                        <h3 className="text-lg font-bold text-blume-oscuro leading-tight">{d.nombre_completo}</h3>
                        <p className="text-xs font-semibold uppercase tracking-wider text-blume-purpura mt-1">
                          Familia {d.familia}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          <strong>Funeraria:</strong> {d.funeraria_nombre}
                        </p>
                        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              d.velorio_activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {d.velorio_activo ? 'Velorio Activo' : 'Velorio Cerrado'}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              d.donaciones_abiertas ? 'bg-blume-oro/25 text-blume-oscuro' : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {d.donaciones_abiertas ? 'Donaciones Abiertas' : 'Donaciones Cerradas'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedDifunto}
                  onClick={() => setStep(2)}
                  className="rounded-xl bg-blume-acento px-8 py-3 font-semibold text-white disabled:bg-gray-300 hover:bg-blume-acento-hover transition-colors"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}

          {/* PASO 2: CORONA Y MONTO */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold mb-1">Elige tu Corona Digital</h2>
              <p className="text-sm text-gray-600 mb-5">
                En honor a <strong>{selectedDifunto?.nombre_completo}</strong> (Familia {selectedDifunto?.familia})
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {coronas.map((c) => {
                  const active = selectedCorona?.id === c.id;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setMontoBase(c.precio_min)}
                      className={`rounded-2xl border-2 p-4 text-center transition-all ${
                        active ? 'border-blume-acento bg-blume-claro/40 shadow-md' : 'border-gray-200 hover:border-blume-oscuro'
                      }`}
                    >
                      <img src={c.imagen_url} alt={c.nombre} className="h-28 w-full object-contain mx-auto mb-2" />
                      <p className="font-bold text-blume-oscuro text-sm">{c.nombre}</p>
                      <p className="text-xs text-gray-500">{c.descripcion}</p>
                      <p className="mt-2 font-bold text-blume-acento text-sm">
                        Desde ${c.precio_min.toLocaleString('es-MX')} MXN
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl bg-blume-claro/60 p-5 border border-blume-oscuro/10">
                <label className="block text-sm font-semibold mb-2">
                  Monto de tu donación (MXN) — mínimo $100
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={montoBase}
                  onChange={(e) => setMontoBase(Math.max(0, Number(e.target.value)))}
                  className="w-full sm:w-64 rounded-lg border border-gray-300 px-4 py-2.5 text-lg font-bold text-blume-oscuro"
                />
                {selectedCorona && (
                  <p className="text-xs text-gray-600 mt-2">
                    Corona asignada: <strong>{selectedCorona.nombre}</strong> · Total con comisión ({settings.comision_porcentaje}%) e IVA: <strong>${totals.total.toFixed(2)} MXN</strong>
                  </p>
                )}
              </div>

              <div className="mt-8 flex justify-between">
                <button type="button" onClick={() => setStep(1)} className="rounded-xl bg-gray-200 px-6 py-3 font-semibold text-gray-700">
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={montoBase < 100}
                  onClick={() => setStep(3)}
                  className="rounded-xl bg-blume-acento px-8 py-3 font-semibold text-white disabled:bg-gray-300 hover:bg-blume-acento-hover"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}

          {/* PASO 3: DATOS DEL DONANTE Y MENSAJE */}
          {step === 3 && (
            <div className="max-w-xl mx-auto space-y-5">
              <h2 className="text-xl font-bold">Tu Mensaje de Condolencia</h2>
              <div>
                <label className="block text-sm font-semibold mb-1">Tu nombre o familia que envía (*)</label>
                <input
                  type="text"
                  value={nombreDonante}
                  onChange={(e) => setNombreDonante(e.target.value)}
                  placeholder="Ej: Familia López Martínez"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Tu correo electrónico (opcional, para enviarte recibo)</label>
                <input
                  type="email"
                  value={emailDonante}
                  onChange={(e) => setEmailDonante(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Dedicatoria para el memorial (*)</label>
                <textarea
                  rows={4}
                  maxLength={300}
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  placeholder="Con todo nuestro cariño, les acompañamos en este momento..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5"
                />
                <p className="text-xs text-gray-500 text-right">{mensaje.length}/300</p>
              </div>

              <div className="pt-4 flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="rounded-xl bg-gray-200 px-6 py-3 font-semibold text-gray-700">
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={nombreDonante.trim().length < 2 || mensaje.trim().length < 3}
                  onClick={() => setStep(4)}
                  className="rounded-xl bg-blume-acento px-8 py-3 font-semibold text-white disabled:bg-gray-300 hover:bg-blume-acento-hover"
                >
                  Continuar al Pago
                </button>
              </div>
            </div>
          )}

          {/* PASO 4: RESUMEN Y PAGO MERCADO PAGO */}
          {step === 4 && (
            <div className="max-w-xl mx-auto">
              <h2 className="text-xl font-bold mb-4">Resumen y Pago Seguro</h2>
              <div className="rounded-2xl bg-blume-claro/60 p-6 space-y-2.5 text-sm border border-blume-oscuro/10">
                <div className="flex justify-between">
                  <span className="text-gray-600">En honor a:</span>
                  <span className="font-bold">
                    {selectedDifunto?.nombre_completo} (Familia {selectedDifunto?.familia})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Funeraria:</span>
                  <span className="font-semibold">{selectedDifunto?.funeraria_nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Corona:</span>
                  <span className="font-semibold">{selectedCorona?.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">De parte de:</span>
                  <span className="font-semibold">{nombreDonante}</span>
                </div>
                <hr className="border-blume-oscuro/10 my-2" />
                <div className="flex justify-between">
                  <span className="text-gray-600">Donación base (para la familia):</span>
                  <span>${totals.base.toFixed(2)} MXN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Comisión de servicio ({settings.comision_porcentaje}%):</span>
                  <span>${totals.comision.toFixed(2)} MXN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">IVA sobre comisión ({settings.iva_porcentaje}%):</span>
                  <span>${totals.iva.toFixed(2)} MXN</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-blume-oscuro/15">
                  <span>Total a pagar:</span>
                  <span className="text-blume-acento">${totals.total.toFixed(2)} MXN</span>
                </div>
              </div>

              <div className="mt-6">
                {preparingPay && (
                  <div className="py-8 text-center text-gray-500">
                    <Loader2 className="h-7 w-7 animate-spin mx-auto text-blume-oscuro" />
                    <p className="text-sm mt-2">Preparando Mercado Pago...</p>
                  </div>
                )}
                {payError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-700 text-sm mb-4">
                    <p className="font-bold">Error al preparar el pago</p>
                    <p>{payError}</p>
                    <button
                      type="button"
                      onClick={prepararPago}
                      className="mt-3 rounded-lg bg-blume-oscuro px-4 py-2 text-white text-xs font-semibold"
                    >
                      Reintentar
                    </button>
                  </div>
                )}
                <div id="wallet_container" ref={walletContainerRef} />
              </div>

              <div className="mt-6">
                <button type="button" onClick={() => setStep(3)} className="rounded-xl bg-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-700">
                  Volver a editar mensaje
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
