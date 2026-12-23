# `getdata.md` — Panduan AI untuk Mengekstrak Data Website & Memasukkannya ke **My Repo**

File ini adalah instruksi standar untuk AI Agent (Antigravity, Claude Code, Cursor, dll.) agar secara otomatis:
1. Menganalisis proyek website/aplikasi target,
2. Mengambil **screenshot / preview** bersih dari halaman utamanya,
3. Menulis penjelasan arsitektur bergaya blog teknik yang ringkas & rapi,
4. Memasukkan datanya langsung ke portofolio **My Repo** (`d:\Coding2\repo project`).

---

## Cara Pakai (Copy-Paste Command Prompt ke AI di Proyek Lain)

Buka folder proyek website/aplikasi lain yang ingin kamu masukkan ke **My Repo**, lalu kirim prompt singkat ini ke AI:

```text
Baca dan ikuti seluruh instruksi di file `d:\Coding2\repo project\getdata.md` untuk proyek website yang sedang dibuka saat ini.
Analisis arsitektur dan tech stack-nya, ambil screenshot tampilan utamanya (1440x900), simpan gambar ke `d:\Coding2\repo project\public\uploads\webdev\`, lalu masukkan data proyeknya ke My Repo sesuai schema JSON di `getdata.md`.
```

---

## Instruksi Lengkap untuk AI Agent

### Langkah 1 — Audit Proyek Target (Read-Only)
Baca file utama proyek target (`package.json`, `README.md`, `next.config.*` / `vite.config.*`, struktur `src/`, `.git/config`, dll.) dan kumpulkan informasi nyata (jangan mengarang):

- **Judul & Subjudul Proyek** (`title`, `subtitle`)
- **Slug URL-friendly** (`slug`, huruf kecil & tanda hubung, contoh: `fireguard-ai-dashboard`)
- **Ringkasan 1–2 kalimat** (`summary`) — tampil di kartu galeri `/webdev`
- **Penjelasan Detail / Artikel Blog** (`description`) — 1–3 paragraf ringkas menjelaskan:
  - Masalah yang diselesaikan,
  - Cara kerja aplikasi,
  - Keputusan desain/teknis utama.
- **Penjelasan Arsitektur** (`webMeta.architecture`) — jelaskan alur sistem secara jelas (Frontend → Backend/API → Database → Deploy/CI-CD).
- **Highlight Teknis** (`webMeta.highlights`) — 3 sampai 5 poin singkat hal paling bernilai dari proyek ini.
- **Tech Stack Resmi** (`webMeta.stack`) — pilih dari daftar nama berikut agar otomatis menampilkan **ikon resmi** di **My Repo**:
  - `Next.js`, `React`, `TypeScript`, `JavaScript`, `Tailwind CSS`, `HTML5`, `CSS3`, `Flutter`, `Dart`
  - `Node.js`, `Python`, `REST API`, `SQLite`, `PostgreSQL`, `Supabase`
  - `Three.js`, `WebGL`, `YOLO`, `Zustand`, `Recharts`
  - `Docker`, `GitHub`, `Netlify`, `Vercel`
- **Tautan Asli**:
  - `webMeta.liveUrl` (URL live website jika sudah deploy; kosongkan jika belum ada)
  - `webMeta.repoUrl` (URL GitHub dari `git remote -v` jika public/relevan)
- **Credits** (`credits`) — nama pemilik & peran (default: nama pemilik repo, peran mis. `"Full-Stack Developer & Designer"`).
- **Tanggal & Status** (`date` format `YYYY-MM-DD`, `status`: `"completed" | "in-progress" | "concept"`).

---

### Langkah 2 — Ambil Screenshot / GIF Website Target
Ambil **1 sampai 3 screenshot** berkualitas tinggi dari tampilan asli website target:

1. Jalankan dev server lokal proyek target (jika belum berjalan) atau buka `liveUrl` di browser.
2. Gunakan viewport desktop **`1440 × 900`** (aspect ratio bersih ~16:10).
3. Pastikan sebelum mengambil screenshot:
   - Semua font, gambar, dan chart sudah selesai dimuat,
   - Tidak ada error overlay, banner debug, atau DevTools terbuka,
   - Tampilan berada di state paling menarik & informatif.
4. Simpan hasil screenshot ke folder **My Repo**:
   - Thumbnail utama: `d:\Coding2\repo project\public\uploads\webdev\<slug>-hero.png`
   - Screenshot tambahan (opsional):
     - `d:\Coding2\repo project\public\uploads\webdev\<slug>-feature-1.png`
     - `d:\Coding2\repo project\public\uploads\webdev\<slug>-feature-2.png`
   - Jika ada demo animasi `.gif` atau `.webp`, boleh disimpan di folder yang sama (`<slug>-demo.gif`).
