# SISTEM AKTIVASI SALES EVENT OUTLET (V.2)
> **Aplikasi Full-Stack Modern (React 18 + TypeScript + Vite + Tailwind CSS + Express.js)**  
> Dibangun berdasarkan arsitektur komponen modular dan mengimplementasikan secara presisi desain antarmuka mobile DANA dari `mockup.html`.

---

## 🏗️ Struktur Arsitektur Projek

```
marketing-sistem.V.2/
├── client/                     # Frontend Modern (React 18 + Vite + TS + Tailwind)
│   ├── src/
│   │   ├── components/         # Komponen Modular Tiap Layar
│   │   │   ├── HomeScreen.tsx           # Layar Beranda PIC (Header DANA, Summary, Quick Actions)
│   │   │   ├── PlanListScreen.tsx       # Daftar Rencana Aktivasi Outlet
│   │   │   ├── PlanDetailScreen.tsx     # Detail Rencana BPP11 & Status Timeline
│   │   │   ├── PlanFormModal.tsx        # Form Buat Rencana Aktivasi (Auto-ID BPP13)
│   │   │   ├── RealizationListScreen.tsx# Daftar Report Realisasi (TJG01, SMR, dll)
│   │   │   ├── RealizationDetailScreen.tsx# Detail Realisasi, Hasil Penjualan & 4 Foto
│   │   │   ├── AdminDashboard.tsx       # Dashboard Pusat, Filter Cabang & Ranking Sales
│   │   │   ├── ProfileScreen.tsx        # Profil Akun & Informasi Batas Akses Cabang
│   │   │   ├── BottomNav.tsx            # Navigasi Bawah Ponsel dengan FAB Center (+)
│   │   │   └── SidePanel.tsx            # Panel Samping (Alur Kerja, Shortcut, Matriks RBAC)
│   │   ├── api.ts              # Komunikasi API Backend & Formatters
│   │   ├── types.ts            # TypeScript Interfaces & Types
│   │   ├── index.css           # Styling Custom & Tailwind CSS
│   │   ├── App.tsx             # Root Application & State Manager
│   │   └── main.tsx            # React DOM Entry
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
│
├── server.js                   # Backend API (Express.js, Auth RBAC, SQLite/JSON)
├── data/
│   ├── users.json              # Akun Pengguna & Hak Akses Multi-Tenant
│   └── events.json             # Database Record Aktivasi & Realisasi
├── uploads/                    # Penyimpanan Foto Dokumentasi & Nota Kasir
├── package.json                # Root scripts (start, build, dev, client)
└── mockup.html                 # Acuan Desain / Wireframe UI
```

---

## 🚀 Cara Menjalankan Aplikasi

Buka PowerShell di folder projek ini:

```powershell
cd "c:\Users\IT KALIMANTAN\.gemini\antigravity\scratch\marketing-sistem.V.2"
npm start
```

Buka browser Anda di:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🛠️ Perintah Pengembangan (Scripts)

| Perintah | Deskripsi |
|---|---|
| `npm start` | Menjalankan server backend Express yang menyajikan API dan bundle React produksi di `http://localhost:5000` |
| `npm run build` | Melakukan build TypeScript & Vite bundling untuk folder `client/` |
| `npm run client` | Menjalankan Vite dev server untuk frontend di `http://localhost:5173` (dengan proxy otomatis ke backend) |

---

## 🔑 Akun & Hak Akses (Multi-Tenant RBAC)

| Akun | Username | Peran | Cakupan Data |
|---|---|---|---|
| **Marketing Pusat** | `admin` | **Admin / Marketing** | **Seluruh Indonesia** (Dashboard Nasional, Monitoring Semua Cabang, Verifikasi & Ekspor Excel) |
| **Outlet Balikpapan** | `balikpapan` | **PIC Outlet** | **Khusus Balikpapan** (Data terisolasi, ID: `BPP..`) |
| **Outlet Tanjung** | `tanjung` | **PIC Outlet** | **Khusus Tanjung** (Data terisolasi, ID: `TJG..`) |
| **Outlet Samarinda** | `samarinda` | **PIC Outlet** | **Khusus Samarinda** (Data terisolasi, ID: `SMR..`) |
| **Outlet Banjarbaru** | `banjarbaru` | **PIC Outlet** | **Khusus Banjarbaru** (Data terisolasi, ID: `BJB..`) |

---

## ✨ Fitur Utama yang Diterapkan dari Mockup

1. **Desain Mobile-First Bergaya DANA**:
   - Header biru gradien (`#0E7FE8`), kartu ringkasan omset melayang, 4 tombol aksi cepat, menu aktivasi 8-grid, dan bar navigasi bawah dengan Floating Action Button `[＋]`.
2. **Alur Rencana Aktivasi**:
   - Pembuatan rencana dengan ID otomatis berurutan (`BPP11`, `BPP12`, `BPP13`).
   - Pilihan jenis event (*Pop Up Store*, *Event Komunitas*, *Bazaar*, *Sampling/Promo*), SDM, lokasi, target box & omset.
3. **Alur Report Realisasi & Rekonsiliasi**:
   - Pencatatan hasil omset aktual, kendala di lapangan (misal: cuaca hujan lebat pada TJG01).
   - 4 Galeri foto dokumentasi dan bukti nota/struk kasir fisik.
4. **Dashboard Pengawasan Pusat**:
   - Diagram ranking penjualan aktivasi per cabang.
   - Saringan filter per cabang.
   - Ekspor laporan spreadsheet Microsoft Excel (.xlsx) murni.
