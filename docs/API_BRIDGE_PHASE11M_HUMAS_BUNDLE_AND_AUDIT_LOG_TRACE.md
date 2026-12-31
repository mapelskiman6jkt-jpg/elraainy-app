# API Bridge Phase 11M — Humas Bundle and Audit Log Writer Trace

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Source: read-only semantic inspection of staging `Code(1).gs`.

## 1. Humas bundle — expanded confirmation

The reviewed `humasGetMasterBundle(idSekolah)` implementation:
- Calls `wajibIzin_()`.
- Reads cache entry `CACHE_HMS_BUNDLE` without incorporating `idSekolah` into the key.
- Returns that cached payload directly when present.
- Otherwise reads the full data range from `humas_pengumuman`, `humas_undangan_ortu`, `humas_kegiatan_eksternal`, and `humas_kerja_sama_mitra`.
- Builds the returned arrays from row contents without checking the tenant column against `idSekolah`.

This confirms the issue is not limited to announcements: the visible bundle assembly also lacks row-level tenant matching for invitations, external activities, and partners. The cache key is global across schools. This is a high-priority tenant-isolation blocker.

## 2. Audit log sheet-name mismatch

The runtime metadata scan found a populated sheet named `AUDIT_LOG` with 85 data rows, 11 of whose tenant identifiers are classified as `legacy_prefixed`.

The source function `catatAuditLog_(idSekolah, aktor, aktivitas, sebelum, sesudah)` writes to a different sheet name: `AUDIT_LOG_SISTEM`. It creates the header if needed and appends an `AUD-` ID, the passed tenant ID (or fallback `SCH-10304050`), timestamp, actor, activity, before, and after values.

Consequently, the 85-row `AUDIT_LOG` sheet is not proven to be the output of the currently reviewed `catatAuditLog_` function. It may be a legacy or separate audit store. Do not merge, rename, or migrate it based on assumptions. A full call-site and reader search is still needed to determine whether both sheets are active and what the historical prefixes mean.

## 3. Required next steps

1. Trace all references to `AUDIT_LOG` and `AUDIT_LOG_SISTEM` (writers, readers, exports, admin screens).
2. Determine whether the legacy sheet is still actively written or only retained for historical records.
3. Identify the allowed legacy tenant-ID formats from source code and approved master-school references without exposing raw values in diagnostic logs.
4. Prepare a minimal staging-only remediation plan for Humas: server-derived tenant identity, per-row tenant filters, tenant-qualified cache keys, and cross-tenant negative tests.

## 4. Safety status

No spreadsheet values were read out or modified by the diagnostic. No data was migrated. No Firebase writes, Firestore rule changes, or deployments occurred. Production remains untouched.
