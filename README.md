# Ryco Spices Ops Portal — Full-Stack Production Deployment (Tugas Pekan 14)

Deployment production aplikasi full-stack **Ryco Spices Internal Operations Portal** (Pekan 11: JWT Auth + Helmet + Rate Limiting + TypeORM PostgreSQL + Pekan 13: OpenRouter AI Draft Extractor *Human-in-the-Loop*).

## Tautan Proyek Aktif (Production)
- **Frontend (Vercel):** https://ryco-spices-ops.vercel.app
- **Backend API (Render):** https://ryco-spices-ops-api.onrender.com/api
- **Health Check Endpoint:** https://ryco-spices-ops-api.onrender.com/api/health
- **Managed Database:** Render Managed PostgreSQL 16.16 (`ryco-spices-ops-db`, region `singapore`)
- **Akun Demo Staf:** `rina@rycospices.com` / `ryco2026`
- **Laporan PDF (≤ 5 halaman):** [`Laporan_Tugas14_Deployment_Fullstack_Ryco_Spices.pdf`](Laporan_Tugas14_Deployment_Fullstack_Ryco_Spices.pdf)

---

## Ringkasan Penerapan Konsep Production (Pekan 14)

1. **Audit Konfigurasi & Fail-Fast Validation** ([`docs/AUDIT_KONFIGURASI.md`](docs/AUDIT_KONFIGURASI.md)):
   - Seluruh nilai hard-coded (`JWT_SECRET`, `DATABASE_URL`/`DB_*`, `CORS_ORIGIN`, `PORT`, `OPENROUTER_API_KEY`, `VITE_API_BASE_URL`) dipindahkan ke environment variable dan divalidasi saat startup oleh `validateEnv()` (`backend/src/config/env.validation.ts`).
2. **Managed Database & Migrasi Terversi (`synchronize: false`)**:
   - Production menggunakan **Render Managed PostgreSQL 16.16** dengan `DB_SYNCHRONIZE=false`.
   - Perubahan skema dijalankan eksplisit melalui migrasi TypeORM [`1735400000000-InitialSchema.ts`](backend/src/database/migrations/1735400000000-InitialSchema.ts) lewat `npm run start:prod` (`node dist/database/run-migrations.js && node dist/database/seed.js && node dist/main.js`).
3. **CORS Lintas Origin (`Vercel` ↔ `Render`)**:
   - `backend/src/main.ts` mem-parsing `CORS_ORIGIN` (multi-origin tanpa trailing slash), mengizinkan header `Content-Type` & `Authorization`, `credentials: true`, serta `app.set('trust proxy', 1)` untuk reverse proxy Render.
4. **Kendala Nyata Saat Deploy & Solusinya**:
   - **Kendala 1 (Build + Config):** Saat `NODE_ENV=production` aktif di Render, `npm ci` otomatis melewati `devDependencies` (hanya 235 paket terpasang tanpa `@nestjs/cli`), menyebabkan `sh: 1: nest: not found`. Diselesaikan dengan mengubah build command menjadi `npm ci --include=dev && npm run build`.
   - **Kendala 2 (Config Timing):** Auto-deploy perdana sempat gagal `ECONNREFUSED 127.0.0.1:5432` sebelum `DATABASE_URL` dan env vars selesai dikonfigurasi; diselesaikan dengan injeksi `DATABASE_URL` internal Render + re-deploy bersih.

---

## Tangkapan Layar Production

### 1. Dashboard Aplikasi Berjalan di Domain Publik (`ryco-spices-ops.vercel.app`)
![Production Dashboard Live](docs/screenshots/01_production_dashboard_live.png)

### 2. Fitur AI (OpenRouter) Berfungsi di Production
![Production AI Live](docs/screenshots/02_production_ai_live.png)

### 3. Bukti Tab Network — Komunikasi Lintas Origin Tanpa CORS Error
![Production Network CORS](docs/screenshots/03_production_network_cors.png)

### 4. Verifikasi `/api/health` & Preflight `OPTIONS` CORS
![Production Health and CORS Terminal](docs/screenshots/04_production_health_dan_cors_terminal.png)
