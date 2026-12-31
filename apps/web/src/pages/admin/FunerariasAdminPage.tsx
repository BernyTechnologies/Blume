import { useEffect, useState } from 'react';
import { Check, X, Ban } from 'lucide-react';
import type { FunerariaAdminDTO, FunerariaStatus } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

export function FunerariasAdminPage() {
  const [items, setItems] = useState<FunerariaAdminDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await apiGet<FunerariaAdminDTO[]>('/api/admin/funerarias', true));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeStatus = async (id: string, status: FunerariaStatus) => {
    setBusyId(id);
    try {
      const updated = await apiJson<FunerariaAdminDTO>(`/api/admin/funerarias/${id}/status`, 'PATCH', { status }, true);
      setItems((prev) => prev.map((f) => (f.id === id ? updated : f)));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Funerarias Aliadas</h1>
        <p className="text-sm text-gray-600">
          Al marcar como <strong>VALIDADA</strong> se envía automáticamente el correo de bienvenida con su ID oficial.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-blume-claro/70 text-xs uppercase text-blume-oscuro">
              <tr>
                <th className="p-3">Funeraria</th>
                <th className="p-3">ID Oficial</th>
                <th className="p-3">Contacto</th>
                <th className="p-3">Datos Bancarios</th>
                <th className="p-3">Estatus</th>
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {f.logo_url && <img src={f.logo_url} alt={f.nombre} className="h-10 w-10 object-contain rounded border bg-white" />}
                      <div>
                        <p className="font-bold">{f.nombre}</p>
                        <p className="text-xs text-gray-500">{f.ciudad}, {f.estado}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 font-mono font-bold text-blume-purpura">{f.codigo_funeraria}</td>
                  <td className="p-3 text-xs">
                    <p>{f.correo}</p>
                    <p className="text-gray-500">{f.telefono}</p>
                  </td>
                  <td className="p-3 text-xs">
                    <p className="font-semibold">{f.banco} · {f.titular_cuenta}</p>
                    <p className="font-mono text-gray-600">{f.clabe}</p>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        f.status === 'VALIDADA'
                          ? 'bg-green-100 text-green-800'
                          : f.status === 'PENDIENTE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {f.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {f.status !== 'VALIDADA' && (
                        <button
                          type="button"
                          disabled={busyId === f.id}
                          onClick={() => changeStatus(f.id, 'VALIDADA')}
                          className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Aprobar
                        </button>
                      )}
                      {f.status === 'PENDIENTE' && (
                        <button
                          type="button"
                          disabled={busyId === f.id}
                          onClick={() => changeStatus(f.id, 'RECHAZADA')}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {f.status === 'VALIDADA' && (
                        <button
                          type="button"
                          disabled={busyId === f.id}
                          onClick={() => changeStatus(f.id, 'INACTIVA')}
                          className="inline-flex items-center gap-1 rounded-lg bg-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-300"
                          title="Desactivar"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
