import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Categoria } from '../categorias/entities/categoria.entity.js';
import { TipoMovimientoInventario } from '../common/enums.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { InventarioService } from '../inventario/inventario.service.js';
import { CreateProductoDto, FiltroProductosDto, UpdateProductoDto } from './dto/producto.dto.js';
import { Producto } from './entities/producto.entity.js';

@Injectable()
export class ProductosService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(Producto) private readonly repo: Repository<Producto>,
    @InjectRepository(Categoria) private readonly categorias: Repository<Categoria>,
    private readonly inventario: InventarioService,
  ) {}

  async crear(dto: CreateProductoDto, usuarioId: number) {
    await this.verificarCodigo(dto.codigo);
    const categoria = await this.categoriaValida(dto.categoriaId);
    const { stockInicial = 0, categoriaId: _c, ...datos } = dto;

    const id = await this.ds.transaction(async (m) => {
      const producto = await m.save(m.create(Producto, { ...datos, categoria, stockActual: 0 }));
      if (stockInicial > 0) {
        await this.inventario.moverStock(m, {
          productoId: producto.id, tipo: TipoMovimientoInventario.ENTRADA,
          cantidad: stockInicial, motivo: 'Stock inicial', usuarioId,
        });
      }
      return producto.id;
    });
    return this.obtener(id);
  }

  async listar(f: FiltroProductosDto) {
    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.categoria', 'c')
      .orderBy('p.nombre', 'ASC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('p.deletedAt IS NOT NULL');
    if (f.categoriaId) qb.andWhere('c.id = :cid', { cid: f.categoriaId });
    if (f.bajoStock) qb.andWhere('p.stockActual <= p.stockMinimo');
    if (f.q) {
      qb.andWhere('(p.nombre ILIKE :q OR p.codigo ILIKE :q)', { q: `%${escapeLike(f.q)}%` });
    }
    const [data, total] = await qb.getManyAndCount();
    return paginado(data, total, f);
  }

  /** Alerta de bajo stock: productos con stock_actual <= stock_minimo. */
  async bajoStock() {
    const data = await this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.categoria', 'c')
      .where('p.stockActual <= p.stockMinimo')
      .orderBy('(p.stockActual - p.stockMinimo)', 'ASC')
      .addOrderBy('p.nombre', 'ASC')
      .getMany();
    return { total: data.length, data };
  }

  async obtener(id: number) {
    const producto = await this.repo.findOne({ where: { id }, relations: { categoria: true } });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return producto;
  }

  async actualizar(id: number, dto: UpdateProductoDto) {
    const producto = await this.obtener(id);
    const { categoriaId, ...datos } = dto;
    if (datos.codigo && datos.codigo !== producto.codigo) await this.verificarCodigo(datos.codigo, id);
    if (categoriaId) producto.categoria = await this.categoriaValida(categoriaId);
    await this.repo.save(Object.assign(producto, datos));
    return this.obtener(id);
  }

  /** Eliminacion logica: el producto desaparece de los listados pero su historial se conserva. */
  async eliminar(id: number) {
    const producto = await this.obtener(id);
    await this.repo.softRemove(producto);
    return { mensaje: 'Producto eliminado' };
  }

  async restaurar(id: number) {
    const producto = await this.repo.findOne({ where: { id }, withDeleted: true, relations: { categoria: true } });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    if (!producto.deletedAt) throw new ConflictException('El producto no está eliminado');
    const categoria = await this.categorias.findOneBy({ id: producto.categoria.id });
    if (!categoria) throw new ConflictException('Su categoría fue eliminada: restaura la categoría primero');
    await this.repo.restore(id);
    return this.obtener(id);
  }

  private async categoriaValida(id: number) {
    const categoria = await this.categorias.findOneBy({ id });
    if (!categoria) throw new BadRequestException('La categoría no existe o fue eliminada');
    return categoria;
  }

  private async verificarCodigo(codigo: string, excluirId?: number) {
    const existente = await this.repo.findOne({ where: { codigo }, withDeleted: true });
    if (existente && existente.id !== excluirId) {
      throw new ConflictException(
        existente.deletedAt
          ? 'Existe un producto eliminado con ese código: restáuralo en lugar de crearlo de nuevo'
          : 'Ya existe un producto con ese código',
      );
    }
  }
}
