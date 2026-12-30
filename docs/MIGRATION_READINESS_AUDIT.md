# EL-RAAINY — Audit Kesiapan Migrasi Backend
Tanggal pemeriksaan: 2026-12-30
Cabang: `work/elraainy-firebase-migration-prep`

## Status dan batas pemeriksaan
- Pemeriksaan ini bersifat read-only terhadap kode aplikasi yang sudah ada.
- Cabang `main` dan deployment produksi tidak diubah.
- Belum ada proyek Firebase EL-RAAINY yang dapat dihubungkan; permintaan kenaikan kuota Google sedang menunggu.
- Dokumen ini bukan pernyataan bahwa aplikasi sudah siap dipublikasikan atau bahwa migrasi telah dilakukan.

## Temuan frontend GitHub
Pemeriksaan tiga halaman utama pada repositori menunjukkan ketergantungan pada runtime Google Apps Script:
- `index.html`: ditemukan 2 pemanggilan `google.script.run` dan 51 token template GAS.
- `admin_sekolah.html`: ditemukan 1 pemanggilan `google.script.run` dan 23 token template GAS.
- `exambro.html`: ditemukan 2 pemanggilan `google.script.run` dan 1 token template GAS.
Karena itu, menyajikan file-file tersebut sebagai situs statis GitHub Pages saja belum cukup. Diperlukan lapisan API dan penggantian mekanisme template/session secara terencana.

## Temuan struktur data dari sumber GAS
Sumber yang tersedia menunjukkan pola berikut:
- Sheet dipetakan secara dinamis melalui `getSheetMap_()`, yang membaca semua sheet dari spreadsheet aktif.
- `getSheetToleran(namaTab)` dapat membuat sheet baru bila nama sheet tidak ditemukan. Karena itu, daftar sheet tidak boleh disimpulkan hanya dari satu pemindaian statis; inventaris harus menggabungkan pemanggilan fungsi dan header aktual dari spreadsheet sumber.
- Ada pola pemisahan sekolah menggunakan `ELR_SEKOLAH_AKTIF_`, `barisSekolahLain_()`, serta kolom identitas sekolah seperti `id_sekolah` pada beberapa tabel.
- Nama/konsep tabel yang teridentifikasi pada sumber meliputi `MASTER_SEKOLAH`, `MASTER_PENGGUNA` (dengan alias `PENGGUNA` / `USERS`), data siswa, `jadwal_piket`, `leger_rapor_jadi`, `jawaban_ujian_siswa`, `bank_soal_asesmen`, `permohonan_ttd_kamad`, `notifikasi_terpadu`, dan `KONFIG_API_KEYS`. Ini adalah temuan nama yang muncul pada cuplikan sumber, bukan daftar lengkap semua sheet.
- Beberapa konfigurasi menggunakan Script Properties, misalnya `TA_AKTIF` dan `SPREADSHEET_ID`. Sebelum multi-tenant dipindah, perlu dipastikan mana konfigurasi global dan mana yang seharusnya per sekolah.
- Kode backup saat ini membuat salinan spreadsheet ke Google Drive; Drive tetap perlu dipertahankan sebagai penyimpanan berkas/backup selama migrasi dirancang.

## Temuan autentikasi dan isolasi
Sumber menggunakan helper seperti `wajibIzin_()`, `wajibPemilik_()`, `pakaiSekolah_()`, `idSekolahAwal_()`, `bacaSesi_()`, `panggilAman()`, `HAK_AKSES_`, dan `barisSekolahLain_()`.
Semua aturan ini harus dipetakan per endpoint dan per role sebelum diganti dengan Firebase Auth/Firestore Rules atau Supabase Auth/RLS. Jangan menganggap pemeriksaan sisi UI sebagai batas keamanan.

## Temuan AI dan Drive Bridge
- Sumber `Bridge_AI_Drive.gs` memakai sheet `KONFIG_API_KEYS` dan membaca beberapa API key aktif, juga memiliki jalur Script Properties untuk key tunggal.
- Modul `ELR_AI_KeyManager.gs` yang disiapkan sebelumnya menyebut model `gemini-3.5-flash`, rotasi key, dan status key. Header modul menyatakan secara eksplisit bahwa modul itu belum otomatis menggantikan `panggilAi_()` lama.
- Karena itu, rotasi multi-key belum boleh dianggap terintegrasi ke seluruh proses AI sebelum seluruh pemanggil `panggilAi_()` ditelusuri dan diuji.
- Modul antrean AI juga belum boleh diaktifkan sebelum jalur otorisasi worker, idempotensi, retry, dan status job diperiksa menyeluruh.
- API key tidak boleh dikirim ke browser atau disimpan pada file frontend.

## Rancangan target yang disarankan
1. Frontend (GitHub) memanggil API aplikasi, bukan langsung mengakses database.
2. API/backend adapter menjadi satu-satunya lapisan akses data dan validasi hak akses.
3. Implementasi penyimpanan dibuat terpisah dari kontrak API agar adapter Firebase dapat diganti adapter PostgreSQL/Supabase tanpa mengubah seluruh UI.
4. Google Drive tetap menjadi penyimpanan berkas; database menyimpan metadata, pemilik, sekolah, tipe, dan referensi Drive.
5. Setiap record tenant memiliki `school_id` yang tervalidasi di sisi server. ID relasi dan ID bisnis dipertahankan saat migrasi.
6. Migrasi dilakukan dengan backup, pemetaan skema, dry-run, rekonsiliasi jumlah record, pemeriksaan relasi, dan uji role/isolasi sebelum cutover. Sumber lama tidak dihapus sampai verifikasi selesai.

## Pekerjaan berikutnya
- Inventarisasi lengkap semua nama sheet, header, primary/business key, dan kolom sekolah dari seluruh sumber GAS.
- Buat matriks endpoint publik `panggilAman()` terhadap role dan halaman pemanggil.
- Audit seluruh fungsi yang membaca/menulis Script Properties agar konfigurasi global tidak bocor lintas sekolah.
- Audit panggilan AI, Drive Bridge, trigger, dan proses background.
- Baru setelah kontrak API dan model data disetujui, buat implementasi backend adapter dan tes. Tidak membuat workflow deploy statis yang akan menghasilkan halaman rusak.

## Larangan perubahan pada tahap ini
Jangan menghapus sheet, mengubah ID, menghapus data produksi, mengubah aturan role, mengganti URL Drive, menonaktifkan GAS, menambah trigger produksi, atau mengubah branch `main` sebelum ada rencana migrasi dan uji regresi yang disetujui.
