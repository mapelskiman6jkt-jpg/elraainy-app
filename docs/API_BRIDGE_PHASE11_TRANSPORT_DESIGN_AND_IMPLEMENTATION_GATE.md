# EL-RAAINY — Tahap 11: Desain Transport dan Gerbang Implementasi API Bridge

Tanggal: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Status: desain teknis dan pemeriksaan prasyarat selesai; implementasi endpoint belum dimulai.
Ruang lingkup: hanya dokumentasi pada branch kerja. Tidak ada perubahan Code.gs, HTML aplikasi, data, GAS staging/produksi, atau deployment.

## 1. Tujuan tahap 11

Menyediakan jalur komunikasi frontend GitHub dengan backend GAS yang mempertahankan autentikasi, otorisasi peran, sesi, isolasi sekolah, dan bentuk respons aplikasi lama. Bridge tidak boleh menjadi remote function executor yang menerima nama fungsi GAS sembarang dari browser.

## 2. Pemeriksaan aktual branch

Daftar root branch `work/elraainy-firebase-migration-prep` berisi halaman HTML dan folder docs. Tidak ditemukan file backend `Code.gs` atau `.gs` pada root repository. Artinya, perubahan backend GAS tidak boleh dibuat seolah-olah sudah menjadi bagian dari repo frontend. Kode GAS perlu dipasang pada proyek GAS salinan yang benar-benar digunakan untuk staging, kemudian dicatat/disejajarkan dengan dokumentasi dan salinan source yang sesuai.

## 3. Pemeriksaan source GAS yang tersedia

Sumber Library `Code(1).gs` (507,431 byte) diperiksa ulang untuk entry point dan jalur sesi.

Temuan terverifikasi:
- `doGet(e)` ditemukan sekitar baris 509 dan berfungsi sebagai router halaman/template.
- Pencarian literal `function doPost` tidak menemukan deklarasi dalam file sumber ini.
- Pencarian literal `ContentService` tidak menemukan pemakaian dalam file sumber ini.
- `panggilAman(token, nama, args)` ditemukan sekitar baris 427. Fungsi ini membaca sesi server, memeriksa pratinjau dan kewajiban ganti kredensial, memeriksa `HAK_AKSES_`, membatasi daftar metode Exambro, mengatur konteks tenant, menolak argumen ID sekolah lain untuk non-Super Admin, lalu meneruskan pemanggilan ke fungsi yang lolos.
- Token sesi dibuat menggunakan UUID dan disimpan di Script Cache melalui `tulisSesi_`; pembacaan sesi melalui `bacaSesi_`.
- Adapter frontend pada `index.html` dan halaman utama masih bergantung pada `google.script.run`; sebagian fungsi publik/session dipanggil langsung dan fungsi setelah login diarahkan ke `panggilAman`.
- Fungsi publik/session yang telah dipetakan pada audit sebelumnya: `userProsesLogin`, `userGantiKredensialMandiri`, `userDaftarOrangTuaMandiri`, `sekolahGetFastInitBundle`, `kirimTiketBantuan`, `userSesiPratinjau`, `userSesiExambro`, dan `userKeluarSesi`. Setiap fungsi harus dipertahankan dalam allowlist terpisah dengan aturan masing-masing.

Batas bukti: temuan berlaku untuk file Library tersebut, bukan bukti bahwa proyek GAS staging yang sedang aktif memiliki isi identik. Pemeriksaan langsung proyek staging masih wajib sebelum memasang handler.

## 4. Keputusan desain keamanan

### 4.1 Dispatcher tertutup
- Tidak menerima nama fungsi arbitrer.
- Memiliki allowlist eksplisit untuk operasi publik/session.
- Semua operasi setelah login harus memanggil gerbang `panggilAman(token, nama, args)`.
- Operasi Exambro tetap tunduk pada `HAK_EXAMBRO_`.
- Tidak boleh ada fallback seperti `globalThis[request.functionName]` yang melewati gerbang.

