import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { AuthModule } from './auth/auth.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { ComprasModule } from './compras/compras.module.js';
import { todasLasEntidades } from './database/entidades.js';
import { EmpleadosModule } from './empleados/empleados.module.js';
import { FinanzasModule } from './finanzas/finanzas.module.js';
import { HealthModule } from './health/health.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { PersonasModule } from './personas/personas.module.js';
import { ProductosModule } from './productos/productos.module.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { ServiciosModule } from './servicios/servicios.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { VentasModule } from './ventas/ventas.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get('DB_PORT', 5432)),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        entities: todasLasEntidades,
        namingStrategy: new SnakeNamingStrategy(), // createdAt -> created_at
        synchronize: config.get('DB_SYNC') === 'true',
      }),
    }),
    // Seguridad y usuarios
    AuthModule, UsuariosModule, EmpleadosModule, PersonasModule,
    // Negocio
    CategoriasModule, ProductosModule, InventarioModule,
    VentasModule, ServiciosModule, ComprasModule, FinanzasModule,
    // Reportes y sistema
    ReportesModule, HealthModule,
  ],
})
export class AppModule {}
