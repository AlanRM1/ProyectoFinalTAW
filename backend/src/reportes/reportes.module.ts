import { Module } from '@nestjs/common';
import { FinanzasModule } from '../finanzas/finanzas.module.js';
import { VentasModule } from '../ventas/ventas.module.js';
import { PdfService } from './pdf.service.js';
import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';

@Module({
  imports: [FinanzasModule, VentasModule],
  controllers: [ReportesController],
  providers: [ReportesService, PdfService],
})
export class ReportesModule {}
