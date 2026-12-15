import { Body, Controller, HttpCode, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import {
  CreateServicioDto, CreateTipoServicioDto, FiltroServiciosDto, UpdateTipoServicioDto,
} from './dto/servicio.dto.js';
import { ServiciosService } from './servicios.service.js';
import { TiposServicioService } from './tipos-servicio.service.js';

@ApiTags('Tipos de servicio')
@ApiBearerAuth()
@Controller('tipos-servicio')
export class TiposServicioController {
  constructor(private readonly service: TiposServicioService) {}

  @Get() listar(@Query() f: BusquedaDto) { return this.service.listar(f); }
  @Get(':id') obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Roles(NombreRol.ADMIN) @Post()
  crear(@Body() dto: CreateTipoServicioDto) { return this.service.crear(dto); }

  @Roles(NombreRol.ADMIN) @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTipoServicioDto) {
    return this.service.actualizar(id, dto);
  }

  @Roles(NombreRol.ADMIN) @Delete(':id') @ApiOperation({ summary: 'Eliminación lógica' })
  eliminar(@Param('id', ParseIntPipe) id: number) { return this.service.eliminar(id); }

  @Roles(NombreRol.ADMIN) @Post(':id/restaurar') @HttpCode(200)
  restaurar(@Param('id', ParseIntPipe) id: number) { return this.service.restaurar(id); }
}

@ApiTags('Servicios e impresiones')
@ApiBearerAuth()
@Controller('servicios')
export class ServiciosController {
  constructor(private readonly service: ServiciosService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un servicio realizado (genera el ingreso automáticamente)' })
  crear(@Body() dto: CreateServicioDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.crear(dto, actual);
  }

  @Get()
  @ApiOperation({ summary: 'Listar servicios (el vendedor solo ve los suyos)' })
  listar(@Query() f: FiltroServiciosDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.listar(f, actual);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return this.service.obtener(id, actual);
  }

  @Roles(NombreRol.ADMIN) @Patch(':id/anular')
  @ApiOperation({ summary: 'Anular servicio (también anula su ingreso)' })
  anular(@Param('id', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return this.service.anular(id, actual);
  }
}
