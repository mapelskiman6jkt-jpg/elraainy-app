# API Bridge Phase 8 — Tenant Isolation Helper Review

Date: 2026-12-31
Source: uploaded `Code(1).gs` snapshot, especially `bacaSheetCepat_()`, `barisSekolahLain_()`, and direct sheet readers.
Branch: `work/elraainy-firebase-migration-prep`
Type: read-only audit. No application source or live data changed.

## Existing tenant-filter helper

The source contains:
- `ELR_SEKOLAH_AKTIF_` as the active school context.
- `barisSekolahLain_(row)`, which reads the tenant ID from column B (index 1) and identifies another tenant only when the value begins with `SCH-`.
- `bacaSheetCepat_(sheet,maxCols)`, which reads rows and blanks rows identified by `barisSekolahLain_`.
- `getSheetValuesMemo_(sheetName,maxCols)`, which routes through `bacaSheetCepat_`.

This is a useful centralized safeguard, but it is not automatic: it only applies to code paths that actually call `bacaSheetCepat_` / `getSheetValuesMemo_`.

## Important limitations

1. Direct calls such as `sheet.getDataRange().getValues()` do not automatically pass through `bacaSheetCepat_`. Every such reader must be individually checked for authorization and tenant filtering.
2. The helper assumes the tenant ID is in column B. Sheets with a different schema or tenant column are not protected by this helper.
3. The helper filters only values beginning with `SCH-`. Blank, malformed, legacy, or differently formatted tenant IDs are not classified as another school's row by this check.
4. The helper blanks row values rather than returning a tenant-filtered dataset. This may preserve row indexes for legacy workflows, but callers must not accidentally infer that blank rows are valid records.
5. The active tenant context is set by the router from the session for authenticated calls. Public/bootstrap functions that set context from a caller-supplied school ID require separate validation.

## Confirmed examples and interpretation

- `universalBacaDokumenPeran()` directly reads its sheet data range and does not apply row-level school filtering. This remains a confirmed cross-tenant risk for staff roles.
- `superAdminGetMasterBundle()` directly reads school, audit, journey, and backup sheets. It is restricted to Super Admin in `HAK_AKSES_`, so reading system-wide records is consistent with its apparent purpose; it should not be used as evidence of a general staff exposure.
- The uploaded source contains many other direct data-range reads. Their existence alone is not proof of a vulnerability; each must be mapped to its caller role, sheet schema, tenant key, and output filter.

## Required next audit

Build a per-function matrix for every callable non-Super-Admin method that uses direct sheet reads:
- frontend call sites and exact role;
- server function definition;
- sheet names read and tenant-key column;
- whether it uses tenant-aware helpers or raw range reads;
- server-side row filter and output filter;
- whether data is intentionally shared across staff roles;
- two-school negative test.

Prioritize functions that return bulk records, audit/history, user/student data, parent/child data, uploaded documents, attendance, exam submissions, counseling, and school profile/configuration.

## Safety boundary
Do not mass-replace all `getDataRange()` calls. Some are intentionally global Super Admin reads, some operate on public masters, and others may be protected by a separate filter. Fixes must be targeted and regression-tested in a staging copy.

No `doPost`, API Bridge endpoint, GAS deployment, Firebase operation, or production data change was performed in this phase.
