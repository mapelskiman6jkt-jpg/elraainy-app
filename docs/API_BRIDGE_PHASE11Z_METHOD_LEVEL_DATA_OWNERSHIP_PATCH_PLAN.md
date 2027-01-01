# Phase 11Z — Method-level data ownership patch plan

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`  
Basis: direct static inspection of the staging/copy GAS source snapshot `Code(1).gs`. No live rows were read.

## Confirmed findings and narrow patch requirements

### 1. Teacher essay review

Functions:
- `mapelGetJawabanEsaiUntukReview(idSekolah, filterKelas, filterKategori, semester)`
- `mapelSimpanReviewNilaiEsai(idSekolah, payload)`

Source findings:
- Review list reads the whole `jawaban_ujian_siswa` sheet and applies semester/class/category filters, but does not check the row's school ID at column B.
- Save locates the source row by `id_jawaban` only. It then updates the score columns and may append a report row using the caller's `idSekolah`.

Required narrow change:
- List: require a valid tenant; skip every row where column B does not exactly match the normalized session tenant.
- Save: resolve the unique row by both `id_jawaban` and column B tenant. Reject if absent or duplicated. Use the verified row's tenant for the report append, not an untrusted caller value.
- Preserve current scoring, remedial, result object, and UI behavior.

### 2. Private BK and cross-role BK

Functions:
- `bkGetDaftarBerkasPrivat(idSekolah, pin)`
- `getLaporanKonselingLintasRole(idSekolah)`

Source-defined headers put `id_sekolah` in column B for both sheets. Both read loops currently return records without checking that column.

Required narrow change:
- Apply tenant filter before constructing any output object.
- For private BK, keep the existing PIN check, but do not treat PIN as a substitute for tenant/role authorization.
- Preserve response shape and ordering.

### 3. Piket delay list

Function:
- `piketGetDaftarKeterlambatan(idSekolah)`

The source-defined header is `id_telat, id_sekolah, nama_siswa, kelas, tanggal, menit, alasan`. The read loop currently includes every record.

Required narrow change:
- Include only rows whose column B tenant matches the authenticated session tenant.
- Preserve current response fields and ordering.

### 4. Dispensasi approval

Function:
- `piketSetujuiDispensasiSiswa(idSekolah, idDisp, namaSiswa, kelas, kegiatan)`

Source inspection shows it locates a dispensasi row by ID in column A and updates status column H without verifying tenant ownership. It then appends a piket attendance row for the caller-supplied tenant.

Required narrow change:
- Resolve the dispensasi row by both ID and its tenant column B.
- Reject missing, foreign-tenant, or duplicate matching IDs before any write.
- Only after verified ownership, update status and append attendance using the verified tenant.
- Preserve the existing role permission gate.

### 5. Universal cross-role documents

Functions:
- `universalSimpanDokumenPeran(idSekolah, payload)`
- `universalBacaDokumenPeran(idSekolah, peran)`

Source-defined header puts `id_sekolah` in column B. Read currently filters only by role, not tenant. Write uses a hard-coded fallback when tenant is absent.

Required narrow change:
- Read: filter by tenant first, then apply the existing role filter.
- Write: reject missing/invalid tenant; remove the legacy fallback. Do not append a document with an invented school ID.
- Keep file upload and content extraction behavior unchanged in the first patch; review Drive access separately.

## Integration order

1. Complete the real staging read-only data audit.
2. Decide how legacy blank-tenant rows are safely attributed; never auto-assign them.
3. Patch one method group at a time in the GAS staging copy.
4. Run synthetic tests plus Apps Script staging tests.
5. Verify the frontend still receives the same response shape.
6. Only after all gates pass, review whether any small gateway integration is safe.

## Explicit safety boundary

This is a patch plan, not executable integration. No existing GAS functions were changed. No sheet rows were read or modified. No production deployment, Firebase write, billing activation, or bucket creation occurred.
