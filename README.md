# ModHub — Website Games/Mods/Aplikasi Android (powered by an1-scraper)

Website modern untuk menjelajahi dan mengunduh game Android, mod APK, dan
aplikasi, dengan data langsung dari `an1.com` melalui scraper yang disertakan.

## Struktur proyek

```
.
├── api/                  → Serverless functions (Vercel)
│   ├── home.js           → GET /api/home
│   ├── games.js          → GET /api/games?category=&page=
│   ├── mods.js           → GET /api/mods?page=
│   ├── programs.js       → GET /api/programs?category=&page=
│   ├── search.js         → GET /api/search?q=&page=
│   ├── detail.js         → GET /api/detail?slug=
│   └── download.js       → GET /api/download?slug=
├── lib/
│   ├── an1scraper.js     → Logika scraping (cheerio) dari an1.com
│   └── respond.js        → Helper CORS + format response JSON
├── public/                → Frontend statis
│   ├── index.html         → Beranda
│   ├── pages/
│   │   ├── games.html
│   │   ├── mods.html
│   │   ├── programs.html
│   │   ├── search.html
│   │   └── detail.html
│   ├── css/style.css
│   └── js/
│       ├── api.js         → Klien API (fetch wrapper)
│       ├── ui.js           → Helper render kartu, toast, pagination, dll
│       ├── home.js
│       ├── listing.js
│       ├── search.js
│       └── detail.js
├── package.json
├── vercel.json
└── README.md
```

## Cara deploy ke Vercel

Tidak perlu instalasi manual apa pun — Vercel akan menjalankan `npm install`
secara otomatis berdasarkan `package.json` (dependency `cheerio` saja).

### Opsi 1: Vercel CLI

```bash
npm i -g vercel   # sekali saja, jika belum ada
vercel             # ikuti prompt, lalu pilih "Deploy"
vercel --prod      # deploy ke production
```

### Opsi 2: Import lewat Vercel Dashboard

1. Push folder ini ke repo GitHub/GitLab/Bitbucket.
2. Buka [vercel.com/new](https://vercel.com/new) → import repo tersebut.
3. Biarkan semua pengaturan default (Vercel otomatis mendeteksi
   `vercel.json`, `outputDirectory: public`, dan `installCommand: npm install`).
4. Klik **Deploy**.

### Opsi 3: Upload folder ini langsung (drag & drop di dashboard Vercel)

Ekstrak file zip, lalu drag folder hasil ekstrak ke halaman
[vercel.com/new](https://vercel.com/new).

## Menjalankan secara lokal

```bash
npm install
npx vercel dev
```

Buka `http://localhost:3000`.

## Endpoint API

| Method | Path | Deskripsi |
|---|---|---|
| GET | `/api/home` | Item terbaru + daftar kategori |
| GET | `/api/games?category=&page=` | Daftar game (opsional filter kategori) |
| GET | `/api/mods?page=` | Daftar mod APK |
| GET | `/api/programs?category=&page=` | Daftar aplikasi |
| GET | `/api/search?q=&page=` | Pencarian |
| GET | `/api/detail?slug=` | Detail item |
| GET | `/api/download?slug=` | Tautan unduhan langsung |

Semua respons berbentuk `{ "success": true, "data": ... }` atau
`{ "success": false, "error": "..." }`.

## Catatan

Situs ini adalah antarmuka pihak ketiga yang menampilkan data publik dari
`an1.com`. Struktur HTML sumber dapat berubah sewaktu-waktu sehingga scraper
mungkin perlu disesuaikan kembali jika hasil scraping berhenti sesuai.
