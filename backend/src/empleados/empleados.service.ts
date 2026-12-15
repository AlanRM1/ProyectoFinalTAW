import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { UpdateEmpleadoDto } from './dto/empleado.dto.js';
import { Empleado } from './entities/empleado.entity.js';

@Injectable()
export class EmpleadosService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(Empleado) private readonly repo: Repository<Empleado>,
  ) {}

  private mapear(e: Empleado) {
    return {
      id: e.id,
      cargo: e.cargo,
      direccion: e.direccion,
      fechaNacimiento: e.fechaNacimiento,
      fechaIngreso: e.fechaIngreso,
      deletedAt: e.deletedAt,
      persona: e.persona && {
        id: e.persona.id,
        tipoDocumento: e.persona.tipoDocumento,
        numeroDocumento: e.persona.numeroDocumento,
        complemento: e.persona.complemento,
        nombre: e.persona.nombreRazonSocial,
        email: e.persona.email,
        telefono: e.persona.telefono,
      },
      usuario: e.usuario && {
        id: e.usuario.id,
        email: e.usuario.email,
        rol: e.usuario.rol?.nombre,
        estado: e.usuario.estado,
        bloqueadoHasta: e.usuario.bloqueadoHasta,
      },
    };
  }

  async listar(f: BusquedaDto) {
    const qb = this.repo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.persona', 'p')
      .leftJoinAndSelect('e.usuario', 'u')
      .leftJoinAndSelect('u.rol', 'r')
      .orderBy('p.nombreRazonSocial', 'ASC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('e.deletedAt IS NOT NULL');
    if (f.q) {
      qb.andWhere('(p.nombreRazonSocial ILIKE :q OR p.numeroDocumento ILIKE :q OR e.cargo ILIKE :q)', {
        q: `%${escapeLike(f.q)}%`,
      });
    }
    const [data, total] = await qb.getManyAndCount();
    return paginado(data.map((e) => this.mapear(e)), total, f);
  }

  async obtener(id: number) {
    const e = await this.repo.findOne({ where: { id }, relations: { persona: true, usuario: { rol: true } } });
    if (!e) throw new NotFoundException('Empleado no encontrado');
    return this.mapear(e);
  }

  async actualizar(id: number, dto: UpdateEmpleadoDto) {
    const empleado = await this.repo.findOneBy({ id });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    await this.repo.save(Object.assign(empleado, dto));
    return this.obtener(id);
  }

  /** Elimina (logicamente) al empleado y su usuario: ya no podra iniciar sesion. */
  async eliminar(id: number, actualUsuarioId: number) {
    const empleado = await this.repo.findOne({ where: { id }, relations: { usuario: true } });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    if (empleado.usuario?.id === actualUsuarioId) {
      throw new BadRequestException('No puedes eliminar tu propia cuenta');
    }
    await this.ds.transaction(async (m) => {
      await m.softDelete(Empleado, id);
      if (empleado.usuario) await m.softDelete(Usuario, empleado.usuario.id);
    });
    return { mensaje: 'Empleado eliminado' };
  }

  async restaurar(id: number) {
    const empleado = await this.repo.findOne({
      where: { id }, withDeleted: true, relations: { persona: true, usuario: true },
    });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    if (!empleado.deletedAt) throw new ConflictException('El empleado no está eliminado');
    if (empleado.persona.deletedAt) throw new ConflictException('Su persona fue eliminada: restáurala primero');
    await this.ds.transaction(async (m) => {
      await m.restore(Empleado, id);
      if (empleado.usuario) await m.restore(Usuario, empleado.usuario.id);
    });
    return this.obtener(id);
  }
}
