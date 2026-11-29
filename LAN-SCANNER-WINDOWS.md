# Copy Computer Network Bridge (Windows)

Program pendamping gratis untuk IP Camera Toolkit. Versi portable berupa satu file EXE; tidak perlu memasang Python.

## Download
Unduh **CopyComputerNetworkBridge.exe** dari halaman GitHub Releases:
https://github.com/copycompcctv/CCTV_Report/releases/tag/network-bridge-v1

## Cara menjalankan
1. Download file EXE ke laptop Windows 10/11.
2. Jalankan file EXE. Penggunaan normal tidak memerlukan hak administrator.
3. Jika Windows Firewall bertanya, izinkan akses pada jaringan **Private** saja. Jangan izinkan jaringan Public.
4. Jendela program menampilkan alamat lokal laptop, misalnya http://192.168.1.10:8765/.
5. Buka alamat tersebut dari laptop atau HP yang tersambung ke Wi-Fi/LAN yang sama.
6. Masuk ke menu IP Scanner dan tekan Deteksi Jaringan lalu Mulai Scan Otomatis.

## Fitur dan batasan
- Menampilkan IP laptop, gateway, dan subnet.
- Memindai perangkat pada jaringan privat dengan ping dan port TCP umum CCTV/jaringan: 80, 443, 554, 8000, 8080, 37777, 34567, 22, dan 23.
- Menampilkan MAC address jika tersedia pada tabel ARP Windows.
- Hanya mengizinkan subnet privat yang mencakup IP laptop, maksimal 1.022 host.
- Tidak membutuhkan Python, API berbayar, cloud, atau langganan.
- Laptop harus tetap menyala dan program tetap berjalan selama scanner digunakan.
- Program hanya untuk LAN lokal. Jangan melakukan port-forward port 8765 ke internet.
- Perangkat yang memblokir ping dan seluruh port yang diperiksa mungkin tidak terdeteksi. Hasil bukan jaminan identifikasi merek/model kamera.

Hikvision SADP dan Tiandy SearchConfig tetap merupakan utilitas vendor terpisah; Bridge ini bukan pengganti protokol aktivasi resmi mereka.
