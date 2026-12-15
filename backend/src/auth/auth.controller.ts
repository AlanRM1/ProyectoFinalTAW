import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  Cliente, Public, Roles, UsuarioActual, type ContextoCliente, type PayloadJwt,
} from '../common/decorators.js';
import { PaginacionDto } from '../common/dto/paginacion.dto.js';
import { NombreRol } from '../common/enums.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto, ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesión (con CAPTCHA, bloqueo tras 3 intentos fallidos)' })
  login(@Body() dto: LoginDto, @Cliente() cliente: ContextoCliente) {
    return this.auth.login(dto, cliente);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cerrar sesión (registra el evento en el log de accesos)' })
  logout(@UsuarioActual() actual: PayloadJwt, @Cliente() cliente: ContextoCliente) {
    return this.auth.logout(actual, cliente);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Datos del usuario autenticado' })
  me(@UsuarioActual() actual: PayloadJwt) {
    return actual;
  }

  @ApiBearerAuth()
  @Post('change-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cambiar mi contraseña (pide la actual)' })
  cambiarPassword(@Body() dto: ChangePasswordDto, @UsuarioActual() actual: PayloadJwt) {
    return this.auth.cambiarPassword(actual, dto);
  }

  @ApiBearerAuth()
  @Roles(NombreRol.ADMIN)
  @Post('register')
  @ApiOperation({ summary: 'Registrar usuario (solo ADMIN). Valida fortaleza de contraseña.' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Solicitar enlace de recuperación de contraseña' })
  forgot(@Body() dto: ForgotPasswordDto, @Cliente() cliente: ContextoCliente) {
    return this.auth.olvideMiPassword(dto, cliente);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Establecer nueva contraseña con el token del correo' })
  reset(@Body() dto: ResetPasswordDto) {
    return this.auth.restablecerPassword(dto);
  }

  @ApiBearerAuth()
  @Roles(NombreRol.ADMIN)
  @Get('access-logs')
  @ApiOperation({ summary: 'Log de accesos (solo ADMIN)' })
  accessLogs(@Query() paginacion: PaginacionDto) {
    return this.auth.listarAccesos(paginacion);
  }
}
