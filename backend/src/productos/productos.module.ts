import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from '../categorias/entities/categoria.entity.js';
import { InventarioModule } from '../inventario/inventario.module.js';
import { Producto } from './entities/producto.entity.js';
import { ProductosController } from './productos.controller.js';
import { ProductosService } from './productos.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Producto, Categoria]), InventarioModule],
  controllers: [ProductosController],
  providers: [ProductosService],
})
export class ProductosModule {}
