import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  longitud: number,
) => Promise<Buffer>;

// Formato guardado: sal:hash (hexadecimal)
export async function hashPassword(password: string): Promise<string> {
  const sal = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, sal, 64);
  return `${sal}:${hash.toString('hex')}`;
}

export async function verificarPassword(
  password: string,
  guardado: string,
): Promise<boolean> {
  const [sal, hash] = guardado.split(':');
  const calculado = await scryptAsync(password, sal, 64);
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}
