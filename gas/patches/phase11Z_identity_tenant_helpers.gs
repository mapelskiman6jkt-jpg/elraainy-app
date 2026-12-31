/**
 * EL-RAAINY Phase 11Z / Patch A
 * SAFE ADDITIVE HELPERS ONLY.
 *
 * These helpers are intentionally not wired into existing routes yet.
 * They must be integrated function-by-function after the staging test plan
 * and legacy identity mapping are approved. Do not deploy this file alone.
 */

function elrSecNormalizeTenantId_(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  var id = String(value).trim().toUpperCase();
  if (!id || id.length > 128 || /[\u0000-\u001F\u007F]/.test(id)) return '';
  return id;
}

function elrSecRequireTenantId_(value, label) {
  var id = elrSecNormalizeTenantId_(value);
  if (!id) throw new Error('TENANT_INVALID: ' + (label || 'tenant') + ' tidak valid.');
  return id;
}

/**
 * Checks a requested tenant against an already-authenticated session.
 * Super Admin cross-tenant access is explicit and must still be permission-gated
 * by the calling route; this helper does not grant permissions.
 */
function elrSecAssertSessionTenant_(session, requestedTenantId, options) {
  if (!session || typeof session !== 'object') {
    throw new Error('SESSION_REQUIRED: sesi terverifikasi wajib tersedia.');
  }
  var sessionTenant = elrSecRequireTenantId_(session.idSekolah, 'tenant sesi');
  var requestedTenant = elrSecRequireTenantId_(requestedTenantId, 'tenant permintaan');
  var isSuperAdmin = String(session.role || '') === 'Super Admin';
  if (isSuperAdmin && options && options.allowSuperAdminCrossTenant === true) {
    return { sessionTenantId: sessionTenant, requestedTenantId: requestedTenant, crossTenant: sessionTenant !== requestedTenant };
  }
  if (sessionTenant !== requestedTenant) {
    throw new Error('TENANT_MISMATCH: permintaan lintas sekolah ditolak.');
  }
  return { sessionTenantId: sessionTenant, requestedTenantId: requestedTenant, crossTenant: false };
}

/**
 * Recursively inspects known tenant-bearing fields in a payload.
 * It deliberately ignores ordinary strings (names, descriptions, notes).
 */
function elrSecAssertPayloadTenant_(payload, expectedTenantId) {
  var expected = elrSecRequireTenantId_(expectedTenantId, 'tenant sesi');
  var tenantKeys = {
    idSekolah: true,
    tenantId: true,
    schoolId: true,
    sekolahId: true,
    id_sekolah: true,
    tenant_id: true,
    school_id: true
  };
  var seen = [];
  function walk(value, path, depth) {
    if (depth > 20) throw new Error('PAYLOAD_TOO_DEEP: struktur payload tidak valid.');
    if (!value || typeof value !== 'object') return;
    if (seen.indexOf(value) !== -1) return;
    seen.push(value);
    if (Array.isArray(value)) {
      value.forEach(function(item, index) { walk(item, path + '[' + index + ']', depth + 1); });
      return;
    }
    Object.keys(value).forEach(function(key) {
      var child = value[key];
      if (tenantKeys[key]) {
        var actual = elrSecRequireTenantId_(child, 'tenant payload ' + path + '.' + key);
        if (actual !== expected) {
          throw new Error('TENANT_MISMATCH: tenant payload tidak sesuai sesi (' + path + '.' + key + ').');
        }
      }
      if (child && typeof child === 'object') walk(child, path + '.' + key, depth + 1);
    });
  }
  walk(payload, 'payload', 0);
  return true;
}

/**
 * Pure synthetic tests. No Spreadsheet, Drive, Cache, Properties, or Firebase
 * service is accessed. Safe to run only in a disposable staging script project.
 */
function elrSecRunPatchATests_() {
  var passed = 0;
  var failed = [];
  function assert(name, fn) {
    try { fn(); passed++; }
    catch (error) { failed.push(name + ': ' + String(error && error.message || error)); }
  }
  function mustThrow(name, fn) {
    assert(name, function() {
      var threw = false;
      try { fn(); } catch (e) { threw = true; }
      if (!threw) throw new Error('seharusnya menolak input');
    });
  }
  assert('normalisasi tenant', function() {
    if (elrSecNormalizeTenantId_(' sch-demo-01 ') !== 'SCH-DEMO-01') throw new Error('normalisasi gagal');
  });
  assert('tenant cocok', function() {
    elrSecAssertSessionTenant_({ idSekolah: 'SCH-A', role: 'Guru Mapel' }, 'sch-a');
  });
  mustThrow('tenant sesi berbeda', function() {
    elrSecAssertSessionTenant_({ idSekolah: 'SCH-A', role: 'Guru Mapel' }, 'SCH-B');
  });
  mustThrow('sesi kosong', function() {
    elrSecAssertSessionTenant_(null, 'SCH-A');
  });
  mustThrow('tenant kosong', function() {
    elrSecRequireTenantId_('', 'tenant');
  });
  assert('super admin lintas tenant hanya dengan opsi eksplisit', function() {
    var result = elrSecAssertSessionTenant_(
      { idSekolah: 'SCH-A', role: 'Super Admin' },
      'SCH-B',
      { allowSuperAdminCrossTenant: true }
    );
    if (!result.crossTenant) throw new Error('akses eksplisit tidak terdeteksi');
  });
  mustThrow('super admin tanpa opsi eksplisit ditolak', function() {
    elrSecAssertSessionTenant_({ idSekolah: 'SCH-A', role: 'Super Admin' }, 'SCH-B');
  });
  assert('payload tenant cocok di nested object', function() {
    elrSecAssertPayloadTenant_({ data: [{ idSekolah: 'SCH-A' }, { tenantId: 'sch-a' }] }, 'SCH-A');
  });
  mustThrow('payload tenant berbeda di nested object', function() {
    elrSecAssertPayloadTenant_({ data: [{ idSekolah: 'SCH-A' }, { tenantId: 'SCH-B' }] }, 'SCH-A');
  });
  mustThrow('payload tenant kosong ditolak', function() {
    elrSecAssertPayloadTenant_({ tenant_id: '' }, 'SCH-A');
  });
  return { suite: 'ELR_PHASE11Z_PATCH_A', passed: passed, failed: failed.length, failures: failed };
}
