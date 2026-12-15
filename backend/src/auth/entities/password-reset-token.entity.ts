import { Column, Entity, Index, ManyToOne, type Relation } from 'typeorm';
import { EntidadBase } from '../../common/entities/entidad-base.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';

@Entity('password_reset_tokens')
export class PasswordResetToken extends EntidadBase {
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'CASCADE' })
  usuario: Relation<Usuario>;

  // Se guarda el hash del token, nunca el token en claro.
  @Index()
  @Column({ type: 'varchar', length: 64 })
  tokenHash: string;

  @Column({ type: 'timestamptz' })
  expiraEn: Date;

  @Column({ type: 'boolean', default: false })
  usado: boolean;
}
