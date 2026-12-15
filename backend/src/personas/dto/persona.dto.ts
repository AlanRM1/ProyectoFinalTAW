import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { TipoDocumento } from '../../common/enums.js';
import { limpiar, opcional, opcionalMayusculas, opcionalMinusculas } from '../../common/transforms.js';

export class CreatePersonaDto {
  @IsOptional() @IsEnum(TipoDocumento)
  tipoDocumento?: TipoDocumento; // por defecto CI

  @Transform(limpiar) @Matches(/^[0-9A-Za-z-]{4,20}$/, { message: 'El número de documento debe tener entre 4 y 20 caracteres' })
  numeroDocumento: string;

  @IsOptional() @Transform(opcionalMayusculas)
  @Matches(/^[0-9A-Z]{1,2}$/, { message: 'El complemento debe tener 1 o 2 caracteres (ej. 1A)' })
  complemento?: string | null;

  @Transform(limpiar) @IsString() @MinLength(2, { message: 'El nombre es muy corto' }) @MaxLength(150)
  nombreRazonSocial: string;

  @IsOptional() @Transform(opcionalMinusculas) @IsEmail({}, { message: 'Ingresa un correo válido' }) @MaxLength(120)
  email?: string;

  @IsOptional() @Transform(opcional) @Matches(/^[0-9+() -]{6,20}$/, { message: 'Ingresa un teléfono válido' })
  telefono?: string;
}

export class UpdatePersonaDto extends PartialType(CreatePersonaDto) {}

export class BuscarPersonaDto {
  @IsOptional() @IsEnum(TipoDocumento)
  tipoDocumento?: TipoDocumento;

  @Transform(limpiar) @Matches(/^[0-9A-Za-z-]{4,20}$/, { message: 'Ingresa el número de documento' })
  numero: string;

  @IsOptional() @Transform(opcionalMayusculas)
  complemento?: string;
}
