import { IntersectionType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';
import { PaginacionDto } from '../../common/dto/paginacion.dto.js';
import { MetodoPago } from '../../common/enums.js';
import { aBooleano, limpiar, opcional } from '../../common/transforms.js';

export class CreateTipoServicioDto {
  @Transform(limpiar) @IsString() @MinLength(2, { message: 'El nombre es muy corto' }) @MaxLength(100)
  nombre: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número con hasta 2 decimales' })
  @Min(0.01, { message: 'El precio debe ser mayor a 0' })
  precioBase: number;
}

export class UpdateTipoServicioDto extends PartialType(CreateTipoServicioDto) {}

export class CreateServicioDto {
  @IsInt() @Min(1)
  tipoServicioId: number;

  @IsInt() @Min(1, { message: 'La cantidad debe ser al menos 1' }) @Max(100000)
  cantidad: number;

  /** Si no se envia, se usa el precio base del tipo de servicio. */
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01)
  precioUnitario?: number;

  @IsEnum(MetodoPago, { message: 'Método de pago inválido' })
  metodoPago: MetodoPago;

  @IsOptional() @IsInt() @Min(1)
  personaId?: number;

  @IsOptional() @Transform(opcional) @IsString() @MaxLength(300)
  descripcion?: string;
}

export class FiltroServiciosDto extends IntersectionType(PaginacionDto, RangoFechasDto) {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  tipoServicioId?: number;

  @IsOptional() @IsEnum(MetodoPago)
  metodoPago?: MetodoPago;

  @IsOptional() @Transform(aBooleano) @IsBoolean()
  incluirAnulados?: boolean;
}
