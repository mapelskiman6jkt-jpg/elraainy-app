# EL-RAAINY — API Bridge Phase 2: Frontend Surface Inventory

Tanggal audit: 2026-12-31  
Branch: `work/elraainy-firebase-migration-prep`  
Status: READ-ONLY INVENTORY; tidak mengubah file aplikasi.

## Ruang lingkup yang diperiksa

Direktori root branch kerja diperiksa dan ditemukan 26 halaman HTML:

- Entry/portal utama: `index.html`, `admin_sekolah.html`, `super_admin.html`, `exambro.html`
- Modul admin sekolah: `adm_alpa.html`, `adm_geofencing.html`, `adm_jadwal.html`, `adm_kurikulum.html`, `adm_pengguna.html`, `adm_periode.html`, `adm_profil.html`, `adm_raker.html`, `adm_siswa.html`, `adm_template.html`
- Portal: `portal_data_bab.html`, `portal_guru_BK.html`, `portal_guru_mapel.html`, `portal_guru_piket.html`, `portal_kepala_madrasah.html`, `portal_orang_tua.html`, `portal_siswa.html`, `portal_waka_humas.html`, `portal_waka_kesiswaan.html`, `portal_waka_kurikulum.html`, `portal_waka_sarpras.html`, `portal_wali_kelas.html`

## Temuan transport dan template

- Pemanggilan langsung `google.script.run` ditemukan pada empat file utama: `index.html` (2), `admin_sekolah.html` (1), `super_admin.html` (1), dan `exambro.html` (2). Jumlah yang ditemukan: 6 titik pemanggilan.
- Token template Apps Script `<?` ditemukan pada halaman utama dan beberapa portal. Ini berarti file HTML belum dapat dipindahkan begitu saja menjadi situs statis tanpa mengganti konteks templating dan penyediaan variabel.
- Portal fragment memanggil fungsi server melalui adapter `elrRun()`; fungsi-fungsi itu harus tetap kompatibel dengan pola callback success/failure yang sudah digunakan.
- `exambro.html` memanggil `exambroAmbilSoalAman` dan `exambroKirimJawaban` secara langsung. Jalur Exambro harus diperlakukan sebagai jalur khusus dan tidak boleh diganti dengan endpoint umum tanpa audit token dan pembatasan haknya.

## Contoh fungsi backend yang dipanggil dari frontend

- Login/portal dan data sekolah: `sekolahGetFastInitBundle`, `getPipelineMasterBundle`
- Admin Sekolah: `adminGetSemuaDataSiswaMultiTab`, `adminGetMasterKonfigurasiLengkap`, `adminSimpanProfilSekolah`, `adminSimpanPenggunaBaru`, `adminResetPasswordPengguna`, dan fungsi CRUD lain.
- Super Admin: `superAdminGetMasterBundle`, `superAdminTambahSekolah`, `superAdminSimpanKunciAi`, `superAdminTesAi`, `superAdminBuatBackupDatabase`.
- Guru/portal akademik: `guruSimpanPresensiKelas`, `wakaGetArsipPerangkatAjarByTingkat`, `walasGetAbsensi3JalurDanRekap`, `piketGetMasterKelasSiswaGuru`.
- Siswa/Orang Tua: `siswaGetDaftarUjian`, `siswaGetPaketUjian`, `siswaKirimJawabanUjianDanRemedial`, `ortuGetDaftarAnak`, `ortuSimpanResponPanggilanPerjanjian`.
- Modul lain: fungsi berawalan `bk`, `humas`, dan `sarpras`, serta `kirimTiketBantuan` dan `universalBacaDokumenPeran`.

Daftar contoh di atas bukan daftar lengkap fungsi server dan belum menyatakan bahwa semua fungsi telah cocok dengan definisi aktif di GAS.

## Gerbang keamanan yang wajib dipertahankan

Sumber Code.gs terbaru yang diperiksa memperlihatkan `panggilAman(token, nama, args)` sebagai router utama: membaca sesi, memeriksa sesi aktif/pratinjau/wajib-ganti-password, memvalidasi nama fungsi melalui `HAK_AKSES_`, memeriksa peran, membatasi ID sekolah lintas-tenant, serta membatasi data milik siswa/orang tua. API Bridge harus memanggil router ini untuk operasi terlindungi; jangan membuat dispatcher bebas yang menjalankan nama fungsi arbitrer.

Panel Multi API Key juga dibatasi untuk Super Admin melalui daftar hak akses khusus. API key Gemini tidak boleh dikirim ke browser atau disimpan di repository.

## Status doGet/doPost

- Sumber Code.gs terbaru yang dicari menampilkan `function doGet(e)` untuk menyajikan halaman menggunakan `HtmlService.createTemplateFromFile(...)` dan memasukkan variabel template.
- Pencarian pada sumber terbaru belum menemukan `function doPost(e)`. Ini belum dianggap bukti final bahwa tidak ada definisi di file proyek GAS aktif; sebelum implementasi wajib cocokkan dengan seluruh file .gs yang benar-benar terpasang.
- Jangan menambahkan `doPost` sampai pemeriksaan proyek GAS staging memastikan tidak ada deklarasi yang sama dan rancangan request/response sudah diuji.

## Pekerjaan yang masih wajib sebelum implementasi

1. Ekstrak seluruh pemanggilan `elrRun()` dan `google.script.run` dari 26 HTML, termasuk argumen, callback, upload, dan fungsi yang dibentuk secara dinamis.
2. Cocokkan setiap nama fungsi dengan definisi aktual di semua file .gs pada proyek GAS staging dan `HAK_AKSES_` / `HAK_EXAMBRO_`. Beri status: cocok, tidak ditemukan, akses belum terdaftar, atau perlu pemeriksaan dinamis.
3. Audit login/token, CORS, redirect Web App GAS, request POST, ukuran payload, unggahan file, batas frekuensi, timeout, retry/idempotency, serta format error.
4. Buat prototipe transport terisolasi di staging saja; pertahankan adapter frontend lama dan uji peran Super Admin, Admin Sekolah, Guru, Siswa, Orang Tua, serta Exambro.
5. Jangan pindahkan ke production, jangan menghapus/merombak router, dan jangan mengubah skema/data sampai pengujian regresi berhasil.

## Kesimpulan

Frontend saat ini masih terikat kuat pada runtime Apps Script. GitHub dapat menyimpan dan menyajikan file, tetapi publikasi HTML statis saja belum membuat semua portal berfungsi. Tahap berikutnya adalah pemetaan fungsi-per-fungsi ke backend GAS aktif dan verifikasi transport; belum aman melakukan penggantian massal `google.script.run` menjadi `fetch()`.
