import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusquedaDto } from '../common/dto/filtros.dto.js';
import { TipoDocumento } from '../common/enums.js';
import { escapeLike, paginado } from '../common/utils/paginacion.js';
import { BuscarPersonaDto, CreatePersonaDto, UpdatePersonaDto } from './dto/persona.dto.js';
import { Persona } from './entities/persona.entity.js';

@Injectable()
export class PersonasService {
  constructor(@InjectRepository(Persona) private readonly repo: Repository<Persona>) {}

  async crear(dto: CreatePersonaDto) {
    const tipo = dto.tipoDocumento ?? TipoDocumento.CI;
    const complemento = dto.complemento ?? '';
    this.validarDocumento(tipo, dto.numeroDocumento);
    await this.verificarDuplicado(tipo, dto.numeroDocumento, complemento);
    return this.repo.save(this.repo.create({ ...dto, tipoDocumento: tipo, complemento }));
  }

  /** Busqueda exacta por documento: la usa el front al escribir el CI/NIT en una venta. */
  async buscar(q: BuscarPersonaDto) {
    const persona = await this.repo.findOne({
      where: {
        tipoDocumento: q.tipoDocumento ?? TipoDocumento.CI,
        numeroDocumento: q.numero,
        complemento: q.complemento ?? '',
      },
      relations: { empleado: true },
    });
    if (!persona) throw new NotFoundException('No hay una persona registrada con ese documento');
    const { empleado, ...datos } = persona;
    return { ...datos, esEmpleado: !!empleado };
  }

  async listar(f: BusquedaDto) {
    const qb = this.repo.createQueryBuilder('p').orderBy('p.nombreRazonSocial', 'ASC').skip((f.page - 1) * f.limit).take(f.limit);
    if (f.eliminados) qb.withDeleted().andWhere('p.deletedAt IS NOT NULL');
    if (f.q) {
      qb.andWhere('(p.nombreRazonSocial ILIKE :q OR p.numeroDocumento ILIKE :q)', { q: `%${escapeLike(f.q)}%` });
    }
    const [data, total] = await qb.getManyAndCount();
    return paginado(data, total, f);
  }

  async obtener(id: number) {
    const persona = await this.repo.findOneBy({ id });
    if (!persona) throw new NotFoundException('Persona no encontrada');
    return persona;
  }

  async actualizar(id: number, dto: UpdatePersonaDto) {
    const persona = await this.obtener(id);
    const tipo = dto.tipoDocumento ?? persona.tipoDocumento;
    const numero = dto.numeroDocumento ?? persona.numeroDocumento;
    const complemento = dto.complemento === undefined ? persona.complemento : (dto.complemento ?? '');
    if (tipo !== persona.tipoDocumento || numero !== persona.numeroDocumento || complemento !== persona.complemento) {
      this.validarDocumento(tipo, numero);
      await this.verificarDuplicado(tipo, numero, complemento, id);
    }
    return this.repo.save(Object.assign(persona, dto, { tipoDocumento: tipo, numeroDocumento: numero, complemento }));
  }

  async eliminar(id: number) {
    const persona = await this.repo.findOne({ where: { id }, relations: { empleado: true } });
    if (!persona) throw new NotFoundException('Persona no encontrada');
    if (persona.empleado) throw new ConflictException('Es un empleado activo: elimina primero al empleado');
    await this.repo.softRemove(persona);
    return { mensaje: 'Persona eliminada' };
  }

  async restaurar(id: number) {
    const persona = await this.repo.findOne({ where: { id }, withDeleted: true });
    if (!persona) throw new NotFoundException('Persona no encontrada');
    if (!persona.deletedAt) throw new ConflictException('La persona no está eliminada');
    await this.repo.restore(id);
    return this.obtener(id);
  }

  private validarDocumento(tipo: TipoDocumento, numero: string) {
    if ((tipo === TipoDocumento.CI || tipo === TipoDocumento.NIT) && !/^\d{4,12}$/.test(numero)) {
      throw new BadRequestException(`El ${tipo} solo debe contener dígitos (4 a 12)`);
    }
  }

  private async verificarDuplicado(tipo: TipoDocumento, numero: string, complemento: string, excluirId?: number) {
    const existente = await this.repo.findOne({
      where: { tipoDocumento: tipo, numeroDocumento: numero, complemento },
      withDeleted: true,
    });
    if (existente && existente.id !== excluirId) {
      throw new ConflictException(
        existente.deletedAt
          ? 'Existe una persona eliminada con ese documento: restáurala en lugar de crearla de nuevo'
          : 'Ya existe una persona con ese documento',
      );
    }
  }
}
