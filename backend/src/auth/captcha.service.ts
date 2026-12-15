import {
  BadRequestException, HttpException, Injectable, Logger, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const URL_VERIFICACION = 'https://www.google.com/recaptcha/api/siteverify';

@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  private readonly habilitado: boolean;
  private readonly secreto: string;

  constructor(config: ConfigService) {
    this.habilitado = config.get('RECAPTCHA_ENABLED', 'true') !== 'false';
    this.secreto = config.get<string>('RECAPTCHA_SECRET', '');
    if (this.habilitado && !this.secreto) {
      throw new Error('Falta RECAPTCHA_SECRET en el .env (o usa RECAPTCHA_ENABLED=false solo para desarrollo)');
    }
    if (!this.habilitado) this.logger.warn('reCAPTCHA DESHABILITADO (solo para desarrollo)');
  }

  async verificar(token: string | undefined, ip: string): Promise<void> {
    if (!this.habilitado) return;
    if (!token) throw new BadRequestException('Completa el CAPTCHA');

    try {
      const respuesta = await fetch(URL_VERIFICACION, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: this.secreto, response: token, remoteip: ip }),
        signal: AbortSignal.timeout(5000),
      });
      const datos = (await respuesta.json()) as { success: boolean; 'error-codes'?: string[] };
      if (!datos.success) {
        this.logger.warn(`CAPTCHA rechazado: ${datos['error-codes']?.join(', ') ?? 'sin detalle'}`);
        throw new BadRequestException('CAPTCHA inválido o expirado, inténtalo de nuevo');
      }
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`No se pudo contactar a reCAPTCHA: ${(error as Error).message}`);
      throw new ServiceUnavailableException('No se pudo validar el CAPTCHA, inténtalo de nuevo en unos segundos');
    }
  }
}
