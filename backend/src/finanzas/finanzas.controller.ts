import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { RangoFechasDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { hoyLocal, inicioMesLocal, rango } from '../common/utils/fechas.js';
import { CreateMovimientoFinancieroDto, FiltroFinanzasDto } from './dto/finanzas.dto.js';
import { FinanzasService } from './finanzas.service.js';

@ApiTags('Ingresos y egresos')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('finanzas')
export class FinanzasController {
  constructor(private readonly service: FinanzasService) {}

  @Get('movimientos')
  @ApiOperation({ summary: 'Libro de ingresos y egresos (excluye anulados salvo incluirAnulados=true)' })
  listar(@Query() filtros: FiltroFinanzasDto) { return this.service.listar(filtros); }

  @Post('movimientos')
  @ApiOperation({ summary: 'Registrar un gasto u otro movimiento manual' })
  crear(@Body() dto: CreateMovimientoFinancieroDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.crearManual(dto, actual.sub);
  }

  @Patch('movimientos/:id/anular')
  @ApiOperation({ summary: 'Anular un gasto/otro registrado a mano' })
  anular(@Param('id', ParseIntPipe) id: number) { return this.service.anularManual(id); }

  @Get('resumen')
  @ApiOperation({ summary: 'Ingresos, egresos y ganancia del periodo (por defecto, el mes actual)' })
  resumen(@Query() q: RangoFechasDto) {
    const r = rango(q.desde, q.hasta, { desde: inicioMesLocal(), hasta: hoyLocal() });
    return this.service.resumen(r.desde!, r.hasta!);
  }
}
