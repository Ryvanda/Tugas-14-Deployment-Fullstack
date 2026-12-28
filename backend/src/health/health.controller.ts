import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  async check() {
    let database = 'disconnected';
    try {
      await this.dataSource.query('SELECT 1');
      database = 'connected';
    } catch {
      database = 'error';
    }

    const apiKey = this.configService.get<string>('OPENROUTER_API_KEY')?.trim();

    return {
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'ryco-spices-ops-api',
      environment: this.configService.get<string>('NODE_ENV') || 'development',
      database,
      aiConfigured: Boolean(apiKey && !apiKey.includes('replace-with-your')),
      timestamp: new Date().toISOString(),
    };
  }
}
