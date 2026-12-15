import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PayloadJwt, ROLES_KEY } from '../../common/decorators.js';
import { NombreRol } from '../../common/enums.js';

/** Guard global (corre despues del JWT): valida @Roles(...). Sin @Roles basta estar autenticado. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<NombreRol[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!requeridos?.length) return true;
    const usuario: PayloadJwt | undefined = ctx.switchToHttp().getRequest().user;
    if (!usuario || !requeridos.includes(usuario.rol)) {
      throw new ForbiddenException('No tienes permiso para esta acción');
    }
    return true;
  }
}
