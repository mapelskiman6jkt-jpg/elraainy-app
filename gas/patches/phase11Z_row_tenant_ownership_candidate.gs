/**
 * EL-RAAINY Phase 11Z — row-level tenant ownership helpers (isolated candidate).
 *
 * Additive, not wired into application functions. These helpers require an
 * exact tenant header and fail closed if the schema is absent/ambiguous.
 * They do not access Apps Script services.
 */

function elrSecTenantColumnIndex_(headerRow, expectedHeader) {
  if (!Array.isArray(headerRow)) throw new Error('TENANT_SCHEMA_INVALID: header tidak valid.');
  var target = String(expectedHeader || '').trim().toLowerCase();
  if (!target) throw new Error('TENANT_SCHEMA_INVALID: nama kolom tenant kosong.');
  var matches = [];
  for (var i = 0; i < headerRow.length; i++) {
    if (String(headerRow[i] || '').trim().toLowerCase() === target) matches.push(i);
  }
  if (matches.length !== 1) {
    throw new Error(matches.length ? 'TENANT_SCHEMA_AMBIGUOUS: kolom tenant ganda.' : 'TENANT_SCHEMA_MISSING: kolom tenant tidak ditemukan.');
  }
  return matches[0];
}

/**
 * Filters data rows by an exact tenant column. Returns original row index
 * (1-based sheet row) with each row so callers can safely update the same row.
 * Missing/blank/malformed tenant cells are excluded, never inherited.
 */
function elrSecFilterRowsByTenant_(data, expectedTenant, tenantHeader) {
  if (!Array.isArray(data) || !data.length) return [];
  var tenant = elrSecRequireTenantId_(expectedTenant, 'tenant sesi');
  var col = elrSecTenantColumnIndex_(data[0], tenantHeader || 'id_sekolah');
  var out = [];
  for (var i = 1; i < data.length; i++) {
    var raw = data[i] && data[i][col];
    if (raw === null || raw === undefined || String(raw).trim() === '') continue;
    var rowTenant;
    try { rowTenant = elrSecRequireTenantId_(raw, 'tenant baris'); }
    catch (e) { continue; }
    if (rowTenant === tenant) out.push({ row: data[i], sheetRow: i + 1, dataIndex: i });
  }
  return out;
}

/**
 * Resolves a unique record only when both its immutable record ID and tenant
 * match. Duplicate IDs within one tenant fail closed instead of selecting
 * an arbitrary row.
 */
function elrSecFindUniqueTenantRow_(data, idColumnHeader, recordId, expectedTenant, tenantHeader) {
  if (!Array.isArray(data) || !data.length) return null;
  var idCol = elrSecTenantColumnIndex_(data[0], idColumnHeader);
  var tenant = elrSecRequireTenantId_(expectedTenant, 'tenant sesi');
  var tenantCol = elrSecTenantColumnIndex_(data[0], tenantHeader || 'id_sekolah');
  var wanted = String(recordId || '').trim();
  if (!wanted) return null;
  var found = null;
  for (var i = 1; i < data.length; i++) {
    var row = data[i] || [];
    if (String(row[idCol] || '').trim() !== wanted) continue;
    var rowTenant;
    try { rowTenant = elrSecRequireTenantId_(row[tenantCol], 'tenant baris'); }
    catch (e) { continue; }
    if (rowTenant !== tenant) continue;
    if (found) throw new Error('TENANT_RECORD_AMBIGUOUS: ID data ganda dalam tenant.');
    found = { row: row, sheetRow: i + 1, dataIndex: i };
  }
  return found;
}

/** Synthetic tests only; no Sheets/Drive/Cache/Firebase access. */
function elrSecRunRowTenantOwnershipTests_() {
  var passed = 0, failures = [];
  function check(name, fn) {
    try { fn(); passed++; } catch (e) { failures.push(name + ': ' + String(e && e.message || e)); }
  }
  function reject(name, fn) {
    check(name, function() {
      var threw = false; try { fn(); } catch (e) { threw = true; }
      if (!threw) throw new Error('seharusnya menolak input');
    });
  }
  var rows = [
    ['id_jawaban', 'id_sekolah', 'nama_siswa'],
    ['J-1', 'SCH-A', 'Siswa A'],
    ['J-2', 'SCH-B', 'Siswa B'],
    ['J-3', '', 'Legacy tanpa tenant'],
    ['J-4', 'SCH-A', 'Siswa A2']
  ];
  check('only same-tenant rows returned', function() {
    var got = elrSecFilterRowsByTenant_(rows, 'SCH-A', 'id_sekolah');
    if (got.length !== 2 || got[0].sheetRow !== 2 || got[1].sheetRow !== 5) throw new Error('hasil filter tidak tepat');
  });
  check('foreign and legacy blank rows excluded', function() {
    var got = elrSecFilterRowsByTenant_(rows, 'SCH-B', 'id_sekolah');
    if (got.length !== 1 || got[0].row[0] !== 'J-2') throw new Error('baris asing/legacy lolos');
  });
  check('numeric NPSN alias resolves to canonical tenant', function() {
    var numericRows = [['id', 'id_sekolah'], ['N1', '10304050'], ['N2', '22222222']];
    var got = elrSecFilterRowsByTenant_(numericRows, 'SCH-10304050', 'id_sekolah');
    if (got.length !== 1 || got[0].row[0] !== 'N1') throw new Error('alias tenant row tidak cocok');
  });
  check('unique same-tenant record resolved', function() {
    var got = elrSecFindUniqueTenantRow_(rows, 'id_jawaban', 'J-1', 'SCH-A');
    if (!got || got.sheetRow !== 2) throw new Error('baris tidak ditemukan');
  });
  check('foreign record ID not resolved', function() {
    if (elrSecFindUniqueTenantRow_(rows, 'id_jawaban', 'J-2', 'SCH-A') !== null) throw new Error('ID sekolah lain lolos');
  });
  check('legacy blank tenant ID not resolved', function() {
    if (elrSecFindUniqueTenantRow_(rows, 'id_jawaban', 'J-3', 'SCH-A') !== null) throw new Error('baris legacy lolos');
  });
  reject('missing tenant column fails closed', function() {
    elrSecFilterRowsByTenant_([['id','nama'],['1','A']], 'SCH-A', 'id_sekolah');
  });
  reject('duplicate tenant columns fail closed', function() {
    elrSecFilterRowsByTenant_([['id_sekolah','ID_SEKOLAH'],['SCH-A','SCH-A']], 'SCH-A', 'id_sekolah');
  });
  reject('duplicate record ID in tenant fails closed', function() {
    elrSecFindUniqueTenantRow_([['id','id_sekolah'],['X','SCH-A'],['X','SCH-A']], 'id', 'X', 'SCH-A');
  });
  reject('missing expected tenant fails closed', function() {
    elrSecFilterRowsByTenant_(rows, '', 'id_sekolah');
  });
  return { suite: 'ELR_PHASE11Z_ROW_TENANT_OWNERSHIP', passed: passed, failed: failures.length, failures: failures };
}
