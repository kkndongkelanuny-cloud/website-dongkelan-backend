# Dokumentasi REST API — Website Resmi Padukuhan Dongkelan

**Base URL (Lokal):** `http://localhost:5000`  
**Autentikasi:** Session Cookie (`dongkelan.sid`, `httpOnly`, disimpan di PostgreSQL tabel `sessions`).  
Untuk request dari frontend, selalu kirim `credentials: 'include'`.

---

## 1. Health Check

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Mengecek status server & koneksi database PostgreSQL |

---

## 2. Autentikasi & Keamanan (`/api/auth`)

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/captcha` | Publik | Membuat SVG captcha 5 karakter (berlaku 5 menit, sekali pakai). Tambahkan `?format=svg` untuk merender langsung di browser. |
| `POST` | `/api/auth/login` | Publik (Rate-limited 10x / 15 mnt) | Login admin dengan `username`, `password`, dan `captcha`. |
| `GET` | `/api/auth/me` | Login (`SUPERADMIN` / `EDITOR`) | Mengembalikan profil admin yang sedang login. |
| `POST` | `/api/auth/logout` | Login | Menghapus sesi di PostgreSQL dan membersihkan cookie. |
| `PUT` | `/api/auth/change-password` | Login | Mengubah password akun yang sedang login. |

### Contoh Body `POST /api/auth/login`
```json
{
  "username": "admin",
  "password": "Dongkelan2026!",
  "captcha": "8tzeo"
}
```

### Contoh Body `PUT /api/auth/change-password`
```json
{
  "currentPassword": "Dongkelan2026!",
  "newPassword": "PasswordBaruAman2026!"
}
```

---

## 3. Berita Publik (`/api/posts`)

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts?search=&page=1&limit=10` | Publik | Daftar berita berstatus `PUBLISHED` terbaru dengan pencarian & pagination. |
| `GET` | `/api/posts/:slug` | Publik | Detail lengkap 1 berita `PUBLISHED` berdasarkan `slug`. |

---

## 4. CMS Berita Admin (`/api/admin/posts`)

Semua endpoint di bawah ini wajib login sebagai **`SUPERADMIN`** atau **`EDITOR`**.

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/admin/posts?status=&search=&page=1&limit=10` | Daftar semua berita (`DRAFT` & `PUBLISHED`) |
| `GET` | `/api/admin/posts/:id` | Detail 1 berita berdasarkan UUID untuk form Edit |
| `POST` | `/api/admin/posts` | Membuat berita baru (auto-generate `slug` unik & `excerpt` jika kosong) |
| `PUT` / `PATCH` | `/api/admin/posts/:id` | Memperbarui berita atau mengubah status `DRAFT` ↔ `PUBLISHED` |
| `DELETE` | `/api/admin/posts/:id` | Menghapus berita |

### Contoh Body `POST /api/admin/posts`
```json
{
  "title": "Senam Sehat Bersama Masyarakat Sidorejo",
  "excerpt": "Kegiatan senam bersama warga Padukuhan Dongkelan untuk menjaga kebugaran.",
  "content": "Isi lengkap berita kegiatan senam sehat bersama warga Padukuhan Dongkelan...",
  "thumbnail_id": "uuid-media-hasil-upload",
  "status": "PUBLISHED"
}
```

---

## 5. Upload & Kelola Media (`/api/media`)

Semua endpoint di bawah ini wajib login sebagai **`SUPERADMIN`** atau **`EDITOR`**.  
Penyimpanan bersifat **Hybrid**: otomatis menggunakan **Cloudinary** jika variabel `CLOUDINARY_*` di `.env` terisi, atau fallback ke folder lokal `/uploads` saat development.

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `POST` | `/api/media/upload` | Upload 1 gambar (`multipart/form-data`, field: `file`). Format: JPG, PNG, WebP (maks 5 MB). |
| `GET` | `/api/media?page=1&limit=20` | Daftar media yang telah diunggah |
| `DELETE` | `/api/media/:id` | Menghapus file dari storage & database |

---

## 6. Konten Dinamis Publik & Admin

### A. Endpoint Publik
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/home` | Data pengaturan Beranda (`home_settings`, singleton ID = 1) |
| `GET` | `/api/contact` | Data alamat, telepon, email sekretariat (`contacts`, singleton ID = 1) |
| `GET` | `/api/profiles` | Daftar halaman profil aktif (`sejarah`, `potensi`, `lpm`, `karang-taruna`) |
| `GET` | `/api/profiles/:slug` | Detail 1 halaman profil berdasarkan `slug` |
| `GET` | `/api/map` | Data peta utama beserta seluruh titik lokasi (*Interest Point*) aktif |

### B. Endpoint Admin (`SUPERADMIN` / `EDITOR`)
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `PUT` | `/api/admin/home` | Perbarui judul, deskripsi, atau gambar Hero & Tentang Dongkelan |
| `PUT` | `/api/admin/contact` | Perbarui alamat, telepon, email, & informasi tambahan sekretariat |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/profiles` (`/:id`) | Kelola halaman profil padukuhan & organisasi |
| `PUT` | `/api/admin/map` | Perbarui judul, deskripsi, atau gambar peta utama |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/map/locations` (`/:id`) | Kelola titik lokasi (*Interest Point* / bangunan) beserta koordinat `latitude` & `longitude` |

---

## 7. Manajemen Akun Pengelola (`/api/admin/users`)

Khusus role **`SUPERADMIN`** (dilengkapi proteksi anti-lockout agar Superadmin tidak dapat menonaktifkan atau menurunkan role akunnya sendiri).

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Daftar semua akun pengelola (tanpa `password_hash`) |
| `POST` | `/api/admin/users` | Membuat akun `EDITOR` atau `SUPERADMIN` baru |
| `PATCH` / `PUT` | `/api/admin/users/:id` | Ubah nama, email, role, reset password, atau aktif/nonaktifkan akun (`is_active`) |

---

## Format Respons Standar

**Sukses:**
```json
{
  "success": true,
  "message": "Keterangan singkat",
  "data": {}
}
```

**Error (`400`, `401`, `403`, `404`, `409`, `429`, `500`):**
```json
{
  "success": false,
  "message": "Pesan error yang jelas",
  "errors": {}
}
```
