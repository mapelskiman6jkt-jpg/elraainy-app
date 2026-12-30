# EL-RAAINY — Gap Backend untuk API Bridge

Tanggal pemeriksaan: 2026-12-31  
Cabang: `work/elraainy-firebase-migration-prep`  
Sumber pembanding: dokumen kode salinan EL-RAAINY yang tersedia di Library, diperbarui 30 Desember 2026.  
Status: analisis read-only; belum ada perubahan pada Code.gs atau deployment GAS.

## Temuan backend yang relevan

1. Router halaman GAS menggunakan `doGet(e)` untuk memilih template `Index`, `Admin_Sekolah`, atau `Super_Admin`, mengisi variabel template seperti `portalAwal`, `sch`, `tahunAjaran`, `appUrl`, dan data inisialisasi.
2. Fungsi `panggilAman(token, nama, args)` merupakan gerbang pemanggilan fungsi setelah login. Fungsi ini membaca sesi, memeriksa status sesi/pratinjau, mengecek `HAK_AKSES_`, membatasi ID sekolah lintas tenant, mengatur konteks sesi, dan menerapkan pembatasan data milik siswa/orang tua.
3. Frontend saat ini mengandalkan `google.script.run`; pola pemanggilan aman pada halaman utama meneruskan nama fungsi dan argumen ke `panggilAman(elrToken(), nama, args)`, kecuali beberapa fungsi sesi/login yang masuk daftar terbuka.
4. Pada bagian sumber yang diperiksa, entry point web yang tampak adalah `doGet(e)`. Dukungan `doPost(e)` untuk API JSON belum terbukti dari pemeriksaan ini. Ini harus diverifikasi pada keseluruhan Code.gs aktif sebelum menambahkan handler, agar tidak terjadi dua deklarasi `doPost` atau konflik router.
5. Mekanisme akses multi-key Gemini terdaftar sebagai fungsi Super Admin melalui `HAK_AKSES_`; kredensial Gemini tidak boleh dipindahkan ke frontend.

## Rancangan bridge yang aman

Bridge tidak boleh menyediakan pemanggilan fungsi bebas. Kontrak yang perlu diuji:

- Request memuat versi protokol, nama fungsi, array argumen, dan token sesi bila fungsi memerlukan sesi.
- Server memvalidasi bentuk/ukuran payload sebelum memprosesnya.
- Fungsi sesi/login yang memang dirancang tanpa token tetap dibatasi pada allowlist eksplisit.
- Semua fungsi selain allowlist publik harus didelegasikan melalui `panggilAman(token, nama, args)`; jangan membuat jalur yang melewati `HAK_AKSES_`.
- Respons memakai amplop JSON konsisten: `ok`, `data` atau `error`, dan kode error yang tidak membocorkan stack trace, token, atau data rahasia.
- Batasi ukuran request dan upload, waktu eksekusi, frekuensi panggilan, serta jumlah operasi bersamaan.
- Jangan menerima `idSekolah` sebagai bukti otorisasi. Tenant ditentukan dari sesi server; pemeriksaan lintas sekolah yang sudah ada harus tetap berlaku.
- Endpoint tidak boleh mengembalikan isi API key, hash kredensial, token sesi, atau data sekolah lain.

## Risiko transport yang belum terjawab

Google Apps Script Web App dan GitHub Pages berada pada origin berbeda. Sebelum memindahkan adapter frontend dari `google.script.run` ke transport web, perlu uji nyata dari browser:
- CORS/preflight dan header respons;
- redirect respons ContentService;
- pengiriman POST JSON tanpa mengekspos token;
- pembatasan payload dan upload;
- penanganan timeout, retry, dan pengiriman ganda;
- kompatibilitas browser Android.

Jangan menganggap penambahan `doPost` saja otomatis menyelesaikan CORS. Jika transport langsung tidak lolos uji, perlu memilih pola perantara yang benar-benar dapat dioperasikan dan diamankan, bukan menonaktifkan keamanan browser.

## Keputusan sementara

Belum aman menulis atau menerbitkan bridge produksi. Langkah berikutnya adalah menyelesaikan inventaris seluruh fungsi server yang dipanggil semua halaman, memeriksa deklarasi `doPost` pada sumber GAS lengkap yang benar-benar aktif, lalu membuat prototipe transport hanya pada salinan GAS. Perubahan frontend massal dan publikasi GitHub Pages ditahan sampai prototipe lulus uji.
