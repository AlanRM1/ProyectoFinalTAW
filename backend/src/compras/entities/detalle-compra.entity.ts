import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { dinero } from '../../common/transformers.js';
import { Producto } from '../../productos/entities/producto.entity.js';
import { Compra } from './compra.entity.js';

@Entity('detalle_compra')
export class DetalleCompra extends EntidadBase {
  @ManyToOne(() => Compra, (compra) => compra.detalles, { nullable: false, onDelete: 'CASCADE' })
  compra: Relation<Compra>;

  @ManyToOne(() => Producto, { nullable: false })
  producto: Relation<Producto>;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ ...dinero })
  costoUnitario: number;

  @Column({ ...dinero })
  subtotal: number;
}
