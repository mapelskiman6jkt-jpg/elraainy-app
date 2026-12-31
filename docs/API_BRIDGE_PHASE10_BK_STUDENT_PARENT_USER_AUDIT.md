# API Bridge Phase 10 — BK, Siswa, Orang Tua, dan Pengguna

Tanggal audit: 2026-12-31
Repository: `mapelskiman6jkt-jpg/elraainy-app`
Branch: `work/elraainy-firebase-migration-prep`
Metode: pemeriksaan statis atas snapshot sumber `kode elRaainy apps salinan.docx` yang tersedia di Library. Tidak ada perubahan kode aplikasi, data, GAS, atau deployment.

## Ringkasan

Audit tahap 10 menemukan beberapa risiko serius terkait batas sekolah (tenant), kerahasiaan data BK, dan pengelolaan akun. Temuan ini menunjukkan aplikasi belum layak dibuka lintas sekolah sebelum perbaikan dan pengujian server-side dilakukan.

## Temuan terverifikasi

### P10-01 — Brankas berkas konseling privat tidak memfilter tenant
Fungsi `bkGetDaftarBerkasPrivat(idSekolah, pin)` memeriksa PIN, lalu membaca seluruh `berkas_konseling_bk` dan mengembalikan semua baris yang memiliki ID. Pada loop yang diperiksa tidak ada pemeriksaan kolom `id_sekolah` terhadap tenant sesi.
Dampak: berkas konseling privat dari sekolah lain berpotensi ikut dikembalikan kepada pengguna yang lolos PIN.
Prioritas: KRITIS.

### P10-02 — Laporan konseling lintas peran tidak memfilter tenant
Fungsi `getLaporanKonselingLintasRole(idSekolah)` membaca seluruh `laporan_konseling_lintas_role` dan menyusun daftar tanpa pemeriksaan tenant per baris pada loop yang diperiksa.
Dampak: laporan konseling dapat tercampur lintas sekolah.
Prioritas: KRITIS.

### P10-03 — Pendaftaran orang tua mencari anak lintas sekolah
Fungsi `daftarOrangTua_(idSekolah, form)` mencari siswa berdasarkan NISN atau nama pada seluruh sheet siswa. Pemeriksaan yang terlihat tidak membandingkan kolom ID sekolah siswa dengan `idSekolah` pendaftar. Akun orang tua kemudian dibuat dengan ID sekolah dari argumen pemanggil.
Dampak: ada risiko orang tua dapat mengaitkan akun ke data siswa dari sekolah lain, terutama jika identitas yang dicari cocok.
Prioritas: KRITIS.

### P10-04 — Password orang tua disimpan sebagai teks biasa
Fungsi `daftarOrangTua_` menulis `form.password` ke kolom `pass_awal` dan `pass_aktif` pada `MASTER_PENGGUNA`.
Dampak: kebocoran spreadsheet atau akses admin yang tidak semestinya dapat membuka password pengguna.
Prioritas: KRITIS. Perlu desain autentikasi dengan hash kuat dan mekanisme migrasi/reset; jangan sekadar menyamarkan kolom.

### P10-05 — Riwayat panggilan dan surat perjanjian tidak tampak dibatasi tenant
Fungsi `ortuGetJejakPanggilan(idSekolah, namaSiswa)` membaca `notifikasi_terpadu` berdasarkan prefiks ID dan nama siswa; membaca arsip surat berdasarkan nama siswa. Fungsi `ortuBacaResponPanggilanPerjanjian` juga memfilter nama, bukan ID sekolah pada baris.
Dampak: nama yang sama antar sekolah dapat menyebabkan riwayat atau dokumen sekolah lain ikut terbaca.
Prioritas: TINGGI.

### P10-06 — Bundle konfigurasi admin berpotensi memuat akun sekolah lain dan password
Pada pembentukan daftar pengguna untuk bundle konfigurasi admin, loop membaca `MASTER_PENGGUNA`, melewati hanya baris tanpa nama dan peran Siswa, lalu memasukkan nama, username, role, tugas, serta `defaultPassword` yang diambil dari kolom password/default role. Pada loop yang diperiksa tidak terlihat filter tenant per baris.
Dampak: bundle yang dikembalikan ke Admin Sekolah berpotensi berisi akun lintas sekolah dan informasi password.
Prioritas: KRITIS.
Catatan: fungsi induk menggunakan `pakaiSekolah_(idSekolah)`, tetapi itu sendiri tidak membuktikan bahwa loop mentah `getDataRange().getValues()` telah difilter per baris.

