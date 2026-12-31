import crypto from 'crypto';
import {
  CreateDonationPreferenceInput,
  FunerariaStatus,
  RegisterDifuntoInput,
  RegisterFunerariaInput,
  UpdateSettingsInput,
  UpsertCoronaInput,
} from '@blume/shared';
import { env } from '../config/env';
import {
  BotRepositoryPort,
  CoronaRepositoryPort,
  DifuntoRepositoryPort,
  DonacionRepositoryPort,
  FunerariaRepositoryPort,
  SettingsRepositoryPort,
} from '../domain/ports/repositories';
import {
  AiProviderPort,
  MailerPort,
  PaymentGatewayPort,
  StoragePort,
  WhatsAppGatewayPort,
} from '../domain/ports/services';

export interface BlumeDependencies {
  funerarias: FunerariaRepositoryPort;
  difuntos: DifuntoRepositoryPort;
  coronas: CoronaRepositoryPort;
  donaciones: DonacionRepositoryPort;
  bot: BotRepositoryPort;
  settings: SettingsRepositoryPort;
  storage: StoragePort;
  payments: PaymentGatewayPort;
  mailer: MailerPort;
  ai: AiProviderPort;
  whatsapp: WhatsAppGatewayPort;
}

export class BlumeUseCases {
  constructor(private readonly deps: BlumeDependencies) {}

  // ============================================================================
  // PUBLICO: CONFIGURACION Y CATALOGOS
  // ============================================================================
  async getPublicBootstrap() {
    const [settings, coronas] = await Promise.all([
      this.deps.settings.get(),
      this.deps.coronas.findActive(),
    ]);
    return {
      settings: {
        whatsapp_numero: settings.whatsapp_numero,
        comision_porcentaje: settings.comision_porcentaje,
        iva_porcentaje: settings.iva_porcentaje,
      },
      coronas,
      mp_public_key: env.MP_PUBLIC_KEY,
    };
  }

  async listPublicDonacionesDifuntos() {
    return this.deps.difuntos.findPublicForDonaciones();
  }

  async listPublicMemoriales() {
    return this.deps.difuntos.findPublicForMemoriales();
  }

  async getPublicMemorialDetail(difuntoId: string) {
    const [difunto, donaciones] = await Promise.all([
      this.deps.difuntos.findPublicById(difuntoId),
      this.deps.donaciones.findPaidForMemorial(difuntoId),
    ]);
    if (!difunto) {
      throw new Error('Memorial no encontrado.');
    }
    return { difunto, donaciones };
  }

  // ============================================================================
  // FUNERARIAS: REGISTRO Y APROBACION
  // ============================================================================
  async registerFuneraria(
    input: RegisterFunerariaInput,
    logoFile?: { buffer: Buffer; originalname: string; mimetype: string }
  ) {
    const codigo = `FUN-${Math.floor(100000 + Math.random() * 900000)}`;
    let logoUrl: string | null = null;

    if (logoFile) {
      logoUrl = await this.deps.storage.uploadPublicFile({
        bucket: 'funerarias-logos',
        filename: logoFile.originalname,
        buffer: logoFile.buffer,
        mimeType: logoFile.mimetype,
      });
    }

    const created = await this.deps.funerarias.create({
      ...input,
      codigo_funeraria: codigo,
      logo_url: logoUrl,
    });

    const settings = await this.deps.settings.get();
    const fechaHora = new Date().toLocaleString('es-MX', { timeZone: 'America/Mexico_City' });

    // Envío asíncrono seguro (no bloquea el registro si SMTP falla)
    Promise.allSettled([
      this.deps.mailer.sendFunerariaRegistroEnviado({
        to: created.correo,
        nombreFuneraria: created.nombre,
        fechaHora,
        whatsappNumero: settings.whatsapp_numero,
      }),
      this.deps.mailer.sendAdminNuevaFuneraria({
        nombreFuneraria: created.nombre,
        ciudad: created.ciudad,
        estado: created.estado,
        correo: created.correo,
        telefono: created.telefono,
      }),
    ]).catch((err) => console.error('[Mailer] Error enviando notificación de registro:', err));

    return created;
  }

