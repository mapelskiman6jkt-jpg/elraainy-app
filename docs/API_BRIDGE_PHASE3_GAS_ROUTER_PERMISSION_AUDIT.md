# EL-RAAINY — API Bridge Phase 3: GAS Router and Permission Audit

Tanggal pemeriksaan: 2026-12-31  
Sumber yang diperiksa: Library `Code(1).gs`, 507,431 byte, versi unggahan 30 Desember 2026; frontend pada branch `work/elraainy-firebase-migration-prep`.  
Jenis pekerjaan: audit baca-saja; tidak ada perubahan pada Code.gs atau HTML aplikasi.

## 1. Kesimpulan router

- `doGet(e)` ada pada sumber Code(1).gs, mulai sekitar baris 509. Router ini membaca parameter `page`, `portal`, `sch`, `exambro`, dan `ujian`, lalu menyajikan template `Index`, `Super_Admin`, atau `Admin_Sekolah`.
- `doPost(e)` tidak ditemukan dalam sumber Code(1).gs setelah pencarian literal pada file. Kesimpulan ini hanya berlaku untuk file sumber yang diperiksa; proyek GAS staging harus tetap diperiksa langsung sebelum penambahan fungsi.
- `include(filename)` tetap dipakai untuk memasukkan fragmen HTML Apps Script. Banyak halaman juga masih mengandung token template `<?`; karena itu GitHub Pages statis saja belum dapat menggantikan runtime GAS.
- Tidak boleh mengganti `doGet(e)` atau menambah `doPost(e)` tanpa pemeriksaan proyek staging dan pengujian transport lintas-origin.

## 2. Gerbang fungsi aman yang ada

Pada sekitar baris 427–447, `panggilAman(token, nama, args)`:
1. Membaca sesi server melalui `bacaSesi_(token)`; sesi yang tidak ada ditolak.
2. Menolak sesi pratinjau yang sudah dinonaktifkan dan sesi yang masih wajib mengganti kata sandi.
3. Mencari nama fungsi di `HAK_AKSES_` dan memeriksa peran sesi.
4. Menerapkan pengecualian terbatas bagi fungsi baca bersama antarguru/pimpinan, tetapi mengecualikan data privat tertentu.
5. Jika sesi Exambro, mengganti keputusan akses dengan daftar `HAK_EXAMBRO_`.
6. Mengaktifkan konteks sesi/sekolah server, menolak argumen berisi ID sekolah lain bagi non-Super Admin, membatasi data siswa/orang tua ke data miliknya, lalu baru menjalankan fungsi yang lolos pemeriksaan.

**Implikasi desain:** API Bridge tidak boleh menjadi dispatcher `globalThis[nama]` yang menerima nama fungsi arbitrer dari browser. Jalur operasi yang memerlukan login harus meneruskan token, nama fungsi, dan argumen ke `panggilAman` tanpa melewati validasi di atas. Fungsi autentikasi/pembuatan sesi harus diaudit terpisah karena dipanggil sebelum token sesi tersedia.

## 3. Peran dan daftar izin

`HAK_AKSES_` memuat peran Super Admin, Admin Sekolah, Guru Mapel, Guru Piket, Guru BK, Wali Kelas, Kepala Madrasah, Waka HUMAS, Waka Kesiswaan, Waka Kurikulum, Waka Sarpras, Siswa, dan Orang Tua. Daftar ini mencakup fungsi administrasi sekolah, akademik, ujian, BK, kesiswaan, piket, sarpras, humas, dokumen, rapor, dan komunikasi.

`HAK_EXAMBRO_` secara eksplisit hanya memuat:
- `siswaGetDaftarUjian`
- `siswaGetPaketUjian`
- `siswaKirimJawabanUjianDanRemedial`
- `getPipelineMasterBundle`
- `siswaCekFotoProfil`

Jangan memperluas izin Exambro dengan menganggap semua fungsi berawalan `siswa` boleh dipanggil.

## 4. Perlu perhatian khusus: fungsi frontend yang tidak ada di HAK_AKSES_

Pencocokan awal terhadap nama fungsi yang terlihat dipanggil dari HTML menemukan setidaknya:
- `kirimTiketBantuan`: definisi fungsi ditemukan di Code(1).gs sekitar baris 7628, tetapi nama ini tidak terlihat sebagai entri dalam `HAK_AKSES_`.
- `sekolahGetFastInitBundle`: definisi ditemukan sekitar baris 28, tetapi nama ini tidak terlihat sebagai entri dalam `HAK_AKSES_`. Fungsi ini juga dipanggil dari `doGet(e)` untuk menyiapkan data publik awal dengan sejumlah bidang sensitif dikecualikan.

Keduanya tidak otomatis berarti celah keamanan: ada fungsi yang sengaja dipanggil dari jalur publik/khusus dan mengatur `ELR_IZIN_` sendiri. Namun, keduanya **tidak boleh** diekspos otomatis melalui endpoint generik. Keduanya memerlukan kontrak endpoint terpisah, validasi input, pembatasan data, dan uji penyalahgunaan. Khusus `kirimTiketBantuan`, audit perlu memastikan pembatasan spam/rate dan validasi `idSekolah` sebelum endpoint publik dibuka.

## 5. Login dan pembuatan sesi

Sumber menunjukkan alur pembuatan token melalui `buatSesi_(...)`, `userSesiExambro(...)`, dan penghapusan token melalui `userKeluarSesi(token)`. Nama fungsi login utama perlu dipetakan lengkap ke semua pemanggilan frontend sebelum endpoint login dibuat. Jangan menebak nama login atau mengubah format objek hasil login karena halaman menggunakan `token`, `bundelAwal`, dan kemungkinan pilihan siswa/pratinjau.

## 6. Rancangan awal kontrak Bridge (belum diimplementasikan)

- Endpoint publik minimal harus memiliki daftar operasi eksplisit, bukan akses bebas ke fungsi GAS.
- Operasi autentikasi dan pembuatan sesi hanya boleh menerima field yang dibutuhkan, dengan validasi server.
- Operasi setelah login harus memanggil `panggilAman(token, nama, args)`.
- Operasi Exambro harus mempertahankan pemeriksaan `HAK_EXAMBRO_` melalui router yang sama.
- Respons harus mempertahankan bentuk objek yang dipakai callback frontend: status, data, message, dan error yang sesuai. Perlu audit tiap pemanggilan untuk memastikan bentuk persisnya.
- Jangan menyimpan token di URL/query string, log publik, atau parameter yang dapat masuk ke riwayat/referrer. Transport harus menguji kebocoran token, CORS, redirect Web App GAS, ukuran payload, upload, timeout, retry, dan request ganda.
- Tidak boleh mengirim API key Gemini ke browser; pengelolaan kunci tetap server-side.

## 7. Status implementasi

Belum ada kode Bridge yang ditambahkan. Belum ada perubahan pada GAS salinan, HTML frontend, data, atau produksi. Tahap berikutnya adalah audit nama fungsi login dan seluruh panggilan adapter `elrRun()`, lalu pencocokan lengkap terhadap definisi fungsi dan daftar izin. Baru setelah itu prototipe transport dapat dibuat di proyek GAS staging.
