import { useEffect, useState } from 'react';
import { Download, Eye, EyeOff } from 'lucide-react';
import type { DonacionAdminDTO } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

export function DonacionesAdminPage() {
  const [items, setItems] = useState<DonacionAdminDTO[]>([]);
  const [estadoFilter, setEstadoFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const load = async (estado = estadoFilter) => {
    setLoading(true);
    try {
      const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
      setItems(await apiGet<DonacionAdminDTO[]>(`/api/admin/donaciones${qs}`, true));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [estadoFilter]);

  const toggleField = async (d: DonacionAdminDTO, field: 'visible_memorial' | 'liquidado_familia') => {
    const updated = await apiJson<DonacionAdminDTO>(`/api/admin/donaciones/${d.id}`, 'PATCH', { [field]: !d[field] }, true);
    setItems((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
  };

  const exportCsv = () => {
    const headers = ['Fecha', 'Referencia', 'Difunto', 'Familia', 'Funeraria', 'Donante', 'Corona', 'Base', 'Comision', 'IVA', 'Total', 'Estado', 'Liquidado'];
    const rows = items.map((d) => [
      d.fecha_pago || d.created_at,
      d.donacion_ref,
      d.difunto_nombre,
      d.difunto_familia,
      d.funeraria_nombre,
      d.nombre_donante,
      d.corona_nombre,
      d.monto_base,
      d.comision,
      d.iva,
      d.monto_total,
      d.estado,
      d.liquidado_familia ? 'SI' : 'NO',
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `blume-donaciones-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Donaciones y Pagos</h1>
          <p className="text-sm text-gray-600">Historial de pagos de Mercado Pago, moderación de mensajes y exportación contable.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="rounded-xl border bg-white px-3 py-2 text-sm"
          >
            <option value="">Todos los estados</option>
            <option value="PAGADO">PAGADO</option>
            <option value="PENDIENTE">PENDIENTE</option>
            <option value="FALLIDO">FALLIDO</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blume-oscuro px-4 py-2 text-sm font-semibold text-white hover:bg-blume-purpura"
          >
            <Download className="h-4 w-4" /> Exportar CSV
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-blume-claro/70 uppercase text-blume-oscuro">
              <tr>
                <th className="p-3">Difunto</th>
                <th className="p-3">Donante y Mensaje</th>
                <th className="p-3">Corona</th>
                <th className="p-3">Montos</th>
                <th className="p-3">Estado MP</th>
                <th className="p-3">Liquidado</th>
                <th className="p-3 text-right">Memorial</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <p className="font-bold text-sm">{d.difunto_nombre}</p>
                    <p className="text-gray-500">{d.funeraria_nombre}</p>
                  </td>
                  <td className="p-3 max-w-xs">
                    <p className="font-semibold">{d.nombre_donante}</p>
                    <p className="text-gray-600 italic truncate">“{d.mensaje}”</p>
                  </td>
                  <td className="p-3">{d.corona_nombre}</td>
                  <td className="p-3">
                    <p className="font-bold">Base: ${d.monto_base.toFixed(2)}</p>
                    <p className="text-gray-500">Total: ${d.monto_total.toFixed(2)}</p>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        d.estado === 'PAGADO'
                          ? 'bg-green-100 text-green-800'
                          : d.estado === 'PENDIENTE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {d.estado}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      disabled={d.estado !== 'PAGADO'}
                      onClick={() => toggleField(d, 'liquidado_familia')}
                      className={`px-2.5 py-1 rounded-full font-bold disabled:opacity-40 ${
                        d.liquidado_familia ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {d.liquidado_familia ? 'Sí' : 'Pendiente'}
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleField(d, 'visible_memorial')}
                      className="rounded-lg bg-gray-100 p-1.5 hover:bg-gray-200"
                      title={d.visible_memorial ? 'Ocultar del memorial' : 'Mostrar en memorial'}
                    >
                      {d.visible_memorial ? <Eye className="h-4 w-4 text-blume-oscuro" /> : <EyeOff className="h-4 w-4 text-red-600" />}
                    </button>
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
