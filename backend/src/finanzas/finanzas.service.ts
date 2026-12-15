import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Compra } from '../compras/entities/compra.entity.js';
import { OrigenMovimiento, TipoMovimientoFinanciero } from '../common/enums.js';
import { aplicarRango, rango } from '../common/utils/fechas.js';
import { paginado, redondear } from '../common/utils/paginacion.js';
import { ServicioRealizado } from '../servicios/entities/servicio-realizado.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { Venta } from '../ventas/entities/venta.entity.js';
import { CreateMovimientoFinancieroDto, FiltroFinanzasDto } from './dto/finanzas.dto.js';
import { MovimientoFinanciero } from './entities/movimiento-financiero.entity.js';

export interface NuevoMovimiento {
  tipo: TipoMovimientoFinanciero;
  origen: OrigenMovimiento;
  concepto: string;
  monto: number;
  usuarioId: number;
  ventaId?: number;
  servicioId?: number;
  compraId?: number;
  fecha?: Date;
}

@Injectable()
export class FinanzasService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(MovimientoFinanciero) private readonly repo: Repository<MovimientoFinanciero>,
  ) {}

  /** Lo usan ventas, servicios y compras dentro de su transaccion. */
  registrar(m: EntityManager, d: NuevoMovimiento) {
    return m.save(
      m.create(MovimientoFinanciero, {
        tipo: d.tipo,
        origen: d.origen,
        concepto: d.concepto,
        monto: d.monto,
        usuario: { id: d.usuarioId } as Usuario,
        venta: d.ventaId ? ({ id: d.ventaId } as Venta) : null,
        servicio: d.servicioId ? ({ id: d.servicioId } as ServicioRealizado) : null,
        compra: d.compraId ? ({ id: d.compraId } as Compra) : null,
        ...(d.fecha ? { fecha: d.fecha } : {}),
      }),
    );
  }

  /** Marca como anulado el movimiento generado por una venta, servicio o compra. */
  async anularPorReferencia(m: EntityManager, columna: 'venta_id' | 'servicio_id' | 'compra_id', id: number) {
    await m.createQueryBuilder().update(MovimientoFinanciero).set({ anulado: true }).where(`${columna} = :id`, { id }).execute();
  }

  crearManual(dto: CreateMovimientoFinancieroDto, usuarioId: number) {
    const fecha = dto.fecha ? new Date(`${dto.fecha}T12:00:00.000-04:00`) : undefined;
    if (fecha && isNaN(fecha.getTime())) throw new BadRequestException('Fecha inválida');
    return this.ds.transaction((m) => this.registrar(m, { ...dto, fecha, usuarioId }));
  }

  async anularManual(id: number) {
    const mov = await this.repo.findOneBy({ id });
    if (!mov) throw new NotFoundException('Movimiento no encontrado');
    if (mov.origen !== OrigenMovimiento.GASTO && mov.origen !== OrigenMovimiento.OTRO) {
      throw new BadRequestException('Este movimiento proviene de una venta, servicio o compra: anula esa operación');
    }
    if (mov.anulado) throw new ConflictException('El movimiento ya está anulado');
    await this.repo.update(id, { anulado: true });
    return { mensaje: 'Movimiento anulado' };
  }

  async listar(f: FiltroFinanzasDto) {
    const qb = this.repo
      .createQueryBuilder('f')
      .withDeleted()
      .leftJoinAndSelect('f.usuario', 'u')
      .leftJoin('f.venta', 'v').addSelect('v.id')
      .leftJoin('f.servicio', 's').addSelect('s.id')
      .leftJoin('f.compra', 'c').addSelect('c.id')
      .orderBy('f.fecha', 'DESC')
      .addOrderBy('f.id', 'DESC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (!f.incluirAnulados) qb.andWhere('f.anulado = false');
    if (f.tipo) qb.andWhere('f.tipo = :tipo', { tipo: f.tipo });
    if (f.origen) qb.andWhere('f.origen = :origen', { origen: f.origen });
    aplicarRango(qb, 'f.fecha', rango(f.desde, f.hasta));

    const [data, total] = await qb.getManyAndCount();
    return paginado(
      data.map((x) => ({
        id: x.id, fecha: x.fecha, tipo: x.tipo, origen: x.origen, concepto: x.concepto, monto: x.monto,
        anulado: x.anulado, ventaId: x.venta?.id ?? null, servicioId: x.servicio?.id ?? null,
        compraId: x.compra?.id ?? null, usuario: x.usuario?.email ?? null,
      })),
      total,
      f,
    );
  }

  /** Ingresos, egresos y ganancia (ingresos - egresos) de un periodo, sin contar anulados. */
  async resumen(desde: Date, hasta: Date) {
    const filas: { origen: string; tipo: string; monto: string; movimientos: number }[] = await this.ds.query(
      `SELECT origen::text AS origen, tipo::text AS tipo, COALESCE(SUM(monto), 0) AS monto, COUNT(*)::int AS movimientos
         FROM movimientos_financieros
        WHERE anulado = false AND fecha >= $1 AND fecha <= $2
        GROUP BY origen, tipo ORDER BY tipo, origen`,
      [desde, hasta],
    );
    const porOrigen = filas.map((f) => ({ origen: f.origen, tipo: f.tipo, monto: Number(f.monto), movimientos: f.movimientos }));
    const suma = (tipo: string) => redondear(porOrigen.filter((f) => f.tipo === tipo).reduce((s, f) => s + f.monto, 0));
    const ingresos = suma('INGRESO');
    const egresos = suma('EGRESO');
    return { desde, hasta, ingresos, egresos, ganancia: redondear(ingresos - egresos), porOrigen };
  }
}
