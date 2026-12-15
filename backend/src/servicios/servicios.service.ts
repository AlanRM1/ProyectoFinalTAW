import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PayloadJwt } from '../common/decorators.js';
import { NombreRol, OrigenMovimiento, TipoMovimientoFinanciero } from '../common/enums.js';
import { aplicarRango, rango } from '../common/utils/fechas.js';
import { paginado, redondear } from '../common/utils/paginacion.js';
import { FinanzasService } from '../finanzas/finanzas.service.js';
import { Persona } from '../personas/entities/persona.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { CreateServicioDto, FiltroServiciosDto } from './dto/servicio.dto.js';
import { ServicioRealizado } from './entities/servicio-realizado.entity.js';
import { TipoServicio } from './entities/tipo-servicio.entity.js';

@Injectable()
export class ServiciosService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(ServicioRealizado) private readonly repo: Repository<ServicioRealizado>,
    private readonly finanzas: FinanzasService,
  ) {}

  private mapear(s: ServicioRealizado) {
    return {
      id: s.id,
      fecha: s.fecha,
      tipoServicio: { id: s.tipoServicio.id, nombre: s.tipoServicio.nombre },
      cantidad: s.cantidad,
      precioUnitario: s.precioUnitario,
      total: s.total,
      metodoPago: s.metodoPago,
      descripcion: s.descripcion,
      anulado: s.anulado,
      cliente: s.persona
        ? { id: s.persona.id, documento: `${s.persona.numeroDocumento}${s.persona.complemento ? '-' + s.persona.complemento : ''}`, nombre: s.persona.nombreRazonSocial }
        : null,
      registradoPor: s.usuario?.empleado?.persona?.nombreRazonSocial ?? s.usuario?.email ?? null,
    };
  }

  private consulta() {
    return this.repo
      .createQueryBuilder('s')
      .withDeleted()
      .leftJoinAndSelect('s.tipoServicio', 't')
      .leftJoinAndSelect('s.persona', 'cli')
      .leftJoinAndSelect('s.usuario', 'u')
      .leftJoinAndSelect('u.empleado', 'e')
      .leftJoinAndSelect('e.persona', 'vp');
  }

  async crear(dto: CreateServicioDto, actual: PayloadJwt) {
    const id = await this.ds.transaction(async (m) => {
      const tipo = await m.findOneBy(TipoServicio, { id: dto.tipoServicioId });
      if (!tipo) throw new BadRequestException('El tipo de servicio no existe o fue eliminado');
      if (dto.personaId && !(await m.findOneBy(Persona, { id: dto.personaId }))) {
        throw new BadRequestException('El cliente no existe');
      }
      const precioUnitario = dto.precioUnitario ?? tipo.precioBase;
      const total = redondear(precioUnitario * dto.cantidad);

      const servicio = await m.save(
        m.create(ServicioRealizado, {
          tipoServicio: tipo,
          persona: dto.personaId ? ({ id: dto.personaId } as Persona) : null,
          usuario: { id: actual.sub } as Usuario,
          cantidad: dto.cantidad,
          precioUnitario,
          total,
          metodoPago: dto.metodoPago,
          descripcion: dto.descripcion ?? null,
        }),
      );
      await this.finanzas.registrar(m, {
        tipo: TipoMovimientoFinanciero.INGRESO, origen: OrigenMovimiento.SERVICIO,
        concepto: `Servicio: ${tipo.nombre} x${dto.cantidad}`, monto: total,
        usuarioId: actual.sub, servicioId: servicio.id,
      });
      return servicio.id;
    });
    return this.obtener(id, actual);
  }

  async listar(f: FiltroServiciosDto, actual: PayloadJwt) {
    const qb = this.consulta().orderBy('s.fecha', 'DESC').addOrderBy('s.id', 'DESC').skip((f.page - 1) * f.limit).take(f.limit);
    if (!f.incluirAnulados) qb.andWhere('s.anulado = false');
    if (f.tipoServicioId) qb.andWhere('t.id = :tid', { tid: f.tipoServicioId });
    if (f.metodoPago) qb.andWhere('s.metodoPago = :mp', { mp: f.metodoPago });
    if (actual.rol === NombreRol.VENDEDOR) qb.andWhere('u.id = :uid', { uid: actual.sub });
    aplicarRango(qb, 's.fecha', rango(f.desde, f.hasta));
    const [data, total] = await qb.getManyAndCount();
    return paginado(data.map((s) => this.mapear(s)), total, f);
  }

  async obtener(id: number, actual: PayloadJwt) {
    const s = await this.consulta().where('s.id = :id', { id }).getOne();
    if (!s || (actual.rol === NombreRol.VENDEDOR && s.usuario.id !== actual.sub)) {
      throw new NotFoundException('Servicio no encontrado');
    }
    return this.mapear(s);
  }

  async anular(id: number, actual: PayloadJwt) {
    await this.ds.transaction(async (m) => {
      const s = await m.findOneBy(ServicioRealizado, { id });
      if (!s) throw new NotFoundException('Servicio no encontrado');
      if (s.anulado) throw new ConflictException('El servicio ya está anulado');
      await m.update(ServicioRealizado, id, { anulado: true });
      await this.finanzas.anularPorReferencia(m, 'servicio_id', id);
    });
    return this.obtener(id, actual);
  }
}
