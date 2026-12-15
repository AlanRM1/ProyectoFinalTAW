import {
  BadRequestException, HttpException, HttpStatus, Injectable, Logger, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { ContextoCliente, PayloadJwt } from '../common/decorators.js';
import { EstadoUsuario, EventoAcceso } from '../common/enums.js';
import { PaginacionDto } from '../common/dto/paginacion.dto.js';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { CaptchaService } from './captcha.service.js';
import { ChangePasswordDto, ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto.js';
import { AccessLog } from './entities/access-log.entity.js';
import { PasswordResetToken } from './entities/password-reset-token.entity.js';
import { MailService } from './mail.service.js';

const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly maxIntentos: number;
  private readonly minutosBloqueo: number;
  private readonly minutosToken: number;

  constructor(
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    @InjectRepository(AccessLog) private readonly accesos: Repository<AccessLog>,
    @InjectRepository(PasswordResetToken) private readonly tokens: Repository<PasswordResetToken>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly captcha: CaptchaService,
    private readonly mail: MailService,
    private readonly usuariosService: UsuariosService,
  ) {
    this.maxIntentos = Number(config.get('MAX_LOGIN_ATTEMPTS', 3));
    this.minutosBloqueo = Number(config.get('LOCK_MINUTES', 5));
    this.minutosToken = Number(config.get('RESET_TOKEN_MINUTES', 15));
  }

  // ---------- Login / logout ----------

  async login(dto: LoginDto, cliente: ContextoCliente) {
    await this.captcha.verificar(dto.captchaToken, cliente.ip);

    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.passwordHash') // select:false en la entidad
      .leftJoinAndSelect('u.rol', 'rol')
      .leftJoinAndSelect('u.empleado', 'emp')
      .leftJoinAndSelect('emp.persona', 'per')
      .where('u.email = :email', { email: dto.email })
      .getOne();

    if (!usuario || usuario.estado !== EstadoUsuario.ACTIVO || !usuario.empleado) {
      await this.registrarAcceso(null, dto.email, EventoAcceso.LOGIN_FALLIDO, cliente);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // ¿Sigue bloqueado?
    if (usuario.bloqueadoHasta) {
      if (usuario.bloqueadoHasta > new Date()) {
        await this.registrarAcceso(usuario, dto.email, EventoAcceso.LOGIN_FALLIDO, cliente);
        throw this.cuentaBloqueada(usuario.bloqueadoHasta);
      }
      // El bloqueo ya vencio: se reinician los contadores.
      await this.usuarios.update(usuario.id, { bloqueadoHasta: null, intentosFallidos: 0 });
      usuario.intentosFallidos = 0;
    }

    const correcta = await bcrypt.compare(dto.password, usuario.passwordHash);
    if (!correcta) {
      const intentos = usuario.intentosFallidos + 1;
      if (intentos >= this.maxIntentos) {
        const hasta = new Date(Date.now() + this.minutosBloqueo * 60_000);
        await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: hasta });
        await this.registrarAcceso(usuario, dto.email, EventoAcceso.BLOQUEO, cliente);
        throw this.cuentaBloqueada(hasta);
      }
      await this.usuarios.update(usuario.id, { intentosFallidos: intentos });
      await this.registrarAcceso(usuario, dto.email, EventoAcceso.LOGIN_FALLIDO, cliente);
      throw new UnauthorizedException(
        `Credenciales inválidas. Te quedan ${this.maxIntentos - intentos} intento(s).`,
      );
    }

    await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null });
    await this.registrarAcceso(usuario, dto.email, EventoAcceso.LOGIN, cliente);

    const nombre = usuario.empleado.persona.nombreRazonSocial;
    const payload: PayloadJwt = { sub: usuario.id, email: usuario.email, nombre, rol: usuario.rol.nombre };
    return {
      accessToken: await this.jwt.signAsync(payload),
      usuario: { id: usuario.id, email: usuario.email, nombre, rol: usuario.rol.nombre },
    };
  }

  /** El JWT es sin estado: el logout registra el evento y el front descarta el token. */
  async logout(actual: PayloadJwt, cliente: ContextoCliente) {
    await this.registrarAcceso(actual.sub, actual.email, EventoAcceso.LOGOUT, cliente);
    return { mensaje: 'Sesión cerrada' };
  }

  register(dto: RegisterDto) {
    return this.usuariosService.registrar(dto);
  }

  async cambiarPassword(actual: PayloadJwt, dto: ChangePasswordDto) {
    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id: actual.sub })
      .getOne();
    if (!usuario || !(await bcrypt.compare(dto.passwordActual, usuario.passwordHash))) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }
    if (dto.passwordActual === dto.passwordNueva) {
      throw new BadRequestException('La nueva contraseña debe ser distinta a la actual');
    }
    this.usuariosService.validarFortaleza(dto.passwordNueva);
    await this.usuarios.update(usuario.id, { passwordHash: await bcrypt.hash(dto.passwordNueva, 10) });
    return { mensaje: 'Contraseña actualizada' };
  }

  // ---------- Recuperacion de contraseña ----------

  async olvideMiPassword(dto: ForgotPasswordDto, cliente: ContextoCliente) {
    await this.captcha.verificar(dto.captchaToken, cliente.ip);
    const respuesta = {
      mensaje: 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
    };

    const usuario = await this.usuarios.findOne({
      where: { email: dto.email, estado: EstadoUsuario.ACTIVO },
      relations: { empleado: { persona: true } },
    });
    if (!usuario) return respuesta; // misma respuesta exista o no el correo

    // Los enlaces anteriores sin usar dejan de servir.
    await this.tokens.update({ usuario: { id: usuario.id }, usado: false }, { usado: true });

    const tokenPlano = randomBytes(32).toString('hex'); // 64 caracteres
    await this.tokens.save(
      this.tokens.create({
        usuario,
        tokenHash: sha256(tokenPlano), // en la BD solo queda el hash
        expiraEn: new Date(Date.now() + this.minutosToken * 60_000),
      }),
    );

    const base = this.config.get<string>('FRONTEND_URL', 'http://localhost:5173').split(',')[0];
    const enlace = `${base}/reset-password?token=${tokenPlano}`;
    try {
      await this.mail.enviarRecuperacion(
        usuario.email, usuario.empleado?.persona?.nombreRazonSocial ?? usuario.email, enlace, this.minutosToken,
      );
    } catch (error) {
      // No se le dice al cliente si fallo el envio (no revelar si el correo existe).
      this.logger.error(`No se pudo enviar el correo de recuperación: ${(error as Error).message}`);
    }
    return respuesta;
  }

  async restablecerPassword(dto: ResetPasswordDto) {
    this.usuariosService.validarFortaleza(dto.nuevaPassword);

    const registro = await this.tokens.findOne({
      where: { tokenHash: sha256(dto.token), usado: false, expiraEn: MoreThan(new Date()) },
      relations: { usuario: true },
    });
    if (!registro) throw new BadRequestException('El enlace es inválido o ya expiró. Solicita uno nuevo.');

    const passwordHash = await bcrypt.hash(dto.nuevaPassword, 10);
    await this.dataSource.transaction(async (m) => {
      await m.update(Usuario, registro.usuario.id, { passwordHash, intentosFallidos: 0, bloqueadoHasta: null });
      await m.update(PasswordResetToken, registro.id, { usado: true });
    });
    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  // ---------- Log de accesos ----------

  async listarAccesos({ page, limit }: PaginacionDto) {
    const [data, total] = await this.accesos.findAndCount({
      relations: { usuario: true },
      order: { fechaHora: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      data: data.map((a) => ({
        id: a.id,
        email: a.emailIntentado,
        usuarioId: a.usuario?.id ?? null,
        evento: a.evento,
        ip: a.ip,
        navegador: a.navegador,
        fechaHora: a.fechaHora,
      })),
      total,
      page,
      limit,
    };
  }

  // ---------- Auxiliares ----------

  private async registrarAcceso(
    usuario: Usuario | number | null,
    email: string,
    evento: EventoAcceso,
    cliente: ContextoCliente,
  ) {
    const usuarioRef = typeof usuario === 'number' ? ({ id: usuario } as Usuario) : usuario;
    await this.accesos.save(
      this.accesos.create({
        usuario: usuarioRef,
        emailIntentado: email,
        evento,
        ip: cliente.ip,
        navegador: cliente.navegador,
      }),
    );
  }

  private cuentaBloqueada(hasta: Date) {
    const minutos = Math.max(1, Math.ceil((hasta.getTime() - Date.now()) / 60_000));
    return new HttpException(
      {
        statusCode: HttpStatus.LOCKED,
        message: `Cuenta bloqueada por intentos fallidos. Intenta de nuevo en ${minutos} minuto(s).`,
        bloqueadoHasta: hasta,
      },
      HttpStatus.LOCKED,
    );
  }
}
