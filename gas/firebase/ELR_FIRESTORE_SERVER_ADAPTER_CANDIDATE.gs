/**
 * EL-RAAINY Firebase Firestore server adapter — staging candidate.
 *
 * Server-to-server only: uses the Apps Script execution identity OAuth token.
 * It does not use Firebase client API keys or expose credentials to the browser.
 * Firestore Security Rules remain deny-all; IAM controls this server adapter.
 *
 * Do not install in production. Staging requires the executing Google account /
 * deployed Apps Script identity to have narrowly scoped Firestore IAM access.
 * This file intentionally does not create buckets, enable billing, or migrate
 * existing spreadsheet records.
 */

var ELR_FB_CONFIG_ = Object.freeze({
  projectId: 'el-raainy',
  databaseId: '(default)',
  apiBase: 'https://firestore.googleapis.com/v1',
  maxDocumentBytes: 850000
});

function elrFbResolveRegisteredTenant_(rawTenant) {
  var raw = String(rawTenant == null ? '' : rawTenant).trim().toUpperCase();
  if (!raw || !/^(SCH-[A-Z0-9_-]{1,120}|[0-9]{6,10})$/.test(raw)) throw new Error('FIRESTORE_TENANT_INVALID');
  if (typeof getSheetMap_ !== 'function') throw new Error('FIRESTORE_TENANT_REGISTRY_UNAVAILABLE');
  var map = getSheetMap_(), sh = null;
  ['MASTER_SEKOLAH', 'DATA_SEKOLAH', 'SEKOLAH', 'TENANT'].some(function(name) {
    var candidate = map[String(name).trim().toUpperCase()];
    if (candidate && candidate.getLastRow() > 1) { sh = candidate; return true; }
    return false;
  });
  if (!sh) throw new Error('FIRESTORE_TENANT_REGISTRY_EMPTY');
  var rows = sh.getDataRange().getValues(), match = null;
  for (var i = 1; i < rows.length; i++) {
    var id = String(rows[i][0] || '').trim().toUpperCase();
    var npsn = String(rows[i][1] || '').trim();
    if (id === raw || npsn === raw) {
      if (match) throw new Error('FIRESTORE_TENANT_REGISTRY_AMBIGUOUS');
      match = rows[i];
    }
  }
  if (!match) throw new Error('FIRESTORE_TENANT_NOT_REGISTERED');
  if (String(match[4] || '').trim().toUpperCase() !== 'AKTIF') throw new Error('FIRESTORE_TENANT_INACTIVE');
  var canonical = String(match[0] || '').trim().toUpperCase();
  if (!/^SCH-[A-Z0-9_-]{1,120}$/.test(canonical)) throw new Error('FIRESTORE_TENANT_CANONICAL_ID_INVALID');
  return canonical;
}

function elrFbRequireSessionTenant_() {
  if (typeof wajibIzin_ === 'function') wajibIzin_();
  var s = (typeof ELR_SESI_AKTIF_ !== 'undefined') ? ELR_SESI_AKTIF_ : null;
  if (!s || typeof s !== 'object') throw new Error('FIRESTORE_SESSION_REQUIRED');
  var tenant = elrFbResolveRegisteredTenant_(s.idSekolah);
  if (typeof ELR_SEKOLAH_AKTIF_ !== 'undefined') {
    var activeTenant = elrFbResolveRegisteredTenant_(ELR_SEKOLAH_AKTIF_);
    if (activeTenant !== tenant) throw new Error('FIRESTORE_TENANT_CONTEXT_MISMATCH');
  }
  return tenant;
}

function elrFbSafeSegment_(value, label) {
  var s = String(value == null ? '' : value).trim();
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(s)) throw new Error('FIRESTORE_INVALID_' + String(label || 'PATH').toUpperCase());
  return s;
}

function elrFbRootUrl_() {
  return ELR_FB_CONFIG_.apiBase + '/projects/' + ELR_FB_CONFIG_.projectId +
    '/databases/' + encodeURIComponent(ELR_FB_CONFIG_.databaseId) + '/documents';
}

