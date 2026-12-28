import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { SampleRequest } from '../sample-requests/entities/sample-request.entity';
import { Supply } from '../supplies/entities/supply.entity';
import { User } from '../users/entities/user.entity';
import { InitialSchema1735400000000 } from './migrations/1735400000000-InitialSchema';

export function buildDataSourceOptions(
  env: Record<string, string | undefined> = process.env,
): DataSourceOptions {
  const isProd = env.NODE_ENV === 'production';
  const useSsl =
    env.DB_SSL === 'true' ||
    (isProd && env.DB_SSL !== 'false') ||
    Boolean(env.DATABASE_URL && env.DATABASE_URL.includes('sslmode=require'));

  const base: DataSourceOptions = {
    type: 'postgres',
    entities: [User, Supply, SampleRequest],
    migrations: [InitialSchema1735400000000],
    migrationsTableName: 'typeorm_migrations',
    // Production WAJIB synchronize: false agar perubahan skema hanya melalui migrasi terversi
    synchronize: !isProd && env.DB_SYNCHRONIZE === 'true',
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  };

  if (env.DATABASE_URL) {
    return {
      ...base,
      url: env.DATABASE_URL,
    };
  }

  return {
    ...base,
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 5432),
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD || undefined,
    database: env.DB_NAME,
  };
}

export const AppDataSource = new DataSource(buildDataSourceOptions());
