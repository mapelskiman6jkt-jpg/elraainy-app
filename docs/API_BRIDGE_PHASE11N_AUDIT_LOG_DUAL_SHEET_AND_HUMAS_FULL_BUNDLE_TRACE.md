# API Bridge Phase 11N — Audit Log Dual-Sheet and Full Humas Bundle Trace

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Scope: read-only source trace of staging Code(1).gs and metadata audit.

## 1. Two audit sheets are distinct in current evidence

Runtime metadata diagnostic reported a populated sheet named `AUDIT_LOG` with 85 data rows. It contained 74 SCH-format tenant identifiers and 11 legacy-prefixed identifiers.

The reviewed source function `catatAuditLog_(idSekolah, aktor, aktivitas, sebelum, sesudah)` writes to `AUDIT_LOG_SISTEM`, not `AUDIT_LOG`. It appends:
- AUD-prefixed event ID
- supplied school ID, with fallback `SCH-10304050`
- timestamp, actor, activity, before, and after fields.

The reviewed `superAdminGetMasterBundle()` reads `AUDIT_LOG_SISTEM` for the Super Admin audit list. This provides evidence that `AUDIT_LOG_SISTEM` is the active audit store for this dashboard path. It does not prove `AUDIT_LOG` is unused elsewhere. Do not delete, rename, merge, or normalize either sheet until all references and historical use are traced.

## 2. Full Humas bundle source inventory

The reviewed `humasGetMasterBundle(idSekolah)` reads and returns:
- `humas_pengumuman`
- `humas_undangan_ortu`
- `humas_kegiatan_eksternal`
- `humas_kerja_sama_mitra`
- `humas_aspirasi_survei`
- `adminGetSemuaDataSiswaMultiTab(idSekolah)` for alumni from the LULUS tab
- `humas_log_umum`

For the first five Humas sheets and `humas_log_umum`, the reviewed loops include records based on row contents but do not compare the tenant column to the requested `idSekolah`. The alumni result is delegated to a separate function and requires its own tenant-filter verification.

The function reads and writes the single shared cache key `CACHE_HMS_BUNDLE` without a school-specific suffix. Since Apps Script Script Cache is shared across users of the script, the cached payload is not tenant-isolated. This is a high-priority cross-school disclosure risk.

## 3. Related call paths

The reviewed source shows `superAdminGetMasterBundle()` calls `humasGetMasterBundle(idSekolah)` in its integrated dashboard summary path. The Humas function also removes some arrays for parent-role output in a separate result-transform function, but role-based redaction is not a substitute for tenant filtering at source.

## 4. Remediation requirements

A safe staging patch must:
1. Obtain tenant identity from a verified server-side session, not an untrusted client argument.
2. Apply row-level tenant matching to every Humas dataset before constructing output.
3. Confirm the tenant scope of the delegated alumni function.
4. Use a tenant-qualified cache key, and ensure role-specific cached variants cannot leak across roles or schools. Prefer building authorization-filtered results before caching.
5. Ensure cache invalidation covers tenant-scoped keys rather than relying on one global key.
6. Add tests with two schools proving cross-tenant rows are never returned, including cache hit/miss and role transformations.
7. Preserve the existing sheet schemas and UI response shape unless a tested migration requires otherwise.

## 5. Audit log follow-up

Continue tracing all source references to `AUDIT_LOG` and `AUDIT_LOG_SISTEM`, including old admin screens and exports. Determine whether `AUDIT_LOG` is historical, legacy, or still actively written. No raw ID values should be printed to logs.

## 6. Safety and current status

Read-only audit only. No GAS code changed, no sheet values changed, no Firestore writes, no rules changes, and no deployment. Production remains untouched. Firebase adapter implementation remains gated by tenant identity and isolation remediation.
