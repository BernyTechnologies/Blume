import OpenAI from 'openai';
import { env } from '../../config/env';
import { AiProviderPort } from '../../domain/ports/services';

export class OpenAiAdapter implements AiProviderPort {
  private client: OpenAI | null = null;

  private getClient(): OpenAI {
    if (!env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY no configurada.');
    }
    if (!this.client) {
      this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    }
    return this.client;
  }

  async classifySpam(message: string): Promise<'relevante' | 'spam'> {
    const client = this.getClient();
    const completion = await client.chat.completions.create({
      model: env.OPENAI_MODEL,
      temperature: 0,
      max_tokens: 10,
      messages: [
        {
          role: 'system',
          content:
            'Clasifica el mensaje del usuario para Blume Condolencias (servicios fúnebres, coronas digitales, donaciones, funerarias, saludos iniciales o soporte). Responde ÚNICAMENTE con una palabra: "relevante" o "spam". Es "spam" si es publicidad no solicitada, phishing, estafa, insultos o ataques.',
        },
        { role: 'user', content: message },
      ],
    });

    const raw = (completion.choices[0]?.message?.content || 'relevante').trim().toLowerCase();
    return raw.includes('spam') ? 'spam' : 'relevante';
  }

  async generateReply(params: {
    systemPrompt: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    userMessage: string;
  }): Promise<string> {
    const client = this.getClient();
    const completion = await client.chat.completions.create({
      model: env.OPENAI_MODEL,
      temperature: 0.4,
      max_tokens: 450,
      messages: [
        { role: 'system', content: params.systemPrompt },
        ...params.history,
        { role: 'user', content: params.userMessage },
      ],
    });

    return (
      completion.choices[0]?.message?.content?.trim() ||
      'Gracias por escribir a Blume 🕊️. ¿En qué podemos apoyarte hoy?'
    );
  }
}