  async changeFunerariaStatus(id: string, status: FunerariaStatus) {
    const previous = await this.deps.funerarias.findById(id);
    if (!previous) throw new Error('Funeraria no encontrada.');

    const updated = await this.deps.funerarias.updateStatus(id, status);

    if (status === 'VALIDADA' && previous.status !== 'VALIDADA') {
      const settings = await this.deps.settings.get();
      this.deps.mailer
        .sendFunerariaRegistroAceptado({
          to: updated.correo,
          nombreFuneraria: updated.nombre,
          codigoFuneraria: updated.codigo_funeraria,
          whatsappNumero: settings.whatsapp_numero,
        })
        .catch((err) => console.error('[Mailer] Error enviando correo de aprobación:', err));
    }

    return updated;
  }

  // ============================================================================
  // DIFUNTOS: ALTA Y GESTION
  // ============================================================================
  async registerDifunto(
    input: RegisterDifuntoInput,
    fotoFile?: { buffer: Buffer; originalname: string; mimetype: string }
  ) {
    const funeraria = await this.deps.funerarias.findByCodigo(input.codigo_funeraria);
    if (!funeraria) {
      throw new Error('El ID de Funeraria no existe. Verifica tu código o solicita tu alta en Blume.');
    }
    if (funeraria.status !== 'VALIDADA') {
      throw new Error(`Tu funeraria tiene estatus "${funeraria.status}". Debe estar VALIDADA para dar de alta servicios.`);
    }

    const codigoDifunto = `DIF_${Math.floor(100000 + Math.random() * 900000)}`;
    let fotoUrl: string | null = null;

    if (fotoFile) {
      fotoUrl = await this.deps.storage.uploadPublicFile({
        bucket: 'difuntos-fotos',
        filename: fotoFile.originalname,
        buffer: fotoFile.buffer,
        mimeType: fotoFile.mimetype,
      });
    }

    const created = await this.deps.difuntos.create({
      ...input,
      funeraria_id: funeraria.id,
      codigo_difunto: codigoDifunto,
      foto_url: fotoUrl,
    });

    this.deps.mailer
      .sendAltaDifuntoConfirmacion({
        to: funeraria.correo,
        nombreDifunto: created.nombre_completo,
        familia: created.familia,
        difuntoId: created.id,
      })
      .catch((err) => console.error('[Mailer] Error enviando confirmación de alta difunto:', err));

    return created;
  }

