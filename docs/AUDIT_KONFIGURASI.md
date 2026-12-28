# Audit Konfigurasi Sebelum Deployment Production (Tugas Pekan 14)

Dokumen ini merangkum seluruh *hard-coded value* yang ditemukan pada kode Pekan 11–13 sebelum deployment, refactor ke environment variable, serta risiko keamanan bila tertinggal di repositori publik.

## 1. Daftar Value Hard-Coded yang Diaudit

| No | Lokasi File | Sebelum (Hard-Coded / Fallback Tidak Aman) | Sesudah (Environment Variable + Fail-Fast) | Risiko Jika Tertinggal di Repo Publik |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `backend/src/auth/auth.module.ts` | `configService.get('JWT_SECRET') \|\| 'ryco-spices-dev-fallback-secret'` | `configService.getOrThrow<string>('JWT_SECRET')` + validasi panjang >= 24 char di `validateEnv()` | Siapa pun di internet dapat memalsukan (*forge*) token JWT valid dengan secret publik tersebut dan mengambil alih akun staf. |
| 2 | `backend/src/app.module.ts` & `seed.ts` | `host: 'localhost'`, `port: 5432`, `username: 'postgres'`, `database: 'ryco_ops_db'`, `synchronize: true` | `DATABASE_URL` (dengan SSL otomatis di production) + `synchronize: false` + TypeORM migrations (`run-migrations.ts`) | Aplikasi gagal konek ke managed DB di cloud, kredensial DB berisiko bocor, dan `synchronize: true` dapat menimpa/menghapus kolom data production tanpa kontrol. |
| 3 | `backend/src/main.ts` | `origin: configService.get('CORS_ORIGIN') \|\| 'http://localhost:5173'` & `app.listen(port)` (tanpa `0.0.0.0` & `trust proxy`) | Multi-origin parser `CORS_ORIGIN` (dipisah koma, hapus trailing slash), `app.set('trust proxy', 1)`, `app.listen(port, '0.0.0.0')` | Request lintas origin dari domain Vercel/Netlify ditolak browser (CORS error), container cloud tidak menerima traffic eksternal, dan rate limiter salah membaca IP proxy. |
| 4 | `backend/src/ai/ai.service.ts` | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_BASE_URL`, `OPENROUTER_TIMEOUT_MS` | 100% dibaca dari `ConfigService` (`.env` / platform secrets); `.env` diblokir `.gitignore` | Kebocoran API key pihak ketiga menyebabkan penyalahgunaan kuota/tagihan, pencabutan kunci oleh provider, dan kegagalan fitur AI di production. |
| 5 | `frontend/src/lib/api.ts` | `import.meta.env.VITE_API_BASE_URL \|\| 'http://localhost:3000/api'` (silent fallback di build production) | Memaksa `VITE_API_BASE_URL` tersedia saat `import.meta.env.PROD` dan menormalisasi trailing slash | Aplikasi production diam-diam menembak `localhost:3000` milik perangkat pengunjung sehingga seluruh login & data gagal dengan `ERR_CONNECTION_REFUSED`. |

## 2. Potongan Kode Sebelum vs Sesudah

### A. JWT Secret (`backend/src/auth/auth.module.ts`)
```ts
// SEBELUM (berbahaya: fallback hardcoded secret)
secret: configService.get<string>('JWT_SECRET') || 'ryco-spices-dev-fallback-secret',

// SESUDAH (fail-fast tanpa fallback)
secret: configService.getOrThrow<string>('JWT_SECRET'),
```

### B. Koneksi Database & Migrasi (`backend/src/app.module.ts` → `backend/src/database/data-source.ts`)
```ts
// SEBELUM (hardcoded lokal + synchronize: true)
TypeOrmModule.forRootAsync({
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    host: config.get<string>('DB_HOST') || 'localhost',
    port: Number(config.get<string>('DB_PORT') || 5432),
    username: config.get<string>('DB_USERNAME') || 'postgres',
    database: config.get<string>('DB_NAME') || 'ryco_ops_db',
    synchronize: true,
  }),
})

// SESUDAH (DATABASE_URL + SSL + synchronize: false + migrasi terversi)
export function buildDataSourceOptions(env = process.env): DataSourceOptions {
  const isProd = env.NODE_ENV === 'production';
  const useSsl = env.DB_SSL === 'true' || (isProd && env.DB_SSL !== 'false');
  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    entities: [User, Supply, SampleRequest],
    migrations: [InitialSchema1735400000000],
    migrationsTableName: 'typeorm_migrations',
    synchronize: !isProd && env.DB_SYNCHRONIZE === 'true',
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  };
}
```

### C. CORS & Reverse Proxy (`backend/src/main.ts`)
```ts
// SEBELUM
app.enableCors({
  origin: configService.get<string>('CORS_ORIGIN') || 'http://localhost:5173',
  credentials: true,
});
await app.listen(port);

// SESUDAH
app.set('trust proxy', 1);
const allowedOrigins = parseAllowedOrigins(configService.get<string>('CORS_ORIGIN'));
app.enableCors({
  origin: (requestOrigin, callback) => {
    if (!requestOrigin) return callback(null, true);
    const normalized = requestOrigin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) return callback(null, true);
    return callback(new Error(`Origin ${requestOrigin} tidak diizinkan oleh CORS`), false);
  },
  methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
});
await app.listen(port, '0.0.0.0');
```
