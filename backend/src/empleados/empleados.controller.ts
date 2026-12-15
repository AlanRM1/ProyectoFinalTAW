import { Body, Controller, HttpCode, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { UpdateEmpleadoDto } from './dto/empleado.dto.js';
import { EmpleadosService } from './empleados.service.js';

@ApiTags('Empleados')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('empleados')
export class EmpleadosController {
  constructor(private readonly service: EmpleadosService) {}

  @Get()
  listar(@Query() filtros: BusquedaDto) { return this.service.listar(filtros); }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEmpleadoDto) {
    return this.service.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica del empleado y su usuario' })
  eliminar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return this.service.eliminar(id, actual.sub);
  }

  @Post(':id/restaurar') @HttpCode(200)
  restaurar(@Param('id', ParseIntPipe) id: number) { return this.service.restaurar(id); }
}
