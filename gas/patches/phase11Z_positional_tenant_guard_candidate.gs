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
    piketGetMasterKelasSiswaGuru: 0,
    walasGetAbsensi3JalurDanRekap: 0,
    piketSetujuiDispensasiSiswa: 0,
    humasSimpanPengumuman: 0,
    humasSimpanUndanganOrtu: 0,
    humasSimpanKegiatanEksternal: 0,
    humasSimpanMitraKerjaSama: 0,
    humasKirimAspirasi: 0,
    humasSimpanLogUmum: 0,
    siswaKirimJawabanUjianDanRemedial: 0,
    sarprasSimpanAset: 0,
    sarprasSimpanRuang: 0,
    sarprasLaporKerusakan: 0,
    sarprasAjukanPeminjaman: 0,
    sarprasAjukanPengadaan: 0,
    sarprasSimpanHibah: 0,
    sarprasUbahStatusAlur: 0,
    mapelGetJawabanEsaiUntukReview: 0,
    mapelSimpanReviewNilaiEsai: 0,
    bkGetDaftarBerkasPrivat: 0,
    getLaporanKonselingLintasRole: 0,
    piketGetDaftarKeterlambatan: 0,
    universalSimpanDokumenPeran: 0,
    universalBacaDokumenPeran: 0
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
  check('registered first argument accepted', function() {
    elrSecAssertRegisteredMethodTenant_('piketGetMasterKelasSiswaGuru', ['sch-a'], sesiA);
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
  check('registered student payload same tenant accepted', function() {
    elrSecAssertRegisteredMethodTenant_('siswaKirimJawabanUjianDanRemedial', ['SCH-A', { data: { idSekolah: 'SCH-A' } }], { idSekolah: 'SCH-A', role: 'Siswa' });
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
