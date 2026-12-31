# EL-RAAINY Phase 11U — Backend Gate Cross-Check for Direct Frontend Calls

Date: 2026-12-31  
Repository: `mapelskiman6jkt-jpg/elraainy-app`  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: Read-only cross-check of selected direct frontend calls from the related combined source snapshot against the staging/copy GAS source `Code(1).gs` in the Library.

## Executive result

The direct `google.script.run` calls identified in Phase 11T are a real frontend architecture inconsistency, but the selected Admin Sekolah backend functions inspected here call `wajibIzin_()`. In the inspected GAS source, `wajibIzin_()` rejects execution unless `ELR_IZIN_` is true, and the ordinary direct Admin functions do not set that flag themselves. The authenticated `panggilAman(token, nama, args)` gateway sets the flag only after it validates the session, role permission, tenant argument boundary, and self-data constraints.

Therefore, for the inspected functions, a direct browser call is expected to fail closed in a fresh Apps Script server invocation rather than bypass the gateway. This is a functional integration defect and a dangerous pattern to preserve, but it is not evidence that those particular calls currently bypass authentication.

## Backend functions cross-checked

| Direct frontend target | Backend guard observed | Preliminary result |
|---|---|---|
| `adminGetSemuaDataSiswaMultiTab` | Calls `wajibIzin_()`, then `pakaiSekolah_(idSekolah)` | Direct call lacks the gateway-established permission context; expected to reject. Also accepts caller-supplied school ID once invoked through a permitted context, so tenant/session binding must remain enforced at gateway. |
| `adminSimpanJadwalKbm` | Calls `wajibIzin_()`; writes caller-supplied `idSekolah` | Expected to reject when called directly; when routed through gateway, school identity must be checked against session. |
| `adminSimpanKalenderAkademik` | Calls `wajibIzin_()`; writes caller-supplied `idSekolah` | Same conclusion. |
| `adminSimpanPenggunaBaru` | Calls `wajibIzin_()`; appends account and stores password in two fields | Expected to reject directly; credential storage is a separate critical redesign issue. |
| `adminResetPasswordPengguna` | Calls `wajibIzin_()`; searches username across the user sheet and returns the default password in its response | Expected to reject directly; even through gateway, row ownership/tenant scoping and secret-return behavior are unsafe and need correction. |

## Relevant gateway behavior

The inspected `panggilAman(token, nama, args)`:
1. Reads and validates the session token.
2. Rejects expired/missing sessions and accounts that must change credentials.
3. Checks the role against `HAK_AKSES_` (with additional read exceptions).
4. Sets `ELR_IZIN_ = true` and the active session context.
5. Sets active school from the verified session.
6. Checks school arguments against the session for non-Super Admin roles.
7. Applies student/parent own-data constraints before invoking the function.

The inspected `wajibIzin_()` throws `AKSES_DITOLAK` unless `ELR_IZIN_` is true. The selected Admin functions call this guard before their work.

## Important distinction: not all direct calls have been cleared

This cross-check covers only the selected Admin functions above. It does not establish the safety of every direct target in the 24-occurrence snapshot, including Exambro/assessment functions, login/session bootstrap, preview, or any public endpoint that deliberately sets `ELR_IZIN_ = true`. Those require separate checks.

## Separate security defects remain

Even though the selected direct Admin calls appear fail-closed, the backend functions themselves still contain issues that must be addressed before public multi-tenant use:
- Caller-provided `idSekolah` is written into data by several functions.
- `adminResetPasswordPengguna` finds a username without a visible tenant condition and returns the default password.
- `adminSimpanPenggunaBaru` writes plaintext password values into both password columns.
- The tenant/session boundary must be enforced at the gateway and at sensitive row lookup/update boundaries; `wajibIzin_()` alone is not authorization.

## No changes made

This is a read-only static audit. No GAS source, HTML, spreadsheet, Firebase rule, collection, or deployment was modified. No function was executed or probed.

## Next work (Phase 11V)

1. Enumerate all direct targets in the combined frontend snapshot, including Exambro and public bootstrap functions.
2. Cross-check each target against the exact staging GAS function for: public flag-setting, `wajibIzin_`, token/session validation, role, tenant, row ownership, and secret exposure.
3. Reconcile the snapshot against the actual current staging HTML files or a fresh source export.
4. Produce a prioritized, minimal remediation plan before any patch.
5. Keep Firebase deny-by-default until a reviewed server-side adapter and identity model are ready.

## Stage gate

Major project progress remains **10/15**. Stage 11 is still ongoing; no GAS↔Firestore integration test has passed. No deployment or production change is authorized by this audit.
