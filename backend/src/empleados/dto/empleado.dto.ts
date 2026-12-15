import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { limpiar, opcional } from '../../common/transforms.js';
import { FORMATO_FECHA } from '../../common/utils/fechas.js';

export class UpdateEmpleadoDto {
  @IsOptional() @Transform(limpiar) @IsString() @MinLength(3) @MaxLength(80)
  cargo?: string;

  @IsOptional() @Transform(opcional) @IsString() @MaxLength(200)
  direccion?: string;

  @IsOptional() @Transform(opcional) @Matches(FORMATO_FECHA, { message: 'Usa el formato AAAA-MM-DD' })
  fechaNacimiento?: string;

  @IsOptional() @Transform(opcional) @Matches(FORMATO_FECHA, { message: 'Usa el formato AAAA-MM-DD' })
  fechaIngreso?: string;
}