5. Hentikan dev server sementara setelah screenshot selesai diambil.

---

### Langkah 3 — Format Schema JSON (`ProjectItem` — Kategori `webdev`)

Data proyek wajib mengikuti struktur `ProjectItem` pada `d:\Coding2\repo project\src\types\portfolio.ts`:

```json
{
  "id": "web-<slug>",
  "slug": "<slug>",
  "title": "<Nama Proyek>",
  "subtitle": "<Tagline singkat 5–9 kata>",
  "category": "webdev",
  "summary": "<Ringkasan 1–2 kalimat untuk kartu galeri>",
  "description": "<Penjelasan lengkap bergaya artikel blog (2–3 paragraf ringkas)>",
  "featured": true,
  "status": "completed",
  "date": "2026-12-23",
  "tags": ["Next.js", "TypeScript", "Tailwind CSS"],
  "thumbnail": "/uploads/webdev/<slug>-hero.png",
  "images": [
    "/uploads/webdev/<slug>-hero.png",
    "/uploads/webdev/<slug>-feature-1.png"
  ],
  "credits": [
    {
      "name": "<Nama Pembuat>",
      "role": "<Peran, mis. Full-Stack Developer & UI Designer>",
      "url": "https://github.com/iFadkoko"
    }
  ],
  "order": 10,
  "webMeta": {
    "stack": ["Next.js", "React", "TypeScript", "Tailwind CSS", "SQLite"],
    "liveUrl": "https://contoh-live.netlify.app",
    "repoUrl": "https://github.com/iFadkoko/nama-repo",
    "architecture": "<Penjelasan arsitektur alur data, komponen utama, penyimpanan, dan deployment>",
    "metrics": [],
    "highlights": [
      "Poin keunggulan teknis 1",
      "Poin keunggulan teknis 2",
      "Poin keunggulan teknis 3"
    ]
  }
}
```

> **Catatan penting:**
> - Jangan isi `codeSnippet` atau `endpoints` (Web & App Dev di My Repo fokus pada **Preview, Arsitektur, Ikon Tech Stack, Link Live/GitHub, dan Credits**).
> - Pastikan semua path gambar di `thumbnail` dan `images` diawali `/uploads/webdev/...` dan filenya benar-benar ada di `d:\Coding2\repo project\public\uploads\webdev\`.

---

### Langkah 4 — Cara Memasukkan Data ke **My Repo**

Pilih salah satu cara berikut (prioritaskan **Opsi A** jika dev server My Repo sedang aktif):

#### Opsi A — Via Local CMS API (Otomatis sinkron ke SQLite + `data/projects.json`)
Jika **My Repo** sedang jalan di lokal (misal `http://localhost:3000` atau `http://localhost:3001`), kirim `POST /api/projects` dengan JSON di atas:

```powershell
$body = Get-Content "project-entry.json" -Raw
Invoke-RestMethod -Uri "http://localhost:3000/api/projects" -Method Post -ContentType "application/json" -Body $body
```

#### Opsi B — Langsung ke `data/projects.json` (Jika dev server My Repo tidak sedang jalan)
1. Baca `d:\Coding2\repo project\data\projects.json`.
2. Jika `slug` belum ada, tambahkan objek JSON baru ke dalam array; jika sudah ada, perbarui entri dengan `slug` yang sama.
3. Validasi JSON valid.
4. Hapus cache SQLite lokal agar otomatis ter-seed ulang saat My Repo dibuka kembali:
   ```powershell
   Remove-Item "d:\Coding2\repo project\data\my-repo.sqlite*" -Force -ErrorAction SilentlyContinue
   ```

---

### Langkah 5 — Checklist Verifikasi Wajib Sebelum Selesai
Sebelum melaporkan selesai ke user, AI **wajib** memastikan:
- [ ] Semua file screenshot ada di `d:\Coding2\repo project\public\uploads\webdev\` dan ukurannya > 0 byte.
- [ ] `d:\Coding2\repo project\data\projects.json` valid JSON dan memuat entri `slug` baru.
- [ ] `webMeta.stack` hanya memakai nama teknologi yang akurat sesuai kode asli proyek.
- [ ] Tidak ada file sampah sementara yang tertinggal di repo target maupun di **My Repo**.
- [ ] Laporkan ringkasan singkat: judul proyek, path screenshot yang diambil, tech stack, dan konfirmasi bahwa data sudah masuk ke **My Repo** (siap dicek di `/webdev/<slug>` dan siap `git push` ke GitHub → Netlify).
