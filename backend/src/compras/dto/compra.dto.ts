import { IntersectionType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';
import { PaginacionDto } from '../../common/dto/paginacion.dto.js';
import { limpiar } from '../../common/transforms.js';

export class ItemCompraDto {
  @IsInt() @Min(1)
  productoId: number;

  @IsInt() @Min(1, { message: 'La cantidad debe ser al menos 1' }) @Max(100000)
  cantidad: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El costo debe ser un número con hasta 2 decimales' }) @Min(0)
  costoUnitario: number;
}

export class CreateCompraDto {
  @Transform(limpiar) @IsString() @MinLength(2, { message: 'Indica el proveedor' }) @MaxLength(150)
  proveedor: string;

  @IsArray() @ArrayMinSize(1, { message: 'Agrega al menos un producto' }) @ArrayMaxSize(100)
  @ValidateNested({ each: true }) @Type(() => ItemCompraDto)
  items: ItemCompraDto[];
}

export class FiltroComprasDto extends IntersectionType(PaginacionDto, RangoFechasDto) {
  @IsOptional() @IsString() @MaxLength(100)
  proveedor?: string;
}
