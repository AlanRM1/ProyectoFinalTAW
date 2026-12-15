import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { CreateCategoriaDto, UpdateCategoriaDto } from './dto/categoria.dto.js';
import { Categoria } from './entities/categoria.entity.js';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria) private readonly repo: Repository<Categoria>,
    @InjectRepository(Producto) private readonly productos: Repository<Producto>,
  ) {}

  async crear(dto: CreateCategoriaDto) {
    await this.verificarNombre(dto.nombre);
    return this.repo.save(this.repo.create(dto));
  }

  async listar(f: BusquedaDto) {
    const qb = this.repo.createQueryBuilder('c').orderBy('c.nombre', 'ASC').skip((f.page - 1) * f.limit).take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('c.deletedAt IS NOT NULL');
    if (f.q) qb.andWhere('c.nombre ILIKE :q', { q: `%${escapeLike(f.q)}%` });
    const [data, total] = await qb.getManyAndCount();
    return paginado(data, total, f);
  }

  async obtener(id: number) {
    const categoria = await this.repo.findOneBy({ id });
    if (!categoria) throw new NotFoundException('Categoría no encontrada');
    return categoria;
  }

  async actualizar(id: number, dto: UpdateCategoriaDto) {
    const categoria = await this.obtener(id);
    if (dto.nombre) await this.verificarNombre(dto.nombre, id);
    return this.repo.save(Object.assign(categoria, dto));
  }

  /** Eliminacion logica (deleted_at). */
  async eliminar(id: number) {
    const categoria = await this.obtener(id);
    const activos = await this.productos.count({ where: { categoria: { id } } });
    if (activos > 0) {
      throw new ConflictException(`No se puede eliminar: tiene ${activos} producto(s) activo(s)`);
    }
    await this.repo.softRemove(categoria);
    return { mensaje: 'Categoría eliminada' };
  }

  async restaurar(id: number) {
    const categoria = await this.repo.findOne({ where: { id }, withDeleted: true });
    if (!categoria) throw new NotFoundException('Categoría no encontrada');
    if (!categoria.deletedAt) throw new ConflictException('La categoría no está eliminada');
    await this.verificarNombre(categoria.nombre, id);
    await this.repo.restore(id);
    return this.obtener(id);
  }

  private async verificarNombre(nombre: string, excluirId?: number) {
    const qb = this.repo.createQueryBuilder('c').where('LOWER(c.nombre) = LOWER(:nombre)', { nombre });
    if (excluirId) qb.andWhere('c.id != :excluirId', { excluirId });
    if (await qb.getExists()) throw new ConflictException('Ya existe una categoría con ese nombre');
  }
}
