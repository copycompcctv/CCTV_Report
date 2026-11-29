# Copy Computer Desktop — Windows 10/11

Aplikasi desktop untuk seluruh halaman Copy Computer. Versi web tetap menjadi sumber halaman dan tidak diganti.

## Desain desktop yang disetujui
- Tech Modern: deep navy / graphite dengan gradasi electric blue dan cyan.
- Setelah login tampil launcher grid ikon besar dengan nama menu singkat.
- Setiap ikon membuka halaman kerja menu masing-masing; bukan dashboard web penuh.
- Logo asli dipertahankan dan seluruh menu mengikuti satu sistem desain.

## Build installer
Build otomatis melalui GitHub Actions: `.github/workflows/build-copy-computer-desktop.yml`.
Hasil build berupa installer NSIS `.exe` dan Windows Installer `.msi`.

## Build lokal
Persyaratan: Windows 10/11, Node.js 22, Rust stable, Microsoft C++ Build Tools, dan WebView2 Runtime.

```powershell
cd desktop
npm install
npm run build
```

## IP Scanner desktop
Halaman IP Scanner memanggil perintah native Windows dan tidak memerlukan Network Bridge. Rentang maksimum 1.022 alamat per pemindaian. Pemeriksaan memakai ICMP ping dan port TCP umum (80, 443, 554, 8000, 8080, 37777, 34567, 22, 23); perangkat yang memblokir ping dan port tersebut mungkin tidak terdeteksi.

## Konektivitas
Halaman dan aset lokal dibundel bersama aplikasi. Fitur yang memerlukan internet—misalnya login, sinkronisasi profil/XP, realtime, pembaruan bank soal dari GitHub, berita, dan cuaca—tetap memerlukan koneksi. Fitur offline terbatas pada fungsi yang datanya tersedia lokal.
