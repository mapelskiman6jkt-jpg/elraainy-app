# EL-RAAINY Phase 11V — Public Bootstrap, Exambro, and Exam Call-Path Security Audit

Date: 2026-12-31  
Repository: `mapelskiman6jkt-jpg/elraainy-app`  
Branch: `work/elraainy-firebase-migration-prep`  
Sources: staging/copy Library file `Code(1).gs` and related combined frontend snapshot `kode elRaainy lengkap(3).docx`. This is a static audit, not a live deployment test.

## Executive result

Phase 11V identifies a **critical identity weakness in the Exambro session bootstrap** in the inspected GAS copy: `userSesiExambro(idSekolah, nama, kelas)` creates a Student-role session when a non-empty name is supplied, without verifying a student account, roster membership, one-time exam code, or student-to-school relationship. The gateway subsequently derives the student's allowed name from this session name. As a result, the "own data" boundary for an Exambro session is anchored to a caller-selected name rather than a verified identity.

The combined frontend snapshot also contains a separate Exambro exam page calling `exambroAmbilSoalAman` and `exambroKirimJawaban`, but neither function exists in the inspected `Code(1).gs` copy. This is a source-version mismatch that must be resolved before testing or deployment; it is not safe to infer that the two code sets are compatible.

## 1. Exambro session identity — critical

The GAS copy defines:
- `userSesiExambro(idSekolah, nama, kelas)`: checks only that the supplied name is non-empty, then creates a session with `role: 'Siswa'`, caller-supplied school, name, and class, plus `exambro: true`.
- `namaDataSendiri_(sesi)`: for Student role, returns `[sesi.nama]`.
- `panggilAman`: for Exambro sessions, limits callable functions to `HAK_EXAMBRO_`; then applies own-data constraints using the name derived from the session.
- `HAK_EXAMBRO_` includes exam-list, exam-package, answer-submission, pipeline-bundle, and profile-photo operations.

This means the session name is not authenticated identity. A visitor able to reach the public bootstrap can choose a student's name and obtain an Exambro session constrained to that chosen name. The gateway's name-based filter does not repair the bootstrap flaw because it trusts the name that the bootstrap accepted.

**Required remediation before public student exam use:** bind an Exambro session to a verified school/student identity, for example through a one-time/short-lived school-issued exam credential or a validated roster record plus additional proof. Derive tenant, student ID, and class from that verified record. Do not treat typed name/class as authentication. Rate-limit and expire exam bootstrap credentials; log issuance and revocation without logging secrets.

## 2. Exam submission endpoint in current GAS copy

The inspected `siswaKirimJawabanUjianDanRemedial(idSekolah, payload)`:
- requires `wajibIzin_()`;
- looks up the exam by ID and derives subject/category from the exam row;
- derives the class through `kelasResmiSiswa_(idSekolah, payload.namaSiswa, payload.kelas)`;
- stores `idSekolah`, `payload.namaSiswa`, and class in `jawaban_ujian_siswa`;
- computes multiple-choice score server-side rather than trusting a client-sent score.

The server-side scoring is a positive control. However, the function's identity assurance depends on the gateway/session. Because the Exambro session can be created from a typed name, the submission's student identity remains weak for Exambro. The exam-row lookup also needs a tenant-bound check: the visible excerpt looks up the exam by ID before writing the caller/session school ID. A complete trace of `bacaBarisBankSoal_` and `ujianLayakUntukSiswa_` is required to establish whether cross-tenant exam IDs are rejected in every path.

## 3. Frontend/backend source mismatch — critical release blocker

The combined frontend snapshot includes a separate exam page that calls:
- `exambroAmbilSoalAman(ID_SEKOLAH, ID_UJIAN)`
- `exambroKirimJawaban(ID_SEKOLAH, payload)`

Exact function-name searches in the inspected `Code(1).gs` returned no definitions for either function. The same frontend snapshot uses `userSesiExambro` in the portal Exambro flow and uses `elrRun()` for ordinary student exam calls. These appear to be at least two different exam-page pathways or source generations.

