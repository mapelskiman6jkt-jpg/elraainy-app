/**
 * EL-RAAINY — READ-ONLY schema/tenant metadata audit.
 *
 * RUN ONLY from the EL-RAAINY STAGING/COPY Apps Script project.
 * This function does not create, edit, delete, or format any sheet.
 * It emits sheet names, dimensions, header labels, and aggregate counts
 * for columns whose header looks like a school/tenant identifier.
 *
 * It does NOT emit row values, names, NISN, passwords, PINs, tokens,
 * counseling content, or other personal records.
 *
 * Run: elrReadOnlySchemaAudit()
 * Then copy the single JSON log line from Apps Script Executions / Logs.
 */
function elrReadOnlySchemaAudit() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet aktif tidak ditemukan.');
  var out = {
    audit: 'ELR_READ_ONLY_SCHEMA_AUDIT',
    generatedAt: new Date().toISOString(),
    spreadsheetIdSuffix: String(ss.getId()).slice(-6),
    sheetCount: 0,
    sheets: []
  };

  var sheets = ss.getSheets();
  out.sheetCount = sheets.length;

  sheets.forEach(function(sh) {
    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    var headers = [];
    if (lastRow > 0 && lastCol > 0) {
      headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
        .map(function(v) { return String(v || '').trim(); });
    }

    var tenantColumns = [];
    headers.forEach(function(h, i) {
      if (/^(id[_ ]?sekolah|sekolah[_ ]?id|tenant[_ ]?id|school[_ ]?id)$/i.test(h)) {
        var blank = 0, schFormat = 0, other = 0;
        if (lastRow > 1) {
          var vals = sh.getRange(2, i + 1, lastRow - 1, 1).getDisplayValues();
          vals.forEach(function(row) {
            var v = String(row[0] || '').trim();
            if (!v) blank++;
            else if (/^SCH-[A-Z0-9_-]+$/i.test(v)) schFormat++;
            else other++;
          });
        }
        tenantColumns.push({
          columnNumber: i + 1,
          header: h,
          nonHeaderRows: Math.max(0, lastRow - 1),
          blankCount: blank,
          schFormatCount: schFormat,
          otherNonBlankFormatCount: other
        });
      }
    });

    out.sheets.push({
      name: sh.getName(),
      lastRow: lastRow,
      lastColumn: lastCol,
      headerRow1: headers,
      detectedTenantColumns: tenantColumns
    });
  });

  Logger.log(JSON.stringify(out));
  return out;
}