### 4.2 Sumber identitas tenant
- Untuk operasi terautentikasi, tenant berasal dari sesi server yang tervalidasi.
- `idSekolah` dari browser hanya parameter referensi yang harus dicocokkan, bukan bukti hak akses.
- Jangan memperluas izin dengan mengandalkan penyaringan UI atau hanya pemeriksaan argumen string.
- Fungsi publik yang belum memiliki sesi (bootstrap, login, pendaftaran, tiket bantuan, Exambro) harus memiliki validasi khusus dan keluaran minimal.

### 4.3 Kontrak request/response
Kontrak konseptual (belum dipasang):
- Request: versi protokol, nama operasi yang diizinkan, args array, dan token sesi pada body bila diperlukan.
- Validasi server: tipe, panjang, kedalaman, ukuran total payload, allowlist nama operasi, dan rate limit untuk jalur publik.
- Response: amplop JSON konsisten dengan penanda sukses/gagal, data, serta kode/pesan error aman.
- Jangan mengirim password, token, API key, hash, atau stack trace ke log.
- Token tidak boleh ditempatkan pada URL/query string/referrer.
- Operasi mutasi harus memiliki strategi pencegahan request ganda/idempotensi bila operasi berisiko.

## 5. Gerbang transport lintas-origin — blocker wajib

Frontend GitHub dan GAS Web App berbeda origin. Tidak boleh diasumsikan bahwa menambahkan `doPost(e)` otomatis membuat `fetch()` dari GitHub berhasil. Sebelum migrasi adapter, prototipe harus diuji dari browser Android dan desktop untuk:
1. POST lintas-origin dan CORS/preflight.
2. Redirect Web App/ContentService dan kemampuan browser membaca body respons.
3. Pengiriman token dalam body tanpa bocor ke URL atau log.
4. Payload besar, upload, encoding, dan batas eksekusi GAS.
5. Timeout, retry, request ganda, dan error response.
6. Validasi sesi kedaluwarsa, logout, dan pembatasan frekuensi.
7. Tidak ada perubahan perilaku callback atau struktur data portal.

Jika direct browser-to-GAS tidak lolos, pilih perantara/proxy yang nyata dan dapat diamankan. Jangan meminta pengguna menonaktifkan proteksi browser/CORS dan jangan memindahkan rahasia ke frontend.

## 6. Urutan implementasi setelah gerbang terpenuhi

1. Verifikasi bahwa source Code.gs pada proyek GAS staging sama dengan baseline yang diperiksa; catat versi dan deployment staging.
2. Buat endpoint prototipe hanya pada salinan GAS, tanpa mengganti `doGet(e)`.
3. Terapkan validasi payload dan dispatcher tertutup.
4. Uji operasi kesehatan non-sensitif terlebih dahulu, lalu login/session dan satu fungsi baca dengan akun uji.
5. Uji satu fungsi tulis pada data uji terisolasi; verifikasi tenant, audit log, dan pencegahan duplikasi.
6. Uji semua jalur publik secara terpisah dan batasi rate.
7. Setelah transport lulus, baru buat adapter frontend kompatibel callback dan migrasi secara bertahap.

## 7. Status pekerjaan dan batas perubahan

Selesai pada sesi ini:
- Branch kerja diverifikasi berada pada commit induk tahap 10.
- Root repository diperiksa; backend GAS tidak berada di repo frontend.
- Entry point, sesi, dispatcher aman, dan ketiadaan `doPost`/`ContentService` pada source Library diperiksa.
- Keputusan desain dan daftar tes transport didokumentasikan.

Belum dilakukan:
- Tidak ada handler `doPost` ditulis atau dipasang.
- Tidak ada perubahan `Code.gs` atau HTML.
- Tidak ada endpoint GAS yang dipublikasikan.
- Tidak ada pengujian CORS/transport nyata.
- Tidak ada deployment atau perubahan produksi.

## 8. Keputusan tahap

Tahap 11 masih **berjalan**, bukan selesai. Desain dan gerbang implementasi sudah ditetapkan, tetapi implementasi endpoint harus menunggu akses dan verifikasi terhadap proyek GAS staging yang tepat serta uji transport nyata. Mengklaim API Bridge telah dibuat atau siap dipakai pada titik ini tidak benar.
