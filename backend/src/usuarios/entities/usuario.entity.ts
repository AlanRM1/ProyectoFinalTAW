import { Column, DeleteDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { EstadoUsuario } from '../../common/enums.js';
import { Empleado } from '../../empleados/entities/empleado.entity.js';
import { Rol } from '../../roles/entities/rol.entity.js';

@Entity('usuarios')
export class Usuario extends EntidadBase {
  @OneToOne(() => Empleado, (empleado) => empleado.usuario, { nullable: false })
  @JoinColumn()
  empleado: Relation<Empleado>;

  @ManyToOne(() => Rol, { nullable: false })
  rol: Relation<Rol>;

  @Column({ type: 'varchar', length: 120, unique: true })
  email: string;

  // select:false => no sale en consultas normales. En el login usar addSelect('usuario.passwordHash').
  @Column({ type: 'varchar', length: 100, select: false })
  passwordHash: string;

  @Column({ type: 'int', default: 0 })
  intentosFallidos: number;

  @Column({ type: 'timestamptz', nullable: true })
  bloqueadoHasta: Date | null;

  @Column({ type: 'enum', enum: EstadoUsuario, default: EstadoUsuario.ACTIVO })
  estado: EstadoUsuario;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
