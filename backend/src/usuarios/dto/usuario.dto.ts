import { IsEnum, IsOptional } from 'class-validator';
import { EstadoUsuario, NombreRol } from '../../common/enums.js';

export class UpdateUsuarioDto {
  @IsOptional() @IsEnum(NombreRol, { message: 'Rol inválido' })
  rol?: NombreRol;

  @IsOptional() @IsEnum(EstadoUsuario, { message: 'Estado inválido' })
  estado?: EstadoUsuario;
}
