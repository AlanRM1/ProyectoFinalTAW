import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { EventoAcceso } from '../../common/enums.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';

@Entity('access_logs')
export class AccessLog {
  @PrimaryGeneratedColumn()
  id: number;

  // Nulo cuando el email intentado no existe.
  @ManyToOne(() => Usuario, { nullable: true })
  usuario: Relation<Usuario> | null;

  @Column({ type: 'varchar', length: 120 })
  emailIntentado: string;

  @Column({ type: 'varchar', length: 45 })
  ip: string;

  @Column({ type: 'enum', enum: EventoAcceso })
  evento: EventoAcceso;

  @Column({ type: 'varchar', length: 300, nullable: true })
  navegador: string | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  fechaHora: Date;
}
