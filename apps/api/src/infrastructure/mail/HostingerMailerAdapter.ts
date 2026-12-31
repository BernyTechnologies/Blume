import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../../config/env';
import { MailerPort } from '../../domain/ports/services';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class HostingerMailerAdapter implements MailerPort {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (!env.SMTP_PASS || !env.SMTP_USER) {
      console.warn('[Mailer] SMTP_USER o SMTP_PASS no configurado. Se omite envío real de correo.');
      return null;
    }
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }
    return this.transporter;
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    const transporter = this.getTransporter();
    if (!transporter) return;

    await transporter.sendMail({
      from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
  }

  async sendFunerariaRegistroEnviado(params: {
    to: string;
    nombreFuneraria: string;
    fechaHora: string;
    whatsappNumero: string;
  }): Promise<void> {
    const waUrl = `https://wa.me/52${params.whatsappNumero.replace(/\D/g, '')}`;
    const html = `<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; background-color: #f2ede0; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
    <div style="background-color: #1f4d38; padding: 28px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 24px;">🕊️ Blume Condolencias</h1>
      <p style="margin-top: 6px; color: #f2ede0; font-size: 14px;">Acompañando en el Duelo</p>
    </div>
    <div style="padding: 30px; color: #1f4d38; line-height: 1.6;">
      <h2 style="margin-top: 0;">¡Hemos recibido tu solicitud de registro! ✨</h2>
      <p>Estimado equipo de <strong>${escapeHtml(params.nombreFuneraria)}</strong>,</p>
      <p>Gracias por solicitar unirte a la red de funerarias aliadas de <strong>Blume</strong>.</p>
      <div style="background-color: #f2ede0; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #eb5966;">
        <p style="margin: 0; font-weight: bold;">Estado: <span style="color: #eb5966;">EN REVISIÓN</span></p>
        <p style="margin: 5px 0 0 0; font-size: 13px; color: #555;">Fecha de recepción: ${escapeHtml(params.fechaHora)}</p>
      </div>
      <p>Validaremos tus datos bancarios e información corporativa a la brevedad. Al aprobarse tu cuenta recibirás tu <strong>ID de Funeraria exclusivo</strong>.</p>
      <p>¿Dudas? Escríbenos por WhatsApp: <a href="${waUrl}" style="color: #eb5966; font-weight: bold; text-decoration: none;">${escapeHtml(params.whatsappNumero)}</a>.</p>
    </div>
    <div style="background-color: #52243d; padding: 18px; text-align: center; color: #ffffff; font-size: 12px;">
      © Blume Condolencias · ${escapeHtml(env.APP_URL)}
    </div>
  </div>
</body></html>`;

    await this.send(params.to, '🕊️ Registro Enviado - Solicitud de Socio Blume', html);
  }

  async sendFunerariaRegistroAceptado(params: {
    to: string;
    nombreFuneraria: string;
    codigoFuneraria: string;
    whatsappNumero: string;
  }): Promise<void> {
    const altaUrl = `${env.APP_URL}/alta-difunto`;
    const html = `<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; background-color: #f2ede0; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
    <div style="background-color: #1f4d38; padding: 28px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 24px;">🕊️ Blume Condolencias</h1>
      <p style="margin-top: 6px; color: #cdaf55; font-size: 15px; font-weight: bold;">¡Bienvenido a la Red Oficial de Socios!</p>
    </div>
    <div style="padding: 30px; color: #1f4d38; line-height: 1.6;">
      <h2 style="margin-top: 0;">¡Tu solicitud ha sido ACEPTADA! 🎉</h2>
      <p>Hola <strong>${escapeHtml(params.nombreFuneraria)}</strong>,</p>
      <p>Tu cuenta ha sido validada exitosamente. Ya puedes ofrecer <strong>Coronas Digitales Blume</strong> en tus salas velatorias.</p>
      <div style="background-color: #1f4d38; color: #ffffff; padding: 20px; border-radius: 12px; text-align: center; margin: 24px 0;">
        <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #cdaf55;">Tu ID de Funeraria Oficial</p>
        <p style="margin: 8px 0 0 0; font-size: 28px; font-weight: bold; letter-spacing: 2px;">${escapeHtml(params.codigoFuneraria)}</p>
        <p style="margin: 6px 0 0 0; font-size: 12px; color: #f2ede0;">Conserva este ID para dar de alta servicios fúnebres</p>
      </div>
      <div style="text-align: center; margin-top: 24px;">
        <a href="${altaUrl}" style="background-color: #eb5966; color: #ffffff; padding: 14px 28px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">Dar de Alta un Difunto Ahora</a>
      </div>
    </div>
    <div style="background-color: #52243d; padding: 18px; text-align: center; color: #ffffff; font-size: 12px;">
      © Blume Condolencias · Soporte WhatsApp: ${escapeHtml(params.whatsappNumero)}
    </div>
  </div>
</body></html>`;

    await this.send(params.to, '✨ ¡Felicidades! Tu cuenta de Funeraria Aliada en Blume ha sido ACEPTADA', html);
  }

  async sendAdminNuevaFuneraria(params: {
    nombreFuneraria: string;
    ciudad: string;
    estado: string;
    correo: string;
    telefono: string;
  }): Promise<void> {
    const adminUrl = `${env.APP_URL}/admin/funerarias`;
    const html = `<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; background-color: #f2ede0; padding: 20px;">
  <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 14px; padding: 24px; color: #1f4d38;">
    <h2 style="margin-top: 0;">🔔 Nueva solicitud de funeraria</h2>
    <p><strong>Nombre:</strong> ${escapeHtml(params.nombreFuneraria)}</p>
    <p><strong>Ubicación:</strong> ${escapeHtml(params.ciudad)}, ${escapeHtml(params.estado)}</p>
    <p><strong>Correo:</strong> ${escapeHtml(params.correo)} · <strong>Tel:</strong> ${escapeHtml(params.telefono)}</p>
    <p style="margin-top: 20px;">
      <a href="${adminUrl}" style="background-color: #1f4d38; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">Revisar y Aprobar en el Panel</a>
    </p>
  </div>
</body></html>`;

    await this.send(env.ADMIN_NOTIFICATION_EMAIL, `🔔 Nueva Funeraria por Aprobar: ${params.nombreFuneraria}`, html);
  }

  async sendAltaDifuntoConfirmacion(params: {
    to: string;
    nombreDifunto: string;
    familia: string;
    difuntoId: string;
  }): Promise<void> {
    const memorialUrl = `${env.APP_URL}/memoriales/${params.difuntoId}`;
    const donacionesUrl = `${env.APP_URL}/donaciones?difunto=${params.difuntoId}`;
    const html = `<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; background-color: #f2ede0; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #1f4d38; padding: 24px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 22px;">🕊️ Memorial Digital Activo</h1>
    </div>
    <div style="padding: 28px; color: #1f4d38; line-height: 1.6;">
      <p>El servicio para <strong>${escapeHtml(params.nombreDifunto)}</strong> (Familia ${escapeHtml(params.familia)}) ya está activo en Blume.</p>
      <ul>
        <li><strong>Memorial en vivo (Pantalla):</strong> <a href="${memorialUrl}" style="color: #eb5966;">${memorialUrl}</a></li>
        <li><strong>Link directo de Donaciones:</strong> <a href="${donacionesUrl}" style="color: #eb5966;">${donacionesUrl}</a></li>
      </ul>
    </div>
  </div>
</body></html>`;

    await this.send(params.to, `🕯️ Memorial Digital Creado: ${params.nombreDifunto}`, html);
  }

  async sendReciboDonacion(params: {
    to: string;
    nombreDonante: string;
    nombreDifunto: string;
    familia: string;
    coronaNombre: string;
    mensaje: string;
    montoTotal: number;
    difuntoId: string;
  }): Promise<void> {
    const memorialUrl = `${env.APP_URL}/memoriales/${params.difuntoId}`;
    const html = `<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; background-color: #f2ede0; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #1f4d38; padding: 24px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0;">🕊️ Blume Condolencias</h1>
    </div>
    <div style="padding: 28px; color: #1f4d38; line-height: 1.6;">
      <h2 style="margin-top: 0;">¡Tu corona digital ha sido entregada! 💐</h2>
      <p>Gracias <strong>${escapeHtml(params.nombreDonante)}</strong> por acompañar a la familia <strong>${escapeHtml(params.familia)}</strong>.</p>
      <div style="background: #f2ede0; padding: 18px; border-radius: 12px; margin: 20px 0;">
        <p style="margin: 0;"><strong>En honor a:</strong> ${escapeHtml(params.nombreDifunto)}</p>
        <p style="margin: 6px 0 0 0;"><strong>Corona:</strong> ${escapeHtml(params.coronaNombre)}</p>
        <p style="margin: 6px 0 0 0;"><strong>Total pagado:</strong> $${params.montoTotal.toFixed(2)} MXN</p>
        <p style="margin: 6px 0 0 0;"><strong>Tu mensaje:</strong> <em>"${escapeHtml(params.mensaje)}"</em></p>
      </div>
      <div style="text-align: center; margin-top: 24px;">
        <a href="${memorialUrl}" style="background-color: #eb5966; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Ver Memorial en Vivo</a>
      </div>
    </div>
    <div style="background-color: #52243d; padding: 14px; text-align: center; color: #fff; font-size: 12px;">
      © Blume Condolencias
    </div>
  </div>
</body></html>`;

    await this.send(params.to, `💐 Gracias por tu Corona Digital en Honor a ${params.nombreDifunto}`, html);
  }
}
