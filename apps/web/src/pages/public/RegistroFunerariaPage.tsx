import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { apiFormData } from '../../lib/api';

const ESTADOS_MX = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
  'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Guanajuato', 'Guerrero', 'Hidalgo',
  'Jalisco', 'México', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla',
  'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas',
  'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
];

export function RegistroFunerariaPage() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const formData = new FormData(e.currentTarget);
      await apiFormData('/api/public/funerarias/registro', 'POST', formData);
      setSuccess(true);
      e.currentTarget.reset();
    } catch (err: any) {
      setError(err.message || 'No pudimos procesar tu registro.');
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
          <h1 className="text-3xl font-bold">🕊️ Registro de Socios Funerarias</h1>
          <p className="text-white/80 mt-1 text-sm">Únete a la red Blume para ofrecer Coronas Digitales.</p>
        </div>

        <div className="p-6 sm:p-10">
          {success ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto" />
              <h2 className="text-2xl font-bold">¡Registro Enviado!</h2>
              <p className="text-gray-600 max-w-md mx-auto">
                Hemos enviado un correo de confirmación a tu bandeja. Nuestro equipo validará tu solicitud y te
                enviará tu <strong>ID de Funeraria Oficial</strong> muy pronto.
              </p>
              <Link to="/" className="inline-block rounded-xl bg-blume-oscuro px-6 py-3 text-white font-semibold">
                Volver a Inicio
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

              <div>
                <h2 className="text-lg font-bold border-b pb-2 mb-4">Información de la Funeraria</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Nombre de la Funeraria (*)</label>
                    <input name="nombre" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Correo Electrónico (*)</label>
                    <input name="correo" type="email" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Teléfono (10 dígitos) (*)</label>
                    <input name="telefono" pattern="[0-9]{10}" placeholder="8710000000" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Dirección (*)</label>
                    <input name="direccion" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Ciudad (*)</label>
                    <input name="ciudad" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Estado (*)</label>
                    <select name="estado" required className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white">
                      <option value="">Selecciona un estado</option>
                      {ESTADOS_MX.map((e) => (
                        <option key={e} value={e}>{e}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">Logo de la Funeraria (PNG/JPG)</label>
                    <input name="logo" type="file" accept="image/*" className="w-full text-sm" />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h2 className="text-lg font-bold mb-4">Datos Bancarios</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Banco (*)</label>
                    <input name="banco" placeholder="BBVA, Santander, Banorte..." required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Titular de la Cuenta (*)</label>
                    <input name="titular_cuenta" required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">CLABE Interbancaria (18 dígitos) (*)</label>
                    <input name="clabe" pattern="[0-9]{18}" maxLength={18} required className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blume-acento py-3.5 font-semibold text-white hover:bg-blume-acento-hover disabled:bg-gray-400 inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
                {submitting ? 'Enviando...' : 'Enviar Registro'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
