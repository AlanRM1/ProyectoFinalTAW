# Papeleria - Backend completo (NestJS + TypeORM + PostgreSQL)

## Puesta en marcha
1. Copia `backend/src/*` dentro del `src/` de tu proyecto NestJS (reemplaza main.ts y app.module.ts).
2. Copia `docker-compose.yml` a la raiz del repo y `backend/.env.example` como `backend/.env`.
   IMPORTANTE: en el .env todo valor que contenga # debe ir entre comillas.
3. Instala:
   npm i @nestjs/typeorm typeorm@^0.3 pg @nestjs/config typeorm-naming-strategies bcryptjs \
         @nestjs/jwt @nestjs/swagger class-validator class-transformer nodemailer pdfkit
   npm i -D tsx @types/nodemailer @types/pdfkit
4. package.json > "scripts": "seed": "tsx src/database/seed.ts"
5. (Recomendado) nest-cli.json > "compilerOptions": { "plugins": ["@nestjs/swagger"] }
   Documenta automaticamente los campos de los DTO en Swagger.
6. docker compose up -d  ->  npm run seed  ->  npm run start:dev
7. Swagger: http://localhost:3001/api/docs  (boton "Authorize": pega el accessToken del login)

Si ya tenias datos de pruebas de la version anterior (se agregaron columnas a las entidades):
   docker compose down -v   y luego repetir el paso 6.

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
