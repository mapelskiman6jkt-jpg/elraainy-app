# EL-RAAINY — Tahap 11I: Verifikasi Statis Jalur Baca/Tulis Kritis

Tanggal: 2026-12-31  
Sumber: `Code(1).gs` staging, 8.007 baris (342 deklarasi fungsi).  
Branch: `work/elraainy-firebase-migration-prep`  
Status: pembacaan ulang badan fungsi dan pencocokan nomor baris; bukan runtime test.

## 1. Koreksi hitungan inventaris

Parser statis yang mengekstrak badan fungsi menemukan:
- 342 deklarasi fungsi dalam snapshot.
- 163 fungsi yang menyentuh pola akses sheet yang terdeteksi (helper sheet, pembacaan range, append, set, delete, atau clear).

Angka 163 menggantikan hitungan awal 148 di dokumen Tahap 11G. Hitungan ini bersifat mekanis dan dapat melewatkan akses tidak langsung/dinamis; ia bukan ukuran jumlah tabel atau seluruh jalur data.

## 2. Verifikasi jalur P0

### 2.1 Jawaban esai — `mapelGetJawabanEsaiUntukReview` (baris 3116–3180)

Badan fungsi membaca `jawaban_ujian_siswa` dengan `getDataRange().getValues()`, kemudian memfilter semester, kelas, dan kategori. Tidak ada perbandingan `idSekolah`, `ELR_SEKOLAH_AKTIF_`, atau `barisSekolahLain_` dalam loop pembacaan.

Dampak: pemanggil yang dapat menjalankan fungsi berpotensi menerima jawaban lintas sekolah. Filter kelas/kategori bukan kontrol tenant.

### 2.2 Simpan review esai — `mapelSimpanReviewNilaiEsai` (baris 3210–3260)

Fungsi menerima `idSekolah` dan `payload`, tetapi pencarian jawaban dilakukan dengan membandingkan `payload.idJawaban` ke kolom A saja. Sesudah itu fungsi mengubah kolom M dan Q pada baris jawaban. Jika bukan remedial, fungsi menambahkan baris ke `leger_rapor_jadi` dengan `idSekolah` dari argumen.

Dampak: identitas sekolah dari pemanggil tidak membuktikan bahwa baris jawaban yang ditemukan milik sekolah itu. Pemeriksaan tenant wajib dilakukan pada baris sumber sebelum update dan sebelum membuat nilai rapor.

### 2.3 Brankas BK — `bkGetDaftarBerkasPrivat` (baris 3484–3492)

Fungsi menjalankan `wajibIzin_()`, memeriksa PIN melalui `periksaPinBrankasBk_(pin)`, lalu membaca semua baris `berkas_konseling_bk` dan mengembalikan nama siswa, kelas, jenis konsultasi, isi laporan, serta tindak lanjut. Loop tidak memeriksa kolom sekolah, pemilik kasus, atau role dari sesi.

Dampak: PIN bersama bukan otorisasi per sekolah/per kasus. Isi konseling termasuk data sangat privat dan tidak boleh dikembalikan hanya karena PIN diketahui.

### 2.4 Laporan konseling lintas role — `getLaporanKonselingLintasRole` (baris 3493–3500)

Fungsi membaca semua baris `laporan_konseling_lintas_role` dan mengembalikan detail nama siswa, kelas, jenis konsultasi, tindak lanjut, dan narasi laporan. Tidak ada filter tenant di loop.

Dampak: potensi paparan data lintas sekolah dan lintas kebutuhan akses. Harus ada klasifikasi jenis laporan serta policy role + tenant + kasus.

### 2.5 Daftar keterlambatan — `piketGetDaftarKeterlambatan` (baris 3636–3654)

Fungsi membaca semua baris `catatan_keterlambatan_piket` dan mengembalikan ID, nama siswa, kelas, tanggal, menit, dan alasan. Tidak ada filter tenant di loop.

Dampak: data keterlambatan dari sekolah lain berpotensi terbaca.

### 2.6 Persetujuan dispensasi — `piketSetujuiDispensasiSiswa` (baris 3671–3686)

Fungsi mencari `idDisp` pada kolom A, lalu mengubah kolom H menjadi `DISETUJUI_PIKET` tanpa memeriksa kolom sekolah pada baris yang ditemukan. Fungsi juga menambahkan catatan kehadiran piket dengan `idSekolah` dari argumen.

Dampak: ID dispensasi lintas sekolah dapat dicoba; update harus mensyaratkan tenant baris sama dengan tenant sesi, status masih menunggu, dan role yang berwenang.

### 2.7 Arsip dokumen universal — fungsi 6071 dan 6109

- `universalSimpanDokumenPeran`: menyimpan argumen `idSekolah`, dan menggunakan fallback literal `SCH-10304050` jika argumen kosong. Tenant tidak diambil sebagai otoritas dari sesi.
- `universalBacaDokumenPeran`: membaca seluruh `ARSIP_DOKUMEN_LINTAS_PERAN`; loop hanya membatasi berdasarkan parameter `peran`, bukan kolom sekolah.

Dampak: tenant dapat salah ditulis dan arsip lintas sekolah dapat terbaca.

### 2.8 Pendaftaran orang tua — `daftarOrangTua_` (baris 1453–1466)

Fungsi mencari data siswa berdasarkan NISN/nama pada data siswa yang dibaca, tanpa validasi tenant eksplisit pada baris siswa yang cocok. Akun orang tua disimpan dengan nilai password formulir pada kolom akun.

Dampak: relasi anak-sekolah harus diverifikasi terhadap tenant yang terdaftar; penyimpanan password plaintext harus dihentikan melalui migrasi autentikasi terencana, bukan patch parsial.

## 3. Kontrol dasar yang harus menjadi gerbang API baru

- Tenant hanya berasal dari sesi/token terverifikasi di server. Argumen `idSekolah` dari browser tidak boleh menentukan batas akses.
- Setiap query harus membatasi tenant; setiap update/delete harus membaca objek lalu memastikan tenant, pemilik, status, dan role sebelum mutasi.
- Operasi sensitif (BK, brankas, jawaban ujian, nilai, arsip) perlu allowlist operation→handler dan policy spesifik; tidak ada pemanggilan global berdasarkan nama string.
- Akses ke isi BK harus least-privilege; audit log tidak boleh menyalin isi laporan atau rahasia.
- Untuk update status, cek state transition yang sah dan lakukan mutasi atomik/idempotent bila platform mendukungnya.
- Password lama tidak diubah massal sampai alur login, ganti password, reset, akun lama, dan sesi diuji pada akun dummy staging.

## 4. Batas dan tindakan

Audit ini hanya membaca source staging yang telah diberikan. Tidak ada spreadsheet, produksi, akun pengguna, atau Firebase yang diakses. Tidak ada perubahan kode aplikasi atau deployment. Daftar ini adalah blocker keamanan; jangan menganggap aplikasi aman untuk dibagikan kepada siswa/orang tua sampai perbaikan dan uji lintas-tenant selesai.

## 5. Langkah berikutnya

Tahap berikutnya adalah memperoleh metadata non-pribadi spreadsheet staging melalui skrip read-only pada `tools/ELR_READONLY_SCHEMA_AUDIT.gs`. Output diperlukan untuk menguji apakah kolom header tenant benar-benar ada dan konsisten, serta memetakan tab aktual tanpa menyalin isi data personal ke GitHub. Sampai output itu tersedia, rancangan Firestore final dan migrasi data tetap ditahan.
