import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { NombreRol } from '../common/enums.js';
import { ComprasService } from './compras.service.js';
import { CreateCompraDto, FiltroComprasDto } from './dto/compra.dto.js';

@ApiTags('Compras (reposición)')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('compras')
export class ComprasController {
  constructor(private readonly service: ComprasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar compra: aumenta stock, actualiza costo y genera el egreso' })
  crear(@Body() dto: CreateCompraDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.crear(dto, actual);
  }

  @Get() listar(@Query() f: FiltroComprasDto) { return this.service.listar(f); }
  @Get(':id') obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }
}
