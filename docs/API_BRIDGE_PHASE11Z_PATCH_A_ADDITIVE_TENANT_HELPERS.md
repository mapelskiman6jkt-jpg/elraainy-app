# Phase 11Z — Patch A additive tenant helpers

## Status
Prepared on the work branch as an isolated, additive patch. It is **not integrated into production routes and is not deployed**.

## Source verification
- The Library copies `Code(1).gs` and `Code(2).gs` were materialized and compared.
- Both are 507,431 bytes, 8,007 lines, and have identical SHA-256:
  `b6b5b82aad80dc7727d894c7f0c48451d89f0fa640f1d80f0cb63a0f2b875753`.
- The source contains hard-coded legacy bootstrap credentials in the login path. Therefore the raw source was **not copied to GitHub**. The credentials must be rotated/removed through a controlled migration; do not paste them into issues, commits, or reports.
- A basic credential-pattern scan found no common API-key/private-key token formats, but it does not prove the file is secret-free.

## Patch contents
`gas/patches/phase11Z_identity_tenant_helpers.gs` adds:
1. Strict tenant ID normalization and validation.
2. Session-to-request tenant equality checks.
3. Explicit-only Super Admin cross-tenant allowance (does not grant route permissions).
4. Recursive validation of known tenant-bearing payload fields.
5. Synthetic tests using in-memory objects only.

## Safety boundary
- No existing function is changed.
- No existing route calls these helpers yet.
- No Sheets, Drive, Cache, Script Properties, Firebase, or production data are read or changed by the tests.
- Do not deploy this isolated file as a claimed security fix. Next step is a controlled integration plan for login/session, gateway, Exambro admission, and cache key scoping, with regression tests.

## Test status
Static inspection only at commit time. The GAS runtime test function `elrSecRunPatchATests_()` has not been run in an Apps Script staging project. Runtime result remains NOT RUN.
