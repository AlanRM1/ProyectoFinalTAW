import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { dinero } from '../../common/transformers.js';
import { Producto } from '../../productos/entities/producto.entity.js';
import { Venta } from './venta.entity.js';

@Entity('detalle_venta')
export class DetalleVenta extends EntidadBase {
  @ManyToOne(() => Venta, (venta) => venta.detalles, { nullable: false, onDelete: 'CASCADE' })
  venta: Relation<Venta>;

  @ManyToOne(() => Producto, { nullable: false })
  producto: Relation<Producto>;

  @Column({ type: 'int' })
  cantidad: number;

  // Precio copiado del producto al momento de vender.
  @Column({ ...dinero })
  precioUnitario: number;

  // Costo del producto al momento de vender (para calcular el margen de ganancia).
  @Column({ ...dinero })
  costoUnitario: number;

  @Column({ ...dinero })
  subtotal: number;
}
