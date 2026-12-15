import { IntersectionType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min, MaxLength, MinLength } from 'class-validator';
import { PaginacionDto } from '../../common/dto/paginacion.dto.js';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';
import { TipoMovimientoInventario } from '../../common/enums.js';
import { limpiar } from '../../common/transforms.js';

export class CreateMovimientoInventarioDto {
  @IsInt() @Min(1)
  productoId: number;

  @IsEnum(TipoMovimientoInventario)
  tipo: TipoMovimientoInventario;

  /** ENTRADA: unidades que ingresan. SALIDA: unidades que salen. AJUSTE: stock real contado. */
  @IsInt() @Min(0)
  cantidad: number;

  @Transform(limpiar) @IsString() @MinLength(3, { message: 'Indica el motivo del movimiento' }) @MaxLength(200)
  motivo: string;
}

export class FiltroMovimientosDto extends IntersectionType(PaginacionDto, RangoFechasDto) {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  productoId?: number;

  @IsOptional() @IsEnum(TipoMovimientoInventario)
  tipo?: TipoMovimientoInventario;
}
