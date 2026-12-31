# API Bridge Phase 9 — Exam and Attendance Tenant Boundary Findings

Date: 2026-12-31
Source: uploaded `Code(1).gs` snapshot.
Branch: `work/elraainy-firebase-migration-prep`
Scope: read-only inspection of selected direct sheet readers/writers and their role allowlist entries.
No application code, deployment, Firebase, or production data changed.

## Confirmed high-priority findings

### E1 — Teacher essay review list does not filter by school (HIGH)
Function: `mapelGetJawabanEsaiUntukReview(idSekolah, filterKelas, filterKategori, semester)`
Allowed role: Guru Mapel.
Sheet: `jawaban_ujian_siswa`.
The function reads the complete sheet data range and loops over all rows. In the inspected function body, it filters by semester, class, and category, but does not compare the row's school ID (column B / index 1) with the authenticated session school or the `idSekolah` argument.

Impact: a Guru Mapel session may receive essay answers from other schools if this sheet is shared across tenants. Class/category filters do not establish tenant isolation.

### E2 — Teacher essay review write locates answer by answer ID only (CRITICAL/HIGH)
Function: `mapelSimpanReviewNilaiEsai(idSekolah, payload)`
Allowed role: Guru Mapel.
The function scans `jawaban_ujian_siswa` and selects the first row where column A matches `payload.idJawaban`. In the inspected selection condition it does not also require column B to match the authenticated session school. It then writes the teacher override to that row.

Impact: if answer IDs are guessable, exposed, or supplied from another tenant, a teacher may update a different school's answer row. The write path must independently enforce tenant ownership; filtering the list alone is insufficient.

### A1 — Piket lateness list has no school filter (HIGH)
Function: `piketGetDaftarKeterlambatan(idSekolah)`
Allowed roles: Guru Piket and Kepala Madrasah.
Sheet: `catatan_keterlambatan_piket`.
The function reads the full sheet and returns every row with an ID. It does not filter by school ID in the inspected loop.

Impact: attendance/lateness records from other schools may be exposed to Piket/Kepala Madrasah users if the sheet is shared.

## Related functions needing paired review

- `piketSimpanKeterlambatanKelas(idSekolah,payload)`: writer; must verify it stores the authenticated tenant and that user-supplied student/class values belong to that tenant.
- `piketSimpanKehadiranHarianKelas(idSekolah,payload)`: writer for `absensi_guru_piket`, `notifikasi_terpadu`, and `log_absensi_gerbang`; verify all writes bind to the authenticated school and validate roster membership.
- `piketSetujuiDispensasiSiswa(idSekolah,idDisp,...)`: the inspected approval loop selects a row by dispense ID alone before updating its status. It must also match the school ID and authorized workflow state.
- `mapelAiSaranNilaiEsai(idSekolah,idJawaban,pedoman)`: this related function does compare both answer ID and school ID when locating the answer, demonstrating the correct tenant predicate to apply consistently.
- `aiNilaiSemuaJawabanBelumDinilai(idSekolahPilihan)`: appears to be an owner-triggered maintenance routine guarded by `wajibPemilik_()`; keep it out of ordinary role APIs.

## Recommended remediation design (not applied)

For all row access to these shared sheets:
1. Obtain tenant ID from `ELR_SESI_AKTIF_.idSekolah` for normal authenticated sessions; do not trust the request's `idSekolah` as authority.
2. For read: require row tenant column B to exactly match the session tenant before applying any other filter.
3. For update/delete: locate by both stable record ID and tenant ID; reject if no exact match. Re-check workflow/role authorization before writing.
4. For writes: bind tenant ID from the session, validate that referenced student/class/teacher belongs to the same school, and reject client-supplied tenant mismatch.
5. Preserve Super Admin cross-tenant workflows only through explicitly scoped and audited administrative routes.
6. Add two-tenant automated regression tests: school A cannot read, review, update, approve, or infer school B's rows, even when given a valid row ID from B.

## Important limitation
Findings are source-level observations from the uploaded snapshot. No exploit was performed and the live staging deployment was not queried. Other functions and schema variations remain to be audited. Do not mass-edit the source based only on this report; prepare targeted patches after the complete callsite and data-schema mapping.
