# Absensi & Nilai Pencak Silat Pagar Nusa (PWA)

Aplikasi absensi ekstrakurikuler + penilaian + raport PDF + rekap Excel.
Berjalan penuh di browser (offline-first), data tersimpan di perangkat (localStorage), bisa dipasang di HP.

## Fitur
- Kelola eskul, siswa (manual / impor Excel), keanggotaan eskul
- Absensi per pertemuan: Hadir / Izin / Sakit / Alpa (satu ketukan, tersimpan otomatis)
- Penilaian: kehadiran (otomatis) + keaktifan + keterampilan + sikap, bobot bisa diatur, predikat A–D otomatis
- Raport eskul per siswa (PDF) atau satu PDF untuk satu kelas
- Rekap Excel (.xlsx): Rekap Nilai + matriks absensi per eskul
- Backup / pulihkan data (JSON), data contoh untuk mencoba
- PWA: bisa di-install, jalan offline

## Deploy ke Vercel
Tidak ada build step (CSS sudah di-build, library sudah di folder `public/vendor`).

**Cara 1 – GitHub (disarankan)**
1. Upload folder ini ke repo GitHub.
2. vercel.com → Add New → Project → pilih repo → Deploy. (Framework: Other; Output dir `public` sudah diatur di `vercel.json`.)

**Cara 2 – Vercel CLI**
```bash
npm i -g vercel
vercel --prod
```

Hasilnya `https://nama-proyek.vercel.app` (HTTPS, syarat PWA terpenuhi).

## Pasang di HP
- **Android (Chrome):** buka URL → tombol "Pasang" di Beranda, atau menu ⋮ → *Install app / Tambahkan ke layar utama*.
- **iPhone (Safari):** Bagikan → *Tambah ke Layar Utama*.

## Pengembangan
```bash
npm install
npm run dev          # server lokal di http://localhost:3000
npm run watch:css    # Tailwind watch (edit src/input.css atau class di public/js)
npm run build:css    # build CSS produksi (commit hasil public/css/app.css)
```
Setelah mengubah file di `public/`, naikkan `VERSION` di `public/sw.js` agar cache HP ikut diperbarui.

## Catatan data
Data hanya ada di browser/HP yang dipakai. Ganti HP atau hapus data browser = data hilang, jadi rutin
unduh backup di **Pengaturan → Unduh backup**. Untuk multi-user / sinkron antar perangkat diperlukan backend
(mis. PHP + MySQL di hosting terpisah atau Supabase), karena Vercel tidak menjalankan PHP secara native.

## Struktur
```
public/
  index.html, manifest.webmanifest, sw.js
  css/app.css            (hasil build Tailwind)
  js/ store.js ui.js views.js export.js app.js
  vendor/                (SheetJS, jsPDF, autoTable)
  icons/
src/input.css, tailwind.config.js, vercel.json
```
