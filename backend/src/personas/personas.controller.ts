import { Body, Controller, HttpCode, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { BuscarPersonaDto, CreatePersonaDto, UpdatePersonaDto } from './dto/persona.dto.js';
import { PersonasService } from './personas.service.js';

@ApiTags('Personas (clientes)')
@ApiBearerAuth()
@Controller('personas')
export class PersonasController {
  constructor(private readonly service: PersonasService) {}

  @Get()
  listar(@Query() filtros: BusquedaDto) { return this.service.listar(filtros); }

  @Get('buscar')
  @ApiOperation({ summary: 'Buscar por documento (ej. ?numero=12345678&complemento=1A)' })
  buscar(@Query() q: BuscarPersonaDto) { return this.service.buscar(q); }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Post()
  crear(@Body() dto: CreatePersonaDto) { return this.service.crear(dto); }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePersonaDto) {
    return this.service.actualizar(id, dto);
  }

  @Roles(NombreRol.ADMIN) @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica' })
  eliminar(@Param('id', ParseIntPipe) id: number) { return this.service.eliminar(id); }

  @Roles(NombreRol.ADMIN) @Post(':id/restaurar') @HttpCode(200)
  restaurar(@Param('id', ParseIntPipe) id: number) { return this.service.restaurar(id); }
}
