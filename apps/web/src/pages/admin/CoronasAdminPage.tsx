import { FormEvent, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import type { CoronaDTO } from '@blume/shared';
import { apiFormData, apiGet, apiJson } from '../../lib/api';

export function CoronasAdminPage() {
  const [coronas, setCoronas] = useState<CoronaDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoronaDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setCoronas(await apiGet<CoronaDTO[]>('/api/admin/coronas', true));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (c: CoronaDTO) => {
    setEditing(c);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData(e.currentTarget);
      const activaChecked = (e.currentTarget.elements.namedItem('activa') as HTMLInputElement)?.checked;
      fd.set('activa', String(activaChecked));

      if (editing) {
        await apiFormData(`/api/admin/coronas/${editing.id}`, 'PUT', fd, true);
      } else {
        await apiFormData('/api/admin/coronas', 'POST', fd, true);
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CoronaDTO) => {
    if (!confirm(`¿Eliminar la corona "${c.nombre}"?`)) return;
    await apiJson(`/api/admin/coronas/${c.id}`, 'DELETE', undefined, true);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Catálogo de Coronas y Precios</h1>
          <p className="text-sm text-gray-600">
            Modifica fotos, nombres, descripciones y rangos de precio. Los cambios se reflejan al instante en Donaciones.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-blume-acento px-4 py-2.5 text-sm font-semibold text-white hover:bg-blume-acento-hover"
        >
          <Plus className="h-4 w-4" /> Nueva Corona
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando catálogo...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {coronas.map((c) => (
            <div key={c.id} className={`rounded-2xl bg-white p-5 shadow-sm border flex flex-col justify-between ${!c.activa ? 'opacity-60' : ''}`}>
              <div className="text-center">
                <img src={c.imagen_url} alt={c.nombre} className="h-36 w-full object-contain mx-auto mb-3 bg-blume-claro/40 rounded-xl p-2" />
                <div className="flex items-center justify-center gap-2">
                  <h3 className="font-bold text-lg">{c.nombre}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${c.activa ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
                    {c.activa ? 'Activa' : 'Oculta'}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{c.descripcion}</p>
                <p className="mt-2 text-sm font-bold text-blume-oscuro">
                  ${c.precio_min.toLocaleString('es-MX')} — ${c.precio_max.toLocaleString('es-MX')} MXN
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">Orden: {c.orden}</p>
              </div>
              <div className="mt-4 pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blume-oscuro px-3 py-1.5 text-xs font-semibold text-white hover:bg-blume-purpura"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full relative shadow-2xl">
            <button type="button" onClick={() => setModalOpen(false)} className="absolute right-4 top-4 text-gray-500">
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">{editing ? 'Editar Corona' : 'Nueva Corona Digital'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombre (*)</label>
                <input name="nombre" defaultValue={editing?.nombre || ''} required className="w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descripción</label>
                <input name="descripcion" defaultValue={editing?.descripcion || ''} className="w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Precio Mín (*)</label>
                  <input name="precio_min" type="number" step="1" defaultValue={editing?.precio_min ?? 100} required className="w-full rounded-lg border px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Precio Máx (*)</label>
                  <input name="precio_max" type="number" step="1" defaultValue={editing?.precio_max ?? 499} required className="w-full rounded-lg border px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Orden</label>
                  <input name="orden" type="number" defaultValue={editing?.orden ?? coronas.length + 1} className="w-full rounded-lg border px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  {editing ? 'Cambiar imagen (PNG sin fondo recomendado)' : 'Imagen de la Corona (*)'}
                </label>
                <input name="imagen" type="file" accept="image/*" required={!editing} className="w-full text-sm" />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input name="activa" type="checkbox" defaultChecked={editing ? editing.activa : true} />
                Visible en catálogo público
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-blume-acento py-3 font-semibold text-white hover:bg-blume-acento-hover inline-flex items-center justify-center gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
