import { Column, DeleteDateColumn, Entity } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { dinero } from '../../common/transformers.js';

@Entity('tipos_servicio')
export class TipoServicio extends EntidadBase {
  // Ej.: Impresion B/N, Impresion color, Ampliacion, Diapositivas
  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ ...dinero })
  precioBase: number;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
