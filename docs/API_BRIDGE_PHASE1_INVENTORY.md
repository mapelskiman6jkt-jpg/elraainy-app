# EL-RAAINY — Inventaris Awal API Bridge Frontend

Tanggal pemeriksaan: 2026-12-31  
Cabang: `work/elraainy-firebase-migration-prep`  
Jenis pemeriksaan: read-only; tidak ada kode aplikasi, GAS, data, atau deployment produksi yang diubah.

## Tujuan

Mencatat batas teknis antara frontend HTML di repositori GitHub dan backend Google Apps Script (GAS), sebagai pekerjaan persiapan agar aplikasi dapat diakses publik sebelum proyek Firebase EL-RAAINY disetujui.

## Temuan terverifikasi

Pemeriksaan file pada cabang kerja menemukan:

| File | `google.script.run` langsung | Token template GAS `<?` |
|---|---:|---:|
| `index.html` | 2 | 51 |
| `admin_sekolah.html` | 1 | 23 |
| `super_admin.html` | 1 | 8 |
| `exambro.html` | 2 | 1 |

Catatan:
- Selain pemanggilan langsung, ketiga halaman utama memakai adapter `elrRun()` yang tetap meneruskan panggilan ke `google.script.run`.
- Adapter pada `index.html`, `admin_sekolah.html`, dan `super_admin.html` mengirim sebagian fungsi publik secara langsung, sedangkan fungsi lain melalui `panggilAman(token, nama, args)`.
- `index.html` memiliki cache sisi browser untuk sejumlah fungsi baca. Adapter ini juga mengosongkan cache saat mendeteksi operasi perubahan data.
- `exambro.html` masih memanggil `exambroAmbilSoalAman` dan `exambroKirimJawaban` secara langsung melalui `google.script.run`.
- Ada banyak halaman portal yang berupa fragmen HTML dan memanggil `elrRun()`; karena itu, mengubah hanya tiga halaman utama tidak cukup untuk menyelesaikan ketergantungan GAS.
- Struktur repo yang diperiksa belum menunjukkan workflow GitHub Actions atau konfigurasi build aplikasi. Jangan menganggap halaman GitHub sudah dapat menjalankan seluruh aplikasi.

## Konsekuensi

Memublikasikan file HTML sekarang sebagai situs statis tidak akan menghasilkan aplikasi yang berfungsi penuh. Browser biasa di luar HtmlService GAS tidak menyediakan objek `google.script.run`, dan token template seperti `<?= ... ?>` tidak diproses oleh GitHub Pages.

Karena itu, jangan mengganti semua panggilan dengan `fetch()` secara massal sebelum kontrak API, autentikasi, CORS, dan pengamanan sesi diverifikasi.

## Kontrak API yang harus dipertahankan

1. Login, sesi, logout, ganti kredensial, serta pratinjau tetap diproses oleh backend.
2. Semua pemanggilan fungsi setelah login harus membawa token sesi dan tetap melewati pemeriksaan peran pada `panggilAman`.
3. Pemeriksaan tenant/sekolah dan pembatasan data lintas sekolah harus tetap dilakukan di server; ID sekolah yang dikirim browser tidak boleh dianggap bukti otorisasi.
4. Fungsi Exambro harus tetap memisahkan pengambilan soal aman dari pengiriman jawaban; kunci jawaban tidak boleh dikirim ke browser.
5. Kunci Gemini, token rahasia, dan konfigurasi backend tidak boleh ditanam ke HTML, JavaScript publik, atau repositori.
6. Format respons sukses/error harus konsisten agar callback frontend yang ada tidak rusak.

## Tahapan teknis yang direkomendasikan

### Tahap A — inventaris kontrak
- Ekstrak seluruh nama fungsi server yang dipanggil semua halaman.
- Cocokkan dengan fungsi yang benar-benar ada di sumber GAS aktif.
- Catat parameter, bentuk respons, peran yang diizinkan, dan apakah operasi baca atau tulis.
- Tandai fungsi yang menerima ID sekolah, identitas siswa, berkas, atau data sensitif.

### Tahap B — uji transport API
- Buat endpoint bridge pada proyek GAS salinan, bukan produksi.
- Uji permintaan dari origin GitHub Pages pada browser Android dan desktop.
- Verifikasi preflight/CORS, redirect ContentService, ukuran payload, timeout, dan unggah berkas.
- Jangan mengaktifkan endpoint publik sebelum token, allowlist nama fungsi, validasi argumen, pembatasan laju, dan pemeriksaan tenant diuji.

### Tahap C — adapter frontend
- Buat satu adapter transport yang dapat mengganti implementasi GAS tanpa mengubah semua modul sekaligus.
- Pertahankan callback `withSuccessHandler`, `withFailureHandler`, dan `withUserObject` selama masa transisi.
- Pindahkan nilai template GAS menjadi konfigurasi awal yang aman dari server.
- Migrasikan Exambro melalui jalur khusus setelah uji keamanan.

### Tahap D — publikasi dan pengujian
- Siapkan hosting frontend pada cabang kerja terpisah.
- Jalankan tes login tiap peran, logout, sesi kedaluwarsa, isolasi sekolah, operasi baca/tulis, Drive, dan Exambro.
- Pastikan tidak ada data contoh/rahasia yang ikut terbit.
- Produksi hanya disentuh setelah ada persetujuan eksplisit.

## Batas pemeriksaan ini

Dokumen ini adalah inventaris awal berbasis kode frontend GitHub. Belum ada endpoint bridge yang dibuat, belum ada request lintas-origin yang diuji, dan belum ada perubahan GAS yang diterapkan. Kesesuaian seluruh pemanggilan frontend dengan versi GAS yang sedang aktif harus diperiksa pada tahap A sebelum implementasi.
