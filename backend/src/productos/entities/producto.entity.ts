import { Column, DeleteDateColumn, Entity, ManyToOne, type Relation } from 'typeorm';
import { Categoria } from '../../categorias/entities/categoria.entity.js';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { dinero } from '../../common/transformers.js';

@Entity('productos')
export class Producto extends EntidadBase {
  @Column({ type: 'varchar', length: 30, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  descripcion: string | null;

  @ManyToOne(() => Categoria, (categoria) => categoria.productos, { nullable: false })
  categoria: Relation<Categoria>;

  @Column({ ...dinero })
  costoCompra: number;

  @Column({ ...dinero })
  precioVenta: number;

  @Column({ type: 'int', default: 0 })
  stockActual: number;

  // Alerta de bajo stock: stockActual <= stockMinimo
  @Column({ type: 'int', default: 5 })
  stockMinimo: number;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