### P10-07 — Reset password pengguna mencocokkan username tanpa tenant
Fungsi `adminResetPasswordPengguna(idSekolah, username)` mencari username di seluruh `MASTER_PENGGUNA` dan pada loop yang diperiksa tidak membandingkan kolom sekolah dengan tenant sesi. Fungsi juga mengembalikan password default dalam pesan sukses.
Dampak: username yang cocok pada sekolah lain berisiko ter-reset; password default terekspos ke pemanggil.
Prioritas: KRITIS.

### P10-08 — Penyimpanan pengguna baru dan keunikan username global
Fungsi `adminSimpanPenggunaBaru` memeriksa duplikasi username pada seluruh sheet, lalu menyimpan password yang sama pada dua kolom. Pemeriksaan global username mungkin memang disengaja sebagai aturan keunikan sistem, tetapi penyimpanan password teks biasa tetap berisiko. Perlu validasi bahwa ID sekolah pada argumen terikat pada sesi Admin Sekolah sebelum menulis.
Prioritas: TINGGI.

### P10-09 — Pembacaan roster siswa menggunakan helper khusus
Fungsi `adminGetSemuaDataSiswaMultiTab` memanggil `wajibIzin_()`, `pakaiSekolah_(idSekolah)`, dan helper `bacaDaftarDariSheetSiswa_` untuk lima tab. Pola ini lebih baik daripada pembacaan mentah, tetapi keamanan akhirnya bergantung pada implementasi helper pembaca dan konsistensi kolom tenant pada semua tab siswa.
Prioritas: VERIFIKASI LANJUT; belum dinyatakan rentan hanya dari pemanggil ini.

## Batas audit dan kehati-hatian

- Pemeriksaan ini adalah audit statis terhadap snapshot dokumen sumber, bukan uji runtime pada GAS staging.
- Tidak menyimpulkan bahwa semua jalur eksploitasi dapat dilakukan tanpa memeriksa router, token sesi, helper, dan skema setiap sheet.
- Argumen `idSekolah` dari frontend tidak boleh dianggap tepercaya; tenant harus diambil/diikat ke sesi terautentikasi di server.
- Penggunaan `pakaiSekolah_` atau cache key tenant tidak otomatis melindungi pembacaan mentah `getDataRange().getValues()`.
- Tidak ada kode yang diubah dalam tahap ini.

## Urutan perbaikan yang disarankan pada tahap 11

1. Tetapkan satu helper server-side untuk memperoleh tenant dari sesi terverifikasi; tolak tenant dari payload jika tidak cocok.
2. Tambahkan predicate tenant pada setiap pembacaan, pencarian, pembaruan, dan penghapusan data multi-tenant, termasuk berkas BK, laporan konseling, notifikasi, respon orang tua, surat perjanjian, akun, dan roster.
3. Hentikan pengiriman password atau defaultPassword pada bundle frontend; migrasikan penyimpanan password ke hash yang aman dan alur reset yang tidak mengungkap password.
4. Perkuat pendaftaran orang tua dengan verifikasi NISN/identitas anak yang terikat sekolah, bukan pencarian nama global.
5. Tambahkan pengujian negatif lintas dua sekolah: pengguna sekolah A tidak boleh membaca, mengubah, mereset, atau mengaitkan data sekolah B.
6. Lakukan uji regresi seluruh peran dan pastikan fitur yang sah tetap berjalan.

## Status proyek setelah tahap 10

- Tahap 1–9: selesai sebagai inventarisasi/audit statis.
- Tahap 10: selesai sebagai audit statis awal dengan temuan yang tercantum di atas.
- Tahap 11: belum dimulai; menunggu penyelesaian audit dan persetujuan implementasi. Perbaikan kode tidak dilakukan otomatis dalam tahap audit.
- Tidak ada perubahan pada branch utama, GAS produksi, spreadsheet produksi, atau deployment produksi.
