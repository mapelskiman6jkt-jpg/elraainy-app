# EL-RAAINY — Tahap 11D: Audit Menyeluruh Frontend dan Penetapan Jalur GitHub → GAS → Firebase

Tanggal: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Status: audit statis branch kerja; belum ada perubahan file aplikasi atau deployment.

## Ruang lingkup

Memeriksa 26 file HTML pada root branch `work/elraainy-firebase-migration-prep`:
- 10 halaman admin/fitur kecil
- `admin_sekolah.html`, `super_admin.html`, `index.html`, `exambro.html`
- portal BK, guru mapel, guru piket, kepala madrasah, orang tua, siswa, waka, wali kelas, dan data BAB.

## Hasil inventaris

- Seluruh 26 file HTML diperiksa melalui GitHub branch kerja.
- Tidak ditemukan penggunaan Firebase SDK, Firestore, atau `initializeApp` pada file HTML yang diperiksa.
- Tidak ditemukan penggunaan `fetch()` untuk komunikasi API pada file HTML yang diperiksa.
- Banyak halaman portal sudah memakai wrapper `elrRun()`; beberapa halaman admin kecil dan Exambro masih memiliki panggilan `google.script.run` langsung.
- `index.html` menyediakan wrapper `elrRun()` yang memakai `google.script.run` dan mengarahkan operasi yang sudah login ke `panggilAman(token, nama, args)`.
- `index.html` juga menyimpan delapan jalur fungsi publik/sesi yang dipanggil langsung melalui Apps Script runtime: login, ganti kredensial, daftar orang tua, fast init sekolah, tiket bantuan, pratinjau, Exambro, dan logout.
- Semua 26 file masih merupakan HTML Apps Script (template/partial) dan belum menjadi frontend statis mandiri yang dapat dijalankan di GitHub Pages.

## Kesimpulan arsitektur

Agar tetap murni memakai rencana pengguna **GitHub → GAS → Firebase**, tanpa Hostinger atau layanan proxy pihak ketiga, rancangan paling kompatibel dengan kode saat ini adalah:

1. **GitHub** menjadi repositori sumber (source of truth), audit, version control, dan tempat perubahan kode ditinjau.
2. **GAS Web App** menjadi aplikasi yang di-deploy dan menyajikan HTML Service sekaligus backend API. Dengan demikian `google.script.run` tetap tersedia pada halaman yang memang disajikan GAS.
3. **Firebase** menjadi lapisan database/layanan yang diakses oleh GAS dari sisi server menggunakan kredensial yang disimpan aman di Script Properties/konfigurasi server, bukan dari JavaScript browser.
4. Kode pada GitHub disinkronkan ke proyek GAS staging dan diuji. Setelah disetujui, baru perubahan dapat dipromosikan ke produksi.

Konsekuensi penting: GitHub bukan origin halaman statis yang langsung memanggil GAS lintas-origin. Jika halaman dipublikasikan sebagai GitHub Pages, runtime `google.script.run` hilang dan dibutuhkan transport lintas-origin yang belum terbukti. Untuk menghindari proxy/hosting tambahan, **jangan pindahkan origin frontend ke GitHub Pages pada fase ini**. Gunakan GitHub sebagai sumber kode dan GAS sebagai host aplikasi.

## Konsekuensi implementasi

- Tidak perlu menulis `doPost(e)` hanya untuk mengganti `google.script.run`; wrapper lama tetap menjadi transport browser→GAS.
- Integrasi Firebase dilakukan pada server GAS. Rahasia Firebase/Admin SDK tidak boleh masuk ke HTML/JS.
- Migrasi data harus bertahap: identifikasi sheet dan koleksi, tetapkan tenant key, lakukan dual-read/dual-write hanya jika diperlukan dan diaudit, verifikasi jumlah/hash, lalu cutover dengan rollback.
- GAS tetap harus mempertahankan otorisasi peran dan tenant. Firebase Security Rules harus default-deny untuk akses langsung klien; akses server harus melalui kredensial yang sesuai.
- Jangan memindahkan password plaintext lama ke Firebase sebagai password biasa. Rancang migrasi autentikasi terpisah yang mempertimbangkan akun lama dan reset kredensial.

## Gerbang sebelum coding

1. Dapatkan dan cocokkan versi kode aktif pada proyek GAS staging dengan branch kerja.
2. Pastikan status dan konfigurasi Firebase EL-RAAINY. Proyek Firebase SISKOR tidak boleh dipakai ulang.
3. Karena kuota pembuatan proyek Firebase pernah tertunda, jangan menganggap proyek EL-RAAINY sudah tersedia; verifikasi project ID/akses sebelum menulis konfigurasi.
4. Buat adaptor repository Firebase sisi GAS yang terpisah dari fungsi bisnis lama.
5. Pilot satu fungsi baca non-sensitif; uji tenant isolation dan regresi sebelum migrasi fitur lainnya.

## Batas perubahan

- Tidak mengubah file HTML, Code.gs, database, Firebase, atau deployment.
- Tidak menambahkan Hostinger, Netlify, Cloud Run, atau proxy pihak ketiga.
- Tidak mengubah branch utama.
- Tahap 11 tetap berjalan sampai versi staging, project Firebase, dan pilot koneksi benar-benar diuji.
