import { IntersectionType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsInt, IsOptional, Max, Min, ValidateNested,
} from 'class-validator';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';
import { PaginacionDto } from '../../common/dto/paginacion.dto.js';
import { EstadoVenta, MetodoPago } from '../../common/enums.js';

export class ItemVentaDto {
  @IsInt() @Min(1)
  productoId: number;

  @IsInt() @Min(1, { message: 'La cantidad debe ser al menos 1' }) @Max(100000)
  cantidad: number;
}

export class CreateVentaDto {
  /** Cliente opcional (venta "sin nombre" si no se envia). */
  @IsOptional() @IsInt() @Min(1)
  personaId?: number;

  @IsEnum(MetodoPago, { message: 'Método de pago inválido' })
  metodoPago: MetodoPago;

  @IsArray() @ArrayMinSize(1, { message: 'Agrega al menos un producto' }) @ArrayMaxSize(100)
  @ValidateNested({ each: true }) @Type(() => ItemVentaDto)
  items: ItemVentaDto[];
}

export class FiltroVentasDto extends IntersectionType(PaginacionDto, RangoFechasDto) {
  @IsOptional() @IsEnum(MetodoPago)
  metodoPago?: MetodoPago;

  @IsOptional() @IsEnum(EstadoVenta)
  estado?: EstadoVenta;

  /** Solo para ADMIN: filtrar por vendedor. */
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  usuarioId?: number;
}
