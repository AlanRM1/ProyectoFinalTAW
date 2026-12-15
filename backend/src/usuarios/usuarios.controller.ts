import { Body, Controller, HttpCode, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { UpdateUsuarioDto } from './dto/usuario.dto.js';
import { UsuariosService } from './usuarios.service.js';

@ApiTags('Usuarios')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly service: UsuariosService) {}

  @Get()
  listar(@Query() filtros: BusquedaDto) { return this.service.listar(filtros); }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Patch(':id')
  @ApiOperation({ summary: 'Cambiar rol o estado (ACTIVO/INACTIVO)' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUsuarioDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.actualizar(id, dto, actual.sub);
  }

  @Post(':id/desbloquear')
  @HttpCode(200)
  @ApiOperation({ summary: 'Levantar el bloqueo por intentos fallidos' })
  desbloquear(@Param('id', ParseIntPipe) id: number) { return this.service.desbloquear(id); }
}
