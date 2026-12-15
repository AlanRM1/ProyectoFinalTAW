import { AccessLog } from '../auth/entities/access-log.entity.js';
import { PasswordResetToken } from '../auth/entities/password-reset-token.entity.js';
import { Categoria } from '../categorias/entities/categoria.entity.js';
import { Compra } from '../compras/entities/compra.entity.js';
import { DetalleCompra } from '../compras/entities/detalle-compra.entity.js';
import { Empleado } from '../empleados/entities/empleado.entity.js';
import { MovimientoFinanciero } from '../finanzas/entities/movimiento-financiero.entity.js';
import { MovimientoInventario } from '../inventario/entities/movimiento-inventario.entity.js';
import { Persona } from '../personas/entities/persona.entity.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { Rol } from '../roles/entities/rol.entity.js';
import { ServicioRealizado } from '../servicios/entities/servicio-realizado.entity.js';
import { TipoServicio } from '../servicios/entities/tipo-servicio.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { DetalleVenta } from '../ventas/entities/detalle-venta.entity.js';
import { Venta } from '../ventas/entities/venta.entity.js';

export const todasLasEntidades = [
  Rol, Usuario, Persona, Empleado, AccessLog, PasswordResetToken,
  Categoria, Producto, MovimientoInventario,
  Venta, DetalleVenta, TipoServicio, ServicioRealizado,
  Compra, DetalleCompra, MovimientoFinanciero,
];
