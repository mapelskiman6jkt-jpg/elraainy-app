/**
 * EL-RAAINY Phase 11Z — positional tenant argument guard (additive candidate).
 *
 * This helper is NOT wired into panggilAman or any route.
 * It is deliberately strict and only recognizes methods whose first positional
 * argument and GAS signature were both checked in the staged source snapshot.
 * Do not deploy or integrate globally before staging tests and full registry review.
 */

function elrSecTenantArgRegistry_() {
  return {
    elrBacaDokumen: 0,
    adminGetSemuaDataSiswaMultiTab: 0,
    adminSimpanSiswaKeTab: 0,
    adminHapusSiswaDiTab: 0,
    adminImportMassalSiswaKeTab: 0,
    adminGetMasterKonfigurasiLengkap: 0,
    adminSimpanAturanRaker: 0,
    adminHapusAturanRaker: 0,
    adminSimpanMasterMapel: 0,
    adminSimpanFiturPeranLengkap: 0,
    adminSimpanTataTertib: 0,
    adminSimpanTemplateLengkap: 0,
    adminSimpanProfilSekolah: 0,
    adminSimpanGeofencing: 0,
    adminSimpanJadwalKbm: 0,
    adminHapusJadwalKbm: 0,
    adminSimpanJadwalPiket: 0,
    adminSimpanKalenderAkademik: 0,
    adminSimpanPeriodeAkademik: 0,
    adminAnalisisSinkronGuru: 0,
    adminTerapkanSinkronTugasGuru: 0,
    adminSimpanPenggunaBaru: 0,
    adminResetPasswordPengguna: 0,
    adminSimpanRedaksiAlpa: 0,
    adminSimpanMasterKktp: 0,
    adminNaikkanKelasSiswa: 0,
    adminLuluskanSiswaKelasXii: 0,
    adminTidakNaikkanKelasSiswa: 0,
    adminHapusTemplateDokumen: 0,
    piketGetMasterKelasSiswaGuru: 0,
    walasGetLegerLengkap: 0,
    walasGetLegerDuaSemester: 0,
    mapelGetInisialisasiLengkap: 0,
    getTemplatePelanggaranDanWaliKelas: 0,
    piketGetDispensasiDanAbsensiHariIni: 0,
    walasSimpanDanKirimPanggilan: 0,
    walasGetAbsensi3JalurDanRekap: 0,
    mapelSimpanAbsensiDanJurnalKelas: 0,
    mapelGetRekapJurnalDanAbsensi: 0,
    mapelSimpanPaketBankSoal: 0,
    mapelHapusPaketBankSoal: 0,
    mapelGetArsipBankSoal: 0,
    mapelToggleAktifBankSoal: 0,
    mapelToggleExambroBankSoal: 0,
    mapelSalinBankSoalTahunLalu: 0,
    mapelGetJawabanEsaiUntukReview: 0,
    mapelSimpanReviewNilaiEsai: 0,
    mapelGetDanKirimNotifikasi: 0,
    pesanPeranKirim: 0,
    pesanKotakAmbil: 0,
    ajukanSertifikatPrestasi: 0,
    getDaftarSertifikatPrestasi: 0,
    wakaVerifikasiSertifikatRaker: 0,
    bkSimpanBimbinganKlasikal: 0,
    bkSimpanBerkasKonselingPrivat: 0,
    bkGetDaftarBerkasPrivat: 0,
    getLaporanKonselingLintasRole: 0,
    kesiswaanGetMasterPelanggaranDanKelas: 0,
    pemberitahuanPoinAmbil: 0,
    kesiswaanGetKetentuanPoin: 0,
    kesiswaanSimpanPoinPelanggaranSiswa: 0,
    piketSimpanKehadiranHarianKelas: 0,
    piketGetDaftarKeterlambatan: 0,
    wakilKirimSuratDispensasi: 0,
    piketSetujuiDispensasiSiswa: 0,
    piketSimpanKeterlambatanKelas: 0,
    piketSimpanKehadiranGuruAndTugas: 0,
    piketGetDaftarKehadiranGuru: 0,
    percakapanGuruKirimDanBaca: 0,
    ajukanPermohonanTtdKamad: 0,
    kamadSetujuiPermohonanTtd: 0,
    kamadSetujuiArsipPerangkatLangsung: 0,
    mapelSimpanPerangkatKeArsipWaka: 0,
    wakaGetArsipPerangkatAjarByTingkat: 0,
    simpanDanArsipkanSuratPerjanjian: 0,
    mapelSimpanAturanDeskripsiSaja: 0,
    mapelGetAturanDeskripsi: 0,
    adminGetAturanReset: 0,
    adminSimpanAturanReset: 0,
    mapelGetPetaBab: 0,
    mapelGetNilaiProses: 0,
    mapelSimpanNilaiProses: 0,
    mapelHitungDanKirimRaporJadi: 0,
    siswaGetDaftarUjian: 0,
    siswaGetPaketUjian: 0,
    mapelGetDetailPaketSoal: 0,
    siswaKirimJawabanUjianDanRemedial: 0,
    getPipelineMasterBundle: 0,
    sarprasGetMasterBundle: 0,
    sarprasSimpanAset: 0,
    sarprasSimpanRuang: 0,
    sarprasLaporKerusakan: 0,
    sarprasAjukanPeminjaman: 0,
    sarprasAjukanPengadaan: 0,
    sarprasSimpanHibah: 0,
    sarprasUbahStatusAlur: 0,
    sarprasSuratPengadaan: 0,
    sarprasSimpanLogUmum: 0,
    humasGetMasterBundle: 0,
    sarprasImportMassalDokumen: 0,
    humasImportMassalDokumen: 0,
    humasSimpanPengumuman: 0,
    humasSimpanUndanganOrtu: 0,
    humasKonfirmasiHadirOrtu: 0,
    humasSimpanKegiatanEksternal: 0,
    humasSimpanMitraKerjaSama: 0,
    humasKirimAspirasi: 0,
    humasSimpanLogUmum: 0,
    siswaSimpanFotoProfilPermanen: 0,
    siswaCekFotoProfil: 0,
    walasKirimNilaiRaporKeSiswa: 0,
    walasGetPeriodeTerbit: 0,
    ortuGetDaftarAnak: 0,
    universalSimpanDokumenPeran: 0,
    universalBacaDokumenPeran: 0,
    adminEditMasterKktp: 0,
    adminHapusMasterKktp: 0,
    kamadSimpanSpesimenTtdStempel: 0,
    walasGetRaporTtd: 0,
    walasGetKontenRaporTtd: 0,
    kamadGetKontenHtmlDokumen: 0,
    kamadGetTtdFast: 0,
    kamadGetKurikulumFast: 0,
    kamadGetKesiswaanFast: 0,
    ortuSimpanResponPanggilanPerjanjian: 0,
    ortuGetJejakPanggilan: 0,
    ortuBacaResponPanggilanPerjanjian: 0,
    mapelGetDaftarRemedial: 0,
    mapelSimpanNilaiRemedial: 0,
    adminGetTiketBantuan: 0,
    adminSelesaikanTiketBantuan: 0,
    adminResetPinBrankasBk: 0,
    kesiswaanGetRiwayatPoin: 0,
    kesiswaanUbahPoin: 0,
    guruSimpanPresensiKelas: 0,
    adminGetPresensiGuru: 0,
    mapelAiSaranNilaiEsai: 0
  };
}

