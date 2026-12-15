import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PayloadJwt } from '../common/decorators.js';
import { RangoFechasDto } from '../common/dto/filtros.dto.js';
import { finDia, formatoFechaHora, hoyLocal, inicioDia, inicioMesLocal, rango } from '../common/utils/fechas.js';
import { redondear } from '../common/utils/paginacion.js';
import { FinanzasService } from '../finanzas/finanzas.service.js';
import { VentasService } from '../ventas/ventas.service.js';
import { IngresosEgresosDto, TopProductosDto } from './dto/reportes.dto.js';
import { PdfService, bs } from './pdf.service.js';

const num = (v: unknown) => Number(v ?? 0);

@Injectable()
export class ReportesService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly finanzas: FinanzasService,
    private readonly ventas: VentasService,
    private readonly pdf: PdfService,
  ) {}

  /** Rango del query o, si falta, el mes actual. */
  private mesActual(q: RangoFechasDto) {
    const r = rango(q.desde, q.hasta, { desde: inicioMesLocal(), hasta: hoyLocal() });
    return { desde: r.desde!, hasta: r.hasta!, textoDesde: q.desde ?? inicioMesLocal(), textoHasta: q.hasta ?? hoyLocal() };
  }

  // ===================== ESTADISTICAS (para los graficos) =====================

  async dashboard() {
    const hoy = hoyLocal();
    const [ventasHoy] = await this.ds.query(
      `SELECT COUNT(*)::int AS cantidad, COALESCE(SUM(total), 0) AS total
         FROM ventas WHERE estado = 'COMPLETADA' AND fecha >= $1 AND fecha <= $2`,
      [inicioDia(hoy), finDia(hoy)],
    );
    const desde = inicioDia(inicioMesLocal());
    const hasta = finDia(hoy);
    const resumen = await this.finanzas.resumen(desde, hasta);
    const [margen] = await this.ds.query(
      `SELECT COALESCE(SUM((d.precio_unitario - d.costo_unitario) * d.cantidad), 0) AS margen
         FROM detalle_venta d JOIN ventas v ON v.id = d.venta_id
        WHERE v.estado = 'COMPLETADA' AND v.fecha >= $1 AND v.fecha <= $2`,
      [desde, hasta],
    );
    const [bajo] = await this.ds.query(
      `SELECT COUNT(*)::int AS n FROM productos WHERE deleted_at IS NULL AND stock_actual <= stock_minimo`,
    );
    return {
      ventasHoy: { cantidad: ventasHoy.cantidad, total: num(ventasHoy.total) },
      mes: {
        ingresos: resumen.ingresos, egresos: resumen.egresos, ganancia: resumen.ganancia,
        margenVentas: redondear(num(margen.margen)),
      },
      productosBajoStock: bajo.n,
    };
  }

  async ingresosEgresos(q: IngresosEgresosDto) {
    const agrupar = q.agrupar ?? 'mes';
    const r = rango(q.desde, q.hasta, {
      desde: agrupar === 'mes' ? inicioMesLocal(5) : inicioMesLocal(),
      hasta: hoyLocal(),
    });
    // La unidad y el formato salen de una lista fija (nunca del texto del usuario).
    const [unidad, formato] = agrupar === 'mes' ? ['month', 'YYYY-MM'] : ['day', 'YYYY-MM-DD'];
    const filas: { periodo: string; ingresos: string; egresos: string }[] = await this.ds.query(
      `SELECT to_char(date_trunc('${unidad}', fecha AT TIME ZONE 'America/La_Paz'), '${formato}') AS periodo,
              COALESCE(SUM(monto) FILTER (WHERE tipo = 'INGRESO'), 0) AS ingresos,
              COALESCE(SUM(monto) FILTER (WHERE tipo = 'EGRESO'), 0) AS egresos
         FROM movimientos_financieros
        WHERE anulado = false AND fecha >= $1 AND fecha <= $2
        GROUP BY 1 ORDER BY 1`,
      [r.desde, r.hasta],
    );
    return {
      agrupar,
      datos: filas.map((f) => ({
        periodo: f.periodo, ingresos: num(f.ingresos), egresos: num(f.egresos),
        ganancia: redondear(num(f.ingresos) - num(f.egresos)),
      })),
    };
  }

  async topProductos(q: TopProductosDto) {
    const r = this.mesActual(q);
    const filas = await this.ds.query(
      `SELECT p.id, p.codigo, p.nombre, SUM(d.cantidad)::int AS cantidad, SUM(d.subtotal) AS monto
         FROM detalle_venta d
         JOIN ventas v ON v.id = d.venta_id
         JOIN productos p ON p.id = d.producto_id
        WHERE v.estado = 'COMPLETADA' AND v.fecha >= $1 AND v.fecha <= $2
        GROUP BY p.id, p.codigo, p.nombre
        ORDER BY cantidad DESC, monto DESC LIMIT $3`,
      [r.desde, r.hasta, q.limit ?? 10],
    );
    return { desde: q.desde ?? r.textoDesde, hasta: q.hasta ?? r.textoHasta,
      datos: filas.map((f: any) => ({ ...f, monto: num(f.monto) })) };
  }

  async serviciosPorTipo(q: RangoFechasDto) {
    const r = this.mesActual(q);
    const filas = await this.ds.query(
      `SELECT t.nombre AS servicio, SUM(s.cantidad)::int AS cantidad, COUNT(*)::int AS registros, SUM(s.total) AS monto
         FROM servicios_realizados s JOIN tipos_servicio t ON t.id = s.tipo_servicio_id
        WHERE s.anulado = false AND s.fecha >= $1 AND s.fecha <= $2
        GROUP BY t.nombre ORDER BY monto DESC`,
      [r.desde, r.hasta],
    );
    return { desde: q.desde ?? r.textoDesde, hasta: q.hasta ?? r.textoHasta,
      datos: filas.map((f: any) => ({ ...f, monto: num(f.monto) })) };
  }

  async metodosPago(q: RangoFechasDto) {
    const r = this.mesActual(q);
    const filas = await this.ds.query(
      `SELECT metodo_pago, SUM(monto) AS monto, COUNT(*)::int AS transacciones FROM (
          SELECT metodo_pago::text AS metodo_pago, total AS monto FROM ventas
           WHERE estado = 'COMPLETADA' AND fecha >= $1 AND fecha <= $2
          UNION ALL
          SELECT metodo_pago::text, total FROM servicios_realizados
           WHERE anulado = false AND fecha >= $1 AND fecha <= $2) x
        GROUP BY metodo_pago ORDER BY monto DESC`,
      [r.desde, r.hasta],
    );
    return { desde: q.desde ?? r.textoDesde, hasta: q.hasta ?? r.textoHasta,
      datos: filas.map((f: any) => ({ metodoPago: f.metodo_pago, monto: num(f.monto), transacciones: f.transacciones })) };
  }

  // ===================== REPORTES PDF =====================

  async pdfVentas(q: RangoFechasDto) {
    const r = this.mesActual(q);
    const filas: any[] = await this.ds.query(
      `SELECT v.id, v.fecha, v.total, v.metodo_pago, COALESCE(v.cliente_nombre, 'Sin nombre') AS cliente,
              per.nombre_razon_social AS vendedor
         FROM ventas v
         JOIN usuarios u ON u.id = v.usuario_id
         JOIN empleados e ON e.id = u.empleado_id
         JOIN personas per ON per.id = e.persona_id
        WHERE v.estado = 'COMPLETADA' AND v.fecha >= $1 AND v.fecha <= $2
        ORDER BY v.fecha`,
      [r.desde, r.hasta],
    );
    const total = redondear(filas.reduce((s, f) => s + num(f.total), 0));
    return this.pdf.generar((doc) => {
      this.pdf.encabezado(doc, 'Reporte de ventas', `Del ${r.textoDesde} al ${r.textoHasta} (solo ventas completadas)`);
      this.pdf.tabla(
        doc,
        [
          { titulo: 'N°', ancho: 35 }, { titulo: 'Fecha', ancho: 105 }, { titulo: 'Vendedor', ancho: 120 },
          { titulo: 'Cliente', ancho: 125 }, { titulo: 'Método', ancho: 70 }, { titulo: 'Total', ancho: 76, alinear: 'right' },
        ],
        filas.map((f) => [`#${f.id}`, formatoFechaHora(new Date(f.fecha)), f.vendedor, f.cliente, f.metodo_pago, bs(num(f.total))]),
      );
      this.pdf.total(doc, `Ventas: ${filas.length}  |  Total vendido`, bs(total));
    });
  }

  async pdfInventario() {
    const filas: any[] = await this.ds.query(
      `SELECT p.codigo, p.nombre, c.nombre AS categoria, p.stock_actual, p.stock_minimo, p.costo_compra, p.precio_venta
         FROM productos p JOIN categorias c ON c.id = p.categoria_id
        WHERE p.deleted_at IS NULL ORDER BY c.nombre, p.nombre`,
    );
    const valor = redondear(filas.reduce((s, f) => s + f.stock_actual * num(f.costo_compra), 0));
    const bajos = filas.filter((f) => f.stock_actual <= f.stock_minimo).length;
    return this.pdf.generar((doc) => {
      this.pdf.encabezado(doc, 'Reporte de inventario', `${filas.length} producto(s) activos  |  ${bajos} con stock bajo (en rojo)`);
      this.pdf.tabla(
        doc,
        [
          { titulo: 'Código', ancho: 55 }, { titulo: 'Producto', ancho: 140 }, { titulo: 'Categoría', ancho: 85 },
          { titulo: 'Stock', ancho: 38, alinear: 'right' }, { titulo: 'Mín.', ancho: 32, alinear: 'right' },
          { titulo: 'Costo', ancho: 55, alinear: 'right' }, { titulo: 'Precio', ancho: 55, alinear: 'right' },
          { titulo: 'Valor', ancho: 71, alinear: 'right' },
        ],
        filas.map((f) => {
          const color = f.stock_actual <= f.stock_minimo ? '#c0392b' : '#000';
          return [
            f.codigo, f.nombre, f.categoria, { texto: String(f.stock_actual), color }, String(f.stock_minimo),
            bs(num(f.costo_compra)), bs(num(f.precio_venta)), bs(f.stock_actual * num(f.costo_compra)),
          ];
        }),
      );
      this.pdf.total(doc, 'Valor del inventario (a costo)', bs(valor));
    });
  }

  async pdfFinanzas(q: RangoFechasDto) {
    const r = this.mesActual(q);
    const resumen = await this.finanzas.resumen(r.desde, r.hasta);
    const movs: any[] = await this.ds.query(
      `SELECT fecha, tipo::text AS tipo, origen::text AS origen, concepto, monto
         FROM movimientos_financieros WHERE anulado = false AND fecha >= $1 AND fecha <= $2 ORDER BY fecha`,
      [r.desde, r.hasta],
    );
    return this.pdf.generar((doc) => {
      this.pdf.encabezado(doc, 'Reporte de ingresos y egresos', `Del ${r.textoDesde} al ${r.textoHasta}`);
      this.pdf.tabla(
        doc,
        [{ titulo: 'Concepto', ancho: 300 }, { titulo: 'Monto', ancho: 231, alinear: 'right' }],
        [
          ['Total ingresos', { texto: bs(resumen.ingresos), color: '#1e7e34' }],
          ['Total egresos', { texto: bs(resumen.egresos), color: '#c0392b' }],
          ['Ganancia (ingresos - egresos)', { texto: bs(resumen.ganancia), color: resumen.ganancia >= 0 ? '#1e7e34' : '#c0392b' }],
        ],
      );
      doc.moveDown(1).font('Helvetica-Bold').fontSize(11).text('Detalle de movimientos');
      doc.moveDown(0.4);
      this.pdf.tabla(
        doc,
        [
          { titulo: 'Fecha', ancho: 100 }, { titulo: 'Tipo', ancho: 60 }, { titulo: 'Origen', ancho: 70 },
          { titulo: 'Concepto', ancho: 221 }, { titulo: 'Monto', ancho: 80, alinear: 'right' },
        ],
        movs.map((m) => [
          formatoFechaHora(new Date(m.fecha)), m.tipo, m.origen, m.concepto,
          { texto: bs(num(m.monto)), color: m.tipo === 'INGRESO' ? '#1e7e34' : '#c0392b' },
        ]),
      );
    });
  }

  async pdfComprobante(ventaId: number, actual: PayloadJwt) {
    const v = await this.ventas.obtener(ventaId, actual); // valida que el vendedor solo vea las suyas
    const ancho = 226.77; // 80 mm
    const alto = 250 + v.detalles!.length * 32;
    return this.pdf.generar(
      (doc) => {
        const w = ancho - 24;
        doc.font('Helvetica-Bold').fontSize(13).text(this.pdf.negocio, { align: 'center' });
        doc.font('Helvetica').fontSize(9).text('COMPROBANTE DE VENTA', { align: 'center' });
        doc.moveDown(0.5).fontSize(8);
        doc.text(`N°: ${v.id}`).text(`Fecha: ${formatoFechaHora(new Date(v.fecha))}`);
        doc.text(`Cliente: ${v.cliente.nombre ?? 'Sin nombre'}`);
        if (v.cliente.documento) doc.text(`CI/NIT: ${v.cliente.documento}`);
        doc.text(`Atendido por: ${v.vendedor.nombre ?? v.vendedor.email}`);
        doc.moveDown(0.4).text('-'.repeat(46));
        for (const d of v.detalles!) {
          doc.font('Helvetica-Bold').text(d.nombre, { width: w });
          doc.font('Helvetica').text(`${d.cantidad} x ${bs(d.precioUnitario)}`, { continued: true, width: w })
            .text(bs(d.subtotal), { align: 'right', width: w });
        }
        doc.moveDown(0.2).text('-'.repeat(46));
        doc.font('Helvetica-Bold').fontSize(11).text(`TOTAL: ${bs(v.total)}`, { align: 'right', width: w });
        doc.font('Helvetica').fontSize(8).text(`Pago: ${v.metodoPago}`, { align: 'right', width: w });
        if (v.estado === 'ANULADA') doc.moveDown(0.5).font('Helvetica-Bold').fontSize(12).fillColor('#c0392b').text('*** ANULADA ***', { align: 'center' });
        doc.moveDown(1).fillColor('#000').font('Helvetica').fontSize(8).text('¡Gracias por su compra!', { align: 'center' });
      },
      { size: [ancho, alto], margen: 12, paginar: false },
    );
  }
}
