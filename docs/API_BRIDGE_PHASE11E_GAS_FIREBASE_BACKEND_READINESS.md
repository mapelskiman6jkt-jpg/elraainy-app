# EL-RAAINY — Tahap 11E: Audit Backend GAS untuk Integrasi Firebase

Tanggal: 2026-12-31
Sumber: `Code(1).gs` dari salinan/staging yang dikonfirmasi pengguna; 507,431 byte, 8,007 baris.
Branch dokumentasi: `work/elraainy-firebase-migration-prep`
Status: audit statis; tidak mengubah kode GAS atau data.

## 1. Status Firebase

Pada 2026-12-30 pengguna menyatakan akun Google hanya memiliki proyek Firebase SISKOR dan belum memiliki proyek EL-RAAINY. Pengajuan kuota untuk satu proyek tambahan sudah diajukan dan Google meminta menunggu sekitar dua hari. Karena itu:
- Jangan memakai, mengubah, atau menghapus proyek Firebase SISKOR.
- Belum ada project ID Firebase EL-RAAINY yang dapat dipakai.
- Jangan menambahkan konfigurasi Firebase palsu atau mengklaim koneksi berhasil.
- Persiapan GAS dapat berjalan, tetapi integrasi dan tes Firebase menunggu proyek khusus tersedia.

## 2. Temuan backend GAS

### A. Session
- Token dibuat dari dua UUID dan disimpan di Script Cache.
- `bacaSesi_` membaca JSON sesi dari CacheService.
- `panggilAman` menulis ulang sesi pada setiap pemanggilan, sehingga TTL bersifat sliding selama ada aktivitas.
- CacheService bersifat sementara; sesi dapat hilang saat cache eviction/expiry. Ini harus diperlakukan sebagai sesi yang dapat berakhir, bukan penyimpanan permanen.
- Logout menghapus token dari cache.

**Implikasi migrasi:** jangan langsung memindahkan token sesi ke Firestore atau menjadikan token sebagai Firebase Auth credential. Tetapkan strategi sesi server dan expiry secara terpisah; jangan menaruh token di URL atau log.

### B. Authorization dispatcher
- `panggilAman(token,nama,args)` memeriksa sesi dan `HAK_AKSES_`.
- Terdapat tiga entri wildcard `"*"` yang sudah ditemukan pada audit sebelumnya: `elrBacaDokumen`, `universalSimpanDokumenPeran`, `universalBacaDokumenPeran`.
- Untuk sejumlah peran pendidik, ada fallback izin baca berbasis pola nama `Get[A-Z]`. Pola nama bukan bukti bahwa fungsi aman dibaca lintas peran.
- Dispatcher akhirnya menjalankan `globalThis[nama]`. Walaupun nama harus tercantum dalam HAK, wildcard dan fallback membuat allowlist belum cukup ketat untuk API baru.
- Argumen lintas sekolah hanya ditolak bila berbentuk string yang cocok pola `SCH-...`; ini bukan pengganti pemeriksaan tenant di setiap query dan update baris.

**Keputusan:** API baru harus memakai peta operasi eksplisit yang menunjuk handler tertentu. Jangan menambahkan wildcard baru dan jangan meneruskan nama fungsi global arbitrer dari browser.

### C. Autentikasi dan kredensial
- `userProsesLogin` menerima ID sekolah dari browser, kemudian memanggil `verifikasiLogin_`.
- Verifikasi login membaca `MASTER_PENGGUNA/PENGGUNA/USERS` dan membandingkan password dari kolom 8 atau 7 sebagai teks biasa untuk akun reguler.
- `userGantiKredensialMandiri` masih menulis password baru ke sheet secara langsung.
- Akun bawaan yang sudah diganti disimpan sebagai SHA-256 + salt di Script Properties, tetapi mekanisme ini belum menyelesaikan penyimpanan password plaintext akun reguler.
- Terdapat kredensial fallback bawaan lama pada source; migrasi tidak boleh menganggap seluruh akun telah menggunakan hash.

