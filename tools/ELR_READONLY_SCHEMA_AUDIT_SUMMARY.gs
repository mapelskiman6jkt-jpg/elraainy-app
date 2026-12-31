/**
 * EL-RAAINY — READ-ONLY compact schema audit.
 * RUN ONLY in EL-RAAINY GAS STAGING/COPY. Never run in production.
 * Reads sheet names, dimensions, header labels, and aggregate tenant-ID
 * format counts only. Never logs row values or personal/API-key values.
 * Run: elrReadOnlySchemaAuditSummary()
 * Copy the numbered SUMMARY_CHUNK log entries back to the audit conversation.
 */
function elrReadOnlySchemaAuditSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet aktif tidak ditemukan.');
  var sheets = ss.getSheets();
  var rows = sheets.map(function(sh) {
    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    var headers = [];
    if (lastRow > 0 && lastCol > 0) {
      headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
        .map(function(v) { return String(v || '').trim(); });
    }
    var tenant = [];
    headers.forEach(function(h, i) {
      if (/^(id[_ ]?sekolah|sekolah[_ ]?id|tenant[_ ]?id|school[_ ]?id)$/i.test(h)) {
        var blank = 0, sch = 0, other = 0;
        if (lastRow > 1) {
          sh.getRange(2, i + 1, lastRow - 1, 1).getDisplayValues().forEach(function(r) {
            var v = String(r[0] || '').trim();
            if (!v) blank++;
            else if (/^SCH-[A-Z0-9_-]+$/i.test(v)) sch++;
            else other++;
          });
        }
        tenant.push({col: i + 1, header: h, rows: Math.max(0, lastRow - 1),
          blank: blank, schFormat: sch, otherFormat: other});
      }
    });
    return {sheet: sh.getName(), lastRow: lastRow, lastColumn: lastCol,
      headers: headers, tenant: tenant};
  });
  var chunkSize = 15;
  var totalChunks = Math.ceil(rows.length / chunkSize);
  Logger.log('AUDIT_META ' + JSON.stringify({
    audit: 'ELR_READ_ONLY_SCHEMA_AUDIT_SUMMARY',
    generatedAt: new Date().toISOString(),
    sheetCount: rows.length,
    chunkCount: totalChunks
  }));
  for (var i = 0; i < totalChunks; i++) {
    Logger.log('SUMMARY_CHUNK ' + (i + 1) + '/' + totalChunks + ' ' +
      JSON.stringify(rows.slice(i * chunkSize, (i + 1) * chunkSize)));
  }
  return {sheetCount: rows.length, chunkCount: totalChunks};
}
