import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { DashboardMetricsDTO } from '@blume/shared';
import { apiGet } from '../../lib/api';

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetricsDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<DashboardMetricsDTO>('/api/admin/dashboard', true)
      .then(setMetrics)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div>;
  if (!metrics) return <div className="text-sm text-gray-500">Cargando métricas...</div>;

  const cards = [
    { label: 'Recaudado para Familias', value: `$${metrics.total_recaudado_base.toLocaleString('es-MX')} MXN`, accent: 'text-blume-oscuro' },
    { label: 'Pendiente de Transferir', value: `$${metrics.monto_pendiente_liquidar.toLocaleString('es-MX')} MXN`, accent: 'text-blume-acento' },
    { label: 'Comisiones Blume', value: `$${metrics.total_comisiones.toLocaleString('es-MX')} MXN`, accent: 'text-blume-purpura' },
    { label: 'Coronas Pagadas', value: String(metrics.donaciones_pagadas), accent: 'text-blume-oscuro' },
    { label: 'Velorios Activos', value: String(metrics.velorios_activos), accent: 'text-green-700' },
    { label: 'Funerarias por Aprobar', value: String(metrics.funerarias_pendientes), accent: metrics.funerarias_pendientes > 0 ? 'text-amber-600' : 'text-gray-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Panel General de Blume</h1>
        <p className="text-sm text-gray-600">Resumen en tiempo real de donaciones, funerarias y memoriales.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white p-5 shadow-sm border border-blume-oscuro/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{c.label}</p>
            <p className={`mt-2 text-2xl font-bold ${c.accent}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <Link to="/admin/funerarias" className="rounded-2xl bg-white p-5 shadow-sm border hover:border-blume-oscuro transition-colors">
          <h3 className="font-bold">Revisar Funerarias ({metrics.funerarias_pendientes} pendientes)</h3>
          <p className="text-xs text-gray-500 mt-1">Aprobar solicitudes y enviar ID oficial automáticamente por correo.</p>
        </Link>
        <Link to="/admin/coronas" className="rounded-2xl bg-white p-5 shadow-sm border hover:border-blume-oscuro transition-colors">
          <h3 className="font-bold">Editar Coronas y Precios</h3>
          <p className="text-xs text-gray-500 mt-1">Cambia imágenes PNG, descripciones y montos sin programar.</p>
        </Link>
        <Link to="/admin/difuntos" className="rounded-2xl bg-white p-5 shadow-sm border hover:border-blume-oscuro transition-colors">
          <h3 className="font-bold">Velorios y Códigos QR</h3>
          <p className="text-xs text-gray-500 mt-1">Activa o cierra velorios, descarga QR y liquida a familias.</p>
        </Link>
      </div>
    </div>
  );
}
