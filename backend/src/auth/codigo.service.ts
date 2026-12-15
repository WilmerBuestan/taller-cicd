import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

@Injectable()
export class CodigoService {
  constructor(private readonly config: ConfigService) {}

  // Codigo aleatorio de seis digitos (incluye ceros a la izquierda)
  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  // Resumen HMAC-SHA-256 con OTP_PEPPER: el codigo nunca se guarda en texto plano
  resumen(codigo: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('OTP_PEPPER'))
      .update(codigo)
      .digest('hex');
  }

  // Comparacion en tiempo constante para no filtrar informacion por tiempos
  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen))
      return false;
    return timingSafeEqual(
      Buffer.from(this.resumen(codigo), 'hex'),
      Buffer.from(resumen, 'hex'),
    );
  }
}