/**
 * Validates a registered method's positional tenant argument against the
 * authenticated server-side session, then validates nested tenant fields.
 * Unknown methods fail closed; callers must not use this as a generic
 * replacement for method authorization.
 */
function elrSecAssertRegisteredMethodTenant_(methodName, args, session) {
  var registry = elrSecTenantArgRegistry_();
  var name = String(methodName || '');
  if (!Object.prototype.hasOwnProperty.call(registry, name)) {
    throw new Error('TENANT_SCHEMA_UNKNOWN: skema tenant fungsi belum terdaftar.');
  }
  if (!session || typeof session !== 'object') {
    throw new Error('SESSION_REQUIRED: sesi terverifikasi wajib tersedia.');
  }
  var expected = elrSecRequireTenantId_(session.idSekolah, 'tenant sesi');
  var list = Array.isArray(args) ? args : [];
  var index = registry[name];
  if (list.length <= index) {
    throw new Error('TENANT_ARGUMENT_MISSING: argumen tenant wajib tersedia.');
  }
  var actual = elrSecRequireTenantId_(list[index], 'tenant argumen fungsi');
  if (actual !== expected) {
    throw new Error('TENANT_MISMATCH: tenant argumen fungsi tidak sesuai sesi.');
  }
  // Also reject any conflicting tenant-bearing property inside nested objects.
  elrSecAssertPayloadTenant_(list, expected);
  return { methodName: name, tenantId: expected, tenantArgumentIndex: index };
}

