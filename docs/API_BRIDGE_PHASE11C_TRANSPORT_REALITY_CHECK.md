# EL-RAAINY — Tahap 11C: Transport Reality Check dan Batas Pilot

Tanggal: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Status: audit statis; belum ada perubahan aplikasi atau deployment.

## Pemeriksaan baru

Sumber frontend yang diperiksa: `index.html` pada branch kerja.
Sumber GAS yang diperiksa: Library `Code(1).gs` (pengguna memastikan ini salinan/staging).

### 1. Frontend masih terikat pada runtime Google Apps Script

Pada `index.html`:
- Adapter `elrRun()` langsung membuat panggilan `google.script.run`.
- Delapan fungsi publik dipanggil langsung melalui `google.script.run`: `userProsesLogin`, `userGantiKredensialMandiri`, `userDaftarOrangTuaMandiri`, `sekolahGetFastInitBundle`, `kirimTiketBantuan`, `userSesiPratinjau`, `userSesiExambro`, dan `userKeluarSesi`.
- Semua fungsi lainnya diarahkan ke `panggilAman(token, nama, args)`.
- Ada penggunaan `google.script.run` langsung di fungsi lain di luar adapter yang juga harus diinventarisasi sebelum pemindahan frontend.

**Dampak:** file ini tidak dapat sekadar di-host sebagai halaman GitHub statis lalu diharapkan tetap bekerja. Objek `google.script.run` disediakan oleh HTML Service saat halaman disajikan dari Apps Script; ia tidak tersedia pada origin GitHub Pages/hosting statis biasa.

### 2. Pilihan transport

Jangan menganggap browser dapat memanggil GAS `doPost` lintas origin secara langsung. Apps Script ContentService dapat melakukan redirect dan tidak memberi kontrol header CORS seperti server biasa; JSON preflight juga dapat menghalangi request. Solusi harus dibuktikan melalui browser, bukan hanya tes server-to-server.

Arsitektur yang aman untuk diuji:
1. Frontend statis memanggil API Bridge di origin backend yang sama (misalnya PHP endpoint pada hosting yang benar-benar tersedia).
2. Bridge meneruskan request ke GAS melalui server-to-server, tanpa mengekspos secret di JavaScript frontend.
3. Bridge hanya meneruskan operasi allowlist; tidak ada generic function executor.
4. Token sesi tetap di body, tidak di URL atau log.
5. Endpoint publik dan endpoint sesi dipisahkan serta dibatasi rate/payload.

Alternatif yang lebih sederhana untuk pilot sementara: tetap sajikan halaman melalui GAS HTML Service, sehingga `google.script.run` tetap tersedia. Ini tidak memenuhi target GitHub frontend independen, tetapi dapat dipakai untuk menguji perbaikan backend tanpa migrasi transport.

### 3. Penghalang keamanan yang harus ditutup sebelum pilot

- `userDaftarOrangTuaMandiri` belum boleh dimasukkan ke endpoint publik: pencarian anak tidak membatasi tenant, input belum tervalidasi memadai, dan password disimpan plaintext.
- Jangan mengubah penyimpanan password saja: login saat ini membandingkan password plaintext pada sheet. Perubahan hash harus mencakup proses login, pendaftaran, perubahan password, akun bawaan, dan migrasi akun lama secara konsisten.
- `userProsesLogin` perlu validasi status/identitas sekolah sebelum sesi dibuat, dengan jalur Super Admin yang eksplisit.
- `panggilAman` masih memakai nama fungsi global setelah pengecekan `HAK_AKSES_`; dispatcher bridge harus memetakan nama operasi ke daftar eksplisit dan tidak boleh memanggil nama arbitrer.
- Cache sesi berbasis Script Cache perlu diuji terhadap expiry, logout, dan request paralel.

## Keputusan teknis

**Tidak membuat patch `doPost(e)` yang diklaim siap pakai pada titik ini.** Tanpa uji browser dan tanpa endpoint proxy yang tersedia, menulis handler GAS saja tidak menyelesaikan masalah komunikasi. Itu berisiko memberi kesan keliru bahwa frontend GitHub sudah dapat berkomunikasi dengan backend.

Tahap berikut yang benar:
A. Pastikan lokasi hosting backend yang benar-benar akan dipakai (Hostinger shared hosting atau pilihan lain) dan kemampuan PHP/HTTPS/CORS-nya.
B. Buat proof-of-concept API proxy minimal di branch kerja, tanpa secret, dengan health-check dan satu operasi baca non-sensitif.
C. Uji browser Android melalui URL staging.
D. Baru implementasikan endpoint GAS terbatas dan pilot satu operasi.

## Batas perubahan

- Tidak mengubah `doGet(e)`, `panggilAman`, login, data sheet, atau file produksi.
- Tidak menyentuh branch utama.
- Tidak ada endpoint atau deployment yang dinyatakan aktif.
- Belum ada tes browser GitHub–GAS.
