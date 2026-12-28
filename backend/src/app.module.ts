import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { validateEnv } from './config/env.validation';
import { buildDataSourceOptions } from './database/data-source';
import { HealthController } from './health/health.controller';
import { SampleRequestsModule } from './sample-requests/sample-requests.module';
import { SuppliesModule } from './supplies/supplies.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<string>('THROTTLE_TTL_MS') || 60000),
          limit: Number(config.get<string>('THROTTLE_LIMIT') || 60),
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildDataSourceOptions({
          NODE_ENV: config.get<string>('NODE_ENV'),
          DATABASE_URL: config.get<string>('DATABASE_URL'),
          DB_HOST: config.get<string>('DB_HOST'),
          DB_PORT: config.get<string>('DB_PORT'),
          DB_USERNAME: config.get<string>('DB_USERNAME'),
          DB_PASSWORD: config.get<string>('DB_PASSWORD'),
          DB_NAME: config.get<string>('DB_NAME'),
          DB_SSL: config.get<string>('DB_SSL'),
          DB_SYNCHRONIZE: config.get<string>('DB_SYNCHRONIZE'),
        }),
    }),
    UsersModule,
    AuthModule,
    SuppliesModule,
    SampleRequestsModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
