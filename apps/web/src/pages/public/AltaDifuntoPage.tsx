import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { apiFormData } from '../../lib/api';

export function AltaDifuntoPage() {
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const formData = new FormData(e.currentTarget);
      const res = await apiFormData<{ id: string }>('/api/public/difuntos/alta', 'POST', formData);
      setCreatedId(res.id);
      e.currentTarget.reset();
    } catch (err: any) {
      setError(err.message || 'No se pudo registrar el servicio.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-blume-claro py-10 px-4">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="bg-blume-oscuro text-white p-8 text-center relative">
          <Link to="/" className="absolute left-6 top-6 text-white/75 hover:text-white inline-flex items-center gap-1 text-sm">
            <ArrowLeft className="h-5 w-5" /> Inicio
          </Link>
          <h1 className="text-3xl font-bold">🕊️ Alta de Servicio Fúnebre</h1>
          <p className="text-white/80 mt-1 text-sm">Exclusivo para funerarias validadas en Blume</p>
        </div>

        <div className="p-6 sm:p-10">
          {createdId ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto" />
              <h2 className="text-2xl font-bold">¡Servicio Registrado y Activo!</h2>
              <p className="text-gray-600">El memorial en vivo y el catálogo de donaciones ya están disponibles.</p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link to={`/memoriales/${createdId}`} className="rounded-xl bg-blume-oscuro px-6 py-3 text-white font-semibold">
                  Abrir Memorial en Vivo
                </Link>
                <Link to={`/donaciones?difunto=${createdId}`} className="rounded-xl bg-blume-acento px-6 py-3 text-white font-semibold">
                  Ir a Donaciones
                </Link>
              </div>
              <button type="button" onClick={() => setCreatedId(null)} className="text-sm underline text-gray-500 pt-2">
                Dar de alta otro servicio
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

              <div>
                <h2 className="text-lg font-bold border-b pb-2 mb-4">Datos del Difunto</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">ID de la Funeraria (*)</label>
                    <input name="codigo_funeraria" placeholder="Ej: FUN-123456" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Nombre Completo del Difunto (*)</label>
                    <input name="nombre_completo" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Familia del Difunto (*)</label>
                    <input name="familia" placeholder="Ej: García Pérez" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha de Nacimiento (*)</label>
                    <input name="fecha_nacimiento" type="date" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha de Deceso (*)</label>
                    <input name="fecha_deceso" type="date" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">Fotografía del Difunto (*)</label>
                    <input name="foto" type="file" accept="image/*" required className="w-full text-sm" />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h2 className="text-lg font-bold mb-4">Datos Bancarios de la Familia Beneficiaria</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">Nombre del Beneficiario (*)</label>
                    <input name="beneficiario_nombre" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Banco (*)</label>
                    <input name="banco_familia" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">CLABE Interbancaria (18 dígitos) (*)</label>
                    <input name="clabe_familia" pattern="[0-9]{18}" maxLength={18} required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blume-acento py-3.5 font-semibold text-white hover:bg-blume-acento-hover disabled:bg-gray-400 inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
                {submitting ? 'Registrando...' : 'Registrar Servicio y Subir Foto'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
