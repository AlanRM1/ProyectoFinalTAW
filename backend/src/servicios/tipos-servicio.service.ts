import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { CreateTipoServicioDto, UpdateTipoServicioDto } from './dto/servicio.dto.js';
import { TipoServicio } from './entities/tipo-servicio.entity.js';

@Injectable()
export class TiposServicioService {
  constructor(@InjectRepository(TipoServicio) private readonly repo: Repository<TipoServicio>) {}

  async crear(dto: CreateTipoServicioDto) {
    await this.verificarNombre(dto.nombre);
    return this.repo.save(this.repo.create(dto));
  }

  async listar(f: BusquedaDto) {
    const qb = this.repo.createQueryBuilder('t').orderBy('t.nombre', 'ASC').skip((f.page - 1) * f.limit).take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('t.deletedAt IS NOT NULL');
    if (f.q) qb.andWhere('t.nombre ILIKE :q', { q: `%${escapeLike(f.q)}%` });
    const [data, total] = await qb.getManyAndCount();
    return paginado(data, total, f);
  }

  async obtener(id: number) {
    const tipo = await this.repo.findOneBy({ id });
    if (!tipo) throw new NotFoundException('Tipo de servicio no encontrado');
    return tipo;
  }

  async actualizar(id: number, dto: UpdateTipoServicioDto) {
    const tipo = await this.obtener(id);
    if (dto.nombre) await this.verificarNombre(dto.nombre, id);
    return this.repo.save(Object.assign(tipo, dto));
  }

  async eliminar(id: number) {
    await this.repo.softRemove(await this.obtener(id));
    return { mensaje: 'Tipo de servicio eliminado' };
  }

  async restaurar(id: number) {
    const tipo = await this.repo.findOne({ where: { id }, withDeleted: true });
    if (!tipo) throw new NotFoundException('Tipo de servicio no encontrado');
    if (!tipo.deletedAt) throw new ConflictException('El tipo de servicio no está eliminado');
    await this.verificarNombre(tipo.nombre, id);
    await this.repo.restore(id);
    return this.obtener(id);
  }

  private async verificarNombre(nombre: string, excluirId?: number) {
    const qb = this.repo.createQueryBuilder('t').where('LOWER(t.nombre) = LOWER(:nombre)', { nombre });
    if (excluirId) qb.andWhere('t.id != :excluirId', { excluirId });
    if (await qb.getExists()) throw new ConflictException('Ya existe un servicio con ese nombre');
  }
}
