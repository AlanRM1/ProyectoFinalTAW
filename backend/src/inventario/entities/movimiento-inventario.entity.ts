import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { TipoMovimientoInventario } from '../../common/enums.js';
import { Producto } from '../../productos/entities/producto.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';

@Entity('movimientos_inventario')
export class MovimientoInventario extends EntidadBase {
  @ManyToOne(() => Producto, { nullable: false })
  producto: Relation<Producto>;

  @Column({ type: 'enum', enum: TipoMovimientoInventario })
  tipo: TipoMovimientoInventario;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'varchar', length: 200, nullable: true })
  motivo: string | null;

  @ManyToOne(() => Usuario, { nullable: false })
  usuario: Relation<Usuario>;
}
