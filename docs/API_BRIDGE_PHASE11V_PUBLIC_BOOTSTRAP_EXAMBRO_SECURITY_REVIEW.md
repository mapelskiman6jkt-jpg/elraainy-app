# EL-RAAINY Phase 11V — Public Bootstrap and Exambro Security Review

Date: 2026-12-31  
Repository: `mapelskiman6jkt-jpg/elraainy-app`  
Branch: `work/elraainy-firebase-migration-prep`  
Source basis: staging/copy GAS source `Code(1).gs` and related frontend snapshot `kode elRaainy lengkap(3).docx`. Read-only static inspection only.

## Executive result

The Exambro/public-entry path has a high-priority identity gap: `userSesiExambro(idSekolah, nama, kelas)` creates a six-hour-style server session (the same session cache mechanism) for role `Siswa` after checking only that the supplied name is non-empty. It does not visibly verify a student account, NISN/OTP, roster membership, school status, or a one-time exam admission code before issuing the token.

The subsequent gateway does restrict Exambro sessions to `HAK_EXAMBRO_` and rewrites/restricts some arguments to the session name, which is a useful downstream boundary. But because the name and school are selected by the unauthenticated caller at session creation, this is not proof of student identity. The session can be created with a chosen name and class.

## Frontend call path

The combined frontend snapshot shows:
- `userSesiExambro(GLOBAL_SCH_ID, nm, kls)` called through `elrRun()`.
- The Proxy's direct/open allowlist includes `userSesiExambro`.
- After receiving the token, the frontend continues into the exam flow.
- The same snapshot shows exam-related calls to `siswaGetDaftarUjian`, `siswaGetPaketUjian`, and `siswaKirimJawabanUjianDanRemedial`; most are routed through `elrRun()`, but there are also direct `google.script.run` calls in the Exambro source section. The snapshot has 24 total literal `google.script.run` occurrences across all included source fragments, including repeated wrapper definitions; this is not a count of unique functions or a verified deployed bundle.

## Backend findings

### V1 — Exambro session creation lacks identity proof (HIGH)

`userSesiExambro`:
- converts caller-supplied `nama` to a string;
- rejects only an empty name;
- creates a session with caller-supplied `idSekolah`, name, and class;
- sets `role: 'Siswa'`, `username: 'exambro'`, and `exambro: true`;
- returns a token.

No roster/credential/OTP/admission validation is visible in this function.

### V2 — Gateway limits Exambro actions, but not initial identity (HIGH)

`panggilAman` sets Exambro permissions to the fixed `HAK_EXAMBRO_` list and then invokes `kunciDataMilikSendiri_` for Siswa sessions. `namaDataSendiri_` returns the session's own `sesi.nama` for a Siswa. This prevents a session from freely changing its name after creation, but does not establish that the name belonged to the person who created the session.

### V3 — Exam roster lookup uses name/class rather than an authenticated student ID (HIGH)

`kelasResmiSiswa_(idSekolah, namaSiswa, kelasCadangan)` looks up the active student by normalized name in `adminGetSemuaDataSiswaMultiTab(idSekolah)`, and falls back to the caller-supplied class when no match is found. `ujianLayakUntukSiswa_` then filters active exam packages by class; the shown loop does not independently compare a school/tenant column on each exam row. This means the correctness of the exam boundary depends on the roster lookup and active-school context being trustworthy. Duplicate names and fallback class values need explicit handling.

### V4 — Exambro pipeline cache key is not tenant-scoped (HIGH, needs remediation)

`getPipelineMasterBundle(idSekolah, nm)` uses cache key `CACHE_PIPE_<normalized-name>` and does not include `idSekolah`. Script Cache is shared across users of the script. A student with the same normalized name in a different school can collide with an existing cache entry. The Exambro response redacts some profile fields and clears `nilaiBerjalan` and `notifikasi`, but it returns the remaining cached bundle. Cache keys must include tenant and stable student identity; cache payloads should be validated before use.

### V5 — Student photo lookup is name-based (MEDIUM)

