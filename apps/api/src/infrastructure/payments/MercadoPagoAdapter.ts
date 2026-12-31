import crypto from 'crypto';
import { env } from '../../config/env';
import {
  CreatePreferenceParams,
  MercadoPagoPaymentInfo,
  PaymentGatewayPort,
} from '../../domain/ports/services';

export class MercadoPagoAdapter implements PaymentGatewayPort {
  private getAuthHeaders() {
    if (!env.MP_ACCESS_TOKEN) {
      throw new Error('MP_ACCESS_TOKEN no configurado en el servidor.');
    }
    return {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    };
  }

  async createPreference(params: CreatePreferenceParams): Promise<{ id: string; init_point?: string }> {
    const body = {
      items: [
        {
          title: params.title,
          description: params.description,
          quantity: 1,
          currency_id: 'MXN',
          unit_price: Number(params.unitPrice.toFixed(2)),
        },
      ],
      external_reference: params.externalReference,
      back_urls: {
        success: `${params.backUrlBase}?status=success`,
        failure: `${params.backUrlBase}?status=failure`,
        pending: `${params.backUrlBase}?status=pending`,
      },
      auto_return: 'approved',
      notification_url: params.notificationUrl,
      payer: {
        name: params.payerName,
        ...(params.payerEmail ? { email: params.payerEmail } : {}),
      },
    };

    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(body),
    });

    const data = (await response.json()) as any;
    if (!response.ok || !data?.id) {
      throw new Error(`Mercado Pago rechazó la preferencia (${response.status}): ${JSON.stringify(data)}`);
    }

    return { id: String(data.id), init_point: data.init_point };
  }

  async getPayment(paymentId: string): Promise<MercadoPagoPaymentInfo> {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    const data = (await response.json()) as any;
    if (!response.ok) {
      throw new Error(`Error consultando pago MP ${paymentId} (${response.status}): ${JSON.stringify(data)}`);
    }

    return {
      id: String(data.id),
      status: String(data.status || ''),
      external_reference: data.external_reference ? String(data.external_reference) : null,
      date_approved: data.date_approved ? String(data.date_approved) : null,
      transaction_amount: Number(data.transaction_amount || 0),
    };
  }

  async exchangeOAuthCode(code: string, redirectUri: string): Promise<{ user_id: string; access_token?: string }> {
    if (!env.MP_CLIENT_ID || !env.MP_CLIENT_SECRET) {
      throw new Error('MP_CLIENT_ID o MP_CLIENT_SECRET no configurados.');
    }

    const response = await fetch('https://api.mercadopago.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: env.MP_CLIENT_ID,
        client_secret: env.MP_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });

    const data = (await response.json()) as any;
    if (!response.ok || !data?.user_id) {
      throw new Error(`Error en OAuth de Mercado Pago: ${JSON.stringify(data)}`);
    }

    return { user_id: String(data.user_id), access_token: data.access_token };
  }

  verifyWebhookSignature(params: { xSignature?: string; xRequestId?: string; dataId?: string }): boolean {
    if (!env.MP_WEBHOOK_SECRET) {
      // Si el usuario no configuró secreto de firma aún, validamos igual contra la API de MP (getPayment).
      return true;
    }
    if (!params.xSignature || !params.xRequestId || !params.dataId) {
      return false;
    }

    const parts = Object.fromEntries(
      params.xSignature.split(',').map((segment) => {
        const [k, v] = segment.split('=');
        return [k?.trim(), v?.trim()];
      })
    );

    const ts = parts.ts;
    const v1 = parts.v1;
    if (!ts || !v1) return false;

    const manifest = `id:${params.dataId};request-id:${params.xRequestId};ts:${ts};`;
    const hmac = crypto.createHmac('sha256', env.MP_WEBHOOK_SECRET).update(manifest).digest('hex');

    try {
      return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(v1));
    } catch {
      return false;
    }
  }
}
