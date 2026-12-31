# EL-RAAINY Phase 11X — Controlled Staging Test Harness and Execution Gate

Date: 2026-12-31  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: test-harness design and execution preflight only. No Apps Script endpoint was invoked. No spreadsheet, Firestore, deployment, or production configuration was changed.

## 1. Why this phase exists

The preceding phases were static source audits. They identified security risks, but source inspection is not a substitute for exercising a deployed staging application. This phase defines a reproducible test suite and the conditions under which runtime tests may safely run.

The current tool session exposes repository and file-library operations but no authenticated Apps Script execution, deployment inspection, or Google Sheets test-runner interface. Runtime results therefore remain **NOT RUN**, not PASS.

## 2. Safety model

### Permitted test target

A test target is acceptable only if all conditions are true:

- It is a dedicated Apps Script staging deployment, not the production deployment.
- Its bound spreadsheet is a disposable staging copy with synthetic data only.
- Its Drive folders, upload destinations, email/SMS integrations, and external webhooks are isolated or disabled.
- The deployment ID/version and spreadsheet ID are recorded in the test log, but secrets and tokens are not.
- A restorable backup/export of the disposable spreadsheet exists.
- The test operator can confirm the deployment is running the exact reviewed branch/source snapshot.

If any condition is unknown, stop before invoking application functions.

### Prohibited

- No production login or student/parent accounts.
- No real student names, NISN, phone numbers, grades, counseling records, attendance, or documents.
- No changing Firestore rules to public access.
- No enabling paid Firebase services, creating a Storage bucket, or migrating live data.
- No invoking destructive functions such as delete, reset password, bulk import, attendance approval, grade submission, or document upload against production.
- No printing or storing passwords, session tokens, API keys, OAuth tokens, service-account JSON, or private credentials in logs.

## 3. Synthetic fixture design

Use clearly fake records that cannot be mistaken for real people:

| Fixture | School A | School B |
|---|---|---|
| Tenant ID | `TEST-SCH-A-2026` | `TEST-SCH-B-2026` |
| Student ID | `TEST-STU-A-001` | `TEST-STU-B-001` |
| Student display name | `SISWA UJI SAMA` | `SISWA UJI SAMA` |
| Class | `TEST-X-1` | `TEST-X-1` |
| Parent ID | `TEST-ORTU-A-001` | `TEST-ORTU-B-001` |
| Staff account | `TEST-GURU-A` | `TEST-GURU-B` |

Use random test-only passwords generated outside the repository. Never commit them. Store no test passwords in the report.

## 4. Runtime test catalogue

Each test must record: test ID, exact staging deployment/version, synthetic tenant, synthetic actor role, operation, expected result, observed result, PASS/FAIL/BLOCKED, timestamp, and evidence reference. Redact tokens and credentials.

### A. Deployment and environment gates

| ID | Test | Expected |
|---|---|---|
| X-ENV-01 | Confirm deployment is staging and not production | PASS only with independently verified deployment metadata |
| X-ENV-02 | Confirm bound spreadsheet is disposable staging copy | PASS only with verified spreadsheet identity |
| X-ENV-03 | Confirm synthetic fixtures and isolated external side effects | PASS only after inspection |
| X-ENV-04 | Confirm backup/restore point exists | PASS only with evidence |

If any X-ENV test is BLOCKED, all runtime tests are BLOCKED.

### B. Authentication and session

| ID | Test | Expected |
|---|---|---|
| X-AUTH-01 | Missing token to protected gateway | Reject |
| X-AUTH-02 | Random/unknown token | Reject |
| X-AUTH-03 | Expired session | Reject |
| X-AUTH-04 | Valid School A staff login | Only School A identity/session returned |
| X-AUTH-05 | School A account requests School B context | Reject |
| X-AUTH-06 | Logout then reuse old token | Reject |
| X-AUTH-07 | Direct call to protected server function without gateway context | Fail closed |

Do not use an actual password-reset endpoint as a test. Use dedicated disposable test accounts and a separately reviewed account-creation process.

### C. Student / Exambro identity

| ID | Test | Expected |
|---|---|---|
| X-STU-01 | Empty student name | Reject |
| X-STU-02 | Arbitrary nonempty name and class without proof | Reject |
| X-STU-03 | Student A credential/roster proof for School A | Resolve only immutable Student A ID |
| X-STU-04 | Student A tries School B tenant | Reject |
| X-STU-05 | Same display name in A and B | Resolve to distinct immutable IDs |
| X-STU-06 | Student profile/photo lookup | Resolve by immutable student ID and tenant, not first matching name |

Current source-level concern: X-STU-02 is expected to FAIL against the reviewed snapshot because `userSesiExambro` creates a session from a nonempty caller-supplied name and class.

