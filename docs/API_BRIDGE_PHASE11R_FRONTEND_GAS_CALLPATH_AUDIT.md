# EL-RAAINY Phase 11R — Frontend-to-GAS Call Path and Gateway Bypass Audit

**Status:** Read-only audit. No GAS, spreadsheet, Firestore, or production changes.  
**Backend source:** staging/copy Code(1).gs (8,008 lines).  
**Frontend evidence:** user Library document "kode elRaainy apps salinan.docx" (contains extracted Index/Admin HTML and scripts; treated as a related source snapshot, not proof that every HTML file exactly matches the current GAS copy).  
**Branch:** work/elraainy-firebase-migration-prep

## Executive result

The frontend evidence shows two call patterns:
1. An elrRun() wrapper sends most calls through panggilAman(token, nama, args), while a small explicit allowlist is called directly.
2. Admin-page code also contains direct google.script.run calls to backend functions, including data reads and writes.

This means the frontend is not consistently routed through the gateway. A direct google.script.run call is not inherently an authorization bypass if the target function independently authenticates the request. However, several source functions rely on the execution-local ELR_IZIN_ flag, and other public functions set that flag themselves. This pattern requires function-by-function review; the client-side wrapper alone cannot be treated as the security boundary.

Google's official HTML Service documentation confirms that google.script.run can invoke server-side functions, and that functions ending in an underscore are private and cannot be called from the client. Public top-level functions must therefore enforce their own authorization. Reference: https://developers.google.com/apps-script/guides/html/communication

## Evidence

### 1. Gateway wrapper and explicit direct-call allowlist

In the extracted frontend snapshot, elrRun() creates a Proxy wrapper around google.script.run. Its direct-call allowlist includes:
- userProsesLogin
- userGantiKredensialMandiri
- userDaftarOrangTuaMandiri
- sekolahGetFastInitBundle
- kirimTiketBantuan
- userSesiPratinjau
- userSesiExambro
- userKeluarSesi

All other calls through that wrapper are routed to panggilAman(elrToken(), nama, args).

The same wrapper pattern appears more than once in the extracted HTML snapshot (around document lines 8073, 15991, and 16619). These may represent different embedded page/script contexts; exact deployment composition needs confirmation from the actual GAS HTML file inventory.

### 2. Direct calls found in Admin page scripts

The extracted Admin HTML contains direct google.script.run calls, outside elrRun(), including:
- adminGetMasterKonfigurasiLengkap(GLOBAL_SCH_ID)
- adminSimpanJadwalKbm(...)
- adminSimpanKalenderAkademik(...)
- adminSimpanGeofencing(...)
- adminSimpanTemplateDokumen(...)
- adminSimpanPeriodeAkademik(...)
- adminSimpanAturanRaker(...)
- adminSimpanPenggunaBaru(...)
- adminResetPasswordPengguna(...)

Additional direct calls appear in student management handlers, including prefetch, save, delete, file import, text import, and Drive import. This list is a sample of the matches retrieved, not a claim that every direct call in every HTML file has been enumerated.

### 3. Backend authorization model

In Code(1).gs:
- panggilAman(token, nama, args) reads the server-side session, checks expiry/credential-change state, checks HAK_AKSES_, restores ELR_SESI_AKTIF_ and ELR_SEKOLAH_AKTIF_, and invokes the selected function (around lines 427–450).
- wajibIzin_() only checks whether ELR_IZIN_ is true (around line 279); it does not itself validate a token, role, or tenant.
- The default ELR_IZIN_ value is false.
- Some public top-level functions set ELR_IZIN_ = true themselves, including userProsesLogin, userGantiKredensialMandiri, userDaftarOrangTuaMandiri, sekolahGetFastInitBundle, userSesiPratinjau, userSesiExambro, kirimTiketBantuan, and doGet. These functions are intentionally or effectively directly callable and must be assessed individually.
- userSesiExambro is an unauthenticated/low-assurance entry path and was already identified in Phase 11P.
- sekolahGetFastInitBundle accepts a caller-supplied idSekolah and sets active tenant context; its public exposure and data minimization must be reviewed.
- userGantiKredensialMandiri validates the session token, but the caller-supplied idSekolah is also used later in its flow. It must reject a mismatch against sesi.idSekolah and derive the tenant from the session.
- userDaftarOrangTuaMandiri delegates to the previously identified parent registration flow, which does not tenant-scope the student match and stores plaintext password values.
- kirimTiketBantuan is a public intake route and needs rate limiting, input controls, and tenant attribution rules.
- userSesiPratinjau is gated by PRATINJAU_AKTIF_, which is false in the inspected source by default; it still needs a release-time guard and should not become a public impersonation path.

### 4. Security interpretation

The presence of direct google.script.run calls is a confirmed frontend architecture inconsistency. Whether a specific direct call is exploitable depends on its backend implementation:
- Functions that call wajibIzin_() but do not set ELR_IZIN_ themselves should reject an unauthenticated direct invocation under a fresh execution.
- Functions that set ELR_IZIN_ = true themselves must not rely on wajibIzin_() as their only authorization control.
- Functions invoked through panggilAman still need row-level tenant validation; gateway role checks alone do not repair the Phase 11I–11Q findings.
- Client-side tokens in sessionStorage are bearer credentials. The backend must remain authoritative and must never trust role or tenant values supplied by the browser.

No exploit was executed. No requests were sent to a live deployment.

## Required remediation gates

1. Inventory every HTML file actually deployed by the staging GAS project and map every google.script.run call to its server function.
2. For each public callable function, classify it as public bootstrap, login, logout, narrowly scoped onboarding, or authenticated business operation.
3. Remove ELR_IZIN_ = true as a general authorization shortcut. Protected operations must validate a server-side session and derive tenant/role from that session.
4. Move privileged operations behind one server-side dispatcher or private functions; do not rely on a client-side Proxy to enforce authorization.
5. Keep only minimum public endpoints exposed; make implementation helpers private with trailing underscores where feasible.
6. Make userGantiKredensialMandiri derive and validate tenant from the token session.
7. Redesign parent self-registration, Exambro, preview, public fast-init, and support-ticket flows with explicit threat models and abuse controls.
8. Confirm all Admin page actions are routed through the authenticated gateway or protected by equivalent server-side session checks.
9. Add negative tests that call sensitive functions directly without a token, with an expired token, with a different tenant ID, and with a lower-privilege role.
10. Repeat the callsite inventory against the actual staging GAS HTML files before applying any code changes.

## Explicitly not changed

- No Code(1).gs or HTML source edits.
- No GAS staging or production deployment.
- No spreadsheet edits or data migration.
- No Firestore collections, documents, rules, or API configuration changes.
- No main-branch changes.
- No secrets or personal records included.

## Progress

Major project stages remain **10/15 complete (66.7%)**. Stage 11 remains in progress. Phase 11R is an audit substep only; it does not complete the GAS–Firestore adapter or integration.
