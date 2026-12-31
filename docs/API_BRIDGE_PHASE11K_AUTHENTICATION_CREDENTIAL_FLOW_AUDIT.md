# EL-RAAINY API Bridge — Phase 11K: Authentication and Credential Flow Audit

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Source: Code(1).gs in Library, version 1, plus runtime schema summary supplied by the user from staging. Static review only; no GAS runtime authentication tests were performed.

## Verified login/session design

- Public entry function userProsesLogin(idSekolah, username, password, roleKategori) sets ELR_IZIN_ = true, sets ELR_SEKOLAH_AKTIF_ from the caller-provided idSekolah, then calls verifikasiLogin_(idSekolah, ...). A successful result is passed to pasangSesi_(idSekolah, hasil).
- verifikasiLogin_ checks the supplied school against MASTER_SEKOLAH via statusSekolah_ (unless the Super Admin credential path applies) and rejects unknown/inactive schools when the registry has rows.
- pasangSesi_ writes idSekolah, role, name, username, task, rowIndex and other session flags into ScriptCache using a UUID-derived token. Session creation is therefore based on the school argument supplied to the login entry point; a future bridge must bind the school identity to a validated account/tenant mapping, not trust browser-provided tenant data alone.
- The retrieved code excerpt shows an account lookup path with a milikSekolah comparison against the requested idSekolah, but it also permits a fallback to sekolahAsal when the account row's school field is blank. This legacy fallback requires explicit review before multi-tenant public launch.
- Built-in Super Admin/Admin/Kamad credentials have fallback credential paths and are separate from ordinary tenant account records. Keep platform-level identities separate from school-scoped identities in Firebase.

## Critical credential findings

1. MASTER_PENGGUNA schema has pass_awal and pass_aktif columns (runtime header equivalent: password fields). adminSimpanPenggunaBaru stores passFinal in both columns as plaintext.
2. daftarOrangTua_ appends form.password into both password columns and searches the Siswa sheet by NISN or name without an explicit tenant check on the matched student row.
3. adminResetPasswordPengguna locates the row by username only, without a visible id_sekolah comparison, writes the default password into the active-password column, and returns the default password in its response. This creates cross-tenant targeting risk if usernames are not globally unique and exposes credentials to the caller.
4. userGantiKredensialMandiri compares and writes password values in the legacy sheet; the legacy account credential path is not a modern salted adaptive password hash.
5. Users schema includes Password_PIN; jadwal_kbm includes password_awal. Their role in current authentication must be mapped before deciding whether they are deprecated or active. Never log or export their values.
6. The code has a separate Script Properties mechanism for built-in accounts using a per-account UUID salt and SHA-256 digest. This is better than plaintext storage but SHA-256 alone is not an adaptive password hash; do not copy this implementation as the final end-user password storage design without a stronger password KDF or managed identity provider.

## Required remediation before Firebase account migration

- Establish canonical account identity: immutable user ID + verified school ID + normalized role + active status.
- Derive tenant scope from validated account/session state on every protected operation; reject mismatched caller-supplied idSekolah.
- Remove the blank-school fallback for ordinary tenant users after legacy records are reconciled.
- Enforce school scope in password reset, account creation, parent registration, student lookup, and every account update.
- Replace plaintext password storage with Firebase Authentication or a vetted server-side password hashing design. Do not migrate legacy plaintext passwords to Firestore.
- Reset flow must use a one-time, expiring reset process and must never return the new/default password in an API response.
- Resolve duplicate usernames across schools using tenant-scoped login identifiers or a globally unique login key.
- Review Super Admin and built-in credentials separately; eliminate hard-coded fallback credentials before public launch.
- Map the actual active use of Users/Guru/Siswa and jadwal_kbm before migration; do not delete or mutate those sheets during this audit.

## Non-SCH tenant identifier follow-up

Runtime summary reports:
- humas_pengumuman: 1 of 10 nonblank id_sekolah values has a non-SCH shape.
- AUDIT_LOG: 11 of 85 nonblank id_sekolah values have a non-SCH shape.
The diagnostic did not reveal values. They may be legacy IDs or malformed values; no assumptions or edits should be made. Next diagnostic should classify only categories (blank, SCH-shaped, legacy-pattern categories, other) and counts, without emitting raw IDs.

## Gate decision

Authentication and credential migration is NOT approved yet. Keep Firestore rules deny-by-default. Do not import account or password data. No production changes, deployments, or spreadsheet edits were made.
