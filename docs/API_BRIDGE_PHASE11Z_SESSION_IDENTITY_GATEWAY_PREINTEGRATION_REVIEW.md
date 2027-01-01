# EL-RAAINY Phase 11Z — Session identity and gateway pre-integration review

Date: 2027-01-01
Branch: `work/elraainy-firebase-migration-prep`
Source reviewed: staging snapshot `Code(1).gs` (SHA-256 previously recorded; no source changes made).

## Confirmed code facts

1. `verifikasiLogin_` returns `userInfo.idUser` for ordinary master-user accounts.
2. `pasangSesi_` currently creates a session object containing school, role, display name, username, task, row index, bootstrap-key marker, and credential-change flag. It does **not** copy `userInfo.idUser` into the session.
3. Built-in/bootstrap identities and Exambro identities do not consistently have a stable account/student ID.
4. `panggilAman` retrieves the session from Script Cache, checks session state and role permission, sets active execution context, and only then invokes the named function.
5. The existing gateway tenant guard checks only top-level string arguments with the `SCH-` prefix. It skips all tenant checks for Super Admin.
6. The gateway does not currently validate that the session's `idSekolah` is non-empty and canonical before setting active tenant context.
7. `userProsesLogin` accepts a caller-supplied school ID before verification. The verifier does compare ordinary account tenant values to that requested school, but the caller-selected school is still part of the login boundary and must be reconciled with the registered school master.
8. `statusSekolah_` returns `AKTIF` when the school master sheet has no data rows. This is a legacy fail-open behavior and must not be inherited by new school onboarding.
9. `userSesiExambro` creates a Siswa session from caller-supplied name, school, and class without proving a unique student record.
10. `userSesiPratinjau` creates a preview session and must remain explicitly segregated from real user sessions.

## Patch B implementation boundary

Patch B should be split into two independently testable changes rather than one large gateway rewrite.

### B1 — Session identity enrichment (ordinary authenticated accounts only)

- When `hasil.userInfo.idUser` is a non-empty stable ID, copy it into the server-side session as a normalized immutable `userId`.
- Preserve existing `idSekolah`, role, username, display name, task, rowIndex, and credential-change semantics.
- Do not fabricate IDs for Super Admin bootstrap, preview, or Exambro sessions.
- Mark session identity type explicitly (for example, `identityType: 'MASTER_USER'`, `'SUPER_ADMIN_BOOTSTRAP'`, `'PREVIEW'`, or `'EXAMBRO_UNVERIFIED'`) only after confirming existing consumers do not depend on exact session object shape.
- Never treat username, display name, row index, or class as an immutable identity substitute.
- Do not change password verification or legacy credential behavior in the same patch.

### B2 — Gateway tenant precondition

- After reading a session and before role-gated target invocation, require a valid non-empty session tenant for every tenant-bound operation.
- Keep role permission checks intact.
- Validate payload tenant fields against the tenant from the server session; never use a payload tenant as the expected value.
- For ordinary roles, reject any mismatch at any nested payload depth.
- For Super Admin, retain existing cross-tenant capability only through an explicit per-function allowlist, with an audit event and dedicated tests. Never make cross-tenant permission a global bypass.
- Exempt only operations proven to be tenant-neutral (for example, a strictly allowlisted health check); do not infer exemption from a missing tenant field.
- Reject Exambro and preview sessions from functions that require authenticated immutable account/student identity.

## Required regression tests before B2 is integrated

- A normal account with a stable `idUser` gets the same ID stored in its session.
- A normal account with a missing `idUser` does not receive a fabricated ID and is blocked from identity-dependent operations.
- Preview and Exambro session types remain distinguishable and cannot impersonate a master user.
- Empty or malformed session tenant is rejected before target invocation.
- Nested tenant mismatch is rejected before target invocation.
- Same-tenant payload succeeds for a permitted role/function.
- Super Admin cross-tenant access succeeds only for an explicitly allowlisted function and is audited; all other cross-tenant calls reject.
- Existing role permissions and unrelated workflows remain unchanged.
- No real sheet rows or student/parent data are required; use synthetic fixtures only.

## Explicit blockers

- Patch A GAS runtime suite remains NOT RUN.
- Actual frontend payload shapes for every tenant-bearing route have not yet been captured as runtime fixtures.
- The legacy empty-school-master fail-open behavior needs a migration-safe policy before enabling additional tenants.
- Exambro cannot be made secure by adding a session field alone; student record resolution and an admission factor are separate work.

## Status

- This is a static review and implementation plan only.
- No GAS source, Apps Script deployment, spreadsheet, Firestore, or production data was changed.
- Patch B implementation: NOT STARTED.
- Major project progress remains 10/15; Phase 11 remains open.