  // ============================================================================
  // DONACIONES & MERCADO PAGO
  // ============================================================================
  async createDonationPreference(input: CreateDonationPreferenceInput, originUrl?: string) {
    const [difunto, settings, corona] = await Promise.all([
      this.deps.difuntos.findPublicById(input.difunto_id),
      this.deps.settings.get(),
      this.deps.coronas.findForAmount(input.monto_base),
    ]);

    if (!difunto) throw new Error('El difunto seleccionado no existe.');
    if (!difunto.donaciones_abiertas) {
      throw new Error('Las donaciones para esta familia han sido cerradas.');
    }

    const base = Number(input.monto_base);
    const comision = Number(((base * settings.comision_porcentaje) / 100).toFixed(2));
    const iva = Number(((comision * settings.iva_porcentaje) / 100).toFixed(2));
    const total = Number((base + comision + iva).toFixed(2));

    const coronaNombre = corona?.nombre || 'Corona Digital Blume';
    const coronaImagenUrl = corona?.imagen_url || `${env.APP_URL}/logo.png`;
    const donacionRef = `DON_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const backUrlBase =
      originUrl && !originUrl.includes('localhost') && !originUrl.includes('127.0.0.1')
        ? `${originUrl.replace(/\/$/, '')}/donaciones`
        : `${env.APP_URL}/donaciones`;

    const preference = await this.deps.payments.createPreference({
      title: `Corona Digital: ${coronaNombre} - ${difunto.nombre_completo}`,
      description: `Donación de ${input.nombre_donante} en honor a ${difunto.nombre_completo}`,
      unitPrice: total,
      externalReference: donacionRef,
      payerName: input.nombre_donante,
      payerEmail: input.email_donante || undefined,
      backUrlBase,
      notificationUrl: `${env.APP_URL}/api/webhooks/mercadopago`,
    });

    await this.deps.donaciones.create({
      donacion_ref: donacionRef,
      difunto_id: difunto.id,
      corona_id: corona?.id || null,
      corona_nombre: coronaNombre,
      corona_imagen_url: coronaImagenUrl,
      nombre_donante: input.nombre_donante,
      email_donante: input.email_donante || null,
      mensaje: input.mensaje,
      monto_base: base,
      comision,
      iva,
      monto_total: total,
      mp_preference_id: preference.id,
    });

    return {
      preference_id: preference.id,
      donacion_ref: donacionRef,
      monto_base: base,
      comision,
      iva,
      monto_total: total,
    };
  }

  async processMercadoPagoWebhook(paymentId: string) {
    // Idempotencia: si ya procesamos este paymentId como PAGADO, ignorar
    const alreadyProcessed = await this.deps.donaciones.findByMpPaymentId(paymentId);
    if (alreadyProcessed && alreadyProcessed.estado === 'PAGADO') {
      return { ignored: true, reason: 'already_paid' };
    }

    const payment = await this.deps.payments.getPayment(paymentId);
    if (!payment.external_reference) {
      return { ignored: true, reason: 'missing_external_reference' };
    }

    const mappedEstado =
      payment.status === 'approved'
        ? 'PAGADO'
        : payment.status === 'rejected' || payment.status === 'cancelled'
          ? 'FALLIDO'
          : payment.status === 'refunded'
            ? 'REEMBOLSADO'
            : 'PENDIENTE';

    const updated = await this.deps.donaciones.markPaymentResult({
      donacion_ref: payment.external_reference,
      estado: mappedEstado,
      mp_payment_id: payment.id,
      fecha_pago: payment.date_approved || (mappedEstado === 'PAGADO' ? new Date().toISOString() : null),
    });

    if (updated && mappedEstado === 'PAGADO' && updated.email_donante) {
      this.deps.mailer
        .sendReciboDonacion({
          to: updated.email_donante,
          nombreDonante: updated.nombre_donante,
          nombreDifunto: updated.difunto_nombre,
          familia: updated.difunto_familia,
          coronaNombre: updated.corona_nombre,
          mensaje: updated.mensaje,
          montoTotal: updated.monto_total,
          difuntoId: updated.difunto_id,
        })
        .catch((err) => console.error('[Mailer] Error enviando recibo donación:', err));
    }

    return { processed: true, estado: mappedEstado, donacion_ref: payment.external_reference };
  }

  async exchangeMercadoPagoOAuth(code: string) {
    return this.deps.payments.exchangeOAuthCode(code, `${env.APP_URL}/donaciones`);
  }

  // ============================================================================
  // BOT DE WHATSAPP (EVOLUTION API + OPENAI gpt-4.1-nano)
  // ============================================================================
  async processWhatsAppIncoming(payload: any) {
    const data = payload?.data;
    if (!data?.key?.remoteJid || data.key.fromMe) {
      return { ignored: true, reason: 'fromMe_or_invalid' };
    }

    const remoteJid = String(data.key.remoteJid);
    // Ignorar grupos (@g.us) y estados
    if (remoteJid.endsWith('@g.us') || remoteJid === 'status@broadcast') {
      return { ignored: true, reason: 'group_or_status' };
    }

    const text =
      data.message?.conversation ||
      data.message?.extendedTextMessage?.text ||
      '';

    if (!text.trim()) {
      return { ignored: true, reason: 'no_text' };
    }

    const settings = await this.deps.settings.get();
    if (!settings.bot_activo) {
      return { ignored: true, reason: 'bot_disabled' };
    }

    const telefono = remoteJid.split('@')[0];
    const pushName = data.pushName ? String(data.pushName) : null;

    const contact = await this.deps.bot.upsertContact({
      remote_jid: remoteJid,
      telefono,
      nombre: pushName,
      ultimo_mensaje: text.trim().slice(0, 500),
    });

    if (contact.es_spam || contact.bot_pausado) {
      return { ignored: true, reason: contact.es_spam ? 'blocked_spam' : 'paused_for_human' };
    }

    const category = await this.deps.ai.classifySpam(text);
    if (category === 'spam') {
      await this.deps.bot.updateContactFlags(contact.id, { es_spam: true });
      return { ignored: true, reason: 'classified_spam' };
    }

    const history = await this.deps.bot.getRecentMessages(contact.id, 10);
    const enrichedPrompt = `${settings.bot_system_prompt}

INFORMACIÓN ACTUALIZADA DE LA PLATAFORMA (${env.APP_URL}):
- Donar / ver catálogo de coronas: ${env.APP_URL}/donaciones
- Ver memoriales en vivo: ${env.APP_URL}/memoriales
- Registrar nueva funeraria: ${env.APP_URL}/registro-funerarias
- Dar de alta un difunto (funerarias validadas): ${env.APP_URL}/alta-difunto
- Comisión actual de servicio: ${settings.comision_porcentaje}% sobre la donación + ${settings.iva_porcentaje}% de IVA sobre la comisión.
- WhatsApp oficial de soporte: ${settings.whatsapp_numero}`;

    const reply = await this.deps.ai.generateReply({
      systemPrompt: enrichedPrompt,
      history,
      userMessage: text,
    });

    await Promise.all([
      this.deps.bot.saveMessage(contact.id, 'user', text),
      this.deps.bot.saveMessage(contact.id, 'assistant', reply),
      this.deps.whatsapp.sendText(remoteJid, reply),
    ]);

    return { replied: true };
  }

  // ============================================================================
  // ADMIN: CORONAS, DASHBOARD Y CONFIGURACION
  // ============================================================================
  async createCorona(
    input: UpsertCoronaInput,
    imageFile?: { buffer: Buffer; originalname: string; mimetype: string }
  ) {
    let imagenUrl = input.imagen_url || '';
    if (imageFile) {
      imagenUrl = await this.deps.storage.uploadPublicFile({
        bucket: 'coronas',
        filename: imageFile.originalname,
        buffer: imageFile.buffer,
        mimeType: imageFile.mimetype,
      });
    }
    if (!imagenUrl) {
      throw new Error('Debes subir una imagen o proporcionar una URL válida para la corona.');
    }
    return this.deps.coronas.create({ ...input, imagen_url: imagenUrl });
  }

  async updateCorona(
    id: string,
    input: Partial<UpsertCoronaInput>,
    imageFile?: { buffer: Buffer; originalname: string; mimetype: string }
  ) {
    let imagenUrl = input.imagen_url;
    if (imageFile) {
      imagenUrl = await this.deps.storage.uploadPublicFile({
        bucket: 'coronas',
        filename: imageFile.originalname,
        buffer: imageFile.buffer,
        mimeType: imageFile.mimetype,
      });
    }
    return this.deps.coronas.update(id, { ...input, ...(imagenUrl ? { imagen_url: imagenUrl } : {}) });
  }

  async deleteCorona(id: string) {
    return this.deps.coronas.delete(id);
  }

  async getDashboardMetrics() {
    return this.deps.donaciones.getDashboardMetrics();
  }

  async updateSettings(input: UpdateSettingsInput) {
    return this.deps.settings.update(input);
  }
}
