# EL-RAAINY API Bridge — Phase 11J: Runtime Metadata Reconciliation

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Source: user-provided output from elrReadOnlySchemaAuditSummary() executed in EL-RAAINY GAS staging/copy.
Scope: read-only metadata only. No row values, credentials, or personal records were received.

## Runtime inventory

- 103 sheets total.
- 76 sheets contain a non-empty used range; 27 are empty by lastRow/lastColumn.
- The largest operational sheets by observed row count include:
  - jurnal_absensi_mapel: 92,352 data rows.
  - leger_rapor_arsip: 37,437 data rows.
  - leger_rapor_jadi: 26,311 data rows.
  - jawaban_ujian_siswa: 552 data rows.
  - MASTER_PENGGUNA: 314 data rows.
  - Users: 114 data rows.
  - Siswa: 272 data rows.
  - Guru: 25 data rows.
- Most inspected operational sheets with id_sekolah show SCH-format identifiers and zero blank identifiers in the aggregate scan.
- Exceptions:
  - humas_pengumuman: 10 data rows, 9 SCH-format, 1 other nonblank format.
  - AUDIT_LOG: 85 data rows, 74 SCH-format, 11 other nonblank formats.
- The audit classifies identifier shapes only; it does not establish whether non-SCH values are valid legacy IDs, malformed IDs, or another legitimate identifier. No row values were exposed.

## Schema and security findings

1. Legacy identity sheets Users, Guru, and Siswa have no id_sekolah column in the reported header row. They contain records and must be traced through login/lookup code before any migration or schema changes.
2. MASTER_PENGGUNA has id_sekolah but its header includes password. Code(1).gs static snippets confirm account creation writes the supplied password into two password-related columns, and password reset returns the default password in the response. This is a critical credential-handling issue requiring a separate remediation design before public rollout.
3. KONFIG_API_KEYS contains an API_Key column. Its values were not inspected or emitted. Keep all key values out of logs, chat, GitHub, and Firestore documents.
4. jadwal_kbm includes password_awal in its header. It currently has only a header row in the supplied metadata, but the schema is credential-sensitive and must be reviewed before population/migration.
5. The read-only summary did not inspect any row content other than aggregate identifier format counts. No migration readiness or tenant-isolation guarantee can be inferred from this report alone.

## Migration gates

- Do not migrate identity tables or credentials yet.
- Do not create broad Firestore allow rules; retain deny-by-default rules.
- Do not modify production GAS or production spreadsheets.
- Trace the actual login/authentication functions and all references to Users, Guru, Siswa, MASTER_PENGGUNA, and password fields.
- Design school-bound identity mapping and password reset/rehash strategy before any live account migration.
- Investigate the 1 + 11 non-SCH identifier-format exceptions using a follow-up aggregate-only diagnostic that reports categories/counts, never raw values.
- Preserve legacy Sheets as source of truth until staging tests and rollback plan are approved.

## Status

Runtime metadata inventory: received and reconciled.
Credential/authentication audit: still open.
Tenant-ID exception analysis: still open.
Firebase connection implementation: not started.
No application code, spreadsheet data, Firestore data, or production deployment was changed by this phase.
