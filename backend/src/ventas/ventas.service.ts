import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { PayloadJwt } from '../common/decorators.js';
import {
  EstadoVenta, NombreRol, OrigenMovimiento, TipoMovimientoFinanciero, TipoMovimientoInventario,
} from '../common/enums.js';
import { aplicarRango, rango } from '../common/utils/fechas.js';
import { paginado, redondear } from '../common/utils/paginacion.js';
import { FinanzasService } from '../finanzas/finanzas.service.js';
import { InventarioService } from '../inventario/inventario.service.js';
import { Persona } from '../personas/entities/persona.entity.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { CreateVentaDto, FiltroVentasDto } from './dto/venta.dto.js';
import { DetalleVenta } from './entities/detalle-venta.entity.js';
import { Venta } from './entities/venta.entity.js';

@Injectable()
export class VentasService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(Venta) private readonly repo: Repository<Venta>,
    private readonly inventario: InventarioService,
    private readonly finanzas: FinanzasService,
  ) {}

  private mapear(v: Venta) {
    return {
      id: v.id,
      fecha: v.fecha,
      total: v.total,
      metodoPago: v.metodoPago,
      estado: v.estado,
      cliente: { personaId: v.persona?.id ?? null, documento: v.clienteDocumento, nombre: v.clienteNombre },
      vendedor: {
        id: v.usuario?.id,
        nombre: v.usuario?.empleado?.persona?.nombreRazonSocial ?? null,
        email: v.usuario?.email,
      },
      ...(v.detalles && {
        detalles: [...v.detalles]
          .sort((a, b) => a.id - b.id)
          .map((d) => ({
            productoId: d.producto.id, codigo: d.producto.codigo, nombre: d.producto.nombre,
            cantidad: d.cantidad, precioUnitario: d.precioUnitario, subtotal: d.subtotal,
          })),
      }),
    };
  }

  /** Si el mismo producto viene en varias lineas, se suman. Orden por id para evitar bloqueos cruzados. */
  private unificar(items: { productoId: number; cantidad: number }[]) {
    const mapa = new Map<number, number>();
    for (const i of items) mapa.set(i.productoId, (mapa.get(i.productoId) ?? 0) + i.cantidad);
    return [...mapa.entries()].map(([productoId, cantidad]) => ({ productoId, cantidad })).sort((a, b) => a.productoId - b.productoId);
  }

  /** Todo ocurre en UNA transaccion: venta + detalle + descuento de stock + ingreso. Si algo falla, nada se guarda. */
  async crear(dto: CreateVentaDto, actual: PayloadJwt) {
    const items = this.unificar(dto.items);

    const ventaId = await this.ds.transaction(async (m) => {
      // Se bloquean las filas de los productos (en orden por id) ANTES de insertar nada: dos ventas
      // simultaneas se ponen en fila en lugar de bloquearse mutuamente (deadlock).
      const productos = await m.find(Producto, {
        where: { id: In(items.map((i) => i.productoId)) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      const porId = new Map(productos.map((p) => [p.id, p]));
      for (const i of items) {
        if (!porId.has(i.productoId)) throw new BadRequestException(`El producto ${i.productoId} no existe o fue eliminado`);
      }

      let persona: Persona | null = null;
      if (dto.personaId) {
        persona = await m.findOneBy(Persona, { id: dto.personaId });
        if (!persona) throw new BadRequestException('El cliente no existe o fue eliminado');
      }

      const detalles = items.map((i) => {
        const p = porId.get(i.productoId)!;
        return m.create(DetalleVenta, {
          producto: { id: p.id } as Producto,
          cantidad: i.cantidad,
          precioUnitario: p.precioVenta, // el precio se copia: cambios futuros no alteran esta venta
          costoUnitario: p.costoCompra,
          subtotal: redondear(p.precioVenta * i.cantidad),
        });
      });
      const total = redondear(detalles.reduce((s, d) => s + d.subtotal, 0));

      const venta = await m.save(
        m.create(Venta, {
          persona,
          clienteDocumento: persona ? `${persona.numeroDocumento}${persona.complemento ? '-' + persona.complemento : ''}` : null,
          clienteNombre: persona?.nombreRazonSocial ?? null,
          usuario: { id: actual.sub } as Usuario,
          total,
          metodoPago: dto.metodoPago,
          detalles,
        }),
      );

      for (const i of items) {
        await this.inventario.moverStock(m, {
          productoId: i.productoId, tipo: TipoMovimientoInventario.SALIDA, cantidad: i.cantidad,
          motivo: `Venta #${venta.id}`, usuarioId: actual.sub,
        });
      }
      await this.finanzas.registrar(m, {
        tipo: TipoMovimientoFinanciero.INGRESO, origen: OrigenMovimiento.VENTA,
        concepto: `Venta #${venta.id}`, monto: total, usuarioId: actual.sub, ventaId: venta.id,
      });
      return venta.id;
    });

    return this.obtener(ventaId, actual);
  }

  async listar(f: FiltroVentasDto, actual: PayloadJwt) {
    const qb = this.repo
      .createQueryBuilder('v')
      .withDeleted()
      .leftJoinAndSelect('v.persona', 'cli')
      .leftJoinAndSelect('v.usuario', 'u')
      .leftJoinAndSelect('u.empleado', 'e')
      .leftJoinAndSelect('e.persona', 'vp')
      .orderBy('v.fecha', 'DESC')
      .addOrderBy('v.id', 'DESC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.metodoPago) qb.andWhere('v.metodoPago = :mp', { mp: f.metodoPago });
    if (f.estado) qb.andWhere('v.estado = :estado', { estado: f.estado });
    if (actual.rol === NombreRol.VENDEDOR) qb.andWhere('u.id = :uid', { uid: actual.sub });
    else if (f.usuarioId) qb.andWhere('u.id = :uid', { uid: f.usuarioId });
    aplicarRango(qb, 'v.fecha', rango(f.desde, f.hasta));

    const [data, total] = await qb.getManyAndCount();
    return paginado(data.map((v) => this.mapear(v)), total, f);
  }

  async obtener(id: number, actual: PayloadJwt) {
    const venta = await this.repo.findOne({
      where: { id },
      withDeleted: true,
      relations: { persona: true, usuario: { empleado: { persona: true } }, detalles: { producto: true } },
    });
    // Un vendedor solo puede ver sus propias ventas.
    if (!venta || (actual.rol === NombreRol.VENDEDOR && venta.usuario.id !== actual.sub)) {
      throw new NotFoundException('Venta no encontrada');
    }
    return this.mapear(venta);
  }

  /** Anular: la venta queda como ANULADA, el stock vuelve al inventario y el ingreso se anula. */
  async anular(id: number, actual: PayloadJwt) {
    await this.ds.transaction(async (m) => {
      const venta = await m.findOne(Venta, { where: { id }, relations: { detalles: { producto: true } } });
      if (!venta) throw new NotFoundException('Venta no encontrada');
      if (venta.estado === EstadoVenta.ANULADA) throw new ConflictException('La venta ya está anulada');

      await m.update(Venta, id, { estado: EstadoVenta.ANULADA });
      const detalles = [...venta.detalles].sort((a, b) => a.producto.id - b.producto.id);
      for (const d of detalles) {
        await this.inventario.moverStock(m, {
          productoId: d.producto.id, tipo: TipoMovimientoInventario.ENTRADA, cantidad: d.cantidad,
          motivo: `Anulación venta #${id}`, usuarioId: actual.sub,
        });
      }
      await this.finanzas.anularPorReferencia(m, 'venta_id', id);
    });
    return this.obtener(id, actual);
  }
}
