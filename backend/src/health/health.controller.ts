import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Public } from '../common/decorators.js';

@ApiTags('Sistema')
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Estado del servicio y de la base de datos (para Docker/Kubernetes y monitoreo)' })
  async estado() {
    try {
      await this.ds.query('SELECT 1');
      return { estado: 'ok', baseDeDatos: 'ok', hora: new Date().toISOString() };
    } catch {
      throw new ServiceUnavailableException({ estado: 'error', baseDeDatos: 'sin conexión' });
    }
  }
}
