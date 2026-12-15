import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { NombreRol } from '../common/enums.js';
import { CreateMovimientoInventarioDto, FiltroMovimientosDto } from './dto/inventario.dto.js';
import { InventarioService } from './inventario.service.js';

@ApiTags('Inventario')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('inventario')
export class InventarioController {
  constructor(private readonly service: InventarioService) {}

  @Post('movimientos')
  @ApiOperation({
    summary: 'Registrar entrada, salida o ajuste de stock',
    description: 'ENTRADA suma, SALIDA resta y AJUSTE fija el stock real contado.',
  })
  registrar(@Body() dto: CreateMovimientoInventarioDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.registrarManual(dto, actual.sub);
  }

  @Get('movimientos')
  @ApiOperation({ summary: 'Historial de movimientos de inventario' })
  listar(@Query() filtros: FiltroMovimientosDto) { return this.service.listar(filtros); }
}
