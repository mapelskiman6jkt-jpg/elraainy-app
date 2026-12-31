# EL-RAAINY Phase 11Y — Minimum Safe Remediation Map

Date: 2026-12-31  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: remediation design based on Phases 11I–11X. This is not an implementation patch. No source runtime, spreadsheet, Firestore, or deployment was changed.

## Objective

Stop adding broad audit-only phases and convert the findings into a minimal, ordered change plan. Preserve existing roles and UI where possible. All changes must be staged, reviewed, and tested before production authorization.

## Priority 0 — Freeze unsafe entry points before public release

| ID | Area | Minimum safe change | Acceptance evidence |
|---|---|---|---|
| Y-P0-01 | Exambro bootstrap | Replace name/class-only admission with server-side validation against an active student record, immutable student ID, school ID, and a verifiable admission factor. Never accept client-supplied school/name as identity proof. | Invalid, unknown, duplicate, and foreign-school identities are rejected; valid synthetic student resolves to one immutable record. |
| Y-P0-02 | Public fast-init | Validate school status and derive school scope from an authorized bootstrap capability; return only an explicit allowlisted public configuration object. | Unknown/inactive school rejected; response schema contains no private/student/staff data. |
| Y-P0-03 | Pipeline cache | Cache key includes tenant ID + immutable student/user ID + schema version. Perform authorization and tenant resolution before cache lookup. | Same-name users across two tenants never share cache entries. |
| Y-P0-04 | Humas cache | Cache key includes tenant ID + schema version; filter each source row by tenant before constructing/caching response. | School A cache warm-up cannot affect School B response. |
| Y-P0-05 | Tenant gateway | Remove client-supplied tenant as authority. Derive tenant from verified session; reject mismatches in all nested payloads and all tenant-bound operations. | Nested foreign IDs and missing/alternate tenant formats cannot cross tenant boundary. |

## Priority 1 — Establish immutable identity and relationships

| ID | Area | Minimum safe change | Acceptance evidence |
|---|---|---|---|
| Y-P1-01 | User session | Add immutable user ID and tenant ID to the server-created session; do not infer identity from display name. | Session payload maps to one master account record. |
| Y-P1-02 | Student identity | Resolve student to stable `Siswa_ID` plus tenant ID at admission/login; reject duplicate or ambiguous matches. | Duplicate names in different schools remain distinct. |
| Y-P1-03 | Parent-child link | Add explicit relationship record keyed by parent ID + student ID + tenant ID. Treat name/class as display fields only. | Parent can only access linked student IDs in same tenant. |
| Y-P1-04 | Legacy reconciliation | Produce an exception report for parent/student links that cannot be safely mapped. Require manual review; do not auto-attach by name. | No ambiguous legacy relation is silently migrated. |

## Priority 2 — Repair high-risk legacy operations

| ID | Area | Minimum safe change | Acceptance evidence |
|---|---|---|---|
| Y-P2-01 | Password storage | Stop plaintext password writes; introduce a reviewed password-hash/credential migration and reset flow. Never migrate plaintext values into Firestore. | Password values absent from new records/logs; login works with secure verifier. |
| Y-P2-02 | Password reset | Scope target account by tenant and immutable user ID; use one-time reset flow; never return a default password in API response. | Cross-tenant username collision cannot reset another school's account. |
| Y-P2-03 | Parent registration | Verify student ID + tenant + approved guardian proof; remove name-only global student search. | Parent registration cannot attach to another tenant or wrong child. |
| Y-P2-04 | Sensitive BK/Humas/attendance | Apply tenant and role filters at source-row selection, not only response redaction. | Negative tests show no foreign-school rows. |
| Y-P2-05 | Audit log | Derive tenant and actor from verified session; do not accept arbitrary tenant ID or silently swallow all write failures. | Audit records are attributable and failed writes are detectable. |
| Y-P2-06 | Support ticket | Add per-session/tenant rate limit, strict field limits, abuse controls, and safe attribution. | Repeated requests are throttled without exposing other tickets. |

## Priority 3 — Prepare Firestore adapter only after legacy boundary is safe

1. Define a canonical tenant/user/student/parent relationship schema.
2. Keep Firestore rules deny-by-default. GAS remains the trusted server boundary; no browser Firestore writes.
3. Use a least-privilege server identity and verify the actual GAS OAuth scopes/permissions.
4. Build a read-only synthetic-data adapter first; do not migrate real records.
5. Add idempotency/version checks and audit logging before write operations.
6. Run the complete Phase 11X test catalogue against the staging deployment.
7. Reconcile legacy records and obtain explicit approval before any real-data migration.

## Minimal source change boundaries

- Do not replace `doGet` or the HTML Service routing.
- Do not broadly rewrite `google.script.run` or frontend call sites in one pass.
- Do not alter unrelated role names, UI, sheets, or feature workflows.
- Keep each change narrowly scoped to the specific function and helper required.
- Do not change `HAK_AKSES_` globally until each affected role/function has a regression matrix.
- Do not delete or rename legacy sheets such as `AUDIT_LOG`; first prove their usage and ownership.
- Keep the existing production and main branch untouched.

## Suggested patch sequence

1. **Patch A:** Add centralized tenant/session identity helpers and unit-style tests using synthetic objects only. Do not switch callers yet.
2. **Patch B:** Update session construction and Exambro admission to include immutable identity; reject unsupported legacy admission rather than silently falling back to names.
3. **Patch C:** Scope pipeline and Humas cache keys and source-row filtering by tenant.
4. **Patch D:** Harden fast-init allowlist and tenant validation.
5. **Patch E:** Harden parent-child mapping and parent-facing queries.
6. **Patch F:** Repair sensitive direct-call operations and audit logging.
7. After each patch: inspect diff, run static checks, run isolated staging tests, and record before/after evidence. Do not combine patches if a test failure cannot be attributed to one change.

## Dependencies and blockers

- The reviewed GAS source is a staging/copy snapshot, but exact live staging deployment/version and spreadsheet binding are not verified.
- No Apps Script execution tool is available in the current session; runtime test execution is still blocked.
- The source's student sheet header snapshot does not prove a complete, unique, immutable tenant mapping for every legacy student row.
- Parent-child relationships cannot be auto-migrated safely from display names alone.
- Firebase Firestore remains deny-by-default; no bucket or paid service is required for this remediation design.

## Phase status

- Phase 11X: test catalogue designed and committed; runtime tests NOT RUN.
- Phase 11Y: remediation map designed; code patches NOT STARTED.
- Phase 11 major gate: remains open until the staging GAS↔Firestore path is implemented and tested.
