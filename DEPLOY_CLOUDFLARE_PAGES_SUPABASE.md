# Panduan Deployment Produksi: Cloudflare Pages & Supabase Self-Hosted
## Sistem Aktivasi Sales Outlet Amanda Brownies (V.2)

Panduan ini merangkum langkah-langkah lengkap persiapan, migrasi basis data, dan proses deploy aplikasi untuk lingkungan produksi (*production*) menggunakan **Cloudflare Pages** (Frontend SPA) dan **Supabase Self-Hosted** (PostgreSQL, Auth RPC, dan Storage).

---

## 1. Persiapan Basis Data (Supabase Self-Hosted)

### A. Eksekusi Skema Basis Data
1. Buka dashboard Supabase Self-Hosted Anda (biasanya di `http://<ip-or-domain-supabase>:8000` atau port Studio Anda).
2. Masuk ke menu **SQL Editor** -> **New Query**.
3. Salin seluruh isi berkas [`supabase/schema.sql`](file:///supabase/schema.sql).
4. Klik **Run**. Skrip ini akan secara otomatis:
   - Mengaktifkan ekstensi `uuid-ossp` dan `pgcrypto`.
   - Membuat tabel `users`, `activation_types`, `events`, `realizations`, dan `event_photos`.
   - Membuat function keamanan `verify_login(p_username, p_password)`.
   - Mengonfigurasi *Row Level Security (RLS)* dan permission.
   - Menginisialisasi *Storage Bucket* `event-photos`.
   - Memasukkan data awal (*seed data*) untuk 8 akun pengguna, 5 jenis aktivasi resmi Amanda Brownies, serta contoh event awal.

### B. Konfigurasi Storage Bucket
1. Masuk ke menu **Storage** di dashboard Supabase.
2. Pastikan bucket `event-photos` telah dibuat dengan akses **Public Bucket** diaktifkan (agar foto dokumentasi kegiatan dapat dilihat di dashboard admin dan laporan PIC).

### C. Ambil Kredensial API
1. Buka menu **Project Settings** -> **API**.
2. Salin nilai berikut:
   - **Project URL / API URL**: contoh `https://supabase.perusahaan-anda.com`
   - **Project API Keys (anon / public)**: key `anon` yang diawali dengan format JWT.

---

## 2. Kredensial Login Produksi

Fitur "Pilih Cepat" dan tombol akun demo telah dinonaktifkan sepenuhnya. Halaman login kini menggunakan autentikasi username dan kata sandi yang aman.

Daftar akun awal dari seed data:

| Role | Username | Password Default | Nama PIC / Outlet |
|---|---|---|---|
| **Admin** | `admin` | `admin123` | Tim Marketing Pusat |
| **PIC Outlet** | `balikpapan` | `bpp123` | Nabila (Amanda Brownies Balikpapan) |
| **PIC Outlet** | `tanjung` | `tjg123` | Zhahra (Amanda Brownies Tanjung) |
| **PIC Outlet** | `samarinda` | `smd123` | Dimas (Amanda Brownies Samarinda) |
| **PIC Outlet** | `banjarbaru` | `bjb123` | Indra (Amanda Brownies Banjarbaru) |
| **PIC Outlet** | `bontang` | `btg123` | Farhan (Amanda Brownies Bontang) |
| **PIC Outlet** | `banjarmasin` | `bjm123` | Aulia (Amanda Brownies Banjarmasin) |
| **PIC Outlet** | `tarakan` | `trk123` | Kevin (Amanda Brownies Tarakan) |

> [!NOTE]
> Kata sandi dienkripsi menggunakan algoritma `bcrypt` (`crypt(..., gen_salt('bf'))`) di dalam PostgreSQL Supabase.

---

## 3. Konfigurasi Deployment di Cloudflare Pages

### A. Hubungkan Repositori ke Cloudflare Pages
1. Masuk ke dashboard [Cloudflare](https://dash.cloudflare.com/) -> **Compute (Workers & Pages)** -> **Pages**.
2. Klik **Create application** -> **Pages** -> **Connect to Git**.
3. Pilih repositori GitHub/GitLab Anda.

### B. Pengaturan Build (Build Configuration)
Atur konfigurasi build berikut di Cloudflare Pages:

| Pengaturan | Nilai |
|---|---|
| **Framework preset** | `Vite` |
| **Root directory** | `client` |
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Node.js Version** | `18` atau `20` (tambahkan environment variable `NODE_VERSION = 20`) |

### C. Konfigurasi Environment Variables di Cloudflare Pages
Pada tab **Environment variables** (di tahap setup atau di *Settings* -> *Environment variables*), tambahkan:

| Variable Name | Value | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | *(Isi dengan URL API Supabase Anda, misal: `https://supabase.domain-anda.com` atau `http://<ip-server>:8000`)* | URL host endpoint Supabase Self-Hosted Anda |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpYXQiOjE3OTU3MDE5MjEsImV4cCI6MTg5MzQ1NjAwMCwicm9sZSI6ImFub24iLCJpc3MiOiJzdXBhYmFzZSJ9.3RqOeqw0sztM6GQINRp930CZ1opJgdSgdvhwiYNWV_c` | Public / Anon Asymmetric JWT Key |
| `NODE_VERSION` | `20` | Versi runtime node untuk build Cloudflare Pages |

---

## 4. Berkas Konfigurasi Penting yang Sudah Disediakan

Aplikasi telah dilengkapi berkas konfigurasi bawaan untuk produksi:

1. **`client/public/_redirects`**:
   ```
   /* /index.html 200
   ```
   Menangani *Single Page Application (SPA) routing* agar saat pengguna me-refresh halaman (misal `/admin/master-users`), halaman tidak 404.

2. **`client/public/_headers`**:
   Menyediakan header keamanan seperti `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, dan `Referrer-Policy: strict-origin-when-cross-origin`.

3. **In-Browser Export Excel (SheetJS)**:
   Fitur ekspor Excel pada tombol *Export Excel* otomatis berjalan langsung di browser pengguna (Client-side) tanpa ketergantungan server Express, mendukung multi-sheet (Sheet Rekap & Sheet Detail).

4. **Hybrid API Layer (`client/src/api.ts`)**:
   - Jika `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` terisi, aplikasi otomatis terhubung langsung ke Supabase Self-Hosted via RPC function dan REST API.
   - Jika tidak terisi (misal saat pengembangan lokal), aplikasi otomatis beralih (*fallback*) ke backend Express lokal (`/api/...`).

---

## 5. Pengujian Lokal Sebelum Deploy

Untuk mencoba koneksi Supabase di komputer lokal:
1. Salin berkas template environment:
   ```bash
   cp client/.env.example client/.env
   ```
2. Isi nilai `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` sesuai Supabase Self-Hosted Anda.
3. Jalankan client:
   ```bash
   npm --prefix client run dev
   ```
4. Buka `http://localhost:5173` dan login dengan username `admin` dan kata sandi `admin123`.
