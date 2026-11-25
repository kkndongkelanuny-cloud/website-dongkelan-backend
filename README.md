# Website Informasi Padukuhan Dongkelan - Backend API

Backend service untuk Website Informasi dan Pengelolaan Konten (CMS) Padukuhan Dongkelan.

## 🛠️ Tech Stack

- **Runtime:** Node.js (v24+)
- **Framework:** Express.js
- **Database:** PostgreSQL (v14+)
- **ORM:** Prisma ORM
- **Authentication:** Express Session + connect-pg-simple + bcrypt
- **Media Storage:** Cloudinary

---

## 🗄️ Struktur Database (13 Tabel)

1. **`roles`**: Hak akses pengguna (`SUPERADMIN`, `EDITOR`).
2. **`users`**: Akun pengelola CMS dan admin padukuhan.
3. **`sessions`**: Sesi autentikasi login (kompatibel `connect-pg-simple`).
4. **`media`**: Metadata media gambar/dokumen yang diunggah ke Cloudinary.
5. **`profiles`**: Konten profil (Profil Padukuhan, Sejarah Padukuhan, Potensi Padukuhan).
6. **`officials`**: Struktur perangkat dan pamong Padukuhan Dongkelan.
7. **`posts`**: Artikel dan berita padukuhan (`DRAFT`, `PENDING`, `PUBLISHED`, `REJECTED`).
8. **`post_reviews`**: Riwayat persetujuan berita oleh Superadmin / Editor.
9. **`maps`**: Peta utama wilayah Padukuhan Dongkelan (*Singleton, ID = 1*).
10. **`map_locations`**: Titik lokasi interaktif dengan koordinat `Decimal(10, 7)`.
11. **`contacts`**: Informasi kontak dan sekretariat padukuhan (*Singleton, ID = 1*).
12. **`home_settings`**: Konfigurasi tampilan Hero dan Tentang Kami pada beranda (*Singleton, ID = 1*).
13. **`audit_logs`**: Rekam jejak seluruh aktivitas perubahan data di CMS.

---

## 🚀 Panduan Menjalankan Proyek

### 1. Salin Environment Variables
Salin file `.env.example` menjadi `.env` lalu sesuaikan konfigurasi database Anda:
```bash
cp .env.example .env
```

Isi file `.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/website_dongkelan?schema=public"
SESSION_SECRET="your_secret_key"
```

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Migrasi Database & Seed
```bash
npx prisma generate
npx prisma migrate dev
node prisma/seed.js
```

Atau lakukan import langsung dari dump file database:
```bash
psql -U postgres -d website_dongkelan -f database_dump.sql
```
