# EL-RAAINY Phase 11P — Login, Session, and Tenant Identity Trace

**Status:** Read-only source audit; no GAS, spreadsheet, Firestore, or production changes.  
**Source inspected:** staging/copy Code(1).gs, 8,008 lines, retrieved from the user's Library.  
**Work branch:** work/elraainy-firebase-migration-prep

## Executive result

The inspected source uses MASTER_PENGGUNA as the primary account table for ordinary login. Users is not the account table read by verifikasiLogin_ in the inspected login path. Login accepts a school ID supplied to userProsesLogin(idSekolah, username, password, roleKategori), checks the requested school against the account row (with a legacy blank-tenant fallback for the original school), then stores that requested school ID in a server-side session.

A token-based gateway, panggilAman(token, nama, args), reads that session, checks role permissions, sets the active school context, and invokes the selected function. This is a meaningful authorization layer, but it is not yet a complete tenant-isolation boundary: several downstream functions still need row-level tenant checks, and the gateway's school-argument guard only recognizes strings beginning with SCH-.

## Evidence and findings

### 1. Login source and school binding

- userProsesLogin is at approximately line 1347. It accepts idSekolah from its caller, sets the active school context, calls verifikasiLogin_, and on success calls pasangSesi_.
- verifikasiLogin_ is at approximately line 1360 onward. It reads MASTER_PENGGUNA (with fallback sheet names PENGGUNA and USERS) and compares username, password, role, and tenant.
- For ordinary accounts, milikSekolah is true only when the account row's tenant equals the requested school ID. A blank tenant value is treated as belonging to the original school (idSekolahAwal_(), currently SCH-10304050). This legacy exception must be preserved during migration until all blank-tenant accounts are accounted for.
- School status is checked by statusSekolah_. If the master school sheet contains rows, an unknown school returns null and is rejected. If the master sheet has no data rows, the function defaults to AKTIF; this fallback is a fail-open condition if the school master is ever empty.
- Super Admin credential handling is a separate built-in/script-properties path and bypasses the ordinary school-status check. That behavior must be intentionally mapped to the future platform-wide administrator model, not accidentally treated as an ordinary tenant account.

### 2. Session lifecycle

- Session duration is UMUR_SESI_DETIK_ = 21600 (six hours), near line 116.
- pasangSesi_ stores idSekolah, role, name, username, task, account row index, and credential-change requirement in the session, then returns an opaque token to the client.
- tulisSesi_ and bacaSesi_ store/retrieve sessions using CacheService.getScriptCache() under ELR_SESI_<token> (around lines 306–317).
- The token is generated from two UUIDs. Logout removes the corresponding cache entry.
- panggilAman (around lines 426–450) requires a valid session token, rejects expired sessions and accounts that must change their initial credentials, checks role permission, restores the session's school context, and then invokes the requested function.
- Google documents Script Cache as common to all users of a script, whereas User Cache is user-scoped. A shared Script Cache is not automatically a vulnerability when each session is keyed by a high-entropy bearer token; however, the token itself is a bearer credential and must never be exposed in logs, URLs, or shared client storage. Session revocation and cache expiry need explicit testing.

### 3. Authorization gateway limitations

- panggilAman uses the HAK_AKSES_ allowlist for ordinary functions. A role wildcard exists in that map and was documented in earlier Phase 7 findings; it remains a critical review item.
- The gateway rejects a supplied argument only when it is a string matching ^SCH- and different from the session's school. It does not reject tenant identifiers in other formats, IDs embedded in objects, or missing tenant arguments. Therefore this is only a supplementary guard, not a replacement for row-level tenant authorization inside every data function.
- The gateway sets ELR_IZIN_ and ELR_SESI_AKTIF_ before dispatch. wajibIzin_ checks only the execution-local ELR_IZIN_ flag; it does not independently verify a token or user. The security boundary therefore depends on all protected UI calls being routed through the gateway, with explicit exceptions for login/bootstrap and other public flows. All direct-call paths must be inventoried before migration.

### 4. Exambro and parent registration exceptions

- userSesiExambro(idSekolah, nama, kelas) creates a student-role session after checking only that a name is present (around lines 389–395). It does not verify a roster entry, student credential, one-time code, or school status in this function. It is a separate low-assurance entry path and must not be mapped to a full authenticated student account without additional controls.
- daftarOrangTua_ (around lines 1455–1464) searches the student table by NISN or name without confirming that the matched student belongs to the requested school. It then stores the submitted parent password in two account columns in plaintext. This path is not ready for public multi-tenant onboarding.
- ortuGetDaftarAnak (around lines 5997 onward) scans parent accounts and student data. Its row-level tenant checks and parent-child relationship validation need a dedicated continuation audit.

### 5. Password lifecycle issues

- Ordinary login compares the supplied password directly with pass_aktif or pass_awal stored in MASTER_PENGGUNA; this is plaintext comparison in the inspected code.
- adminSimpanPenggunaBaru writes the initial password to both password columns.
- adminResetPasswordPengguna searches by username only, without visibly constraining the matched account row to the caller's idSekolah; it resets the password and returns the default password in its response. Although the router allowlists this function for Admin Sekolah, the function itself needs a verified session-school comparison and a non-disclosing reset flow.
- The legacy account migration must not copy plaintext passwords into Firestore. A controlled credential reset/re-enrollment strategy is required; no password values were read or exposed during this audit.

## Migration gates before implementing the GAS–Firestore adapter

1. Define a verified identity contract: immutable user ID, tenant ID, normalized role, account status, and session/token identity.
2. Resolve legacy blank tenant IDs for accounts and confirm the SCH-10304050 fallback before any data migration.
3. Replace plaintext password storage with a secure password-verification and reset design; do not migrate plaintext password columns.
4. Ensure every public request is routed through an authenticated gateway, except explicitly designed public onboarding/login endpoints.
5. Make tenant authorization server-derived from the verified session, not from caller-provided idSekolah.
6. Add row-level tenant checks to all read/write functions, including Humas, BK, parent/student, exam/attendance, document, and reset-password paths.
7. Separate Exambro's limited unauthenticated identity from fully authenticated student sessions.
8. Add tests for cross-tenant reads/writes, malformed/legacy tenant IDs, expired/revoked tokens, role escalation, and simultaneous requests for different schools.
9. Only after these gates pass should the Firestore adapter be implemented and tested in staging.

## Explicitly not changed

- No edits to Code(1).gs or any GAS project.
- No spreadsheet values, formulas, sheets, or permissions changed.
- No Firestore collections, documents, rules, or API settings changed.
- No GitHub main-branch or production deployment.
- No credentials, API keys, password values, PINs, or student personal records were copied into this report.

## Progress

Major project stages remain **10/15 complete (66.7%)**. Stage 11 (GAS/Firebase backend adapter and integration) remains in progress. This Phase 11P audit is a substep only; it does not count as completion of Stage 11.
