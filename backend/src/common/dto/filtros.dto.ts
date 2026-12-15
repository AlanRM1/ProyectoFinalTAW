import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { aBooleano } from '../transforms.js';
import { FORMATO_FECHA } from '../utils/fechas.js';
import { PaginacionDto } from './paginacion.dto.js';

export class RangoFechasDto {
  @IsOptional() @Matches(FORMATO_FECHA, { message: 'Usa el formato AAAA-MM-DD' })
  desde?: string;

  @IsOptional() @Matches(FORMATO_FECHA, { message: 'Usa el formato AAAA-MM-DD' })
  hasta?: string;
}

/** Paginacion + texto de busqueda + ver registros eliminados (eliminacion logica). */
export class BusquedaDto extends PaginacionDto {
  @IsOptional() @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @Transform(aBooleano) @IsBoolean()
  eliminados?: boolean;
}
