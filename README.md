# My Repo — Multi-Workspace Engineering & Creative Portfolio

**My Repo** adalah website portofolio berbasis **Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS)** yang memisahkan setiap disiplin karya ke dalam **workspace bertema khusus** — lengkap dengan **Panel Admin Lokal (`/admin`)** yang otomatis **tidak ikut ke static export Netlify (`out/`)**.

---

## Arsitektur Workspace (Multi-Theme)

| Route | Workspace | Nuansa Visual |
| --- | --- | --- |
| `/` | **Main Hub** | Landing page ringkas dengan ringkasan profil, featured projects, dan navigasi ke tiap workspace. |
| `/cad` | **CAD Engineering** | Mode **AutoCAD Dark Blueprint** & **SolidWorks Light Engineering** (FeatureManager tree, BOM table, dimensi, revision history). |
| `/webdev` | **WebDev IDE** | Antarmuka gelap ala IDE dengan daftar stack, metrik performa, dokumentasi endpoint API, dan code snippet. |
| `/admin-docs` | **Administrasi Office** | Pratinjau dokumen bergaya **Microsoft Word** (SOP), **Excel** (spreadsheet + rumus), **PowerPoint** (slide review), dan **Visio** (flowchart). |
| `/gallery` | **3D Gallery** | Galeri visualisasi render 3D dengan info render engine, resolusi, polycount, lighting, kamera, dan kredit. |
| `/admin` | **Local Admin CMS** *(Lokal saja)* | Dashboard CRUD proyek, upload media ke `public/uploads/`, editor profil/settings, serta panel Database & Deploy. |

---

## Quick Start (Pengembangan Lokal)

Pastikan Node.js telah terpasang, lalu jalankan:

```bash
npm install
npm run dev
```

Setelah server berjalan:
- Website utama: [http://localhost:3000](http://localhost:3000)
- **Panel Admin Lokal**: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## Cara Kerja Panel Admin Lokal & Static Export

Panel Admin (`/admin`) dan seluruh REST API (`/api/*`) **hanya berjalan di komputer lokal** saat menjalankan `npm run dev`.

Ketika Anda menjalankan build statis untuk Netlify:

```bash
npm run build:static
```

Script `scripts/build-static.mjs` secara otomatis:
1. Memulihkan backup lama jika ada build sebelumnya yang terhenti.
2. Membersihkan folder `.next/` dan `out/`.
3. Memindahkan sementara `src/app/admin` dan `src/app/api` ke `.admin-backup/`.
4. Menjalankan `next build` dengan `STATIC_EXPORT=true` sehingga seluruh halaman publik dirender menjadi file HTML statis di `out/`.
5. **Selalu mengembalikan** `src/app/admin` dan `src/app/api` pada blok `finally` (termasuk jika terjadi `SIGINT`/`SIGTERM` atau error).
6. Memverifikasi bahwa `out/index.html` tersedia dan memastikan `out/admin` serta `out/api` **tidak ada**.

### Endpoint REST API Lokal (`/api/*`)
- `GET /api/projects` (`?category=cad|webdev|admin-docs|gallery`) & `POST /api/projects`
- `GET / PUT / DELETE /api/projects/[id]`
- `GET / PUT /api/profile`
- `GET / PUT /api/settings`
- `GET /api/upload` (memindai `public/uploads/` & `public/samples/`) & `POST /api/upload` (maks 10 MB, ekstensi aman: `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`, `.gif`, `.pdf`, `.step`, `.stp`, `.dwg`, `.dxf`)
- `GET /api/export-info` (driver aktif, jumlah proyek per kategori, ukuran & timestamp `data/*.json`, info Netlify)

---

## Alur Deploy: PC → GitHub → Netlify

Repository target: `https://github.com/iFadkoko/Repo-Project.git`

1. **Edit konten secara lokal** melalui `http://localhost:3000/admin` (otomatis memperbarui file di `data/` dan menyimpan media di `public/uploads/`).
2. **Simpan & push perubahan ke GitHub**:
   ```bash
   git status
   git add .
   git commit -m "chore: update portfolio content"
   git push origin main
   ```
3. **Netlify Auto-Deploy** akan mendeteksi push baru dan menjalankan konfigurasi dari `netlify.toml`:
   ```toml
   [build]
     command = "npm run build:static"
     publish = "out"

   [build.environment]
     NODE_VERSION = "22"
   ```
   Hasil build statis di folder `out/` akan langsung tayang tanpa route `/admin` maupun `/api`.

---

## Arsitektur Penyimpanan (SQLite Default + Auto-Sync JSON / Opsional Supabase)

Semua operasi baca/tulis melalui adapter terpadu (`src/lib/storage/`), sehingga driver penyimpanan dapat diganti melalui `.env.local` (lihat contoh di `.env.example`):

### 1. SQLite Lokal (Default — Direkomendasikan)
```env
STORAGE_DRIVER=sqlite
SQLITE_PATH=data/my-repo.sqlite
```
- Menggunakan modul bawaan Node.js `node:sqlite` (`DatabaseSync`) — tanpa perlu server database maupun kompilasi native addon.
- Pada saat pertama kali dijalankan, file `data/my-repo.sqlite` otomatis dibuat mengikuti skema `database/sqlite-schema.sql` dan otomatis di-*seed* dari `data/*.json`.
- Setiap perubahan lewat `/admin` disimpan ke SQLite **sekaligus** otomatis di-*mirror* ke `data/projects.json`, `data/profile.json`, dan `data/settings.json` agar siap di-commit & di-push ke GitHub untuk Netlify.
- File biner `data/*.sqlite*` diabaikan di `.gitignore`, sehingga repository Git tetap bersih berbasis JSON.

### 2. JSON Langsung (Static Export & Fallback)
```env
STORAGE_DRIVER=json
```
Saat `npm run build:static` dijalankan untuk Netlify (`STATIC_EXPORT=true`), aplikasi selalu membaca langsung dari:
- `data/projects.json`
- `data/profile.json`
- `data/settings.json`

### 3. Opsional: Supabase (PostgreSQL)
Jalankan isi file `database/supabase-schema.sql` di **SQL Editor** Supabase, lalu atur `.env.local`:
```env
STORAGE_DRIVER=supabase
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Sinkronisasi Database ke JSON (`sync:db`)
Jika ingin mengekspor ulang isi database SQLite atau Supabase ke `data/*.json` secara manual:
```bash
npm run sync:db
```

---

## Scripts Penting

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan dev server lokal lengkap dengan `/admin`, `/api`, dan SQLite (`data/my-repo.sqlite`). |
| `npm run typecheck` | Pemeriksaan tipe TypeScript ketat (`tsc --noEmit`). |
| `npm run build` | Build Next.js standar (non-static). |
| `npm run build:static` | Static export ke `out/` tanpa `/admin` dan `/api` (untuk Netlify). |
| `npm run sync:db` | Sinkronisasi data dari SQLite/Supabase ke `data/*.json`. |
