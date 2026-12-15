import { Column, Entity, Index, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { EstadoVenta, MetodoPago } from '../../common/enums.js';
import { dinero } from '../../common/transformers.js';
import { Persona } from '../../personas/entities/persona.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { DetalleVenta } from './detalle-venta.entity.js';

@Entity('ventas')
export class Venta extends EntidadBase {
  // Opcional: venta "sin nombre".
  @ManyToOne(() => Persona, { nullable: true })
  persona: Relation<Persona> | null;

  // Copia de los datos al momento de la venta (el comprobante no cambia si luego se edita la persona).
  @Column({ type: 'varchar', length: 30, nullable: true })
  clienteDocumento: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  clienteNombre: string | null;

  @ManyToOne(() => Usuario, { nullable: false })
  usuario: Relation<Usuario>;

  @Index()
  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha: Date;

  @Column({ ...dinero })
  total: number;

  @Column({ type: 'enum', enum: MetodoPago })
  metodoPago: MetodoPago;

  // Las ventas no se borran: se anulan.
  @Column({ type: 'enum', enum: EstadoVenta, default: EstadoVenta.COMPLETADA })
  estado: EstadoVenta;

  @OneToMany(() => DetalleVenta, (detalle) => detalle.venta, { cascade: ['insert'] })
  detalles: Relation<DetalleVenta[]>;
}
