import { Controller, Get, Param, ParseIntPipe, Query, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual, type PayloadJwt } from '../common/decorators.js';
import { RangoFechasDto } from '../common/dto/filtros.dto.js';
import { NombreRol } from '../common/enums.js';
import { IngresosEgresosDto, TopProductosDto } from './dto/reportes.dto.js';
import { ReportesService } from './reportes.service.js';

const pdf = (buffer: Buffer, nombre: string) =>
  new StreamableFile(buffer, { type: 'application/pdf', disposition: `inline; filename="${nombre}.pdf"`, length: buffer.length });

@ApiTags('Reportes y estadísticas')
@ApiBearerAuth()
@Roles(NombreRol.ADMIN)
@Controller('reportes')
export class ReportesController {
  constructor(private readonly service: ReportesService) {}

  // ---- Estadisticas (datos para los graficos del front) ----
  @Get('dashboard')
  @ApiOperation({ summary: 'Indicadores: ventas de hoy, ingresos/egresos/ganancia del mes, bajo stock' })
  dashboard() { return this.service.dashboard(); }

  @Get('estadisticas/ingresos-egresos')
  @ApiOperation({ summary: 'Ingresos vs egresos por mes o por día (gráfico de barras/líneas)' })
  ingresosEgresos(@Query() q: IngresosEgresosDto) { return this.service.ingresosEgresos(q); }

  @Get('estadisticas/top-productos')
  @ApiOperation({ summary: 'Productos más vendidos' })
  topProductos(@Query() q: TopProductosDto) { return this.service.topProductos(q); }

  @Get('estadisticas/servicios')
  @ApiOperation({ summary: 'Servicios realizados por tipo' })
  servicios(@Query() q: RangoFechasDto) { return this.service.serviciosPorTipo(q); }

  @Get('estadisticas/metodos-pago')
  @ApiOperation({ summary: 'Distribución de cobros por método de pago (gráfico circular)' })
  metodosPago(@Query() q: RangoFechasDto) { return this.service.metodosPago(q); }

  // ---- PDF ----
  @Get('pdf/ventas')
  @ApiOperation({ summary: 'PDF: ventas del periodo' })
  async pdfVentas(@Query() q: RangoFechasDto) { return pdf(await this.service.pdfVentas(q), 'reporte-ventas'); }

  @Get('pdf/inventario')
  @ApiOperation({ summary: 'PDF: inventario valorizado (stock bajo en rojo)' })
  async pdfInventario() { return pdf(await this.service.pdfInventario(), 'reporte-inventario'); }

  @Get('pdf/finanzas')
  @ApiOperation({ summary: 'PDF: ingresos, egresos y ganancia del periodo' })
  async pdfFinanzas(@Query() q: RangoFechasDto) { return pdf(await this.service.pdfFinanzas(q), 'reporte-finanzas'); }

  @Roles(NombreRol.ADMIN, NombreRol.VENDEDOR)
  @Get('pdf/comprobante/:ventaId')
  @ApiOperation({ summary: 'PDF: comprobante de una venta (el vendedor solo las suyas)' })
  async comprobante(@Param('ventaId', ParseIntPipe) id: number, @UsuarioActual() actual: PayloadJwt) {
    return pdf(await this.service.pdfComprobante(id, actual), `comprobante-${id}`);
  }
}
