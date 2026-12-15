import { Body, Controller, HttpCode, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { CategoriasService } from './categorias.service.js';
import { CreateCategoriaDto, UpdateCategoriaDto } from './dto/categoria.dto.js';

@ApiTags('Categorías')
@ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly service: CategoriasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar categorías (?eliminados=true para ver las eliminadas)' })
  listar(@Query() filtros: BusquedaDto) { return this.service.listar(filtros); }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Roles(NombreRol.ADMIN) @Post()
  crear(@Body() dto: CreateCategoriaDto) { return this.service.crear(dto); }

  @Roles(NombreRol.ADMIN) @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoriaDto) {
    return this.service.actualizar(id, dto);
  }

  @Roles(NombreRol.ADMIN) @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica' })
  eliminar(@Param('id', ParseIntPipe) id: number) { return this.service.eliminar(id); }

  @Roles(NombreRol.ADMIN) @Post(':id/restaurar') @HttpCode(200)
  restaurar(@Param('id', ParseIntPipe) id: number) { return this.service.restaurar(id); }
}
