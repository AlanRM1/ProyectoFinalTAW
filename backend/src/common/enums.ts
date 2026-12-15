export enum TipoDocumento { CI = 'CI', NIT = 'NIT', CEX = 'CEX', PASAPORTE = 'PASAPORTE' }
export enum NombreRol { ADMIN = 'ADMIN', VENDEDOR = 'VENDEDOR' }
export enum EstadoUsuario { ACTIVO = 'ACTIVO', INACTIVO = 'INACTIVO' }
export enum EventoAcceso {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  LOGIN_FALLIDO = 'LOGIN_FALLIDO',
  BLOQUEO = 'BLOQUEO',
}
export enum TipoMovimientoInventario { ENTRADA = 'ENTRADA', SALIDA = 'SALIDA', AJUSTE = 'AJUSTE' }
export enum MetodoPago { EFECTIVO = 'EFECTIVO', QR = 'QR', TRANSFERENCIA = 'TRANSFERENCIA' }
export enum EstadoVenta { COMPLETADA = 'COMPLETADA', ANULADA = 'ANULADA' }
export enum TipoMovimientoFinanciero { INGRESO = 'INGRESO', EGRESO = 'EGRESO' }
export enum OrigenMovimiento {
  VENTA = 'VENTA',
  SERVICIO = 'SERVICIO',
  COMPRA = 'COMPRA',
  GASTO = 'GASTO',
  OTRO = 'OTRO',
}
