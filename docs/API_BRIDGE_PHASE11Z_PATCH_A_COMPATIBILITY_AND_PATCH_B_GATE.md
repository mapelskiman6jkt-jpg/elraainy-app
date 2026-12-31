# EL-RAAINY Phase 11Z — Patch A compatibility review and Patch B gate

Date: 2026-12-31
Branch: `work/elraainy-firebase-migration-prep`
Scope: read-only static compatibility review of Patch A against the staged GAS source snapshot. No GAS source, spreadsheet, Firestore, production deployment, or live data was changed.

## Evidence reviewed

- Staged source snapshot: `Code(1).gs`, 8,007 lines; SHA-256 recorded in the Patch A report.
- Patch A helper file: `gas/patches/phase11Z_identity_tenant_helpers.gs`.
- Relevant source functions: `pasangSesi_`, `buatSesi_`, `userSesiExambro`, `panggilAman`, and the existing tenant argument guard.

## Static compatibility findings

### 1. Session tenant field is compatible, but immutable identity is not yet established

- `pasangSesi_` already stores `idSekolah` and `role` in the server-side session.
- Ordinary account login results may expose `userInfo.idUser`, but bootstrap identities do not consistently expose a stable account ID.
- `userSesiExambro` creates a session from caller-provided school, name, and class and does not resolve a unique student record.
- Therefore Patch A's session-tenant helper can be evaluated against ordinary authenticated sessions, but it must not be treated as solving user/student identity or making Exambro safe.

### 2. Super Admin behavior needs a deliberate compatibility decision

- Existing `panggilAman` permits Super Admin to pass the current simple school-argument check.
- Patch A denies cross-tenant access by default and permits it only when a caller explicitly passes `allowSuperAdminCrossTenant: true`.
- A blanket call to Patch A from the gateway would change existing Super Admin behavior. Integration must be operation-specific, permission-gated, logged, and covered by positive and negative tests. Do not grant the option globally.

### 3. Recursive payload validation is fail-closed and may reject legacy optional fields

- Patch A recursively checks known tenant property names, including nested objects and arrays.
- A present tenant property with an empty, null, numeric-invalid, or otherwise malformed value is rejected. This is safer than silently accepting it, but may expose legacy payloads that include optional blank tenant fields.
- Before wiring it into the shared gateway, inventory actual argument shapes for each protected function and test them. Do not weaken validation merely to make legacy calls pass; resolve each exception with an explicit schema decision.

### 4. Gateway validation must occur before invoking the target function

- Existing `panggilAman` loads the server-side session, checks role permissions, sets execution context, and then invokes the named function.
- A future tenant assertion belongs after session and role authorization and before any target function or data/cache access.
- The gateway currently accepts only top-level string arguments matching the `SCH-` prefix in its legacy guard. Patch A can close nested-field gaps, but only when the expected tenant is derived from the server session.
- Do not derive the expected tenant from `args`.

### 5. Login and public bootstrap are separate boundaries

- `userProsesLogin` currently accepts caller-supplied `idSekolah` before creating a session. The tenant/session assertion after login cannot retroactively prove that login selected the correct tenant.
- `sekolahGetFastInitBundle` and `userSesiExambro` are public/bootstrap paths and need their own tenant-status and identity verification. They must not be considered protected merely because `panggilAman` is hardened.

## Patch B decision gate

Do not modify `pasangSesi_` or `panggilAman` yet. First run Patch A's pure synthetic suite in a disposable Apps Script staging copy and record its exact return value. Then prepare narrowly scoped Patch B changes with these acceptance tests:

1. Existing valid ordinary login session retains its tenant and role and can call an allowed same-tenant function.
2. Missing/invalid session tenant is rejected before target invocation.
3. Top-level and nested foreign tenant IDs are rejected before target invocation.
4. Same-tenant nested tenant IDs are accepted.
5. Super Admin cross-tenant behavior is tested only for explicitly approved operations; all other operations reject.
6. Exambro session is rejected from privileged operations and cannot be used as proof of a student identity.
7. Login/bootstrap with unknown or inactive school is rejected; no empty-master-sheet fail-open path is accepted for new tenant onboarding.
8. Existing role permissions and unrelated function behavior remain unchanged.

## Required runtime evidence before code integration

Run `elrSecRunPatchATests_()` in the disposable staging Apps Script project. Expected result: `failed: 0`; capture the returned object, not credentials or student data. If the function is not present in that staging copy, add only the Patch A helper file to the disposable copy and run it there. Do not deploy.

## Status

- Patch A: committed to work branch; static review complete; GAS runtime test NOT RUN.
- Patch B: NOT IMPLEMENTED; blocked on Patch A staging runtime result and argument-shape compatibility inventory.
- Firebase: Firestore rules remain deny-by-default; no data or collections changed.
- Major progress remains 10/15. Phase 11 remains open.
