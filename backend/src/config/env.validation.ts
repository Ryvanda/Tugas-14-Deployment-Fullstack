const INSECURE_DEFAULTS = new Set([
  'change-this-to-a-strong-random-secret-key',
  'ryco-spices-dev-fallback-secret',
  'secret',
  '123456',
]);

export function validateEnv(config: Record<string, unknown>) {
  const nodeEnv = String(config.NODE_ENV || 'development').trim();
  const isProd = nodeEnv === 'production';

  const jwtSecret = String(config.JWT_SECRET || '').trim();
  if (!jwtSecret) {
    throw new Error(
      'ENV ERROR: JWT_SECRET wajib disetel melalui environment variable (tidak ada hardcoded fallback).',
    );
  }
  if (isProd && (jwtSecret.length < 24 || INSECURE_DEFAULTS.has(jwtSecret))) {
    throw new Error(
      'ENV ERROR: JWT_SECRET di production harus random minimal 24 karakter dan bukan nilai default contoh.',
    );
  }

  const hasDatabaseUrl = Boolean(String(config.DATABASE_URL || '').trim());
  const hasDiscreteDb = Boolean(
    String(config.DB_HOST || '').trim() && String(config.DB_NAME || '').trim(),
  );
  if (!hasDatabaseUrl && !hasDiscreteDb) {
    throw new Error(
      'ENV ERROR: Setel DATABASE_URL (production managed DB) atau DB_HOST + DB_NAME (development lokal).',
    );
  }

  const corsOrigin = String(config.CORS_ORIGIN || '').trim();
  if (isProd && !corsOrigin) {
    throw new Error(
      'ENV ERROR: CORS_ORIGIN wajib disetel di production (contoh: https://your-app.vercel.app).',
    );
  }

  if (config.PORT !== undefined && Number.isNaN(Number(config.PORT))) {
    throw new Error('ENV ERROR: PORT harus berupa angka valid.');
  }

  return config;
}
