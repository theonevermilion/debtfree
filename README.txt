DEBT-FREE MISSION — WINTER EDITION

ISI PAKET
- index.html : halaman utama
- style.css  : tampilan fancy comic winter
- app.js     : data cicilan, checklist, tabungan harian, proyeksi, dan notifikasi
- sw.js      : service worker untuk cache dan membuka halaman saat notifikasi diklik
- manifest.json dan icon.svg : dukungan instalasi PWA

CARA MENJALANKAN
1. Ekstrak folder debt-free-winter.
2. Jalankan melalui server lokal (disarankan), bukan membuka index.html langsung.
   Jika sudah terpasang Node.js, buka terminal pada folder ini lalu jalankan:
       npx serve .
   atau gunakan ekstensi Live Server pada VS Code.
3. Buka alamat localhost yang diberikan server.
4. Klik AKTIFKAN NOTIFIKASI dan izinkan notifikasi dari browser.
5. Gunakan tombol + CATAT SETORAN setiap kali mengumpulkan target harian.
6. Tandai setiap cicilan sebagai LUNAS setelah pembayaran benar-benar dilakukan.

CATATAN NOTIFIKASI
Website statis ini dapat mengingatkan saat website terbuka dan browser mengizinkan notifikasi.
Browser dapat menangguhkan tab, sehingga pengingat pada jam yang tepat tidak dijamin jika tab
berada di latar belakang. Notifikasi push yang tetap terkirim saat browser ditutup memerlukan
backend/server push (misalnya Web Push + VAPID atau layanan push pihak ketiga).
Untuk penggunaan di luar localhost, hosting harus menggunakan HTTPS agar Service Worker tersedia.

CATATAN DATA CICILAN
- Total nilai cicilan pada daftar: Rp10.682.909.
- Gaji: Rp2.000.000/bulan.
- Kebutuhan hidup: Rp300.000/bulan.
- Setoran tambahan: Rp35.000/hari.
- Nominal Rp125.000 kedua dari Indodana ditulis jatuh tempo "30 Feb". Karena tanggal itu tidak
  ada, aplikasi memasang tanggal sementara 28 Februari 2027 dan menandainya PERLU KONFIRMASI.
  Gunakan tombol "Ubah tanggal" pada baris tersebut setelah tanggal sebenarnya dipastikan.
- Data tersimpan secara lokal di browser menggunakan localStorage, tidak tersinkron antarperangkat.
- Proyeksi saldo mengasumsikan gaji dan setoran harian penuh tersedia tiap bulan, serta tidak ada
  pengeluaran lain selain Rp300.000 kebutuhan hidup. Proyeksi bukan saldo rekening aktual.
