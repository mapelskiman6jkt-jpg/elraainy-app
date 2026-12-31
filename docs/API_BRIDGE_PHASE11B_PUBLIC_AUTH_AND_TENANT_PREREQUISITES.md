# EL-RAAINY — Tahap 11B: Pemeriksaan Prasyarat Keamanan Sebelum Endpoint

Tanggal: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Status: audit lanjutan; belum ada perubahan kode aplikasi atau deployment.

## Baseline yang diperiksa

File: Library `Code(1).gs`, dinyatakan pengguna sebagai salinan/staging.
Ukuran: 507,431 byte.
Pemeriksaan dilakukan pada salinan sumber; belum diverifikasi terhadap versi yang sedang aktif di editor/deployment GAS.

## Temuan terkonfirmasi

### 1. Pendaftaran orang tua tidak boleh langsung diekspos melalui API

Fungsi `userDaftarOrangTuaMandiri(idSekolah, form)` meneruskan formulir ke `daftarOrangTua_(idSekolah, form)`.

Di dalam `daftarOrangTua_`:
- pencarian siswa mencocokkan NISN atau nama, tetapi loop tidak membatasi baris siswa berdasarkan kolom sekolah;
- `idSekolah` dari pemanggil ditulis ke baris pengguna tanpa validasi terhadap sekolah anak;
- username tidak tampak diperiksa duplikat secara atomik sebelum `appendRow`;
- password ditulis ke kolom 7 dan 8 dalam bentuk teks biasa;
- input form belum tampak divalidasi lengkap (bentuk objek, panjang, karakter, dan rate limit).

**Keputusan:** jangan masukkan fungsi ini ke allowlist endpoint publik sampai proses pendaftaran diperbaiki. Validasi minimal harus mengikat identitas anak ke sekolah yang sama, menghindari enumerasi data siswa, mencegah pendaftaran ganda/race, membatasi percobaan, dan menyimpan password dengan mekanisme hash+salt yang kompatibel dengan proses login yang dirancang ulang. Perubahan skema password harus direncanakan bersama migrasi login; jangan mengubah satu sisi saja.

### 2. Login perlu validasi identitas tenant sebelum membuat sesi

`userProsesLogin(idSekolah, username, password, roleKategori)` menerima ID sekolah dari pemanggil lalu meneruskannya ke `verifikasiLogin_`. Verifikasi pengguna biasa membandingkan kolom sekolah pada baris pengguna, tetapi terdapat fallback akun bawaan dan jalur khusus sekolah asal.

**Keputusan:** endpoint login harus memvalidasi bahwa ID sekolah terdaftar dan aktif sebelum proses autentikasi, kecuali jalur Super Admin yang memang dirancang lintas sekolah. Sesi hanya boleh dibuat dari hasil autentikasi yang berhasil dan tenant-nya telah diverifikasi. Jangan percaya ID sekolah dari browser sebagai bukti otorisasi.

### 3. Token sesi saat ini

- Token dibuat dari dua UUID dan disimpan pada Script Cache.
- `bacaSesi_` mengambil sesi dari cache menggunakan token.
- `panggilAman` memeriksa sesi, status pratinjau, kewajiban ganti kredensial, allowlist peran, pembatasan Exambro, dan argumen ID sekolah yang berbentuk `SCH-`.
- Token harus dikirim di body request (bukan URL), tidak dicatat ke log, dan tidak dikembalikan dalam pesan error.
- Harus ada pengujian kedaluwarsa cache, logout, token acak, request replay, dan request serentak.

### 4. Dispatcher tertutup tetap wajib

`panggilAman` memakai daftar `HAK_AKSES_` sebelum memanggil `globalThis[nama]`. Endpoint tidak boleh menerima nama fungsi sembarang lalu memanggilnya langsung. Semua operasi login/session publik harus punya daftar eksplisit dan aturan khusus. Semua operasi setelah login harus melewati `panggilAman`.

## Pekerjaan yang belum boleh dianggap selesai

- Belum dibuat atau dipasang `doPost(e)`.
- Belum ada uji browser GitHub → GAS.
- Belum ada bukti CORS/redirect GAS dapat dibaca browser.
- Belum ada validasi versi source terhadap proyek GAS staging aktif.
- Belum ada perubahan skema password.
- Belum ada migrasi frontend dari `google.script.run`.

## Urutan kerja aman selanjutnya

1. Cocokkan source baseline dengan editor proyek GAS staging dan buat versi cadangan.
2. Rancang perubahan login/pendaftaran orang tua secara kompatibel, termasuk hash password dan tenant check.
3. Buat endpoint prototipe terbatas di proyek staging, tanpa mengganti `doGet(e)`.
4. Uji transport dari browser nyata. Jika direct cross-origin tidak dapat diandalkan, gunakan proxy/server perantara yang mendukung CORS dan penyimpanan rahasia sisi server; jangan menaruh secret di frontend.
5. Setelah transport dan autentikasi lulus, migrasikan satu operasi baca non-sensitif sebagai pilot.
6. Lanjutkan mutasi dan portal lain bertahap setelah uji tenant dan regresi lulus.

## Status tahap

Tahap 11 tetap berjalan. Audit prasyarat keamanan bertambah; endpoint belum diimplementasikan. Tidak ada perubahan kode aplikasi, GAS, data, branch utama, atau deployment produksi pada pekerjaan ini.
