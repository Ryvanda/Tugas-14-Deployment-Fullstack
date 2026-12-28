import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';

function parseAllowedOrigins(rawOrigin?: string): string[] {
  if (!rawOrigin) return [];
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // Penting di balik reverse proxy cloud (Render/Railway/Vercel) agar IP rate limiting akurat
  app.set('trust proxy', 1);

  // Security headers HTTP
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // CORS berbasis environment variable (mendukung multi-origin dipisah koma, tanpa hardcoded URL)
  const allowedOrigins = parseAllowedOrigins(
    configService.get<string>('CORS_ORIGIN'),
  );
  const isProd = configService.get<string>('NODE_ENV') === 'production';

  app.enableCors({
    origin: (requestOrigin, callback) => {
      // Izinkan request non-browser (healthcheck / curl / server-to-server) tanpa header Origin
      if (!requestOrigin) {
        callback(null, true);
        return;
      }
      const normalized = requestOrigin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        callback(null, true);
        return;
      }
      if (!isProd && allowedOrigins.length === 0) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${requestOrigin} tidak diizinkan oleh CORS`), false);
    },
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(configService.get<string>('PORT') || 3000);
  await app.listen(port, '0.0.0.0');
  console.log(
    `Ryco Spices Ops API running on 0.0.0.0:${port}/api (NODE_ENV=${configService.get<string>('NODE_ENV') || 'development'}, CORS_ORIGINS=${allowedOrigins.join(', ')})`,
  );
}

bootstrap();