function elrFbDocumentUrl_(tenant, collection, documentId) {
  return elrFbRootUrl_() + '/tenants/' + encodeURIComponent(tenant) + '/' +
    encodeURIComponent(elrFbSafeSegment_(collection, 'collection')) + '/' +
    encodeURIComponent(elrFbSafeSegment_(documentId, 'document_id'));
}

function elrFbToValue_(value, depth) {
  if (depth > 18) throw new Error('FIRESTORE_VALUE_TOO_DEEP');
  if (value === null || value === undefined) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!isFinite(value)) throw new Error('FIRESTORE_NUMBER_INVALID');
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(function(v) { return elrFbToValue_(v, depth + 1); }) } };
  }
  if (typeof value === 'object') {
    var fields = {};
    Object.keys(value).forEach(function(k) {
      if (!/^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(k)) throw new Error('FIRESTORE_FIELD_NAME_INVALID');
      fields[k] = elrFbToValue_(value[k], depth + 1);
    });
    return { mapValue: { fields: fields } };
  }
  throw new Error('FIRESTORE_VALUE_TYPE_UNSUPPORTED');
}

function elrFbFromValue_(value, depth) {
  if (depth > 18 || !value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'nullValue')) return null;
  if (Object.prototype.hasOwnProperty.call(value, 'stringValue')) return value.stringValue;
  if (Object.prototype.hasOwnProperty.call(value, 'booleanValue')) return value.booleanValue;
  if (Object.prototype.hasOwnProperty.call(value, 'integerValue')) return Number(value.integerValue);
  if (Object.prototype.hasOwnProperty.call(value, 'doubleValue')) return Number(value.doubleValue);
  if (Object.prototype.hasOwnProperty.call(value, 'timestampValue')) return value.timestampValue;
  if (value.arrayValue) return (value.arrayValue.values || []).map(function(v) { return elrFbFromValue_(v, depth + 1); });
  if (value.mapValue) {
    var out = {};
    Object.keys(value.mapValue.fields || {}).forEach(function(k) { out[k] = elrFbFromValue_(value.mapValue.fields[k], depth + 1); });
    return out;
  }
  return null;
}

function elrFbDecodeDocument_(doc) {
  if (!doc || !doc.fields) return null;
  var out = {};
  Object.keys(doc.fields).forEach(function(k) { out[k] = elrFbFromValue_(doc.fields[k], 0); });
  return out;
}

function elrFbRequest_(method, url, body) {
  var token = ScriptApp.getOAuthToken();
  if (!token) throw new Error('FIRESTORE_OAUTH_TOKEN_UNAVAILABLE');
  var options = {
    method: String(method || 'get').toLowerCase(),
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true
  };
  if (body !== undefined) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(body);
    var bytes = Utilities.newBlob(options.payload, 'application/json').getBytes().length;
    if (bytes > ELR_FB_CONFIG_.maxDocumentBytes) throw new Error('FIRESTORE_DOCUMENT_TOO_LARGE');
  }
  var response = UrlFetchApp.fetch(url, options);
  var status = response.getResponseCode();
  var text = response.getContentText() || '';
  var parsed = null;
  try { parsed = text ? JSON.parse(text) : {}; } catch (e) { parsed = {}; }
  if (status === 404) return { notFound: true, data: null };
  if (status < 200 || status >= 300) {
    // Do not log or echo OAuth token, request body, or private document content.
    var apiMessage = parsed && parsed.error && parsed.error.message ? String(parsed.error.message).slice(0, 300) : 'request ditolak';
    throw new Error('FIRESTORE_HTTP_' + status + ': ' + apiMessage);
  }
  return { notFound: false, data: parsed };
}

/** Read one document under the authenticated session tenant. */
function elrFbGetTenantDocument_(collection, documentId) {
  var tenant = elrFbRequireSessionTenant_();
  var r = elrFbRequest_('get', elrFbDocumentUrl_(tenant, collection, documentId));
  if (r.notFound) return null;
  var doc = elrFbDecodeDocument_(r.data);
  if (!doc || String(doc.idSekolah || '').toUpperCase() !== tenant) throw new Error('FIRESTORE_DOCUMENT_TENANT_MISMATCH');
  return doc;
}

