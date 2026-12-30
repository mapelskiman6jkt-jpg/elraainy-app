# API Bridge Phase 7 — Wildcard Permission Deep Audit

Date: 2026-12-31
Source: Library snapshot `Code(1).gs`, lines around HAK_AKSES_, panggilAman(), document functions, and saringDataSendiri_().
Branch: `work/elraainy-firebase-migration-prep`
Type: Read-only source audit. No application code or live data changed.

## Complete wildcard list found

The inspected `HAK_AKSES_` block contains exactly three wildcard entries:

1. `elrBacaDokumen: ["*"]`
2. `universalSimpanDokumenPeran: ["*"]`
3. `universalBacaDokumenPeran: ["*"]`

The router treats `["*"]` as permission for every session role, subject to the Exambro override. Exambro sessions are restricted to `HAK_EXAMBRO_`, so wildcard entries do not automatically grant these methods to Exambro sessions.

## Detailed findings

### W1 — universalBacaDokumenPeran: cross-school result filtering is missing (HIGH)
The function accepts `idSekolah` but the inspected read loop does not use it. It reads the full `ARSIP_DOKUMEN_LINTAS_PERAN` data range and filters by requested role only. It does not check the school ID stored in the row.

A later post-filter in `saringDataSendiri_()` filters results by uploader username only for Siswa/Orang Tua sessions. That does not protect staff roles, and uploader-name filtering is not a substitute for tenant isolation.

Consequence: a staff session with this wildcard permission may receive documents uploaded by another school.

Required remediation:
- Derive the tenant from the authenticated session, never from caller-supplied `idSekolah`.
- Filter every returned row by the tenant ID column before role/uploader filtering.
- Decide explicitly which roles may read documents for each module/role; wildcard access should not imply unrestricted cross-role document visibility.
- Add negative tests with two schools and same-named uploaders.

### W2 — universalSimpanDokumenPeran: tenant ID should be session-derived (MEDIUM/HIGH)
The write function stores `idSekolah` from its first argument, falling back to a hard-coded school ID if that argument is absent. The router checks any supplied string argument beginning with `SCH-` against the session school for non-Super Admin sessions. However, relying on caller arguments and a hard-coded fallback is fragile; the function itself does not derive the tenant from `ELR_SESI_AKTIF_`.

The payload also supplies `peran` and `modul`, which are stored as labels. These values should be validated against an explicit allowlist and should not be treated as proof of the uploader's actual role.

Required remediation:
- Use `ELR_SESI_AKTIF_.idSekolah` as the authoritative tenant for non-Super Admin users.
- Reject missing/invalid session context and reject caller tenant mismatch.
- Validate allowed `peran`/module values against the authenticated role and feature policy.
- Retain Super Admin cross-tenant behavior only through an explicit, audited path.

### W3 — elrBacaDokumen: wildcard import/read capability (MEDIUM; constrained by sharing check)
This function is available to all session roles through the wildcard entry. For Google Drive URLs it calls `periksaTautanDrive_()`, which requires the file to be shared as `ANYONE` or `ANYONE_WITH_LINK` and blocks the active database spreadsheet ID. This materially limits the Drive-link path; the inspected code does not show unrestricted reading of arbitrary private Drive files through this path.

The function also accepts uploaded base64 payloads and parses them. The inspected snippet does not show per-role upload policy, per-file size limits, or MIME/content validation at this entry point.

Required remediation:
- Preserve the explicit public-link requirement if this is intended as a shared import utility.
- Validate payload size, allowed extensions/MIME types, and content signatures server-side.
- Apply per-role and per-school rate/size quotas before external exposure.
- Ensure the API Bridge does not expose Drive service credentials or file contents beyond the returned parsed rows.

## Router caveat
`daftarArgSekolahLain_()` only rejects string arguments matching the `SCH-` prefix when they differ from the session school. It is useful as a guard but is not a replacement for server-side tenant derivation and row-level tenant filtering. A reader that ignores its tenant argument can still return rows from other schools.

## Updated priority order
1. Fix row-level tenant filtering in `universalBacaDokumenPeran`.
2. Make `universalSimpanDokumenPeran` derive tenant from the authenticated session.
3. Define role/module access rules for universal document read/write.
4. Harden `elrBacaDokumen` payload validation and quotas.
5. Continue auditing non-wildcard methods for direct sheet reads that bypass tenant-aware helpers.
6. Only then prototype API Bridge in staging and run two-school isolation tests.

## Scope and limitations
This report is based on the uploaded source snapshot, not a live test of the staging GAS deployment. It identifies source-level authorization weaknesses; it does not claim that an exploit was performed. No code changes, deployments, Firebase changes, or production data operations were performed.
