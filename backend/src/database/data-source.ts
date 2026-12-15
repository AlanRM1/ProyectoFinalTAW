import 'dotenv/config';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { todasLasEntidades } from './entidades.js';

// DataSource independiente de Nest: lo usan el seed y, mas adelante, las migraciones.
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: todasLasEntidades,
  namingStrategy: new SnakeNamingStrategy(),
  synchronize: false,
});
