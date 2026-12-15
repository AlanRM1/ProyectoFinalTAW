import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporte: Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    if (host) {
      const puerto = Number(config.get('SMTP_PORT', 465));
      this.transporte = createTransport({
        host,
        port: puerto,
        secure: puerto === 465,
        auth: { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') },
      });
    }
  }

  async enviarRecuperacion(email: string, nombre: string, enlace: string, minutos: number) {
    if (!this.transporte) {
      // Modo desarrollo: sin SMTP configurado el enlace se muestra en la consola del backend.
      this.logger.warn(`SMTP no configurado. Enlace de recuperación para ${email}: ${enlace}`);
      return;
    }
    await this.transporte.sendMail({
      from: this.config.get('MAIL_FROM', 'Papelería <no-reply@papeleria.local>'),
      to: email,
      subject: 'Recuperación de contraseña',
      text: `Hola ${nombre}, usa este enlace para crear una nueva contraseña (vence en ${minutos} minutos): ${enlace}`,
      html: `<p>Hola ${escapar(nombre)},</p>
<p>Recibimos una solicitud para restablecer tu contraseña. El enlace vence en ${minutos} minutos.</p>
<p><a href="${escapar(enlace)}">Crear nueva contraseña</a></p>
<p>Si no fuiste tú, ignora este mensaje.</p>`,
    });
  }
}