/** Create a tenant-scoped document; existing document IDs are never overwritten. */
function elrFbCreateTenantDocument_(collection, documentId, data) {
  var tenant = elrFbRequireSessionTenant_();
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('FIRESTORE_DOCUMENT_INVALID');
  if (data.idSekolah && String(data.idSekolah).trim().toUpperCase() !== tenant) throw new Error('FIRESTORE_PAYLOAD_TENANT_MISMATCH');
  var safe = {};
  Object.keys(data).forEach(function(k) { safe[k] = data[k]; });
  safe.idSekolah = tenant;
  safe.createdAt = safe.createdAt || new Date();
  var fields = {};
  Object.keys(safe).forEach(function(k) {
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(k)) throw new Error('FIRESTORE_FIELD_NAME_INVALID');
    fields[k] = elrFbToValue_(safe[k], 0);
  });
  var url = elrFbDocumentUrl_(tenant, collection, documentId);
  var r = elrFbRequest_('get', url);
  if (!r.notFound) throw new Error('FIRESTORE_DOCUMENT_ALREADY_EXISTS');
  var created = elrFbRequest_('patch', url + '?currentDocument.exists=false', { fields: fields });
  var decoded = elrFbDecodeDocument_(created.data);
  if (!decoded || decoded.idSekolah !== tenant) throw new Error('FIRESTORE_CREATE_VERIFY_FAILED');
  return { id: String(documentId), idSekolah: tenant, created: true };
}

/** Update only explicitly supplied fields on an existing tenant-owned document. */
function elrFbPatchTenantDocument_(collection, documentId, patch) {
  var tenant = elrFbRequireSessionTenant_();
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('FIRESTORE_PATCH_INVALID');
  if (Object.prototype.hasOwnProperty.call(patch, 'idSekolah') &&
      String(patch.idSekolah || '').trim().toUpperCase() !== tenant) throw new Error('FIRESTORE_PAYLOAD_TENANT_MISMATCH');
  var read = elrFbRequest_('get', elrFbDocumentUrl_(tenant, collection, documentId));
  if (read.notFound) throw new Error('FIRESTORE_DOCUMENT_NOT_FOUND');
  var current = elrFbDecodeDocument_(read.data);
  if (!current || String(current.idSekolah || '').toUpperCase() !== tenant) throw new Error('FIRESTORE_DOCUMENT_TENANT_MISMATCH');
  var safe = {};
  Object.keys(patch).forEach(function(k) {
    if (k === 'idSekolah' || k === 'createdAt') return;
    safe[k] = patch[k];
  });
  var fields = {};
  Object.keys(safe).forEach(function(k) { fields[k] = elrFbToValue_(safe[k], 0); });
  var keys = Object.keys(fields);
  if (!keys.length) return { id: String(documentId), updated: false };
  var mask = keys.map(function(k) { return 'updateMask.fieldPaths=' + encodeURIComponent(k); }).join('&');
  if (!read.data.updateTime) throw new Error('FIRESTORE_UPDATE_TIME_MISSING');
  var url = elrFbDocumentUrl_(tenant, collection, documentId) + '?' + mask + '&currentDocument.updateTime=' + encodeURIComponent(read.data.updateTime);
  elrFbRequest_('patch', url, { fields: fields });
  return { id: String(documentId), updated: true };
}

/** List tenant collection documents, validating the tenant field on every result. */
function elrFbListTenantDocuments_(collection, pageSize) {
  var tenant = elrFbRequireSessionTenant_();
  var col = elrFbSafeSegment_(collection, 'collection');
  var limit = Math.max(1, Math.min(Number(pageSize || 100), 500));
  var out = [], token = '', pages = 0;
  do {
    var url = elrFbRootUrl_() + '/tenants/' + encodeURIComponent(tenant) + '/' + encodeURIComponent(col) + '?pageSize=' + limit;
    if (token) url += '&pageToken=' + encodeURIComponent(token);
    var r = elrFbRequest_('get', url);
    if (r.notFound) return out;
    (r.data.documents || []).forEach(function(doc) {
      var decoded = elrFbDecodeDocument_(doc);
      if (decoded && String(decoded.idSekolah || '').toUpperCase() === tenant) {
        out.push({ id: String(doc.name || '').split('/').pop(), data: decoded });
      }
    });
    token = String(r.data.nextPageToken || '');
    pages++;
  } while (token && pages < 20);
  if (token) throw new Error('FIRESTORE_LIST_PAGE_LIMIT_REACHED');
  return out;
}