Do not deploy the frontend snapshot with the current GAS copy until the exact matching HTML and backend sources are identified. Do not create stub functions just to make these calls resolve; the correct implementation must be recovered and its authorization model reviewed.

## 4. Other public bootstrap functions

The inspected GAS copy contains these functions that deliberately set `ELR_IZIN_ = true` and therefore do not rely on `panggilAman` for their first authorization boundary:

| Function | Observed behavior | Required control |
|---|---|---|
| `userProsesLogin` | Accepts school, username, password, and role; performs credential verification and creates a session on success. | Validate registered school and status fail-closed; remove hardcoded fallback credentials; rate-limit attempts; never expose secrets in errors/logs. |
| `userGantiKredensialMandiri` | Checks session token and rejects preview/Exambro; accepts a caller-supplied school ID for bundle/audit operations. | Require supplied school to equal session school; use session-derived identity only. |
| `userDaftarOrangTuaMandiri` | Calls parent registration and creates a session after success. | Validate parent-child-school relationship with immutable IDs; eliminate name-only child matching and plaintext password storage. |
| `sekolahGetFastInitBundle` | Accepts caller-supplied school ID and returns a public subset of school bundle. | Verify school existence/status and define exactly which fields are public; prevent cross-tenant enumeration and cache mixing. |
| `kirimTiketBantuan` | Public submission endpoint with input cleaning. | Rate-limit, abuse protection, strict size/schema limits, tenant attribution from verified context where applicable. |
| `userSesiPratinjau` | Returns error while preview flag is disabled in inspected copy; if enabled, accepts caller-supplied role/school and creates preview session. | Keep disabled in production unless restricted to authenticated administrators; never allow public role selection. |
| `userSesiExambro` | Creates Student-role session from supplied name and class. | Critical: replace with verified exam credential and roster-bound student ID. |
| `userKeluarSesi` | Removes a supplied token from script cache. | Validate token format; ensure revocation and audit behavior; no data disclosure. |

## 5. Login and credential observations

The inspected login source contains built-in fallback credentials for several privileged roles when corresponding Script Properties are not configured. Actual values are intentionally not reproduced in this report. These fallback paths must be removed or securely migrated before public release.

The inspected `statusSekolah_` returns `AKTIF` when the school master sheet has no data rows. This is fail-open behavior. For a multi-tenant public release, missing/empty/invalid tenant registry must reject login and tenant bootstrap, not silently activate a school.

Ordinary login compares credentials against plaintext values in the legacy user sheet. This legacy store must not be copied into Firestore as plaintext. A secure credential migration/re-enrollment process is required; do not bulk-copy raw passwords.

## 6. Existing positive controls

- `panggilAman` checks session presence, credential-change state, role permissions, and the school-argument boundary before invoking protected functions.
- `wajibIzin_` protects the selected Admin functions against direct invocation in a fresh request where the gateway has not set the permission context.
- `siswaKirimJawabanUjianDanRemedial` calculates objective scores on the server, not from client-supplied final score.

These controls do not compensate for the Exambro bootstrap identity weakness or the public functions that intentionally establish their own permission context.

## 7. Required next steps (Phase 11W)

1. Establish the exact current staging HTML/GAS source pair; resolve missing Exambro backend functions versus the separate exam page.
2. Trace `bacaBarisBankSoal_`, `ujianLayakUntukSiswa_`, `kelasResmiSiswa_`, and exam ID tenant ownership.
3. Design a verified student identity/session model (school ID + immutable student ID + short-lived exam credential); do not use student name as authentication.
4. Design secure parent identity/child relation and password re-enrollment; do not migrate plaintext credentials.
5. Define fail-closed school registry behavior and remove privileged fallback credentials.
6. Create a minimal staged remediation plan, then patch only the staging copy after review.

## No changes and stage gate

Read-only audit only. No GAS source, HTML, spreadsheet, Firestore rules/data, or deployment was changed. No live function was executed.

Major project progress remains **10/15**. Stage 11 is still ongoing; no GAS↔Firestore adapter integration test has passed. Firestore remains deny-by-default.
