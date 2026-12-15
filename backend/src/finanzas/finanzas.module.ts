import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MovimientoFinanciero } from './entities/movimiento-financiero.entity.js';
import { FinanzasController } from './finanzas.controller.js';
import { FinanzasService } from './finanzas.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([MovimientoFinanciero])],
  controllers: [FinanzasController],
  providers: [FinanzasService],
  exports: [FinanzasService],
})
export class FinanzasModule {}
