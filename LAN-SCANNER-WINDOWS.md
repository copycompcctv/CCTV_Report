# Copy Computer - LAN Scanner Companion (Windows)

Program pendamping gratis untuk menjalankan pemindaian LAN sungguhan dari halaman IP Scanner.

## Persyaratan
- Windows 10/11
- Python 3 untuk Windows (gratis): https://www.python.org/downloads/windows/
- Laptop dan perangkat yang akan dipakai mengakses scanner harus berada pada jaringan Wi-Fi/LAN yang sama.

## Menjalankan
1. Download repository Copy Computer sebagai ZIP dan ekstrak ke laptop.
2. Install Python 3 jika belum ada. Saat instalasi, centang **Add Python to PATH**.
3. Buka folder hasil ekstrak.
4. Klik dua kali **JALANKAN-LAN-SCANNER.bat**.
5. Jika Windows Firewall bertanya, izinkan Python pada jaringan **Private** saja.
6. Jendela akan menampilkan alamat lokal laptop, misalnya `http://192.168.1.10:8765/`.
7. Buka alamat tersebut dari laptop atau HP yang tersambung ke Wi-Fi/LAN yang sama. Halaman aplikasi lokal akan terbuka; masuk ke menu IP Camera Toolkit > IP Scanner.

## Cara kerja dan batasan
- Scanner memeriksa ping dan koneksi TCP ke port umum CCTV/jaringan (80, 443, 554, 8000, 8080, 37777, 34567, 22, 23).
- Perangkat yang memblokir ping dan tidak membuka port-port tersebut mungkin tidak terdeteksi.
- MAC address ditampilkan jika tersedia di tabel ARP Windows.
- Pemindaian dibatasi ke jaringan privat yang mencakup IP laptop, maksimal 1.022 alamat host.
- Tidak menggunakan API, cloud, langganan, atau dependensi Python pihak ketiga.
- Program hanya melayani jaringan lokal. Jangan meneruskan/port-forward port 8765 ke internet.
- Laptop harus tetap menyala dan program tetap berjalan selama pemindaian digunakan.
