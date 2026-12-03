import { PartialType } from '@nestjs/mapped-types';
import { CreatePersonaDto } from './create-persona.dto';

// Hereda los campos y las reglas del DTO de registro, todos opcionales
export class UpdatePersonaDto extends PartialType(CreatePersonaDto) {}
