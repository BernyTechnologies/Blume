import { useEffect, useState } from 'react';
import { QrCode, CheckCircle2, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import type { DifuntoAdminDTO } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

export function DifuntosAdminPage() {
  const [items, setItems] = useState<DifuntoAdminDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrTarget, setQrTarget] = useState<DifuntoAdminDTO | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await apiGet<DifuntoAdminDTO[]>('/api/admin/difuntos', true));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleFlag = async (d: DifuntoAdminDTO, field: 'velorio_activo' | 'donaciones_abiertas') => {
    const updated = await apiJson<DifuntoAdminDTO>(`/api/admin/difuntos/${d.id}`, 'PATCH', { [field]: !d[field] }, true);
    setItems((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
  };

  const liquidar = async (d: DifuntoAdminDTO) => {
    if (!confirm(`¿Confirmas que ya transferiste $${d.total_pendiente_liquidar.toFixed(2)} MXN a ${d.beneficiario_nombre} (CLABE ${d.clabe_familia})?`)) return;
    await apiJson(`/api/admin/difuntos/${d.id}/liquidar-pendientes`, 'POST', {}, true);
    load();
  };

  const baseUrl = window.location.origin;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Difuntos, Velorios y QR</h1>
        <p className="text-sm text-gray-600">Controla en vivo qué velorios y donaciones están activos, genera QRs y registra transferencias a familias.</p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-blume-claro/70 text-xs uppercase text-blume-oscuro">
              <tr>
                <th className="p-3">Difunto / Familia</th>
                <th className="p-3">Funeraria</th>
                <th className="p-3">CLABE Familia</th>
                <th className="p-3">Recaudado</th>
                <th className="p-3">Velorio</th>
                <th className="p-3">Donaciones</th>
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {d.foto_url && <img src={d.foto_url} alt={d.nombre_completo} className="h-11 w-11 rounded-full object-cover" />}
                      <div>
                        <p className="font-bold">{d.nombre_completo}</p>
                        <p className="text-xs text-blume-purpura font-semibold">Familia {d.familia}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-xs">{d.funeraria_nombre}</td>
                  <td className="p-3 text-xs">
                    <p className="font-semibold">{d.beneficiario_nombre} ({d.banco_familia})</p>
                    <p className="font-mono text-gray-600">{d.clabe_familia}</p>
                  </td>
                  <td className="p-3 text-xs">
                    <p className="font-bold text-blume-oscuro">${d.total_recaudado.toLocaleString('es-MX')} MXN</p>
                    {d.total_pendiente_liquidar > 0 ? (
                      <p className="text-blume-acento font-semibold">Pendiente: ${d.total_pendiente_liquidar.toLocaleString('es-MX')}</p>
                    ) : (
                      <p className="text-green-700">Liquidado</p>
                    )}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggleFlag(d, 'velorio_activo')}
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        d.velorio_activo ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {d.velorio_activo ? 'Activo' : 'Cerrado'}
                    </button>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggleFlag(d, 'donaciones_abiertas')}
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        d.donaciones_abiertas ? 'bg-blume-oro/30 text-blume-oscuro' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {d.donaciones_abiertas ? 'Abiertas' : 'Cerradas'}
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => setQrTarget(d)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blume-oscuro px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blume-purpura"
                      >
                        <QrCode className="h-3.5 w-3.5" /> QR
                      </button>
                      {d.total_pendiente_liquidar > 0 && (
                        <button
                          type="button"
                          onClick={() => liquidar(d)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blume-acento px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blume-acento-hover"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Liquidar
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

      {/* Modal QR */}
      {qrTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full text-center relative shadow-2xl">
            <button type="button" onClick={() => setQrTarget(null)} className="absolute right-4 top-4 text-gray-500 hover:text-black">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold">QR Directo para Donaciones</h3>
            <p className="text-sm text-gray-600 mb-4">{qrTarget.nombre_completo} (Familia {qrTarget.familia})</p>
            <div className="inline-block p-4 bg-white border-2 border-blume-oscuro/15 rounded-2xl">
              <QRCodeCanvas value={`${baseUrl}/donaciones?difunto=${qrTarget.id}`} size={210} fgColor="#1f4d38" />
            </div>
            <p className="text-xs text-gray-500 mt-3 break-all">{`${baseUrl}/donaciones?difunto=${qrTarget.id}`}</p>
            <div className="mt-4 flex justify-center gap-3">
              <a
                href={`/memoriales/${qrTarget.id}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-blume-oscuro px-4 py-2 text-xs font-semibold text-white"
              >
                Abrir Pantalla TV
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
