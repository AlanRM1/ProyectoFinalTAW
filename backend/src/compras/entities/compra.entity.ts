import { Column, Entity, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { dinero } from '../../common/transformers.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { DetalleCompra } from './detalle-compra.entity.js';

@Entity('compras')
export class Compra extends EntidadBase {
  @Column({ type: 'varchar', length: 150 })
  proveedor: string;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha: Date;

  @Column({ ...dinero })
  total: number;

  @ManyToOne(() => Usuario, { nullable: false })
  usuario: Relation<Usuario>;

  @OneToMany(() => DetalleCompra, (detalle) => detalle.compra, { cascade: ['insert'] })
  detalles: Relation<DetalleCompra[]>;
}
