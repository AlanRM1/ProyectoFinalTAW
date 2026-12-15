import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { PayloadJwt } from '../common/decorators.js';
import { OrigenMovimiento, TipoMovimientoFinanciero, TipoMovimientoInventario } from '../common/enums.js';
import { aplicarRango, rango } from '../common/utils/fechas.js';
import { escapeLike, paginado, redondear } from '../common/utils/paginacion.js';
import { FinanzasService } from '../finanzas/finanzas.service.js';
import { InventarioService } from '../inventario/inventario.service.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { CreateCompraDto, FiltroComprasDto } from './dto/compra.dto.js';
import { Compra } from './entities/compra.entity.js';
import { DetalleCompra } from './entities/detalle-compra.entity.js';

@Injectable()
export class ComprasService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(Compra) private readonly repo: Repository<Compra>,
    private readonly inventario: InventarioService,
    private readonly finanzas: FinanzasService,
  ) {}

  private mapear(c: Compra) {
    return {
      id: c.id,
      fecha: c.fecha,
      proveedor: c.proveedor,
      total: c.total,
      registradoPor: c.usuario?.empleado?.persona?.nombreRazonSocial ?? c.usuario?.email ?? null,
      ...(c.detalles && {
        detalles: [...c.detalles].sort((a, b) => a.id - b.id).map((d) => ({
          productoId: d.producto.id, codigo: d.producto.codigo, nombre: d.producto.nombre,
          cantidad: d.cantidad, costoUnitario: d.costoUnitario, subtotal: d.subtotal,
        })),
      }),
    };
  }

  /** Compra (reposicion): suma stock, actualiza el costo del producto y genera el egreso. */
  async crear(dto: CreateCompraDto, actual: PayloadJwt) {
    const id = await this.ds.transaction(async (m) => {
      const ids = [...new Set(dto.items.map((i) => i.productoId))].sort((a, b) => a - b);
      // Bloqueo previo en orden por id (evita deadlocks con ventas simultaneas).
      const encontrados = await m.find(Producto, {
        where: { id: In(ids) }, order: { id: 'ASC' }, lock: { mode: 'pessimistic_write' },
      });
      if (encontrados.length !== ids.length) {
        throw new BadRequestException('Algún producto no existe o fue eliminado');
      }

      const detalles = dto.items.map((i) =>
        m.create(DetalleCompra, {
          producto: { id: i.productoId } as Producto,
          cantidad: i.cantidad,
          costoUnitario: i.costoUnitario,
          subtotal: redondear(i.cantidad * i.costoUnitario),
        }),
      );
      const total = redondear(detalles.reduce((s, d) => s + d.subtotal, 0));
      const compra = await m.save(
        m.create(Compra, { proveedor: dto.proveedor, total, usuario: { id: actual.sub } as Usuario, detalles }),
      );

      const ordenados = [...dto.items].sort((a, b) => a.productoId - b.productoId);
      for (const i of ordenados) {
        await this.inventario.moverStock(m, {
          productoId: i.productoId, tipo: TipoMovimientoInventario.ENTRADA, cantidad: i.cantidad,
          motivo: `Compra #${compra.id}`, usuarioId: actual.sub,
        });
        await m.update(Producto, i.productoId, { costoCompra: i.costoUnitario }); // ultimo costo de adquisicion
      }
      await this.finanzas.registrar(m, {
        tipo: TipoMovimientoFinanciero.EGRESO, origen: OrigenMovimiento.COMPRA,
        concepto: `Compra a ${dto.proveedor} #${compra.id}`, monto: total, usuarioId: actual.sub, compraId: compra.id,
      });
      return compra.id;
    });
    return this.obtener(id);
  }

  async listar(f: FiltroComprasDto) {
    const qb = this.repo
      .createQueryBuilder('c')
      .withDeleted()
      .leftJoinAndSelect('c.usuario', 'u')
      .leftJoinAndSelect('u.empleado', 'e')
      .leftJoinAndSelect('e.persona', 'p')
      .orderBy('c.fecha', 'DESC')
      .addOrderBy('c.id', 'DESC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.proveedor) qb.andWhere('c.proveedor ILIKE :prov', { prov: `%${escapeLike(f.proveedor)}%` });
    aplicarRango(qb, 'c.fecha', rango(f.desde, f.hasta));
    const [data, total] = await qb.getManyAndCount();
    return paginado(data.map((c) => this.mapear(c)), total, f);
  }

  async obtener(id: number) {
    const compra = await this.repo.findOne({
      where: { id }, withDeleted: true,
      relations: { usuario: { empleado: { persona: true } }, detalles: { producto: true } },
    });
    if (!compra) throw new NotFoundException('Compra no encontrada');
    return this.mapear(compra);
  }
}
