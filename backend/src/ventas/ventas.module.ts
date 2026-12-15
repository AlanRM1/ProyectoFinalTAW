import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FinanzasModule } from '../finanzas/finanzas.module.js';
import { InventarioModule } from '../inventario/inventario.module.js';
import { Venta } from './entities/venta.entity.js';
import { VentasController } from './ventas.controller.js';
import { VentasService } from './ventas.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Venta]), InventarioModule, FinanzasModule],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService],
})
export class VentasModule {}
