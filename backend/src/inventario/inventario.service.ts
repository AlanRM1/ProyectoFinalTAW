import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { TipoMovimientoInventario } from '../common/enums.js';
import { aplicarRango, rango } from '../common/utils/fechas.js';
import { paginado } from '../common/utils/paginacion.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { CreateMovimientoInventarioDto, FiltroMovimientosDto } from './dto/inventario.dto.js';
import { MovimientoInventario } from './entities/movimiento-inventario.entity.js';

export interface MovimientoStock {
  productoId: number;
  tipo: TipoMovimientoInventario;
  cantidad: number;
  motivo: string;
  usuarioId: number;
}

@Injectable()
export class InventarioService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(MovimientoInventario) private readonly movimientos: Repository<MovimientoInventario>,
  ) {}

  /**
   * Unico punto donde cambia el stock (ventas, compras, anulaciones y ajustes lo usan).
   * Debe ejecutarse dentro de una transaccion: bloquea la fila del producto para que dos
   * ventas simultaneas no puedan vender la misma ultima unidad.
   * En movimientos_inventario "cantidad" se guarda con signo (SALIDA = negativa).
   */
  async moverStock(m: EntityManager, p: MovimientoStock) {
    const producto = await m.findOne(Producto, {
      where: { id: p.productoId },
      withDeleted: true, // permite reponer stock al anular una venta de un producto ya eliminado
      lock: { mode: 'pessimistic_write' },
    });
    if (!producto) throw new NotFoundException(`Producto ${p.productoId} no encontrado`);

    let delta: number;
    if (p.tipo === TipoMovimientoInventario.ENTRADA) delta = p.cantidad;
    else if (p.tipo === TipoMovimientoInventario.SALIDA) delta = -p.cantidad;
    else delta = p.cantidad - producto.stockActual; // AJUSTE: cantidad = stock real contado

    const nuevoStock = producto.stockActual + delta;
    if (nuevoStock < 0) {
      throw new BadRequestException(
        `Stock insuficiente de "${producto.nombre}": disponible ${producto.stockActual}, solicitado ${p.cantidad}`,
      );
    }
    if (delta === 0) throw new BadRequestException('El stock ya tiene ese valor, no hay nada que ajustar');

    await m.update(Producto, producto.id, { stockActual: nuevoStock });
    await m.save(
      m.create(MovimientoInventario, {
        producto: { id: producto.id } as Producto,
        tipo: p.tipo,
        cantidad: delta,
        motivo: p.motivo,
        usuario: { id: p.usuarioId } as Usuario,
      }),
    );
    return { id: producto.id, codigo: producto.codigo, nombre: producto.nombre, stockAnterior: producto.stockActual, stockActual: nuevoStock };
  }

  registrarManual(dto: CreateMovimientoInventarioDto, usuarioId: number) {
    if (dto.tipo !== TipoMovimientoInventario.AJUSTE && dto.cantidad < 1) {
      throw new BadRequestException('La cantidad debe ser al menos 1');
    }
    return this.ds.transaction((m) => this.moverStock(m, { ...dto, usuarioId }));
  }

  async listar(f: FiltroMovimientosDto) {
    const qb = this.movimientos
      .createQueryBuilder('mi')
      .withDeleted()
      .leftJoinAndSelect('mi.producto', 'p')
      .leftJoinAndSelect('mi.usuario', 'u')
      .orderBy('mi.createdAt', 'DESC')
      .addOrderBy('mi.id', 'DESC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.productoId) qb.andWhere('p.id = :pid', { pid: f.productoId });
    if (f.tipo) qb.andWhere('mi.tipo = :tipo', { tipo: f.tipo });
    aplicarRango(qb, 'mi.createdAt', rango(f.desde, f.hasta));

    const [data, total] = await qb.getManyAndCount();
    return paginado(
      data.map((x) => ({
        id: x.id,
        fecha: x.createdAt,
        producto: { id: x.producto.id, codigo: x.producto.codigo, nombre: x.producto.nombre },
        tipo: x.tipo,
        cantidad: x.cantidad,
        motivo: x.motivo,
        usuario: x.usuario?.email ?? null,
      })),
      total,
      f,
    );
  }
}
