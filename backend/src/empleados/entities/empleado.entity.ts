import { Column, DeleteDateColumn, Entity, JoinColumn, OneToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { Persona } from '../../personas/entities/persona.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';

@Entity('empleados')
export class Empleado extends EntidadBase {
  @OneToOne(() => Persona, (persona) => persona.empleado, { nullable: false })
  @JoinColumn()
  persona: Relation<Persona>;

  @Column({ type: 'varchar', length: 80 })
  cargo: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccion: string | null;

  @Column({ type: 'date', nullable: true })
  fechaNacimiento: string | null;

  @Column({ type: 'date' })
  fechaIngreso: string;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;

  @OneToOne(() => Usuario, (usuario) => usuario.empleado)
  usuario: Relation<Usuario> | null;
}
