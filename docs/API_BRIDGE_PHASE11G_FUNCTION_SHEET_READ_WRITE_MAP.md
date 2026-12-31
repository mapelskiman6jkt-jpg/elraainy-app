# EL-RAAINY — Tahap 11G: Pemetaan Fungsi Baca/Tulis ke Sheet

Tanggal: 2026-12-31  
Sumber: `Code(1).gs` salinan/staging, 8.008 baris.  
Branch: `work/elraainy-firebase-migration-prep`  
Status: audit statis awal; belum menyentuh spreadsheet, Firebase, atau deployment.

## 1. Hasil pemetaan

Pemindaian statis menemukan **163 fungsi** yang memiliki rujukan sheet yang dapat dikenali secara langsung melalui pola `getSheetToleran`, `getSheetValuesMemo_`, `getSheetByName`, atau alias `cariSheetBerisiData_`. Fungsi-fungsi ini terhubung ke domain berikut:

| Domain | Sheet utama yang terdeteksi | Contoh fungsi |
|---|---|---|
| Identitas sekolah & akun | MASTER_SEKOLAH / DATA_SEKOLAH / SEKOLAH / TENANT; MASTER_PENGGUNA / PENGGUNA / USERS | `superAdminGetMasterBundle`, `superAdminTambahSekolah`, `adminSimpanProfilSekolah`, `userProsesLogin`, `adminSimpanPenggunaBaru` |
| Siswa & orang tua | Siswa / SISWA / DATA_SISWA / MASTER_SISWA; sheet mutasi/lulus/tidak naik | `piketGetMasterKelasSiswaGuru`, `daftarOrangTua_`, `getSheetSiswaByKategori_`, `ortuGetDaftarAnak` |
| Jadwal, kurikulum & konfigurasi | jadwal_piket, JADWAL_MINGGUAN_KELAS / JADWAL, KALENDER_AKADEMIK, MASTER_KURIKULUM_KKTP, master_mapel, PENGATURAN_FITUR_PERAN | `adminGetMasterKonfigurasiLengkap`, `adminSimpanJadwalKbm`, `adminSimpanMasterKktp` |
| Absensi & piket | absensi_guru_piket, jurnal_absensi_mapel, catatan_keterlambatan_piket, log_absensi_gerbang, kehadiran_guru_piket, presensi_guru_geofencing | `mapelSimpanAbsensiDanJurnalKelas`, `piketGetDaftarKeterlambatan`, `piketSimpanKehadiranHarianKelas` |
| Ujian & nilai | bank_soal_asesmen, jawaban_ujian_siswa, leger_rapor_jadi, nilai_proses_guru, rapor_terbit_siswa | `mapelGetJawabanEsaiUntukReview`, `mapelSimpanReviewNilaiEsai`, `siswaKirimJawabanUjianDanRemedial`, `mapelHitungDanKirimRaporJadi` |
| BK & kesiswaan | berkas_konseling_bk, laporan_konseling_lintas_role, poin_kedisiplinan, sertifikat_prestasi | `bkGetDaftarBerkasPrivat`, `getLaporanKonselingLintasRole`, `kesiswaanSimpanPoinPelanggaranSiswa` |
| Dokumen, tanda tangan & notifikasi | ARSIP_DOKUMEN_LINTAS_PERAN, permohonan_ttd_kamad, arsip_perangkat_ajar_pdf, arsip_surat_perjanjian, notifikasi_terpadu | `universalBacaDokumenPeran`, `kamadSetujuiPermohonanTtd`, `ortuGetJejakPanggilan` |
| Sarpras & humas | sarpras_* dan humas_* | `sarprasGetMasterBundle`, `sarprasSimpanAset`, `humasGetMasterBundle`, `humasKirimAspirasi` |
| Audit & operasional | AUDIT_LOG_SISTEM, JOURNEY_LOG_SISTEM, BACKUP_LOG_SISTEM, tiket_bantuan | `catatAuditLog_`, `superAdminBuatBackupDatabase`, `sheetTiketBantuan_` |

Pemetaan ini mengelompokkan fungsi yang secara statis menyebut sheet. Ia **bukan** jaminan bahwa semua akses dinamis atau tidak langsung sudah ditemukan, dan tidak menggantikan penelusuran setiap cabang fungsi.

## 2. Temuan yang harus ditangani sebelum migrasi

