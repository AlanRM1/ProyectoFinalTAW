import { IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { RangoFechasDto } from '../../common/dto/filtros.dto.js';
import { PaginacionDto } from '../../common/dto/paginacion.dto.js';
import { OrigenMovimiento, TipoMovimientoFinanciero } from '../../common/enums.js';
import { aBooleano, limpiar } from '../../common/transforms.js';
import { FORMATO_FECHA } from '../../common/utils/fechas.js';

export class CreateMovimientoFinancieroDto {
  @IsEnum(TipoMovimientoFinanciero)
  tipo: TipoMovimientoFinanciero;

  @IsIn([OrigenMovimiento.GASTO, OrigenMovimiento.OTRO], { message: 'Solo se registran a mano los orígenes GASTO u OTRO' })
  origen: OrigenMovimiento;

  @Transform(limpiar) @IsString() @MinLength(3, { message: 'Describe el concepto' }) @MaxLength(200)
  concepto: string;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01, { message: 'El monto debe ser mayor a 0' })
  monto: number;

  @IsOptional() @Matches(FORMATO_FECHA, { message: 'Usa el formato AAAA-MM-DD' })
  fecha?: string;
}

export class FiltroFinanzasDto extends IntersectionType(PaginacionDto, RangoFechasDto) {
  @IsOptional() @IsEnum(TipoMovimientoFinanciero)
  tipo?: TipoMovimientoFinanciero;

  @IsOptional() @IsEnum(OrigenMovimiento)
  origen?: OrigenMovimiento;

  @IsOptional() @Transform(aBooleano) @IsBoolean()
  incluirAnulados?: boolean;
}
