import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';

export class IngresosEgresosDto extends RangoFechasDto {
  /** "mes" (por defecto: ultimos 6 meses) o "dia" (por defecto: mes actual). */
  @IsOptional() @IsIn(['dia', 'mes'], { message: 'agrupar debe ser "dia" o "mes"' })
  agrupar?: 'dia' | 'mes';
}

export class TopProductosDto extends RangoFechasDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit?: number;
}
