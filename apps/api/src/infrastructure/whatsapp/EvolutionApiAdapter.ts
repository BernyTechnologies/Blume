import { env } from '../../config/env';
import { WhatsAppGatewayPort } from '../../domain/ports/services';

export class EvolutionApiAdapter implements WhatsAppGatewayPort {
  async sendText(remoteJid: string, text: string): Promise<void> {
    if (!env.EVOLUTION_API_URL || !env.EVOLUTION_API_KEY) {
      console.warn('[WhatsApp] EVOLUTION_API_URL o EVOLUTION_API_KEY no configurados. Respuesta omitida.');
      return;
    }

    const url = `${env.EVOLUTION_API_URL}/message/sendText/${encodeURIComponent(env.EVOLUTION_INSTANCE)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: env.EVOLUTION_API_KEY,
      },
      body: JSON.stringify({
        number: remoteJid,
        text,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Evolution API error (${response.status}): ${body}`);
    }
  }
}