/** Non-mutating connectivity/authentication probe; never creates a collection. */
function elrFbProbeTenantAccess_() {
  var tenant = elrFbRequireSessionTenant_();
  var url = elrFbRootUrl_() + '/tenants/' + encodeURIComponent(tenant) + '/__elr_probe__/__never_created__';
  var r = elrFbRequest_('get', url);
  return {
    projectId: ELR_FB_CONFIG_.projectId,
    databaseId: ELR_FB_CONFIG_.databaseId,
    tenant: tenant,
    reachable: true,
    documentExists: !r.notFound,
    probeIsReadOnly: true
  };
}

/** Pure serialization tests. No OAuth, UrlFetch, Firestore or sheet access. */
function elrFbRunSerializationTests_() {
  var passed = 0, failed = [];
  function check(name, fn) { try { fn(); passed++; } catch (e) { failed.push(name + ': ' + String(e.message || e)); } }
  function reject(name, fn) { check(name, function() { var threw = false; try { fn(); } catch (e) { threw = true; } if (!threw) throw new Error('should reject'); }); }
  check('string roundtrip', function() { var v = elrFbFromValue_(elrFbToValue_('hello', 0), 0); if (v !== 'hello') throw new Error('mismatch'); });
  check('number roundtrip', function() { var v = elrFbFromValue_(elrFbToValue_(42, 0), 0); if (v !== 42) throw new Error('mismatch'); });
  check('nested map roundtrip', function() { var x = {a: [1, true, {b: 'c'}]}; var y = elrFbFromValue_(elrFbToValue_(x, 0), 0); if (y.a[2].b !== 'c' || y.a[1] !== true) throw new Error('mismatch'); });
  check('date roundtrip', function() { var v = elrFbFromValue_(elrFbToValue_(new Date('2027-01-01T00:00:00.000Z'), 0), 0); if (v !== '2027-01-01T00:00:00.000Z') throw new Error('mismatch'); });
  reject('invalid field name', function() { elrFbToValue_({'bad.name': 1}, 0); });
  reject('invalid numeric value', function() { elrFbToValue_(NaN, 0); });
  reject('deep value', function() { var x = {}, p = x; for (var i = 0; i < 20; i++) { p.a = {}; p = p.a; } elrFbToValue_(x, 0); });
  reject('path traversal rejected', function() { elrFbSafeSegment_('../other', 'collection'); });
  reject('slash in document ID rejected', function() { elrFbDocumentUrl_('SCH-A', 'items', 'A/B'); });
  reject('missing session rejected', function() { var old = ELR_SESI_AKTIF_; ELR_SESI_AKTIF_ = null; try { elrFbRequireSessionTenant_(); } finally { ELR_SESI_AKTIF_ = old; } });
  reject('active tenant mismatch rejected', function() { var old = ELR_SEKOLAH_AKTIF_; ELR_SEKOLAH_AKTIF_ = 'SCH-B'; try { elrFbRequireSessionTenant_(); } finally { ELR_SEKOLAH_AKTIF_ = old; } });
  return { suite: 'ELR_FIRESTORE_SERIALIZATION', passed: passed, failed: failed.length, failures: failed };
}


/** Delete one tenant-owned document with an update-time precondition. */
function elrFbDeleteTenantDocument_(collection, documentId) {
  var tenant = elrFbRequireSessionTenant_();
  var url = elrFbDocumentUrl_(tenant, collection, documentId);
  var read = elrFbRequest_('get', url);
  if (read.notFound) return { deleted: false, notFound: true };
  var doc = elrFbDecodeDocument_(read.data);
  if (!doc || String(doc.idSekolah || '').toUpperCase() !== tenant) throw new Error('FIRESTORE_DOCUMENT_TENANT_MISMATCH');
  if (!read.data.updateTime) throw new Error('FIRESTORE_UPDATE_TIME_MISSING');
  var delUrl = url + '?currentDocument.updateTime=' + encodeURIComponent(read.data.updateTime);
  elrFbRequest_('delete', delUrl);
  return { deleted: true };
}

