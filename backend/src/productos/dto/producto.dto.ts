import { OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsInt, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, MinLength,
} from 'class-validator';
import { BusquedaDto } from '../../common/dto/filtros.dto.js';
import { aBooleano, limpiar, mayusculas, opcional } from '../../common/transforms.js';

export class CreateProductoDto {
  @Transform(mayusculas)
  @Matches(/^[A-Z0-9._-]{1,30}$/, { message: 'El código solo admite letras, números, punto, guion y guion bajo (máx. 30)' })
  codigo: string;

  @Transform(limpiar) @IsString() @MinLength(2, { message: 'El nombre es muy corto' }) @MaxLength(120)
  nombre: string;

  @IsOptional() @Transform(opcional) @IsString() @MaxLength(300)
  descripcion?: string;

  @IsInt({ message: 'Selecciona una categoría' }) @Min(1)
  categoriaId: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El costo debe ser un número con hasta 2 decimales' }) @Min(0)
  costoCompra: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número con hasta 2 decimales' }) @Min(0)
  precioVenta: number;

  /** Si es mayor a 0 se registra un movimiento de ENTRADA "Stock inicial". */
  @IsOptional() @IsInt() @Min(0)
  stockInicial?: number;

  @IsOptional() @IsInt() @Min(0)
  stockMinimo?: number;
}

// El stock no se edita aqui: cambia solo con ventas, compras o movimientos de inventario.
export class UpdateProductoDto extends PartialType(OmitType(CreateProductoDto, ['stockInicial'] as const)) {}

export class FiltroProductosDto extends BusquedaDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  categoriaId?: number;

  @IsOptional() @Transform(aBooleano) @IsBoolean()
  bajoStock?: boolean;
}
