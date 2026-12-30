# EL-RAAINY — API Bridge Phase 4: Public and Session Bootstrap Calls

Tanggal: 2026-12-31  
Branch: `work/elraainy-firebase-migration-prep`  
Status: audit baca-saja; tidak ada perubahan aplikasi.

## 1. Adapter frontend yang sedang berjalan

Pada `index.html`, fungsi `elrRun()` membungkus pola `google.script.run` agar halaman menggunakan pola callback `withSuccessHandler`, `withFailureHandler`, dan `withUserObject`. Adapter menyimpan token sesi di `sessionStorage` sebagai `elr_token` dan memori halaman.

Untuk setiap nama fungsi, adapter membandingkan nama tersebut dengan daftar `terbuka`:
`userProsesLogin`, `userGantiKredensialMandiri`, `userDaftarOrangTuaMandiri`, `sekolahGetFastInitBundle`, `kirimTiketBantuan`, `userSesiPratinjau`, `userSesiExambro`, `userKeluarSesi`.

Jika nama fungsi ada di daftar `terbuka`, adapter memanggil fungsi GAS secara langsung. Jika tidak, adapter memanggil `panggilAman(elrToken(), nama, args)`. Ini adalah kontrak perilaku yang harus dipertahankan saat mengganti transport.

## 2. Definisi server yang telah diverifikasi

Pada sumber `Code(1).gs`:
- `userProsesLogin(idSekolah, username, password, roleKategori)` ditemukan sekitar baris 1347. Fungsi memanggil `verifikasiLogin_` dan memasang sesi setelah login berhasil.
- `userGantiKredensialMandiri(..., token)` ditemukan sekitar baris 1410. Fungsi membaca token sesi, menolak sesi tidak sah/pratinjau/Exambro, lalu memvalidasi kredensial baru.
- `userDaftarOrangTuaMandiri(idSekolah, form)` ditemukan sekitar baris 1447. Fungsi memproses pendaftaran orang tua dan memasang sesi setelah berhasil.
- `userSesiPratinjau(idSekolah, role, pilihan)` ditemukan sekitar baris 368. Sumber saat ini menetapkan `PRATINJAU_AKTIF_ = false`; fungsi mengembalikan error jika pratinjau dinonaktifkan.
- `userSesiExambro(idSekolah, nama, kelas)` ditemukan sekitar baris 389 dan membuat token sesi Exambro.
- `userKeluarSesi(token)` ditemukan sekitar baris 394 dan menghapus token sesi dari Script Cache.
- `sekolahGetFastInitBundle(idSekolah)` ditemukan sekitar baris 28. Fungsi membangun data awal sekolah dan menghilangkan bidang daftar siswa, status piket, dan daftar guru dari respons publik.
- `kirimTiketBantuan(idSekolah, form)` ditemukan sekitar baris 7628. Fungsi menerima laporan bantuan dan melakukan pemeriksaan field wajib serta pemeriksaan tiket menunggu yang serupa.

## 3. Kontrak Bridge yang tidak boleh disederhanakan

| Kelompok | Fungsi | Aturan Bridge |
|---|---|---|
| Login | `userProsesLogin` | Endpoint publik khusus; validasi parameter, pembatasan percobaan, jangan log password |
| Ganti kredensial | `userGantiKredensialMandiri` | Wajib token valid; pertahankan validasi sesi di fungsi server |
| Daftar orang tua | `userDaftarOrangTuaMandiri` | Endpoint publik khusus; validasi input dan rate limit anti-penyalahgunaan |
| Pratinjau | `userSesiPratinjau` | Saat ini ditolak oleh flag server; jangan mengaktifkan melalui Bridge |
| Exambro session | `userSesiExambro` | Endpoint khusus; validasi identitas sekolah, ujian, nama/kelas, dan batasan sesi |
| Logout | `userKeluarSesi` | Hapus token di server; jangan hanya menghapus sessionStorage |
| Data awal publik | `sekolahGetFastInitBundle` | Hanya respons publik yang sudah disaring; jangan arahkan ke fungsi master internal |
| Tiket bantuan | `kirimTiketBantuan` | Endpoint publik terbatas; validasi sekolah, ukuran isi, spam/rate, dan deduplikasi |

Semua fungsi lain tetap harus melalui `panggilAman(token, nama, args)`. Jangan membuat daftar terbuka yang menerima nama fungsi dari request.

## 4. Risiko dan pengujian wajib

- Token sesi tidak boleh dikirim lewat query string, URL, atau referrer. Request body/transport harus melindungi token dari log dan error page.
- Login, pendaftaran orang tua, tiket bantuan, dan pembuatan sesi Exambro adalah endpoint publik; perlu rate limiting, validasi payload, dan respons error yang tidak membocorkan data internal.
- `userSesiPratinjau` tidak boleh diaktifkan hanya karena UI memiliki tombol pratinjau.
- Data awal publik harus diuji untuk memastikan tidak memuat daftar siswa, guru, status piket, atau data sensitif lainnya.
- Uji CORS, redirect, preflight, cookies/session, ukuran payload, file upload, timeout, retry, dan respons ganda harus dilakukan di browser Android dan desktop sebelum mengganti adapter.
- Adapter baru harus mempertahankan callback dan bentuk respons lama supaya semua portal tidak perlu ditulis ulang serentak.

## 5. Status

Pemetaan adapter dan kelompok fungsi publik sudah lebih jelas. Belum ada kode API Bridge yang ditambahkan atau dipasang. Tahap berikutnya adalah inventarisasi semua pemanggilan frontend yang melewati adapter (termasuk argumen dan callback), lalu pencocokan nama dan peran terhadap definisi server dan `HAK_AKSES_`. Implementasi tetap menunggu audit lengkap dan pengujian di GAS staging.
