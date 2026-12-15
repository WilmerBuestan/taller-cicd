import { compare, hash } from 'bcryptjs';

// Lab 04: se usa bcrypt (costo 12), el mismo algoritmo que valida /auth/login,
// para que un usuario creado por el CRUD tambien pueda autenticarse.
export async function hashPassword(password: string): Promise<string> {
  return await hash(password, 12);
}

export async function verificarPassword(
  password: string,
  guardado: string,
): Promise<boolean> {
  return await compare(password, guardado);
}
