import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateUsuarioDto } from './create-usuario.dto';

// La persona asociada no se puede cambiar
export class UpdateUsuarioDto extends PartialType(
  OmitType(CreateUsuarioDto, ['id_persona'] as const),
) {}
