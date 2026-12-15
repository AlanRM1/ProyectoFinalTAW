# Bingo - Backend

## Modulos y permisos
| Modulo               | Rutas                                   | ADMIN | VENDEDOR            |
|----------------------|-----------------------------------------|-------|---------------------|
| Auth                 | /auth/*                                 | todo  | login, me, cambiar password |
| Usuarios / Empleados | /usuarios, /empleados                   | todo  | -                   |
| Personas (clientes)  | /personas, /personas/buscar             | todo  | crear, editar, buscar |
| Categorias           | /categorias                             | todo  | solo lectura        |
| Productos            | /productos, /productos/bajo-stock       | todo  | solo lectura        |
| Inventario           | /inventario/movimientos                 | todo  | -                   |
| Ventas               | /ventas                                 | todo  | crear y ver las suyas |
| Servicios            | /tipos-servicio, /servicios             | todo  | registrar y ver los suyos |
| Compras              | /compras                                | todo  | -                   |
| Ingresos y egresos   | /finanzas/*                             | todo  | -                   |
| Reportes             | /reportes/*                             | todo  | solo comprobante propio |
| Sistema              | /health (publico)                       |       |                     |

Eliminacion logica (deleted_at) con DELETE + POST /:id/restaurar + ?eliminados=true en:
categorias, productos, personas, empleados (y su usuario), usuarios, tipos de servicio.
Ventas, servicios y movimientos financieros no se borran: se ANULAN.

Convenciones: listados paginados (?page=1&limit=20&q=texto), fechas AAAA-MM-DD interpretadas en
hora de Bolivia (UTC-4), dinero con 2 decimales.
