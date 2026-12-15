import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength, MinLength,
} from 'class-validator';
import { NombreRol } from '../../common/enums.js';

const limpiar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const minusculas = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value);
const mayusculas = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
// Un campo opcional vacio ("") llega como undefined, para que @IsOptional lo ignore.
const opcionalMayusculas = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() || undefined : value;

export class LoginDto {
  @ApiProperty({ example: 'admin@papeleria.com' })
  @Transform(minusculas) @IsEmail({}, { message: 'Ingresa un correo válido' })
  email: string;

  @ApiProperty({ example: 'Admin#2026Papel' })
  @IsString() @IsNotEmpty({ message: 'Ingresa tu contraseña' }) @MaxLength(64)
  password: string;

  @ApiPropertyOptional({ description: 'Token devuelto por el widget reCAPTCHA del front' })
  @IsOptional() @IsString()
  captchaToken?: string;
}

export class RegisterDto {
  @ApiProperty({ example: '12345678' })
  @Transform(limpiar) @Matches(/^\d{5,10}$/, { message: 'El CI debe tener entre 5 y 10 dígitos' })
  ci: string;

  @ApiPropertyOptional({ example: '1A', description: 'Complemento del CI, si tiene' })
  @IsOptional() @Transform(opcionalMayusculas)
  @Matches(/^[0-9A-Z]{1,2}$/, { message: 'El complemento debe tener 1 o 2 caracteres (ej. 1A)' })
  complemento?: string;

  @ApiProperty({ example: 'María Pérez Quispe' })
  @Transform(limpiar) @IsString() @MinLength(3, { message: 'El nombre es muy corto' }) @MaxLength(150)
  nombre: string;

  @ApiProperty({ example: 'Vendedor' })
  @Transform(limpiar) @IsString() @MinLength(3) @MaxLength(80)
  cargo: string;

  @ApiProperty({ example: 'maria@papeleria.com' })
  @Transform(minusculas) @IsEmail({}, { message: 'Ingresa un correo válido' }) @MaxLength(120)
  email: string;

  @ApiProperty({ example: 'Venta#2026Papel', description: 'Se rechaza si su fortaleza es DEBIL' })
  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(64, { message: 'La contraseña no puede superar 64 caracteres' })
  password: string;

  @ApiProperty({ enum: NombreRol })
  @IsEnum(NombreRol, { message: 'Rol inválido' })
  rol: NombreRol;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'maria@papeleria.com' })
  @Transform(minusculas) @IsEmail({}, { message: 'Ingresa un correo válido' })
  email: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  captchaToken?: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Token recibido por correo (64 caracteres hexadecimales)' })
  @IsString() @Length(64, 64, { message: 'Enlace inválido' })
  token: string;

  @ApiProperty({ example: 'NuevaClave#2026' })
  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' }) @MaxLength(64)
  nuevaPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty() @IsString() @IsNotEmpty({ message: 'Ingresa tu contraseña actual' }) @MaxLength(64)
  passwordActual: string;

  @ApiProperty({ example: 'NuevaClave#2026' })
  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' }) @MaxLength(64)
  passwordNueva: string;
}
