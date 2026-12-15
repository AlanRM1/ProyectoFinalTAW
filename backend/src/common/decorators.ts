import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { NombreRol } from './enums.js';

/** Marca un endpoint como publico (no pide JWT). */
export const ES_PUBLICO = 'esPublico';
export const Public = () => SetMetadata(ES_PUBLICO, true);

/** Restringe un endpoint a ciertos roles. */
export const ROLES_KEY = 'roles';
export const Roles = (...roles: NombreRol[]) => SetMetadata(ROLES_KEY, roles);

export interface PayloadJwt {
  sub: number;
  email: string;
  nombre: string;
  rol: NombreRol;
}

export interface ContextoCliente {
  ip: string;
  navegador: string | null;
}

/** IP y navegador de quien hace la peticion (para el log de accesos). */
export const Cliente = createParamDecorator((_data: unknown, ctx: ExecutionContext): ContextoCliente => {
  const req = ctx.switchToHttp().getRequest();
  let ip: string = req.ip ?? req.socket?.remoteAddress ?? 'desconocida';
  if (ip === '::1') ip = '127.0.0.1';
  ip = ip.replace(/^::ffff:/, '');
  const ua = req.headers['user-agent'];
  return { ip, navegador: ua ? String(ua).slice(0, 300) : null };
});

/** Usuario autenticado (payload del JWT). */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PayloadJwt => ctx.switchToHttp().getRequest().user,
);
