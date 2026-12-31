# EL-RAAINY — Tahap 11C: Transport Reality Check dan Arsitektur GitHub–GAS–Firebase

Tanggal: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Status: audit statis; belum ada perubahan aplikasi atau deployment.

## Keputusan arsitektur yang dikonfirmasi pengguna

Arsitektur target tetap:

**GitHub (frontend) → Google Apps Script/GAS (backend/API) → Firebase (database dan layanan yang direncanakan).**

- Hostinger tidak digunakan.
- Tidak membuat API proxy PHP/Node di Hostinger atau layanan hosting perantara lain.
- Tidak menggunakan Netlify berbayar.
- GAS tetap menjadi lapisan backend yang menjalankan autentikasi, otorisasi, aturan bisnis, dan integrasi yang memang dipertahankan.
- Firebase menjadi bagian penyimpanan/layanan target sesuai rancangan migrasi.
- Jangan menghapus atau mengganti data GAS/Sheets yang sedang dipakai sebelum migrasi Firebase dirancang, diuji, dan disetujui.
- Kuota/proyek Firebase baru sebelumnya masih menunggu persetujuan Google; jangan memakai atau mengubah proyek Firebase milik SISKOR.

## Pemeriksaan frontend

Sumber frontend yang diperiksa: `index.html` pada branch kerja.
Sumber GAS yang diperiksa: Library `Code(1).gs` (pengguna memastikan ini salinan/staging).

Pada `index.html`:
- Adapter `elrRun()` langsung memanggil `google.script.run`.
- Delapan fungsi publik dipanggil langsung melalui `google.script.run`: `userProsesLogin`, `userGantiKredensialMandiri`, `userDaftarOrangTuaMandiri`, `sekolahGetFastInitBundle`, `kirimTiketBantuan`, `userSesiPratinjau`, `userSesiExambro`, dan `userKeluarSesi`.
- Fungsi lain diarahkan ke `panggilAman(token, nama, args)`.
- Ada penggunaan langsung `google.script.run` di bagian lain yang perlu diinventarisasi.

**Dampak:** frontend GitHub statis tidak memiliki `google.script.run`. Untuk arsitektur GitHub–GAS, transport harus ditangani dengan endpoint GAS yang dapat dipanggil secara aman dari frontend, atau pola penyajian/komunikasi lain yang tetap berada dalam batas arsitektur yang disetujui. Jangan menambahkan server perantara baru tanpa persetujuan pengguna.

## Risiko transport yang harus dibuktikan

Jangan menganggap browser dapat memanggil GAS `doPost` lintas origin secara langsung. Redirect ContentService, CORS, dan preflight dapat menghalangi browser membaca respons. Perlu pengujian nyata melalui browser Android terhadap URL deployment GAS staging. Jangan menyatakan transport berhasil hanya dari pemeriksaan kode atau tes server-to-server.

Jika direct browser-to-GAS tidak dapat dipakai dengan aman, hentikan migrasi frontend statis dan evaluasi alternatif yang tetap sesuai target GitHub–GAS–Firebase; jangan diam-diam mengganti arsitektur dengan Hostinger, Netlify, atau proxy lain.

## Penghalang keamanan sebelum pilot

- `userDaftarOrangTuaMandiri` belum boleh diekspos sebelum pencarian siswa dibatasi tenant, input divalidasi, pendaftaran ganda/race dicegah, rate limit diterapkan, dan rancangan password diperbaiki.
- Jangan mengubah penyimpanan password saja: proses login, pendaftaran, perubahan password, akun bawaan, serta migrasi akun lama harus dirancang konsisten.
- `userProsesLogin` harus memvalidasi sekolah terdaftar/aktif sebelum membuat sesi, dengan jalur Super Admin eksplisit.
- Dispatcher API harus menggunakan allowlist operasi eksplisit; tidak boleh menerima nama fungsi arbitrer.
- Token sesi tidak boleh dikirim di URL atau ditulis ke log.
- Cache sesi perlu diuji untuk expiry, logout, token acak, dan request paralel.
- Tenant isolation harus diuji pada semua operasi baca/tulis sebelum pilot.

## Urutan pekerjaan berikutnya

1. Inventarisasi lengkap semua callsite `google.script.run` dan signature fungsi publik pada frontend serta GAS staging.
2. Rancang kontrak API GitHub → GAS (envelope request/response, allowlist, autentikasi, batas ukuran, rate limit, error handling).
3. Uji transport langsung GitHub frontend → GAS staging melalui browser Android, termasuk redirect/CORS/preflight.
4. Jika transport lulus, buat endpoint terbatas di salinan GAS staging tanpa mengganti `doGet(e)`.
5. Uji satu operasi baca non-sensitif, lalu login, tenant isolation, dan operasi mutasi secara bertahap.
6. Rancang integrasi GAS → Firebase dan migrasi data secara terpisah; tunggu akses proyek Firebase yang sah. Jangan menyentuh Firebase SISKOR.

## Batas perubahan

- Tidak ada kode Hostinger/proxy yang dibuat atau ditempelkan pada pekerjaan ini.
- Tidak mengubah `doGet(e)`, `panggilAman`, login, data sheet, atau file produksi.
- Tidak menyentuh branch utama.
- Belum ada endpoint atau deployment yang dinyatakan aktif.
- Belum ada tes browser GitHub–GAS.
