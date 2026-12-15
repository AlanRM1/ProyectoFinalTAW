import { Column, DeleteDateColumn, Entity, Index, OneToOne, Unique, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { TipoDocumento } from '../../common/enums.js';
import { Empleado } from '../../empleados/entities/empleado.entity.js';

/**
 * Datos de facturacion/identidad. Sirve para clientes y para el personal.
 * Si un cliente pasa a ser empleado, solo se crea su fila en "empleados".
 * complemento se guarda como '' (no NULL) cuando no tiene, para que el
 * unico (tipo, numero, complemento) funcione correctamente.
 */
@Entity('personas')
@Unique(['tipoDocumento', 'numeroDocumento', 'complemento'])
export class Persona extends EntidadBase {
  @Column({ type: 'enum', enum: TipoDocumento, default: TipoDocumento.CI })
  tipoDocumento: TipoDocumento;

  @Index()
  @Column({ type: 'varchar', length: 20 })
  numeroDocumento: string;

  @Column({ type: 'varchar', length: 5, default: '' })
  complemento: string;

  @Column({ type: 'varchar', length: 150 })
  nombreRazonSocial: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;

  @OneToOne(() => Empleado, (empleado) => empleado.persona)
  empleado: Relation<Empleado> | null;
}
