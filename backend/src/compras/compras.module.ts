import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FinanzasModule } from '../finanzas/finanzas.module.js';
import { InventarioModule } from '../inventario/inventario.module.js';
import { ComprasController } from './compras.controller.js';
import { ComprasService } from './compras.service.js';
import { Compra } from './entities/compra.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Compra]), InventarioModule, FinanzasModule],
  controllers: [ComprasController],
  providers: [ComprasService],
})
export class ComprasModule {}
