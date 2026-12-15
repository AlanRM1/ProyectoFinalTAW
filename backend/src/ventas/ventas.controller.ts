import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { NombreRol } from '../common/enums.js';
import { CreateVentaDto, FiltroVentasDto } from './dto/venta.dto.js';
import { VentasService } from './ventas.service.js';

@ApiTags('Ventas')
@ApiBearerAuth()
@Controller('ventas')
export class VentasController {
  constructor(private readonly service: VentasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar venta: descuenta stock y genera el ingreso en una sola transacción' })
  crear(@Body() dto: CreateVentaDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.crear(dto, actual);
  }

  @Get()
  @ApiOperation({ summary: 'Listar ventas (el vendedor solo ve las suyas)' })
  listar(@Query() f: FiltroVentasDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.listar(f, actual);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return this.service.obtener(id, actual);
  }

  @Roles(NombreRol.ADMIN) @Patch(':id/anular')
  @ApiOperation({ summary: 'Anular venta (repone el stock y anula el ingreso)' })
  anular(@Param('id', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return this.service.anular(id, actual);
  }
}
