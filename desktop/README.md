# Copy Computer Desktop — Windows 10/11

Aplikasi desktop untuk seluruh halaman Copy Computer. Versi web yang ada tetap menjadi sumber halaman dan tidak diganti.

## Build installer

Build dijalankan otomatis oleh GitHub Actions pada Windows runner:

- Workflow: `.github/workflows/build-copy-computer-desktop.yml`
- Manual build: buka Actions → Build Copy Computer Desktop (Windows) → Run workflow.
- Release: buat tag `desktop-v1.0.0` untuk menghasilkan installer dan menerbitkannya sebagai GitHub Release.

Hasil build berupa installer NSIS `.exe` dan Windows Installer `.msi`.

## Build lokal

Persyaratan: Windows 10/11, Node.js 22, Rust stable, Microsoft C++ Build Tools, dan WebView2 Runtime.

```powershell
cd desktop
npm install
npm run tauri -- build
```

## IP Scanner desktop

Di aplikasi desktop, halaman IP Scanner memanggil perintah native Windows untuk mendeteksi jaringan dan memindai rentang IP secara langsung. Tidak memerlukan Network Bridge. Rentang maksimum 1.022 alamat per pemindaian. Pemeriksaan menggunakan ICMP ping dan port TCP umum (80, 443, 554, 8000, 8080, 37777, 34567, 22, 23); perangkat yang memblokir ping dan port tersebut mungkin tidak terdeteksi.

## Catatan konektivitas

Halaman dan aset lokal dibundel bersama aplikasi. Fitur yang memerlukan layanan internet—misalnya login, sinkronisasi profil/XP, realtime, pembaruan bank soal dari GitHub, berita, dan cuaca—tetap memerlukan koneksi internet. Fitur offline hanya tersedia untuk fungsi yang datanya memang tersedia lokal di perangkat.

Gunakan pemindaian hanya pada jaringan yang dimiliki atau memiliki izin untuk diperiksa.
