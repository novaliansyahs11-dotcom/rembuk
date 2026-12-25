# Rembuk

Chat AI dengan combo 9Router. Online di https://rembuk.novaliansyahs11.workers.dev

## Fitur
- Rembuk: tiga AI menjawab bersamaan, lalu disimpulkan dengan bagian "Sepakat dan beda"
- Cari web dengan sumber, riset mendalam, berpikir lebih lama, mode belajar, buat gambar
- Kanvas: HTML, React, SVG, Mermaid, Python, dan dokumen langsung tampil, bisa diedit dan punya versi
- Unggah gambar, PDF, Word, Excel, PowerPoint, dan kode
- Proyek, asisten buatan sendiri, ingatan, cabang percakapan, link berbagi, obrolan sementara
- Dikte, bacakan, dan percakapan suara
- Tanpa daftar akun; pindah perangkat dengan kode sekali pakai

## Pengaturan
Push ke `main` otomatis dipasang oleh Cloudflare.

| Nama | Letak | Guna |
|---|---|---|
| `AI_API_KEY` | Secret di dashboard Cloudflare | Kunci 9Router. Tanpa ini, AI cadangan Cloudflare yang menjawab |
| `COMBO_UTAMA` | `wrangler.toml` | Combo untuk pilihan Otomatis |
| `SEMBUNYIKAN` | `wrangler.toml` | Kata pada nama combo yang tidak ditampilkan |
| `BATAS_*` | `wrangler.toml` | Batas pemakaian per hari |
| `GOOGLE_CLIENT_SECRET` | Secret, opsional | Menampilkan tombol masuk dengan Google |

Perubahan database: tambah file di `migrations/`, lalu `npm run db:online`.

## Menjalankan di komputer
Salin `.dev.vars.example` ke `.dev.vars`, lalu `npm install`, `npm run db:lokal`, `npm run dev`. Dalam mode development jawabannya tiruan.