`siswaCekFotoProfil(idSekolah, namaSiswa)` scans the active student sheet and returns the first row matching normalized name. The gateway may restrict the name to the session name, but duplicate names and the lack of an explicit tenant/student ID check remain risks. Use a stable student ID tied to the authenticated session.

### V6 — Public support ticket endpoint is intentionally open (MEDIUM)

`kirimTiketBantuan(idSekolah, form)` sets `ELR_IZIN_ = true` itself and writes caller-supplied school ID, role, reporter, category, and description. It sanitizes/limits text and caps the global pending queue at 200, but no per-IP/session/tenant rate limit is visible. Tenant attribution and abuse controls need strengthening.

### V7 — Public fast-init endpoint accepts caller-supplied school ID (HIGH)

`sekolahGetFastInitBundle(idSekolah)` sets `ELR_IZIN_ = true`, switches the active school context to the supplied ID, and returns a subset of the school bundle with selected sensitive collections omitted. This endpoint is intentionally called during initial page rendering. Its public fields and tenant selection must be explicitly classified as safe for anonymous access; it must not become an unauthenticated data enumeration endpoint. The source excerpt excludes several fields but does not establish that every remaining field is public.

### V8 — Parent self-registration remains unsafe (HIGH)

`userDaftarOrangTuaMandiri` is in the public allowlist and delegates to `daftarOrangTua_`. The registration function searches the entire student sheet by NISN or child name without verifying the matched student's tenant, then appends a parent account using caller-supplied school ID and stores the password in two plaintext columns. This was already documented in Phases 11K/11Q and is reconfirmed as part of the public entry path.

### V9 — Credential change endpoint validates token but needs school binding (MEDIUM/HIGH)

`userGantiKredensialMandiri` validates a session token and rejects preview/Exambro sessions. It then updates credentials based on the session username/row, but the caller-supplied `idSekolah` is used later for audit/bundle operations. Explicitly require equality between the supplied ID and the verified session tenant, or derive the tenant exclusively from the session.

### V10 — Logout endpoint removes a supplied token (LOW)

`userKeluarSesi(token)` removes the matching Script Cache key. It does not expose data, but token format validation and consistent invalidation should be maintained.

## Prioritized remediation direction (not implemented)

1. Replace public Exambro name-only session creation with a verified admission flow. Require an immutable student ID and a school-bound one-time code, roster check, exam eligibility check, and school status check. Never trust name/class as identity proof.
2. Bind all session tenant values server-side. Do not accept or reuse caller-supplied school IDs after session establishment.
3. Include tenant ID and stable student ID in every cache key that can contain tenant/student data, including `CACHE_PIPE`; clear/rotate old cache versions after migration.
4. Make exam and profile lookups use student ID + tenant ID; fail closed for duplicate/missing/ambiguous roster matches. Remove fallback to caller-supplied class for authentication/eligibility decisions.
5. Review `sekolahGetFastInitBundle` field-by-field and allow only explicitly public metadata; verify school registration/status and rate-limit requests.
6. Rebuild parent registration using verified parent-child association (student ID + tenant ID) and hashed passwords; never match a child by name alone.
7. Add rate limiting, abuse monitoring, and tenant attribution to support ticket creation.
8. Make credential-change tenant derive from session and ensure all account lookups are tenant-scoped.
9. Inventory and repair direct `google.script.run` Exambro calls so protected calls use the gateway consistently, while retaining only explicitly reviewed public bootstrap functions.

## Limitations

- This is a static review of a staging/copy source and related frontend snapshot, not a live deployment test.
- No request was sent to the deployed web app; no function was executed.
- Current HTML files composing the live staging deployment remain unverified.
- Some helper functions and underlying sheet schemas require further row-level review before implementation.
- No exploitability claim is made beyond the code paths directly observed.

## Stage gate

Major project progress remains **10/15**. Stage 11 (GAS/Firebase adapter and integration) is not complete. Firestore remains deny-by-default. No code, GAS, spreadsheet, Firebase, or deployment changes were made.
