/**
 * EL-RAAINY read-only tenant-ID exception classifier.
 * RUN ONLY in EL-RAAINY GAS STAGING/COPY. Never run in production.
 * Reports aggregate categories only for two sheets flagged by the metadata audit.
 * Never logs raw school IDs, row values, names, or personal information.
 * Run: elrReadOnlyTenantIdExceptionSummary()
 */
function elrReadOnlyTenantIdExceptionSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet aktif tidak ditemukan.');
  var targets = ['humas_pengumuman', 'AUDIT_LOG'];
  var result = targets.map(function(name) {
    var sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return {sheet:name, dataRows:0, categories:{}};
    var headers = sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0];
    var col = -1;
    headers.forEach(function(h,i){ if (/^(id[_ ]?sekolah|sekolah[_ ]?id|tenant[_ ]?id|school[_ ]?id)$/i.test(String(h||'').trim())) col=i+1; });
    if (col < 0) return {sheet:name, dataRows:sh.getLastRow()-1, error:'tenant_column_missing'};
    var counts = {blank:0, sch_format:0, numeric_only:0, whitespace:0, legacy_prefixed:0, other:0};
    sh.getRange(2,col,sh.getLastRow()-1,1).getDisplayValues().forEach(function(row){
      var v=String(row[0]||'').trim();
      if (!v) counts.blank++;
      else if (/^SCH-[A-Z0-9_-]+$/i.test(v)) counts.sch_format++;
      else if (/^\d+$/.test(v)) counts.numeric_only++;
      else if (/\s/.test(v)) counts.whitespace++;
      else if (/^[A-Za-z][A-Za-z0-9_-]{1,30}$/.test(v)) counts.legacy_prefixed++;
      else counts.other++;
    });
    return {sheet:name, dataRows:sh.getLastRow()-1, categories:counts};
  });
  Logger.log('TENANT_ID_EXCEPTION_SUMMARY ' + JSON.stringify({audit:'ELR_TENANT_ID_EXCEPTION_SUMMARY',generatedAt:new Date().toISOString(),results:result}));
  return result;
}
