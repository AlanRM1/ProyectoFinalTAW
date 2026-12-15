import { Column, DeleteDateColumn, Entity, OneToMany, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { Producto } from '../../productos/entities/producto.entity.js';

@Entity('categorias')
export class Categoria extends EntidadBase {
  @Column({ type: 'varchar', length: 80 })
  nombre: string;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;

  @OneToMany(() => Producto, (producto) => producto.categoria)
  productos: Relation<Producto[]>;
}
