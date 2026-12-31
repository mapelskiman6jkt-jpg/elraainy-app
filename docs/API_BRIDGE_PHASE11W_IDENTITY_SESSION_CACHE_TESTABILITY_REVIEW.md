# EL-RAAINY Phase 11W — Identity, Session, Cache and Testability Review

Date: 2026-12-31  
Scope: read-only review of staging source snapshot `Code(1).gs`; no function was executed and no data/configuration was changed.

## Executive result

Phase 11W is a static verification pass, not a runtime test. The available tools in this session expose GitHub and file-library operations, but no authenticated Google Apps Script execution/deployment or spreadsheet test interface. Therefore a real GAS staging runtime test cannot be truthfully claimed here. The source snapshot itself is not sufficient to prove deployed code/version or runtime behavior.

## Verified source findings

1. **Session identity is incomplete for student ownership.** `pasangSesi_` builds a session with school ID, role, name, username, task, row index and credential-change flag. It does not persist an immutable student ID or parent-to-student relationship ID. `buatSesi_` stores the session in Script Cache under a random UUID token; `bacaSesi_` reads it back. This is insufficient as a durable identity mapping for student and parent access.
2. **Exambro bootstrap is not authenticated.** `userSesiExambro(idSekolah,nama,kelas)` only rejects an empty name, then creates a Siswa session using caller-provided school/name/class and username `exambro`. This must not be treated as verified student identity.
3. **Preview is gated, but remains a privileged test mode.** `userSesiPratinjau` returns an error when `PRATINJAU_AKTIF_` is false. When enabled, it creates role-specific preview sessions and may select a real student from the school's roster. It must remain disabled in public use and should use synthetic test records for validation.
4. **Public fast-init trusts caller school ID.** `sekolahGetFastInitBundle(idSekolah)` sets active school context directly from the argument and returns most of the school bundle after excluding only `daftarSiswa`, `statusPiketHariIni`, `ketPiketHariIniMap`, and `daftarGuru`. This is not a safe public bootstrap until school ID/status and each returned field are validated server-side.
5. **Gateway tenant-argument guard is narrow.** `daftarArgSekolahLain_` checks only top-level string arguments matching `SCH-`. It does not recursively inspect object payloads, IDs in nested structures, alternate tenant ID formats, or missing tenant arguments. Tenant authority should come from the verified session; client-supplied tenant values should not be authoritative.
6. **Pipeline cache key is not tenant-scoped.** `getPipelineMasterBundle(idSekolah,nm)` uses `CACHE_PIPE_<normalized name>` without school ID or immutable student ID. Since `getCacheBesar_` uses Script Cache, a same-name collision across schools can return another school's cached bundle. Include tenant ID + immutable student ID + schema/version in the cache key, and verify authorization before cache lookup.
7. **Humas cache is not tenant-scoped.** `humasGetMasterBundle(idSekolah)` uses the constant key `CACHE_HMS_BUNDLE`; the cached result is returned before tenant-specific data construction. This creates cross-school cache contamination risk. Cache keys must include tenant ID and the data must be tenant-filtered before caching.
8. **Cache versioning does not solve tenant isolation.** `getCacheBesar_` prefixes keys with a global cache version. This invalidates old values but does not make a shared logical key tenant-specific.
9. **Parent/student linkage remains weak.** The prior Phase 11Q finding remains unresolved: child association is inferred from names/class text and registration scans by NISN/name without confirming the matched student's school. An immutable parent ID ↔ student ID ↔ school ID relationship is required.

## Static test matrix (source-level only)

| Test case | Expected secure behavior | Current source assessment |
|---|---|---|
| Exambro with empty name | Reject | PASS (empty name rejected) |
| Exambro with arbitrary nonempty name | Reject unless roster/credential/OTP verified | FAIL (session created) |
| Preview while disabled | Reject | PASS (flag gate exists) |
| Preview while enabled in public environment | Reject or synthetic-only | NOT SAFE / release guard required |
| Fast-init with unknown/foreign school ID | Reject | FAIL / caller ID accepted |
| Gateway with foreign top-level `SCH-...` argument | Reject | PARTIAL (narrow check exists) |
| Gateway with foreign tenant ID nested in object | Reject | NOT COVERED |
| Same student name in two schools | Separate identity/cache | FAIL / name-only cache key |
| Same Humas bundle key across two schools | Separate tenant data | FAIL / constant cache key |
| Parent reads only linked child in same school | Enforce immutable relationship | NOT PROVEN; prior audit found name-based linkage |

These are static expected-vs-observed checks, not executed endpoint tests.

## Required staging runtime test plan

Run only against a dedicated staging deployment and synthetic test schools/users. Do not use real student data, production spreadsheets, or production deployment.

1. Record the exact staging GAS deployment ID/version and confirm its backing spreadsheet is a disposable test copy.
2. Create two synthetic schools (A and B), two synthetic students with the same display name (one in each school), one parent per school, and separate role accounts. Use non-real data only.
3. Verify unauthenticated and invalid-token calls fail; verify expired/unknown tokens fail.
4. Verify Exambro cannot create a session from name/class alone; verify an unlinked or wrong-school student cannot obtain a session.
5. Verify School A's user cannot request School B's fast-init, student list, exam bundle, Humas bundle, attendance, BK records, or documents.
6. Prime cache from School A, then request same logical data from School B; assert no School A content is returned. Repeat with identical student names.
7. Verify parent A can access only the immutable linked student ID in School A; changing name/class or submitting another tenant ID must not change ownership.
8. Verify direct calls to protected server functions fail closed; calls through the authenticated gateway succeed only for permitted roles.
9. Capture before/after row counts and hashes for test sheets; assert no unexpected writes. Clean up only synthetic test data after evidence is saved.
10. Record each request, response status, tenant, role, test data ID, and pass/fail without recording passwords or session tokens.

## Gate before runtime testing

- Confirm the staging copy/deployment is isolated from production.
- Confirm a rollback/export backup exists for the disposable test spreadsheet.
- Confirm no live student/parent credentials are used.
- Keep Firestore rules deny-by-default and do not create a public bucket or enable paid services.
- Do not enable preview mode publicly.
- Fix or explicitly contain the Exambro, fast-init, tenant-scoped cache, and parent-linkage risks before any public release.

## Changes made

- Added this audit/test-plan document only to the existing GitHub work branch.
- No GAS source, HTML, spreadsheet, Firestore data/rules, secrets, or deployment settings were modified.
- No runtime test was executed because no authorized GAS staging execution interface is available in this session.

## Next gate

Phase 11X should be a controlled staging test harness design and source-level remediation plan. Actual runtime execution requires the user to provide/authorize a staging-only execution path (for example, a dedicated staging Apps Script test runner) and confirm the target spreadsheet is disposable. Do not ask for or store passwords, tokens, API keys, or service-account JSON.
