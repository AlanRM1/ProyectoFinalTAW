import { Column, Entity, Index, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { OrigenMovimiento, TipoMovimientoFinanciero } from '../../common/enums.js';
import { dinero } from '../../common/transformers.js';
import { Compra } from '../../compras/entities/compra.entity.js';
import { ServicioRealizado } from '../../servicios/entities/servicio-realizado.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { Venta } from '../../ventas/entities/venta.entity.js';

/**
 * Libro de ingresos y egresos. Ventas, servicios y compras generan su
 * movimiento automaticamente; los gastos (luz, alquiler...) se registran a mano.
 */
@Entity('movimientos_financieros')
export class MovimientoFinanciero extends EntidadBase {
  @Column({ type: 'enum', enum: TipoMovimientoFinanciero })
  tipo: TipoMovimientoFinanciero;

  @Column({ type: 'enum', enum: OrigenMovimiento })
  origen: OrigenMovimiento;

  @Column({ type: 'varchar', length: 200 })
  concepto: string;

  @Column({ ...dinero })
  monto: number;

  @Index()
  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  fecha: Date;

  // Los movimientos no se borran: se marcan como anulados (y los reportes los ignoran).
  @Column({ type: 'boolean', default: false })
  anulado: boolean;

  @ManyToOne(() => Usuario, { nullable: false })
  usuario: Relation<Usuario>;

  @ManyToOne(() => Venta, { nullable: true })
  venta: Relation<Venta> | null;

  @ManyToOne(() => ServicioRealizado, { nullable: true })
  servicio: Relation<ServicioRealizado> | null;

  @ManyToOne(() => Compra, { nullable: true })
  compra: Relation<Compra> | null;
}
