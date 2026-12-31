import { FormEvent, useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import type { PlatformSettingsDTO } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

export function ConfigAdminPage() {
  const [settings, setSettings] = useState<PlatformSettingsDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    apiGet<PlatformSettingsDTO>('/api/admin/settings', true).then(setSettings);
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(false);
    try {
      const updated = await apiJson<PlatformSettingsDTO>(
        '/api/admin/settings',
        'PUT',
        {
          whatsapp_numero: settings.whatsapp_numero,
          comision_porcentaje: settings.comision_porcentaje,
          iva_porcentaje: settings.iva_porcentaje,
          bot_activo: settings.bot_activo,
          bot_system_prompt: settings.bot_system_prompt,
        },
        true
      );
      setSettings(updated);
      setSavedMsg(true);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <p className="text-sm text-gray-500">Cargando configuración...</p>;

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Configuración de la Plataforma</h1>
        <p className="text-sm text-gray-600">Ajusta comisiones, número oficial de WhatsApp y comportamiento del bot de IA.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-white p-6 shadow-sm border space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">WhatsApp Oficial</label>
            <input
              value={settings.whatsapp_numero}
              onChange={(e) => setSettings({ ...settings, whatsapp_numero: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Comisión (%)</label>
            <input
              type="number"
              step="0.5"
              value={settings.comision_porcentaje}
              onChange={(e) => setSettings({ ...settings, comision_porcentaje: Number(e.target.value) })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">IVA sobre comisión (%)</label>
            <input
              type="number"
              step="0.5"
              value={settings.iva_porcentaje}
              onChange={(e) => setSettings({ ...settings, iva_porcentaje: Number(e.target.value) })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold pt-2">
          <input
            type="checkbox"
            checked={settings.bot_activo}
            onChange={(e) => setSettings({ ...settings, bot_activo: e.target.checked })}
          />
          Bot de WhatsApp activo (respondiendo automáticamente con OpenAI)
        </label>

        <div>
          <label className="block text-sm font-medium mb-1">Instrucciones del Bot (System Prompt)</label>
          <textarea
            rows={8}
            value={settings.bot_system_prompt}
            onChange={(e) => setSettings({ ...settings, bot_system_prompt: e.target.value })}
            className="w-full rounded-lg border px-3 py-2 text-sm font-mono"
          />
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blume-oscuro px-6 py-2.5 text-sm font-semibold text-white hover:bg-blume-purpura"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar Configuración
          </button>
          {savedMsg && <span className="text-sm font-semibold text-green-700">✓ Guardado correctamente</span>}
        </div>
      </form>
    </div>
  );
}
