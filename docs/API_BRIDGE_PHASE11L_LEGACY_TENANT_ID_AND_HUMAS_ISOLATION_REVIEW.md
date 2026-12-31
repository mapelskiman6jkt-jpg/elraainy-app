# API Bridge Phase 11L — Legacy Tenant Identifier and Humas Isolation Review

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Scope: read-only review of the supplied staging source and aggregate-only tenant-ID diagnostic.

## 1. Diagnostic result received

The staging diagnostic reported 95 data rows across the two exception sheets:
- `humas_pengumuman`: 10 rows; 9 `SCH-` format; 1 `legacy_prefixed`.
- `AUDIT_LOG`: 85 rows; 74 `SCH-` format; 11 `legacy_prefixed`.
- Combined: 83 `SCH-` and 12 `legacy_prefixed`.
- No blank, whitespace-only, numeric-only, or `other` IDs were detected.

The diagnostic intentionally emitted categories and counts only. It did not expose the 12 raw IDs. Therefore, the exact legacy prefixes and their business meaning remain unverified. No identifier should be rewritten based on this aggregate alone.

## 2. Confirmed Humas source findings

The supplied `Code(1).gs` source includes `humasSimpanPengumuman(idSekolah, form)`, which appends records with columns `id_pgm`, `id_sekolah`, date, title, target, status, and content. The function receives `idSekolah` as an argument.

The same source includes `humasGetMasterBundle(idSekolah)`. The reviewed implementation:
- Reads all rows from `humas_pengumuman`.
- Builds the returned announcement list without checking the row's `id_sekolah` against the requested `idSekolah`.
- Uses a shared cache key `CACHE_HMS_BUNDLE` that does not include `idSekolah`.

This creates a confirmed cross-tenant data-isolation risk in the Humas bundle: the function's returned announcement list is not scoped to the requesting school, and the shared cache key can reuse one school's bundle for another school's request. The same function's visible code also reads other Humas sheets; each must be checked for row-level tenant filtering before the bundle is considered safe.

## 3. Audit log limitation

The aggregate diagnostic confirms 11 legacy-prefixed tenant identifiers in `AUDIT_LOG`, but it does not reveal their values or semantics. The exact audit-log writer/reader behavior and whether the legacy IDs represent valid historical school identifiers still require a focused source trace. Do not normalize these IDs yet.

## 4. Required remediation design (not applied)

Before Firebase migration:
1. Resolve the school identity from a verified server-side session, not from an untrusted caller-supplied parameter.
2. Apply an explicit tenant match to every Humas row read and every Humas row update.
3. Include the verified tenant ID in every Humas cache key, or use tenant-scoped cache storage.
4. Define a documented, allowlisted mapping for historical ID formats only after the old formats are identified from source logic and approved reference data.
5. Preserve original audit-log identifiers and event history; any mapping must be additive, reversible, and auditable.
6. Add negative tests proving that a school cannot read another school's Humas announcements or use its cache entry.

## 5. Safety / implementation status

- Read-only source review and aggregate diagnostic only.
- No spreadsheet rows or IDs were changed.
- No Firebase collections or data were written.
- Firestore Rules remain deny-by-default.
- No production deployment or production changes.
- Firebase adapter implementation remains blocked until identity/session and tenant-boundary remediation are designed and verified in staging.

## 6. Next audit

Trace the exact `AUDIT_LOG` append/read functions and inspect the complete Humas bundle for tenant filters across every included sheet. Then design a tenant-safe patch plan for staging, without applying it until separately approved.
