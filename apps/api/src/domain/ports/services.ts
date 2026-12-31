export interface StorageUploadInput {
  bucket: 'coronas' | 'funerarias-logos' | 'difuntos-fotos';
  filename: string;
  buffer: Buffer;
  mimeType: string;
}

export interface StoragePort {
  uploadPublicFile(input: StorageUploadInput): Promise<string>;
}

export interface CreatePreferenceParams {
  title: string;
  description: string;
  unitPrice: number;
  externalReference: string;
  payerName: string;
  payerEmail?: string;
  backUrlBase: string;
  notificationUrl: string;
}

export interface MercadoPagoPaymentInfo {
  id: string;
  status: string;
  external_reference: string | null;
  date_approved: string | null;
  transaction_amount: number;
}

export interface PaymentGatewayPort {
  createPreference(params: CreatePreferenceParams): Promise<{ id: string; init_point?: string }>;
  getPayment(paymentId: string): Promise<MercadoPagoPaymentInfo>;
  exchangeOAuthCode(code: string, redirectUri: string): Promise<{ user_id: string; access_token?: string }>;
  verifyWebhookSignature(params: { xSignature?: string; xRequestId?: string; dataId?: string }): boolean;
}

export interface MailerPort {
  sendFunerariaRegistroEnviado(params: { to: string; nombreFuneraria: string; fechaHora: string; whatsappNumero: string }): Promise<void>;
  sendFunerariaRegistroAceptado(params: { to: string; nombreFuneraria: string; codigoFuneraria: string; whatsappNumero: string }): Promise<void>;
  sendAdminNuevaFuneraria(params: { nombreFuneraria: string; ciudad: string; estado: string; correo: string; telefono: string }): Promise<void>;
  sendAltaDifuntoConfirmacion(params: { to: string; nombreDifunto: string; familia: string; difuntoId: string }): Promise<void>;
  sendReciboDonacion(params: {
    to: string;
    nombreDonante: string;
    nombreDifunto: string;
    familia: string;
    coronaNombre: string;
    mensaje: string;
    montoTotal: number;
    difuntoId: string;
  }): Promise<void>;
}

export interface AiProviderPort {
  classifySpam(message: string): Promise<'relevante' | 'spam'>;
  generateReply(params: {
    systemPrompt: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    userMessage: string;
  }): Promise<string>;
}

export interface WhatsAppGatewayPort {
  sendText(remoteJid: string, text: string): Promise<void>;
}
