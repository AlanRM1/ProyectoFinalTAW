import { Column, Entity, Index, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { MetodoPago } from '../../common/enums.js';
import { dinero } from '../../common/transformers.js';
import { Persona } from '../../personas/entities/persona.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { TipoServicio } from './tipo-servicio.entity.js';

@Entity('servicios_realizados')
export class ServicioRealizado extends EntidadBase {
  @ManyToOne(() => TipoServicio, { nullable: false })
  tipoServicio: Relation<TipoServicio>;

  @ManyToOne(() => Persona, { nullable: true })
  persona: Relation<Persona> | null;

  @ManyToOne(() => Usuario, { nullable: false })
  usuario: Relation<Usuario>;

  @Index()
  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha: Date;

  @Column({ type: 'int', default: 1 })
  cantidad: number;

  @Column({ ...dinero })
  precioUnitario: number;

  @Column({ ...dinero })
  total: number;

  @Column({ type: 'enum', enum: MetodoPago })
  metodoPago: MetodoPago;

  @Column({ type: 'varchar', length: 300, nullable: true })
  descripcion: string | null;

  @Column({ type: 'boolean', default: false })
  anulado: boolean;
}
