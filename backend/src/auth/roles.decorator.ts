import { SetMetadata } from '@nestjs/common';

// Declara los roles que pueden acceder a una ruta o controlador
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
