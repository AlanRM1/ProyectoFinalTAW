import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FinanzasModule } from '../finanzas/finanzas.module.js';
import { ServicioRealizado } from './entities/servicio-realizado.entity.js';
import { TipoServicio } from './entities/tipo-servicio.entity.js';
import { ServiciosController, TiposServicioController } from './servicios.controller.js';
import { ServiciosService } from './servicios.service.js';
import { TiposServicioService } from './tipos-servicio.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([TipoServicio, ServicioRealizado]), FinanzasModule],
  controllers: [TiposServicioController, ServiciosController],
  providers: [TiposServicioService, ServiciosService],
})
export class ServiciosModule {}
