/**
 * Full replacement candidate for panggilAman in the GAS staging copy.
 * Derived from the supplied staging source snapshot; only the tenant registry
 * check is added. Role authorization, preview/exambro restrictions, session
 * refresh, student/parent locking, and response filtering are preserved.
 *
 * Dependencies:
 * - phase11Z_identity_tenant_helpers.gs
 * - phase11Z_positional_tenant_guard_candidate.gs
 *
 * Replace the existing panggilAman function body; do not append this alongside
 * the original definition. Do not install in production before staging tests.
 */

function panggilAman(token, nama, args) {
  var sesi = bacaSesi_(token);
  if (!sesi) throw new Error('SESI_BERAKHIR: silakan keluar lalu login kembali.');
  if (sesi.pratinjau && !PRATINJAU_AKTIF_) throw new Error('AKSES_DITOLAK: mode pratinjau sudah dinonaktifkan.');
  if (sesi.wajibGanti) throw new Error('AKSES_DITOLAK: ganti kata sandi awal terlebih dahulu.');
  nama = String(nama || '');
  var peran = Object.prototype.hasOwnProperty.call(HAK_AKSES_, nama) ? HAK_AKSES_[nama] : null;
  var boleh = !!peran && (peran[0] === '*' || peran.indexOf(sesi.role) !== -1);
  // Antarguru/pimpinan boleh membaca data bersama (nama fungsi berisi "Get"), kecuali data khusus.
  if (!boleh && peran && ['Siswa', 'Orang Tua', 'Admin Sekolah', 'Super Admin'].indexOf(sesi.role) === -1) {
    boleh = /Get[A-Z]/.test(nama) && !/^(admin|superAdmin)/.test(nama) && nama !== 'bkGetDaftarBerkasPrivat' && nama !== 'ortuGetJejakPanggilan' && !/^walasGet(Konten)?RaporTtd$/.test(nama);
  }
  if (sesi.exambro) boleh = HAK_EXAMBRO_.indexOf(nama) !== -1;
  if (!boleh) throw new Error('AKSES_DITOLAK: peran ' + sesi.role + ' tidak berhak menjalankan fungsi ini.');
  tulisSesi_(token, sesi);
  var daftarArg = Array.isArray(args) ? args : [];
  ELR_IZIN_ = true;
  ELR_SESI_AKTIF_ = sesi;
  if (ELR_SEKOLAH_AKTIF_ !== sesi.idSekolah) { ELR_SEKOLAH_AKTIF_ = sesi.idSekolah; _MEMO_SHEETS = {}; }
  if (sesi.role !== 'Super Admin' && daftarArgSekolahLain_(daftarArg, sesi)) throw new Error('AKSES_DITOLAK: data sekolah lain tidak boleh dibuka.');
  var anak = null;
  if ((sesi.role === 'Siswa' || sesi.role === 'Orang Tua') ) anak = namaDataSendiri_(sesi);
  kunciDataMilikSendiri_(sesi, nama, daftarArg, anak);

  // Enforce the explicit positional tenant schema for all 137 HAK methods
  // whose first GAS parameter is idSekolah. This is after session/role checks
  // and student/parent argument locking, before the target function executes.
  if (typeof elrSecTenantArgRegistry_ === 'function' &&
      typeof elrSecAssertRegisteredMethodTenant_ === 'function') {
    var _elrTenantRegistry = elrSecTenantArgRegistry_();
    if (Object.prototype.hasOwnProperty.call(_elrTenantRegistry, nama)) {
      elrSecAssertRegisteredMethodTenant_(nama, daftarArg, sesi);
    }
  }
  var _elrOverrides = (typeof elrSecGetMethodOverrides_ === 'function') ? elrSecGetMethodOverrides_() : {};
  var _elrTargetFn = Object.prototype.hasOwnProperty.call(_elrOverrides, nama) ? _elrOverrides[nama] : globalThis[nama];
  if (typeof _elrTargetFn !== 'function') throw new Error('FUNGSI_TIDAK_DITEMUKAN: ' + nama);
  var hasil = _elrTargetFn.apply(null, daftarArg);
  return anak ? saringDataSendiri_(sesi, nama, hasil, anak) : hasil;
}
