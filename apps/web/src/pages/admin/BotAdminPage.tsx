import { useEffect, useState } from 'react';
import type { BotContactDTO } from '@blume/shared';
import { apiGet, apiJson } from '../../lib/api';

export function BotAdminPage() {
  const [contacts, setContacts] = useState<BotContactDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<BotContactDTO[]>('/api/admin/bot/contacts', true)
      .then(setContacts)
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (c: BotContactDTO, field: 'es_spam' | 'bot_pausado') => {
    const updated = await apiJson<BotContactDTO>(`/api/admin/bot/contacts/${c.id}`, 'PATCH', { [field]: !c[field] }, true);
    setContacts((prev) => prev.map((x) => (x.id === c.id ? updated : x)));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Bot de WhatsApp (OpenAI)</h1>
        <p className="text-sm text-gray-600">
          Supervisa los contactos atendidos por IA, desbloquea falsos positivos de spam o pausa el bot para atender personalmente.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-blume-claro/70 text-xs uppercase text-blume-oscuro">
              <tr>
                <th className="p-3">Contacto</th>
                <th className="p-3">Último mensaje</th>
                <th className="p-3">Spam</th>
                <th className="p-3">Bot Pausado (Humano)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {contacts.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <p className="font-bold">{c.nombre || 'Sin nombre'}</p>
                    <p className="text-xs font-mono text-gray-500">{c.telefono}</p>
                  </td>
                  <td className="p-3 text-xs text-gray-600 max-w-md truncate">{c.ultimo_mensaje || '—'}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggle(c, 'es_spam')}
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        c.es_spam ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {c.es_spam ? 'Bloqueado (Spam)' : 'Permitido'}
                    </button>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => toggle(c, 'bot_pausado')}
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        c.bot_pausado ? 'bg-amber-100 text-amber-800' : 'bg-blume-oscuro/10 text-blume-oscuro'
                      }`}
                    >
                      {c.bot_pausado ? 'Pausado' : 'IA Activa'}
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