/**
 * Explicit staging-only round trip. Creates a short-lived probe document,
 * reads, updates, lists, and deletes it. Invoke only after OAuth scope and IAM
 * are configured in the GAS staging copy. Requires an authenticated session
 * because every operation derives tenant from ELR_SESI_AKTIF_.
 */
function elrFbRunStagingRoundTrip_() {
  var tenant = elrFbRequireSessionTenant_();
  var id = 'probe_' + Utilities.getUuid().replace(/-/g, '');
  var collection = '__elr_staging_probe__';
  var created = false, cleaned = false;
  var result = null;
  try {
    elrFbCreateTenantDocument_(collection, id, { purpose: 'staging-connectivity-test', status: 'created' });
    created = true;
    var first = elrFbGetTenantDocument_(collection, id);
    if (!first || first.idSekolah !== tenant || first.status !== 'created') throw new Error('FIRESTORE_STAGE_READ_VERIFY_FAILED');
    elrFbPatchTenantDocument_(collection, id, { status: 'patched' });
    var second = elrFbGetTenantDocument_(collection, id);
    if (!second || second.status !== 'patched' || second.idSekolah !== tenant) throw new Error('FIRESTORE_STAGE_UPDATE_VERIFY_FAILED');
    var listed = elrFbListTenantDocuments_(collection, 50);
    if (!listed.some(function(x) { return x.id === id && x.data.idSekolah === tenant; })) throw new Error('FIRESTORE_STAGE_LIST_VERIFY_FAILED');
    result = { status: 'success', projectId: ELR_FB_CONFIG_.projectId, tenant: tenant, create: true, read: true, update: true, list: true };
  } finally {
    if (created) {
      var d = elrFbDeleteTenantDocument_(collection, id);
      cleaned = !!d.deleted || !!d.notFound;
    }
    if (created && !cleaned) throw new Error('FIRESTORE_STAGE_CLEANUP_FAILED');
  }
  result.cleanup = 'deleted';
  return result;
}


/**
 * Owner-run staging test for mobile Apps Script editor workflows.
 * Select this function in the editor and press Run; no argument is needed.
 * It selects the first active registered school, temporarily establishes a
 * server-only context, performs the Firestore round trip, then restores globals.
 * Do not expose this function as a public web-app route.
 */
function elrFbRunStagingRoundTripFromEditor_() {
  if (typeof wajibPemilik_ !== 'function') throw new Error('FIRESTORE_OWNER_CHECK_UNAVAILABLE');
  wajibPemilik_();
  var map = getSheetMap_(), sh = null;
  ['MASTER_SEKOLAH', 'DATA_SEKOLAH', 'SEKOLAH', 'TENANT'].some(function(name) {
    var candidate = map[String(name).trim().toUpperCase()];
    if (candidate && candidate.getLastRow() > 1) { sh = candidate; return true; }
    return false;
  });
  if (!sh) throw new Error('FIRESTORE_TENANT_REGISTRY_EMPTY');
  var rows = sh.getDataRange().getValues(), target = '';
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][4] || '').trim().toUpperCase() === 'AKTIF' && rows[i][0]) {
      target = String(rows[i][0]).trim();
      break;
    }
  }
  if (!target) throw new Error('FIRESTORE_NO_ACTIVE_TENANT');
  var canonical = elrFbResolveRegisteredTenant_(target);
  var oldSession = ELR_SESI_AKTIF_, oldTenant = ELR_SEKOLAH_AKTIF_, oldAllow = ELR_IZIN_;
  try {
    ELR_SESI_AKTIF_ = { idSekolah: canonical, role: 'Super Admin', username: 'staging-editor-test' };
    ELR_SEKOLAH_AKTIF_ = canonical;
    ELR_IZIN_ = true;
    return elrFbRunStagingRoundTrip_();
  } finally {
    ELR_SESI_AKTIF_ = oldSession;
    ELR_SEKOLAH_AKTIF_ = oldTenant;
    ELR_IZIN_ = oldAllow;
  }
}
