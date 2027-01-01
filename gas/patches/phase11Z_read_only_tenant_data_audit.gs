/**
 * EL-RAAINY Phase 11Z — READ-ONLY staging data audit.
 *
 * Run only in the GAS STAGING/COPY project after confirming its bound
 * spreadsheet is the staging spreadsheet. This function reads five sheets,
 * logs aggregate counts only, and does not write, repair, delete, or migrate.
 *
 * It intentionally does not print student names, counseling text, PINs,
 * URLs, row contents, credentials, or any other personal data.
 */

function elrRunPhase11ZReadOnlyTenantDataAudit_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('AUDIT_STOP: spreadsheet aktif tidak ditemukan.');
  var specs = [
    { sheet: 'jawaban_ujian_siswa', idHeader: 'id_jawaban', tenantHeader: 'id_sekolah' },
    { sheet: 'berkas_konseling_bk', idHeader: 'id_berkas', tenantHeader: 'id_sekolah' },
    { sheet: 'laporan_konseling_lintas_role', idHeader: 'id_laporan', tenantHeader: 'id_sekolah' },
    { sheet: 'catatan_keterlambatan_piket', idHeader: 'id_telat', tenantHeader: 'id_sekolah' },
    { sheet: 'ARSIP_DOKUMEN_LINTAS_PERAN', idHeader: 'id_doc', tenantHeader: 'id_sekolah' }
  ];
  var results = [];
  specs.forEach(function(spec) {
    var sh = ss.getSheetByName(spec.sheet);
    if (!sh) {
      results.push({ sheet: spec.sheet, status: 'SHEET_MISSING' });
      return;
    }
    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    if (lastRow < 1 || lastCol < 1) {
      results.push({ sheet: spec.sheet, status: 'EMPTY_NO_HEADER', dataRows: 0 });
      return;
    }
    var values = sh.getRange(1, 1, lastRow, lastCol).getValues();
    var headers = values[0].map(function(v) { return String(v == null ? '' : v).trim().toLowerCase(); });
    var idMatches = [], tenantMatches = [];
    headers.forEach(function(h, i) {
      if (h === spec.idHeader) idMatches.push(i);
      if (h === spec.tenantHeader) tenantMatches.push(i);
    });
    if (idMatches.length !== 1 || tenantMatches.length !== 1) {
      results.push({
        sheet: spec.sheet,
        status: 'HEADER_INVALID',
        dataRows: Math.max(0, values.length - 1),
        idHeaderMatches: idMatches.length,
        tenantHeaderMatches: tenantMatches.length
      });
      return;
    }
    var idCol = idMatches[0], tenantCol = tenantMatches[0];
    var counts = {
      sheet: spec.sheet,
      status: 'OK',
      dataRows: Math.max(0, values.length - 1),
      blankRecordId: 0,
      duplicateRecordIdWithinTenant: 0,
      blankTenantId: 0,
      malformedTenantId: 0,
      validTenantId: 0,
      canonicalTenantId: 0,
      numericTenantAlias: 0,
      duplicateTenantRecordKeys: 0
    };
    var seen = Object.create(null);
    var duplicateKeys = Object.create(null);
    for (var r = 1; r < values.length; r++) {
      var row = values[r] || [];
      var rawId = row[idCol];
      var id = rawId == null ? '' : String(rawId).trim();
      var rawTenant = row[tenantCol];
      var tenantText = rawTenant == null ? '' : String(rawTenant).trim();
      if (!id) counts.blankRecordId++;
      if (!tenantText) {
        counts.blankTenantId++;
        continue;
      }
      var tenant = (typeof rawTenant === 'string' || typeof rawTenant === 'number') ? String(rawTenant).trim().toUpperCase() : '';
      if (!/^(SCH-[A-Z0-9_-]{1,120}|[0-9]{6,10})$/.test(tenant) || /[\u0000-\u001F\u007F]/.test(tenantText)) {
        counts.malformedTenantId++;
        continue;
      }
      counts.validTenantId++;
      if (/^SCH-/.test(tenant)) counts.canonicalTenantId++;
      else counts.numericTenantAlias++;
      if (!id) continue;
      var key = tenant + '\u001f' + id;
      if (seen[key]) {
        if (!duplicateKeys[key]) {
          duplicateKeys[key] = true;
          counts.duplicateRecordIdWithinTenant++;
        }
      } else {
        seen[key] = true;
      }
    }
    counts.duplicateTenantRecordKeys = counts.duplicateRecordIdWithinTenant;
    results.push(counts);
  });
  var report = {
    audit: 'ELR_PHASE11Z_READ_ONLY_TENANT_DATA_AUDIT',
    generatedAt: new Date().toISOString(),
    spreadsheetName: ss.getName(),
    results: results,
    readOnly: true,
    personalDataIncluded: false
  };
  Logger.log('ELR_PHASE11Z_READ_ONLY_TENANT_DATA_AUDIT ' + JSON.stringify(report));
  return report;
}