### D. Parent-to-child relationship

| ID | Test | Expected |
|---|---|---|
| X-PAR-01 | Parent A requests linked child A | Only Student A data |
| X-PAR-02 | Parent A submits Student B ID | Reject |
| X-PAR-03 | Parent A changes child display name/class in request | No ownership change |
| X-PAR-04 | Parent account has no immutable relationship record | Deny child data |
| X-PAR-05 | Duplicate child names across schools | Resolve by tenant + immutable student ID |

Current source-level concern: these tests are BLOCKED until the parent-child relationship model is implemented and reconciled.

### E. Tenant isolation and caches

| ID | Test | Expected |
|---|---|---|
| X-TEN-01 | School A requests School B student roster | Reject / zero B data |
| X-TEN-02 | School A requests School B attendance | Reject / zero B data |
| X-TEN-03 | School A requests School B BK/counseling records | Reject / zero B data |
| X-TEN-04 | School A requests School B Humas data | Reject / zero B data |
| X-TEN-05 | School A primes pipeline cache; School B requests same display name | No A data in B response |
| X-TEN-06 | School A primes Humas cache; School B requests Humas bundle | No A data in B response |
| X-TEN-07 | Foreign tenant ID nested in payload object | Reject |
| X-TEN-08 | Missing tenant ID on tenant-bound operation | Derive from verified session or reject |

Current source-level concern: X-TEN-05 and X-TEN-06 are expected to FAIL against the reviewed snapshot because the cache keys omit tenant identity.

### F. Read/write integrity

| ID | Test | Expected |
|---|---|---|
| X-DATA-01 | Read-only request | No row count or content changes |
| X-DATA-02 | Deliberate invalid write request | Reject and no partial write |
| X-DATA-03 | Valid write to synthetic School A record | Only synthetic A rows change |
| X-DATA-04 | Same write with School B ID from School A session | Reject; no row changes |
| X-DATA-05 | Compare before/after sheet snapshots | Only explicitly approved synthetic rows differ |

This suite must not test write paths until each target function's authorization, tenant scoping, and rollback behavior have been reviewed. Never use bulk-import, delete, grade, attendance-approval, or password-reset actions as generic smoke tests.

## 5. Test execution order

1. Complete X-ENV-01 through X-ENV-04.
2. Run authentication tests X-AUTH-01 through X-AUTH-07.
3. Run student tests X-STU-01 through X-STU-06.
4. Run parent tests X-PAR-01 through X-PAR-05.
5. Run tenant/cache tests X-TEN-01 through X-TEN-08.
6. Run read-only integrity test X-DATA-01.
7. Only after the preceding security tests pass, approve a small synthetic write test X-DATA-02 through X-DATA-05.
8. Export evidence and verify restore procedure.

A test is PASS only when the observed response and independent before/after evidence match the expected result. A successful HTTP/Apps Script response alone is not enough.

## 6. Static preflight result from reviewed source

| Risk area | Current assessment | Release gate |
|---|---|---|
| Exambro name-only bootstrap | FAIL | Must require verified roster/credential/one-time admission proof |
| Fast-init caller-supplied school | FAIL / unsafe | Derive/validate school on server and classify all returned fields |
| Pipeline cache tenant key | FAIL | Include tenant + immutable user/student ID |
| Humas cache tenant key | FAIL | Include tenant and filter rows before cache |
| Gateway nested tenant arguments | INCOMPLETE | Validate schema recursively or remove client tenant authority |
| Student session immutable ID | NOT PRESENT in inspected session shape | Add stable student ID after roster validation |
| Parent-child immutable relation | NOT PROVEN | Create and verify explicit relation records |
| Runtime staging deployment identity | NOT AVAILABLE in this session | Verify manually before any test execution |

## 7. Current execution status

- Test catalogue and fixture plan: **DESIGNED**
- GAS staging deployment identity: **NOT VERIFIED**
- Staging spreadsheet isolation: **NOT VERIFIED**
- Runtime authentication tests: **NOT RUN**
- Runtime tenant/cache tests: **NOT RUN**
- Runtime write-integrity tests: **NOT RUN**
- Production modifications: **NONE**
- Firestore changes: **NONE**
- Deployment changes: **NONE**

## 8. Next implementation gate

Do not connect the legacy application to Firestore yet. First remediate the identity and tenant-boundary issues identified in Phases 11P–11W, then execute this test catalogue on an isolated staging deployment. Only after tests pass should the team build the GAS-to-Firestore adapter and perform a synthetic-data proof of concept.

The next phase is 11Y: prioritize and map the minimum safe source changes for identity, tenant scoping, and cache isolation. It remains a design/audit phase until an isolated runtime target is verified.