**Keputusan:** jangan melakukan migrasi password plaintext menjadi dokumen Firestore atau menyamakan password aplikasi dengan Firebase API key. Buat rencana migrasi autentikasi terpisah: inventaris semua jalur login/ubah password/reset, migrasi bertahap dengan reset wajib atau verifikasi lama yang aman, dan penghapusan kredensial lama setelah validasi. SHA-256 sederhana bukan pengganti password hashing adaptif yang sesuai.

### D. Pendaftaran orang tua
- `daftarOrangTua_` mencari anak di seluruh sheet siswa tanpa filter tenant yang eksplisit pada loop yang diperiksa.
- Baris akun orang tua ditambahkan dengan ID sekolah dari argumen klien.
- Password ditulis ke dua kolom sebagai teks biasa.
- Fungsi publik ini tidak boleh menjadi operasi pendaftaran Firebase sampai verifikasi identitas anak, tenant, duplikasi akun, dan proteksi password dirancang ulang.

### E. Tenant context
- `ELR_SEKOLAH_AKTIF_` dan `ELR_SESI_AKTIF_` adalah variabel global pada eksekusi Apps Script.
- `barisSekolahLain_` memfilter baris yang kolom B-nya dimulai dengan `SCH-`; baris dengan ID kosong, salah format, atau legacy tidak otomatis ditolak.
- Fungsi yang membaca sheet mentah tetap perlu pemeriksaan tenant sendiri. Konteks global bukan kontrol keamanan database.
- Untuk Firebase, setiap dokumen sekolah harus memiliki tenant ID otoritatif yang diturunkan dari sesi/otorisasi server; query dan mutation wajib menyertakan tenant filter dan pemeriksaan pemilik.

## 3. Pola integrasi Firebase yang ditetapkan

Arsitektur tetap **GitHub → GAS → Firebase**:
- GitHub menyimpan sumber kode dan riwayat perubahan.
- GAS menyajikan HTML Service dan tetap menjadi pintu masuk browser melalui `google.script.run`.
- GAS mengakses Firestore melalui server-side REST/API dengan `UrlFetchApp`; kredensial/secret hanya di Script Properties dan tidak pernah di HTML.
- Firebase Auth dan Firestore adalah layanan target; Sheets/Drive tetap sumber legacy selama tahap transisi sampai ada rekonsiliasi dan persetujuan cutover.

Jangan memasang Firebase Web SDK di halaman sebagai cara melewati GAS. Jangan membuka akses Firestore langsung untuk klien hanya demi mempermudah koneksi.

## 4. Tahapan implementasi yang aman setelah project tersedia

1. Verifikasi project ID EL-RAAINY, billing/plan, API yang aktif, dan pemilik akses.
2. Tetapkan skema koleksi tenant-scoped dan aturan Firestore default-deny.
3. Buat adaptor GAS server-side yang fail-closed jika konfigurasi belum lengkap; awalnya hanya health-check/read non-sensitif.
4. Uji koneksi dari GAS staging ke Firestore tanpa mengubah data sekolah.
5. Pilot satu koleksi non-sensitif dengan tenant A/B dan uji negatif cross-tenant.
6. Buat backup, migrasi terukur, rekonsiliasi jumlah/hash, dan prosedur rollback sebelum memindahkan data aktif.
7. Rancang migrasi autentikasi secara terpisah; jangan cutover login sampai semua jalur lama terpetakan dan diuji.

## 5. Yang belum dilakukan

- Tidak membuat/menambahkan file adapter Firebase karena project ID dan konfigurasi EL-RAAINY belum tersedia.
- Tidak mengubah `Code(1).gs`, HTML, spreadsheet, Script Properties, Firebase, atau deployment.
- Tidak mengakses atau mengubah project SISKOR.
- Tidak mengubah branch utama.

## Gerbang pekerjaan berikut

Teruskan audit source GAS untuk pemetaan sheet/kolom tenant dan fungsi baca/tulis utama. Begitu proyek EL-RAAINY tersedia, implementasi adaptor server-side dapat dimulai di salinan GAS, bukan produksi.