/**
 * Pure synthetic tests for the additive positional guard.
 * No Apps Script services, sheets, caches, properties, or Firebase are accessed.
 */
function elrSecRunPositionalTenantGuardTests_() {
  var passed = 0;
  var failures = [];
  function check(name, fn) {
    try { fn(); passed++; }
    catch (e) { failures.push(name + ': ' + String(e && e.message || e)); }
  }
  function reject(name, fn) {
    check(name, function() {
      var didThrow = false;
      try { fn(); } catch (e) { didThrow = true; }
      if (!didThrow) throw new Error('seharusnya menolak input');
    });
  }
  var sesiA = { idSekolah: 'SCH-A', role: 'Guru Piket' };
  check('complete HAK idSekolah registry has 137 methods', function() {
    if (Object.keys(elrSecTenantArgRegistry_()).length !== 137) throw new Error('registry count mismatch');
  });
  check('all registered tenant positions are argument zero', function() {
    var r = elrSecTenantArgRegistry_();
    Object.keys(r).forEach(function(k) { if (r[k] !== 0) throw new Error('tenant index mismatch: ' + k); });
  });
  check('registered first argument accepted', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', ['sch-a'], sesiA);
  });
  check('numeric NPSN alias matches canonical tenant', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', ['10304050'], { idSekolah: 'SCH-10304050', role: 'Guru Piket' });
  });
  check('registered Humas positional tenant accepted', function() {
    elrSecAssertRegisteredMethodTenant_('humasSimpanPengumuman', ['SCH-A', { judul: 'Uji' }], sesiA);
  });
  check('sensitive review read tenant precondition accepted', function() {
    elrSecAssertRegisteredMethodTenant_('mapelGetJawabanEsaiUntukReview', ['SCH-A', 'X-A', 'PH', 'Ganjil'], sesiA);
  });
  check('sensitive BK read tenant precondition accepted', function() {
    elrSecAssertRegisteredMethodTenant_('bkGetDaftarBerkasPrivat', ['SCH-A', 'pin-placeholder'], sesiA);
  });
  check('cross-role document read tenant precondition accepted', function() {
    elrSecAssertRegisteredMethodTenant_('universalBacaDokumenPeran', ['SCH-A', 'Guru'], sesiA);
  });
  check('nested numeric NPSN alias matches canonical tenant', function() {
    elrSecAssertRegisteredMethodTenant_('siswaKirimJawabanUjianDanRemedial', ['SCH-10304050', { data: { idSekolah: '10304050' } }], { idSekolah: 'SCH-10304050', role: 'Siswa' });
  });
  check('registered student payload same tenant accepted', function() {
    elrSecAssertRegisteredMethodTenant_('siswaKirimJawabanUjianDanRemedial', ['SCH-A', { data: { idSekolah: 'SCH-A' } }], { idSekolah: 'SCH-A', role: 'Siswa' });
  });
  reject('Super Admin cross-tenant is denied by default', function() {
    elrSecAssertRegisteredMethodTenant_('universalBacaDokumenPeran', ['SCH-B', 'Semua'], { idSekolah: 'SCH-A', role: 'Super Admin' });
  });
  reject('foreign positional tenant rejected', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', ['SCH-B'], sesiA);
  });
  reject('missing positional tenant rejected', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', [], sesiA);
  });
  reject('nested foreign tenant rejected', function() {
    elrSecAssertRegisteredMethodTenant_('humasSimpanPengumuman', ['SCH-A', { meta: { tenantId: 'SCH-B' } }], sesiA);
  });
  reject('unknown method rejected', function() {
    elrSecAssertRegisteredMethodTenant_('methodBelumTerdaftar', ['SCH-A'], sesiA);
  });
  reject('missing session tenant rejected', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', ['SCH-A'], { role: 'Guru Piket' });
  });
  return { suite: 'ELR_PHASE11Z_POSITIONAL_TENANT_GUARD', passed: passed, failed: failures.length, failures: failures };
}
