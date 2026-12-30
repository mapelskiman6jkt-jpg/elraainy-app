# API Bridge Phase 6 — Server Function / Authorization Risk Audit

Date: 2026-12-31
Source examined: Library file `Code(1).gs` (uploaded source snapshot), plus HTML call sites in branch `work/elraainy-firebase-migration-prep`.
Scope: read-only source review. No GAS project or data was changed.

## Confirmed router model
`panggilAman(token,nama,args)`:
- Resolves a session from CacheService.
- Rejects expired sessions and sessions that must change credentials.
- Checks `HAK_AKSES_` and role membership.
- Applies a special Exambro allowlist.
- Checks cross-school identifiers in arguments for non-Super Admin.
- Applies student/parent own-child restrictions.
- Invokes the function only after these checks.

The router is a meaningful security boundary and must be preserved by any API Bridge. Do not replace it with an unrestricted `globalThis[nama]` endpoint.

## High-priority findings requiring remediation before external API exposure

### F1 — Cross-tenant read risk in universal document reader (HIGH)
`universalBacaDokumenPeran(idSekolah, peran)` is allowlisted for wildcard role `*`. It reads the shared `ARSIP_DOKUMEN_LINTAS_PERAN` sheet and filters only by requested role. The inspected function does not filter rows by the supplied `idSekolah` or the active session's school. The write function stores school ID in column 2, but the read function's row loop does not use that column.

Impact: a logged-in user who can call this wildcard function may receive documents belonging to other schools, depending on the portal's invocation and sheet layout.

Required fix: enforce the session's school ID server-side on every returned row; do not trust a caller-supplied school ID. Add a two-school negative isolation test before Bridge rollout. Also inspect other wildcard functions for the same pattern.

### F2 — Public Exambro session creation accepts caller-supplied student identity (HIGH)
`userSesiExambro(idSekolah,nama,kelas)` creates a Siswa/Exambro session when a non-empty name is supplied. The inspected function itself does not verify a student credential, student roster membership, school status, or a one-time exam access code.

Impact: if this route is publicly reachable as designed, a caller may request a session using another student's name. The Exambro router limits the functions callable after session creation, but that does not authenticate the identity used to create the session.

Required fix: define and test the intended Exambro identity assurance (for example, a server-validated roster/seat code or teacher-issued one-time token) before exposing the route through an external API.

### F3 — Parent self-registration stores password in clear text (HIGH)
`daftarOrangTua_(idSekolah, form)` appends `form.password` into two password-related columns in the user sheet. This is visible in the inspected source. The new parent account is then logged in via a session.

Impact: anyone with access to the underlying user sheet may be able to read parent passwords. This is not safe password storage.

Required fix: migrate parent registration and login to the same salted password-hash verification model used for other account types, with a careful migration path and no plaintext password exposure. Do not silently alter production credentials as part of the API Bridge task.

## Additional public-route hardening

### F4 — Public help ticket endpoint lacks visible abuse throttling (MEDIUM)
`kirimTiketBantuan(idSekolah, form)` sets the internal permission flag itself and accepts unauthenticated input. It validates required fields and caps the pending queue at 200, but no per-IP, per-school, or time-window rate limiter was visible in the inspected function. Its duplicate check is based on role/reporter/category.

Required fix: add server-side rate limiting and strict school registration/status validation before exposing this endpoint cross-origin.

### F5 — Public bootstrap endpoint trusts supplied school ID (MEDIUM; needs full helper review)
`sekolahGetFastInitBundle(idSekolah)` sets active school context from the supplied ID and returns a bundle with four keys removed. It does not itself show a session check. Before external publication, verify that the school ID is validated against the school registry and that every included bundle field is safe for anonymous access. Do not assume removing four keys makes the rest of the bundle public-safe.

## Transport and deployment status
- No `doPost(e)` function was found in the inspected `Code(1).gs` snapshot. This is not proof about the live staging GAS project; verify the staging project directly before creating or replacing a web-app endpoint.
- No API Bridge endpoint has been implemented.
- No application code, production deployment, Firebase project, or school data was changed.

## Required order before API Bridge implementation
1. Fix and test tenant filtering for wildcard document reads and audit all other wildcard methods.
2. Decide Exambro identity verification.
3. Plan password-hash remediation for parent registration without disrupting current users.
4. Add abuse throttling and school-ID validation to public bootstrap/help endpoints.
5. Rebuild the full frontend call registry and role matrix.
6. Implement only a staging-only transport prototype; test CORS/preflight, redirects, token lifecycle, uploads, limits, timeouts, retries/idempotency, and tenant isolation.

This report identifies source-level risks, not proof of a live exploit. The inspected source snapshot must be compared with the current staging GAS deployment before code changes.
