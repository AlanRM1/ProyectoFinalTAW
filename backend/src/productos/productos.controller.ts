import { Body, Controller, HttpCode, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { NombreRol } from '../common/enums.js';
import { CreateProductoDto, FiltroProductosDto, UpdateProductoDto } from './dto/producto.dto.js';
import { ProductosService } from './productos.service.js';

@ApiTags('Productos')
@ApiBearerAuth()
@Controller('productos')
export class ProductosController {
  constructor(private readonly service: ProductosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar productos (filtros: q, categoriaId, bajoStock, eliminados)' })
  listar(@Query() filtros: FiltroProductosDto) { return this.service.listar(filtros); }

  @Get('bajo-stock')
  @ApiOperation({ summary: 'Alerta: productos con stock igual o menor al mínimo' })
  bajoStock() { return this.service.bajoStock(); }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) { return this.service.obtener(id); }

  @Roles(NombreRol.ADMIN) @Post()
  crear(@Body() dto: CreateProductoDto, @UsuarioActual() actual: PayloadJwt) {
    return this.service.crear(dto, actual.sub);
  }

  @Roles(NombreRol.ADMIN) @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductoDto) {
    return this.service.actualizar(id, dto);
  }

  @Roles(NombreRol.ADMIN) @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica' })
  eliminar(@Param('id', ParseIntPipe) id: number) { return this.service.eliminar(id); }

  @Roles(NombreRol.ADMIN) @Post(':id/restaurar') @HttpCode(200)
  restaurar(@Param('id', ParseIntPipe) id: number) { return this.service.restaurar(id); }
}
