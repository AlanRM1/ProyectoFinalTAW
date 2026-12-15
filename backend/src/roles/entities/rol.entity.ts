import { Column, Entity } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { NombreRol } from '../../common/enums.js';

@Entity('roles')
export class Rol extends EntidadBase {
  @Column({ type: 'enum', enum: NombreRol, unique: true })
  nombre: NombreRol;

  @Column({ type: 'varchar', length: 200, nullable: true })
  descripcion: string | null;
}