1. **Helper baca tidak menjamin tenant isolation global.** `bacaSheetCepat_` memanggil `barisSekolahLain_`, tetapi hanya pada jalur yang memakai helper tersebut. Pembacaan mentah tetap perlu diperiksa per fungsi.
2. **Posisi tenant belum tervalidasi terhadap data nyata.** `barisSekolahLain_` membaca indeks array `[1]` (kolom B) dan hanya mengenali nilai berawalan `SCH-`. Ini belum membuktikan kolom B konsisten di semua tab; nilai kosong, format lama, atau ID cacat perlu dikarantina, bukan dianggap aman.
3. **Alias sheet dapat menyamarkan struktur berbeda.** Beberapa domain memilih salah satu dari beberapa nama tab. Migrasi perlu mencatat tab yang benar-benar aktif, header aktual, key unik, dan jumlah baris sebelum menyusun skema.
4. **Fungsi tulis perlu otorisasi objek dan tenant.** Mencocokkan ID baris/dokumen saja tidak cukup. Update/delete harus memastikan objek tersebut milik sekolah dari sesi terverifikasi, serta memeriksa pemilik/role bila data privat.
5. **Pola fungsi gabungan dapat mengakses banyak domain.** Contohnya bundle dashboard, backup, sinkronisasi, dan skenario data massal. Jalur ini perlu dipisah atau diberi kebijakan eksplisit saat migrasi.
6. **Tab dapat dibuat otomatis.** `getSheetToleran` dan fallback `cariSheetBerisiData_` dapat membuat tab kosong. Jangan menjalankan jalur tulis/migrasi pada spreadsheet produksi atau menganggap tab yang tercipta sebagai struktur tervalidasi.

## 3. Prioritas audit berikutnya

| Prioritas | Area | Pemeriksaan yang wajib |
|---|---|---|
| P0 | MASTER_SEKOLAH / MASTER_PENGGUNA / Siswa | Header nyata, primary key, school ID, status akun, jalur login, hubungan orang tua-anak |
| P0 | jawaban_ujian_siswa / bank_soal_asesmen / leger_rapor_jadi | Tenant + pemilik siswa, review/update nilai, akses jawaban, relasi ujian |
| P0 | berkas_konseling_bk / ARSIP_DOKUMEN_LINTAS_PERAN | Privasi, role, tenant, izin baca/tulis, metadata dokumen |
| P1 | absensi, keterlambatan, dispensasi, poin | Tenant pada setiap read/update, idempotensi, riwayat perubahan |
| P1 | arsip, tanda tangan, notifikasi, panggilan orang tua | Tenant, penerima, pemilik, akses lintas peran |
| P2 | sarpras, humas, konfigurasi, audit | Tentukan global vs tenant-specific dan aturan retensi |

## 4. Informasi yang belum dapat disimpulkan dari kode

Belum diketahui: sheet mana yang benar-benar ada di spreadsheet staging; header/urutan kolom aktual; jumlah baris; konsistensi ID sekolah; duplikasi key; formula, named ranges, trigger, dan referensi silang; serta apakah ada data historis tanpa tenant ID. Informasi tersebut harus diperiksa secara **read-only** pada spreadsheet staging. Jangan mengekspor password, token, PIN, data pribadi siswa/orang tua, atau isi konseling ke GitHub.

## 5. Keputusan arsitektur tetap

- GitHub work branch adalah sumber perubahan kode.
- GAS tetap menyajikan HTML Service dan menangani panggilan `google.script.run`.
- GAS mengakses Firebase dari sisi server; kredensial tidak boleh ditanam pada HTML/browser.
- Sheets/Drive tetap sumber data legacy selama migrasi bertahap dan rekonsiliasi belum lulus.
- Tidak menggunakan Hostinger, Netlify, proxy pihak ketiga, atau proyek Firebase SISKOR.
- Tidak membuat koleksi Firestore otomatis berdasarkan nama tab. Skema baru menunggu hasil metadata staging dan klasifikasi global/tenant/privat.

## 6. Status

**Tahap 11 masih berlangsung.** Ini baru peta statis awal. Belum ada kode aplikasi yang diubah, belum ada koneksi Firebase, belum ada perubahan spreadsheet, dan belum ada deployment. Tahap 11 baru dapat dinyatakan selesai setelah metadata staging tervalidasi, rancangan koleksi disetujui secara teknis, adapter server-side diuji pada lingkungan staging, dan rekonsiliasi data lulus.
