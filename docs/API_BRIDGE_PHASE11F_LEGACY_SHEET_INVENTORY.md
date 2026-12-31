# EL-RAAINY — Tahap 11F: Inventaris Sheet Legacy dan Batas Migrasi Data

Tanggal: 2026-12-31
Sumber: `Code(1).gs` salinan/staging (8,007 baris).
Branch: `work/elraainy-firebase-migration-prep`
Status: inventaris kode statis, bukan audit isi spreadsheet.

## 1. Pola akses spreadsheet

- `getSheetMap_()` membangun peta nama sheet dari `SpreadsheetApp.getActiveSpreadsheet()`.
- `getSheetToleran(namaTab)` akan membuat tab baru jika tab tidak ditemukan.
- `cariSheetBerisiData_(daftarNama,fallback)` memilih nama tab pertama yang memiliki data; bila tidak ada, ia memanggil `getSheetToleran(fallback)`, yang dapat membuat tab kosong.
- `bacaSheetCepat_` mengosongkan baris lintas sekolah hanya ketika pemanggil benar-benar menggunakan helper tersebut.
- Akses `getDataRange().getValues()`, `getRange().getValues()`, atau pembacaan mentah lain tidak otomatis mendapat filter tenant.

**Dampak:** nama tab dari kode tidak membuktikan tab ada di spreadsheet aktif, tidak membuktikan header/kolomnya konsisten, dan tidak membuktikan semua data sudah tenant-scoped. Jangan membuat koleksi Firestore satu-banding-satu berdasarkan nama sheet saja.

## 2. Tab yang dirujuk melalui `getSheetToleran()`

Kode merujuk sekurang-kurangnya 58 nama tab berikut (sebagian mungkin dibuat otomatis saat fungsi dipanggil):

```
AUDIT_LOG_SISTEM
JOURNEY_LOG_SISTEM
BACKUP_LOG_SISTEM
jawaban_ujian_siswa
Siswa_Mutasi_Masuk
Siswa_Mutasi_Keluar
Siswa_Lulus
Siswa_Tidak_Naik
jadwal_piket
KALENDER_AKADEMIK
MASTER_KURIKULUM_KKTP
PENGATURAN_FITUR_PERAN
tata_tertib_sekolah
raker_komponen_nilai
master_mapel
template_rapor
template_panggilan_alpa
template_panggilan_poin
template_dokumen
REDAKSI_PERINGATAN_ALPA
absensi_guru_piket
notifikasi_terpadu
jurnal_absensi_mapel
bank_soal_asesmen
leger_rapor_jadi
sertifikat_prestasi
laporan_konseling_lintas_role
berkas_konseling_bk
poin_kedisiplinan
log_absensi_gerbang
catatan_keterlambatan_piket
surat_dispensasi_kegiatan
kehadiran_guru_piket
percakapan_antar_guru
permohonan_ttd_kamad
arsip_surat_perjanjian
arsip_perangkat_ajar_pdf
ATURAN_DESKRIPSI_MAPEL
peta_bab_perangkat
nilai_proses_guru
sarpras_ruang_gedung
sarpras_inventaris_aset
sarpras_laporan_kerusakan
sarpras_peminjaman_ruang
sarpras_usulan_pengadaan
sarpras_hibah_sarana
sarpras_log_umum
humas_pengumuman
humas_undangan_ortu
humas_kegiatan_eksternal
humas_kerja_sama_mitra
humas_aspirasi_survei
humas_log_umum
rapor_terbit_siswa
ARSIP_DOKUMEN_LINTAS_PERAN
RESPON_PANGGILAN_PERJANJIAN_ORTU
tiket_bantuan
presensi_guru_geofencing
```

Selain itu, kode menggunakan beberapa kelompok alias yang dicari dengan `cariSheetBerisiData_`, termasuk:
- Sekolah/tenant: `MASTER_SEKOLAH`, `DATA_SEKOLAH`, `SEKOLAH`, `TENANT`.
- Pengguna: `MASTER_PENGGUNA`, `PENGGUNA`, `USERS`.
- Siswa: `Siswa`, `SISWA`, `DATA_SISWA`, `MASTER_SISWA`.
- Jadwal dan distribusi tugas: `distribusi_jp`, `guru_tugas`, `JADWAL_MINGGUAN_KELAS`, `JADWAL`.
- Arsip/permohonan tanda tangan dan notifikasi: beberapa alias arsip perangkat ajar, surat perjanjian, permohonan TTD, dan notifikasi terpadu.

## 3. Informasi yang belum dapat dipastikan dari kode saja

Belum diketahui:
- Daftar tab yang benar-benar ada pada spreadsheet staging/produksi.
- Header aktual dan urutan kolom pada setiap tab.
- Jumlah baris dan sekolah yang terwakili pada masing-masing tab.
- Tab yang menyimpan data global, data sekolah, atau campuran.
- Baris legacy yang kolom tenant-nya kosong/tidak valid.
- Referensi silang antarbaris (ID siswa, ID pengguna, ID dokumen, dan lainnya).
- Apakah ada formula, trigger, named range, atau integrasi yang bergantung pada nama/posisi kolom.

Karena data tersebut tidak tersedia dalam source code, tidak boleh mengarang skema koleksi atau memulai migrasi data.

## 4. Rencana pemetaan sebelum migrasi

Pada salinan staging, lakukan ekspor metadata/read-only untuk setiap tab:
1. Nama tab, jumlah baris/kolom, header, tipe data contoh yang sudah disamarkan, dan apakah ada formula.
2. Kandidat tenant key dan proporsi baris dengan tenant kosong/tidak valid.
3. Kolom ID utama dan referensi silang.
4. Klasifikasi data: global, tenant-scoped, atau campuran.
5. Fungsi baca/tulis yang memakai tab tersebut.
6. Risiko privasi dan peran yang berhak.

Pemetaan tidak boleh mengubah sheet, menambahkan tab, menulis ulang data, atau mengekspor password, token, PIN, nomor pribadi, atau data siswa mentah ke GitHub.

## 5. Rancangan migrasi bertahap

- Jangan memigrasikan semua 58 tab sekaligus.
- Mulai dari master sekolah dan master pengguna setelah model autentikasi ditetapkan, kemudian master siswa, lalu fitur non-sensitif.
- Untuk setiap koleksi, wajibkan `tenantId` yang tervalidasi server-side, document ID stabil, audit metadata, dan aturan Firestore default-deny.
- Pertahankan Google Drive untuk file/dokumen selama fase awal; simpan metadata dan referensi file saja bila diperlukan.
- Jalankan pilot tenant ganda dengan tes positif dan negatif sebelum menulis data produksi.
- Siapkan ekspor backup, rekonsiliasi jumlah/hash, dan rollback sebelum cutover.

## 6. Batas perubahan

Tidak ada perubahan pada GAS, spreadsheet, Firebase, HTML, atau deployment. Tidak ada data pribadi yang diekspor. Branch utama tidak disentuh.
