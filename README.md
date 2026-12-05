# Website Informasi Padukuhan Dongkelan — Backend API

Backend service (REST API + CMS) untuk Website Resmi Padukuhan Dongkelan, Kalurahan Sidorejo, Kapanewon Godean, Kabupaten Sleman, DIY (Program Kerja KKN UNY).

📖 **Dokumentasi Endpoint Lengkap:** Lihat [API_DOCS.md](./API_DOCS.md)

## Tech Stack
- **Runtime:** Node.js (v20+ / v24)
- **Framework:** Express.js
- **Database:** PostgreSQL (v14+) + Prisma ORM
- **Authentication:** `express-session` + `connect-pg-simple` + `bcryptjs` + `svg-captcha`
- **Validation & Security:** `zod`, `helmet`, `express-rate-limit`, `cors`
- **Media Storage:** Hybrid (`multer` + **Cloudinary**, fallback lokal `/uploads` saat development)

## Fitur Backend
1. Autentikasi admin berbasis session PostgreSQL (`username` + `password` + `captcha` SVG) + proteksi RBAC (`SUPERADMIN`, `EDITOR`) + `change-password`.
2. Manajemen akun pengelola khusus `SUPERADMIN` (tambah editor, reset password, aktif/nonaktifkan akun dengan proteksi anti-lockout).
3. Upload & hapus gambar (JPG/PNG/WebP maks 5 MB) dengan penyimpanan hybrid lokal/Cloudinary.
4. CMS Berita CRUD (`DRAFT` & `PUBLISHED`, slug unik otomatis, ringkasan otomatis) + API publik dengan pencarian (`?search=`) dan pagination (`?page=&limit=`).
5. API Konten Dinamis untuk Beranda (`home_settings`), Kontak (`contacts`), Profil & Organisasi (`profiles`), serta Peta & Titik Lokasi (`maps`, `map_locations`).
6. Audit log aktivitas CMS (`audit_logs`).

## Menjalankan Secara Lokal

### 1. Salin Environment Variables
```bash
cp .env.example .env
```
Sesuaikan `DATABASE_URL` dan `SESSION_SECRET` di `.env`.

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Migrasi Database & Seed Awal
```bash
npx prisma migrate deploy
npx prisma generate
npm run prisma:seed
```
Akun Superadmin awal hasil seed: `username: admin` (ganti segera sebelum produksi).

### 4. Jalankan Server
```bash
# Development
npm run dev

# Production
npm start
```
Server berjalan di `http://localhost:5000` (uji melalui `GET http://localhost:5000/api/health`).
