# EL-RAAINY — Tahap 11H: Bukti Jalur Kritis Tenant dan Privasi

Tanggal: 2026-12-31  
Sumber: `Code(1).gs` salinan/staging, 8.008 baris.  
Branch: `work/elraainy-firebase-migration-prep`  
Jenis: audit statis berbasis fungsi dan nomor baris; bukan pengujian runtime.

## 1. Temuan P0 yang dikonfirmasi pada kode

### A. Review jawaban esai — tenant belum dibatasi pada pembacaan dan pencarian ID

- `mapelGetJawabanEsaiUntukReview`, mulai baris 3116: membaca seluruh `jawaban_ujian_siswa` dengan `getDataRange().getValues()`. Parameter `idSekolah` tidak digunakan untuk memfilter baris sebelum data dikirim ke pemanggil.
- `mapelSimpanReviewNilaiEsai`, mulai baris 3210: mencari baris berdasarkan `payload.idJawaban` saja. Setelah ditemukan, fungsi menulis nilai override dan dapat menambahkan baris ke `leger_rapor_jadi` dengan `idSekolah` dari argumen pemanggil.

**Risiko:** ID jawaban lintas sekolah dapat dicoba; tenant dari sesi belum menjadi syarat pencocokan objek pada fungsi ini. Perlu cek tenant pada baris jawaban sebelum mengembalikan atau mengubahnya, dan pastikan identitas sekolah berasal dari sesi server, bukan argumen browser.

### B. Brankas BK — PIN tidak menggantikan tenant dan otorisasi peran

- `bkGetDaftarBerkasPrivat`, mulai baris 3485: setelah PIN lolos, fungsi membaca seluruh `berkas_konseling_bk` dan menyusun daftar tanpa filter kolom sekolah.
- `bkSimpanBerkasKonselingPrivat`, mulai baris 3470-an: menyimpan data privat ke sheet dengan `idSekolah` yang diterima sebagai argumen.

**Risiko:** PIN hanya membuktikan pengetahuan PIN bersama, bukan hak pengguna atas data sekolah atau siswa tertentu. Implementasi baru harus mensyaratkan role BK yang sah, tenant dari sesi, dan kebijakan akses kasus/objek.

### C. Laporan konseling lintas peran — pembacaan tidak tenant-scoped

- `getLaporanKonselingLintasRole`, mulai baris 3494: membaca seluruh `laporan_konseling_lintas_role` dan mengembalikan daftar tanpa memeriksa kolom sekolah.

**Risiko:** data konseling dari tenant lain berpotensi terbaca oleh pemanggil yang berhasil mencapai fungsi. Harus dipisahkan tegas antara laporan klasikal yang boleh dibagikan dan catatan privat yang hanya boleh diakses pihak berwenang.

### D. Arsip dokumen lintas peran — filter peran bukan filter sekolah

- `universalSimpanDokumenPeran`, mulai baris 6071: menerima `idSekolah` dari argumen, dan memakai fallback `SCH-10304050` jika kosong.
- `universalBacaDokumenPeran`, mulai baris 6110: menerima `idSekolah`, tetapi loop pembacaan tidak membandingkan kolom sekolah; penyaringan yang terlihat hanya berdasarkan peran.

**Risiko:** dokumen lintas sekolah berpotensi muncul ketika fungsi diizinkan. Tenant harus diambil dari sesi server, lalu dipakai pada query/validasi setiap dokumen.

### E. Pendaftaran orang tua — pencarian anak lintas sekolah dan sandi plaintext

- `daftarOrangTua_`, mulai baris 1453: mencari NISN atau nama anak di sheet siswa tanpa validasi tenant pada baris siswa.
- Fungsi menambahkan akun orang tua dengan nilai `form.password` ditulis ke dua kolom akun.

**Risiko:** pendaftaran harus memvalidasi kecocokan anak terhadap sekolah yang sah dan menyimpan kredensial menggunakan mekanisme hash adaptif yang dirancang bersama alur login, reset, dan migrasi akun lama. Jangan melakukan konversi hash parsial.

## 2. Temuan tambahan yang tetap perlu verifikasi

- `piketGetDaftarKeterlambatan`, mulai baris 3637: telah teridentifikasi dalam audit sebelumnya sebagai pembacaan yang perlu tenant filter; periksa ulang implementasi lengkap saat patch dirancang.
- `piketSetujuiDispensasiSiswa`, mulai baris 3672: pencarian/update berdasarkan ID dispensasi perlu memastikan tenant dan kepemilikan objek.
- `userProsesLogin` dan `userGantiKredensialMandiri`: audit sebelumnya menemukan penggunaan sandi akun reguler plaintext pada sheet. Desain migrasi wajib mencakup verifikasi password lama, perubahan password, reset, sesi aktif, dan pemulihan akun.

## 3. Pola perbaikan yang diwajibkan untuk API Firebase baru

1. Jangan menerima `idSekolah` sebagai sumber otoritas dari browser untuk operasi tenant. Ambil `tenantId` dari sesi/token terverifikasi di sisi server.
2. Setiap operasi baca, update, dan delete harus memeriksa tenant **dan** pemilik/role objek. Jangan hanya memfilter tampilan di frontend.
3. Gunakan operasi/handler allowlist eksplisit; jangan mengekspos pemanggil fungsi global generik.
4. Untuk data BK dan arsip privat, terapkan akses paling minimum dan audit log tanpa menyalin isi sensitif ke log.
5. Terapkan validasi skema, batas ukuran, dan sanitasi input; gunakan ID dokumen yang tidak dapat ditebak sebagai satu-satunya kontrol keamanan.
6. Migrasi password hanya setelah strategi kompatibilitas login lama, reset, dan pemutakhiran hash diuji pada akun dummy staging.

## 4. Batas bukti dan status tindakan

- Nomor baris menunjukkan lokasi deklarasi fungsi; temuan didasarkan pada pembacaan badan fungsi dalam snapshot sumber staging.
- Belum ada pengujian lintas-akun/lintas-sekolah runtime karena metadata spreadsheet dan akun dummy staging belum tersedia.
- Belum ada kode yang diedit, tidak ada data yang dibaca/diubah dari spreadsheet, tidak ada Firebase yang dihubungkan, dan tidak ada deployment.
- Jangan memperbaiki dengan sekadar menambahkan `if (idSekolah)` pada frontend atau mempercayai argumen `idSekolah`; validasi wajib di server terhadap sesi terverifikasi dan dokumen yang dituju.

**Keputusan:** semua area P0 di atas harus masuk daftar blokir sebelum migrasi data dan sebelum aplikasi dibuka untuk penggunaan publik.
