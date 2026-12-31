# EL-RAAINY Phase 11T — Extended Frontend Call-Path Snapshot Audit

Date: 2026-12-31  
Repository: `mapelskiman6jkt-jpg/elraainy-app`  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: Read-only review of Library source snapshot `kode elRaainy lengkap(3).docx` and HTML artifacts found in Library. This is not a live deployment inspection.

## Executive result

The frontend-to-GAS gateway inconsistency reported in Phase 11R is corroborated by the larger source snapshot. The snapshot contains a Proxy-based `elrRun()` wrapper for most role-portal calls, but also contains direct `google.script.run` calls in the Admin Sekolah code and student exam flow. The current deployed GAS HTML composition and live deployment settings remain unverified.

No code, GAS deployment, spreadsheet, Firestore rules, or production data were changed.

## Evidence and provenance

Library file `kode elRaainy lengkap(3).docx` was searched and read as a combined code/document snapshot. It includes labeled HTML section names and extracted source fragments. It is related source evidence, not proof that every fragment is the exact currently deployed HTML version.

A separate Library search found standalone files named `Index.html`, `Super_Admin.html`, `Super_Admin(1).html`, `Super_Admin(2).html`, and `ELRAAINY_Super_Admin_MultiKey.html`. Files.read for these standalone HTML items returned only extracted interface text (not usable JavaScript/source code); literal searches for `google.script.run` and `elrRun` returned zero matches. Therefore these standalone items could not be used to verify their runtime callsites.

Searches did not locate standalone files named `Admin_Sekolah.html` or `Portal_Orang_Tua.html` in the available Library results. Their absence from search results does not prove the files do not exist elsewhere.

## Confirmed snapshot findings

### 1. Proxy gateway exists

The snapshot contains `function elrRun()` and a Proxy that intercepts function-name property access. The gateway code maintains success/failure handlers and dispatches calls through the shared wrapper. The earlier Phase 11R audit established that the intended protected route is `panggilAman(token, nama, args)`; this report does not independently prove every branch of the Proxy because the extracted read window was partial.

The wrapper's direct/open allowlist previously identified in the snapshot is:
- `userProsesLogin`
- `userGantiKredensialMandiri`
- `userDaftarOrangTuaMandiri`
- `sekolahGetFastInitBundle`
- `kirimTiketBantuan`
- `userSesiPratinjau`
- `userSesiExambro`
- `userKeluarSesi`

### 2. Direct GAS calls in Admin Sekolah

The larger snapshot contains direct `google.script.run` calls outside `elrRun()`, including:

- `adminGetSemuaDataSiswaMultiTab(GLOBAL_SCH_ID)` — student prefetch.
- `userProsesLogin(GLOBAL_SCH_ID, u, p, 'Admin Sekolah')` — Admin login.
- `adminSimpanJadwalKbm(GLOBAL_SCH_ID, form)`.
- `adminSimpanKalenderAkademik(GLOBAL_SCH_ID, ...)`.
- Direct save calls for geofencing, document templates, academic period, and meeting/work-program rules.
- `adminSimpanPenggunaBaru(GLOBAL_SCH_ID, form)`.
- `adminResetPasswordPengguna(GLOBAL_SCH_ID, uname)`.
- Additional direct student save/delete/import calls (file, text, and Drive).

The snapshot contains 24 occurrences of the literal `google.script.run`; this is an occurrence count in that document snapshot, not a deduplicated function count or a count of the deployed app.

### 3. Student exam flow also has direct calls

The snapshot shows direct `google.script.run` calls in the Exambro/assessment section, including loading exam questions and submitting answers. These must be checked against the server-side public-function boundary and student-session validation, rather than assuming that the Admin findings are the only bypasses.

### 4. Security implications

A direct `google.script.run` call bypasses the frontend Proxy wrapper. It does not by itself prove unauthorized access: the backend function may still enforce its own authentication and authorization. However, the source snapshot plus the previously audited GAS behavior means every directly exposed function needs a server-side review for:
- valid session/token and role authorization;
- tenant identity derived from verified session rather than caller-supplied `GLOBAL_SCH_ID`;
- row-level tenant checks on reads, updates, deletes, and imports;
- safe handling of password reset and account creation;
- rate limits and input validation for public entry points.

The existing findings on public web-app exposure, script-wide cache, weak student Exambro session creation, and missing tenant checks remain open until corrected and tested.

## Limitations

1. No current live staging HTML source was obtained in a form that exposes JavaScript source.
2. The combined DOCX snapshot may contain older or mixed code fragments.
3. No direct-call target in this report has been executed or probed.
4. Backend authorization for each direct call has not yet been exhaustively re-audited in this phase.
5. Live Apps Script deployment settings have not been independently read from the staging deployment.

## Next required work (Phase 11U)

1. Obtain/export the current staging HTML source (or a current complete source bundle) for Admin Sekolah, Super Admin, parent, student, and relevant portal pages.
2. Reconcile each page/version against the current staging `Code.gs` and identify exact deployed file composition.
3. Build a deduplicated inventory of every direct `google.script.run` target and every `elrRun()` target.
4. Trace each direct target to its backend function and classify its own session, role, tenant, and row-level authorization.
5. Only after the inventory is complete, propose minimal staged fixes. No production changes or deployment without explicit approval.

## Stage gate

Major project progress remains **10/15**. Stage 11 (GAS/Firebase adapter and integration) is still in progress. This audit is not an integration test and does not advance the major-stage count.

Firestore remains deny-by-default. No Firestore collection, document, or rule was changed.
