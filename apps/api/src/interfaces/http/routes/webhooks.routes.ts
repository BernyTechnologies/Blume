import { Router } from 'express';
import { env } from '../../../config/env';
import { blumeUseCases, services } from '../../../container';

export const webhooksRouter = Router();

// Webhook de Mercado Pago (IPN / Webhooks v1)
webhooksRouter.post('/mercadopago', async (req, res) => {
  try {
    const paymentId =
      (req.body?.data?.id && String(req.body.data.id)) ||
      (req.query?.['data.id'] && String(req.query['data.id'])) ||
      (req.query?.id && String(req.query.id)) ||
      '';

    const topic = String(req.body?.type || req.body?.topic || req.query?.topic || req.query?.type || '');

    if (!paymentId || (topic && !topic.includes('payment'))) {
      res.status(200).json({ received: true, ignored: true });
      return;
    }

    const validSignature = services.payments.verifyWebhookSignature({
      xSignature: req.headers['x-signature'] as string | undefined,
      xRequestId: req.headers['x-request-id'] as string | undefined,
      dataId: paymentId,
    });

    if (!validSignature) {
      res.status(401).json({ error: 'Firma de webhook inválida.' });
      return;
    }

    const result = await blumeUseCases.processMercadoPagoWebhook(paymentId);
    res.status(200).json({ received: true, ...result });
  } catch (err: any) {
    console.error('[Webhook MP] Error procesando notificación:', err);
    // Respondemos 200 o 500 según severidad; 500 hace que MP reintente si fue falla transitoria
    res.status(500).json({ error: err?.message || 'Error interno en webhook MP' });
  }
});

// Webhook de Evolution API (WhatsApp Bot)
webhooksRouter.post('/whatsapp', async (req, res) => {
  try {
    if (env.WHATSAPP_WEBHOOK_TOKEN) {
      const token = String(req.query.token || req.headers['x-webhook-token'] || '');
      if (token !== env.WHATSAPP_WEBHOOK_TOKEN) {
        res.status(401).json({ error: 'Token de webhook WhatsApp inválido.' });
        return;
      }
    }

    const result = await blumeUseCases.processWhatsAppIncoming(req.body);
    res.status(200).json({ ok: true, ...result });
  } catch (err: any) {
    console.error('[Webhook WhatsApp] Error:', err);
    res.status(200).json({ ok: false, error: err?.message });
  }
});
