import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { RegisterDto } from '../auth/dto/auth.dto.js';
import { NivelFortaleza, evaluarFortaleza } from '../common/utils/fortaleza-password.js';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { TipoDocumento } from '../common/enums.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { UpdateUsuarioDto } from './dto/usuario.dto.js';
import { Empleado } from '../empleados/entities/empleado.entity.js';
import { Persona } from '../personas/entities/persona.entity.js';
import { Rol } from '../roles/entities/rol.entity.js';
import { Usuario } from './entities/usuario.entity.js';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
  ) {}

  private mapear(u: Usuario) {
    return {
      id: u.id,
      email: u.email,
      nombre: u.empleado?.persona?.nombreRazonSocial ?? null,
      cargo: u.empleado?.cargo ?? null,
      rol: u.rol?.nombre,
      estado: u.estado,
      intentosFallidos: u.intentosFallidos,
      bloqueadoHasta: u.bloqueadoHasta,
      bloqueado: !!u.bloqueadoHasta && u.bloqueadoHasta > new Date(),
      deletedAt: u.deletedAt,
    };
  }

  async listar(f: BusquedaDto) {
    const qb = this.repo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.rol', 'r')
      .leftJoinAndSelect('u.empleado', 'e')
      .leftJoinAndSelect('e.persona', 'p')
      .orderBy('p.nombreRazonSocial', 'ASC')
      .skip((f.page - 1) * f.limit)
      .take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('u.deletedAt IS NOT NULL');
    if (f.q) qb.andWhere('(u.email ILIKE :q OR p.nombreRazonSocial ILIKE :q)', { q: `%${escapeLike(f.q)}%` });
    const [data, total] = await qb.getManyAndCount();
    return paginado(data.map((u) => this.mapear(u)), total, f);
  }

  private async cargar(id: number) {
    const u = await this.repo.findOne({ where: { id }, relations: { rol: true, empleado: { persona: true } } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return u;
  }

  async obtener(id: number) {
    return this.mapear(await this.cargar(id));
  }

  /** Cambia rol o estado. Un administrador no puede cambiarse a si mismo (evita quedar sin acceso). */
  async actualizar(id: number, dto: UpdateUsuarioDto, actualUsuarioId: number) {
    if (id === actualUsuarioId) throw new BadRequestException('No puedes modificar tu propio rol o estado');
    const usuario = await this.cargar(id);
    if (dto.rol) usuario.rol = await this.dataSource.getRepository(Rol).findOneByOrFail({ nombre: dto.rol });
    if (dto.estado) usuario.estado = dto.estado;
    await this.repo.save(usuario);
    return this.obtener(id);
  }

  async desbloquear(id: number) {
    await this.cargar(id);
    await this.repo.update(id, { bloqueadoHasta: null, intentosFallidos: 0 });
    return this.obtener(id);
  }

  /** Valida y devuelve la fortaleza; rechaza las contraseñas DEBIL. */
  validarFortaleza(password: string) {
    const resultado = evaluarFortaleza(password);
    if (resultado.nivel === NivelFortaleza.DEBIL) {
      throw new BadRequestException({
        message: 'La contraseña es débil. ' + resultado.sugerencias.join('. '),
        fortaleza: resultado.nivel,
        sugerencias: resultado.sugerencias,
      });
    }
    return resultado;
  }

  /** Crea persona (o reutiliza la existente), empleado y usuario en una sola transaccion. */
  async registrar(dto: RegisterDto) {
    const fortaleza = this.validarFortaleza(dto.password);
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const complemento = dto.complemento ?? '';

    return this.dataSource.transaction(async (m) => {
      if (await m.findOne(Usuario, { where: { email: dto.email }, withDeleted: true })) {
        throw new ConflictException('Ya existe un usuario con ese correo');
      }

      let persona = await m.findOne(Persona, {
        where: { tipoDocumento: TipoDocumento.CI, numeroDocumento: dto.ci, complemento },
        withDeleted: true,
      });
      if (!persona) {
        persona = await m.save(
          m.create(Persona, {
            tipoDocumento: TipoDocumento.CI,
            numeroDocumento: dto.ci,
            complemento,
            nombreRazonSocial: dto.nombre,
            email: dto.email,
          }),
        );
      }

      const yaEmpleado = await m.findOne(Empleado, { where: { persona: { id: persona.id } }, withDeleted: true });
      if (yaEmpleado) throw new ConflictException('Esta persona ya está registrada como empleado');

      const empleado = await m.save(
        m.create(Empleado, { persona, cargo: dto.cargo, fechaIngreso: new Date().toISOString().slice(0, 10) }),
      );
      const rol = await m.findOneByOrFail(Rol, { nombre: dto.rol });
      const usuario = await m.save(m.create(Usuario, { empleado, rol, email: dto.email, passwordHash }));

      return {
        id: usuario.id,
        email: usuario.email,
        nombre: persona.nombreRazonSocial,
        rol: rol.nombre,
        fortaleza: fortaleza.nivel,
      };
    });
  }
}
