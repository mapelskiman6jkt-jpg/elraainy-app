# Phase 11Z — Read-only tenant data audit prepared

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`

## What was added

File: `gas/patches/phase11Z_read_only_tenant_data_audit.gs`

Function: `elrRunPhase11ZReadOnlyTenantDataAudit_`

The function is self-contained and designed to run in the GAS staging/copy project only. It reads these five sheets:
- `jawaban_ujian_siswa`
- `berkas_konseling_bk`
- `laporan_konseling_lintas_role`
- `catatan_keterlambatan_piket`
- `ARSIP_DOKUMEN_LINTAS_PERAN`

It reports aggregate counts only:
- total data rows
- blank record IDs
- duplicate record IDs within the same tenant
- blank tenant IDs
- malformed tenant IDs
- valid tenant IDs

It checks that the expected record-ID and tenant headers each occur exactly once. Missing or ambiguous headers are reported as schema errors.

## Safety properties

- Read-only: uses spreadsheet reads and Logger only.
- No writes, appends, deletes, repairs, migration, or cache changes.
- No student names, counseling details, URLs, credentials, or row contents are included in the report.
- No Firebase calls, billing changes, bucket creation, or production access.
- It does not automatically assign legacy rows with blank tenant IDs to a school.

## Validation performed

Ran the audit function locally with a mocked spreadsheet containing synthetic rows only:
- Correctly counted same-tenant duplicate IDs.
- Correctly counted blank tenant IDs.
- Correctly counted malformed tenant values.
- Returned aggregate-only output.
- Synthetic run completed without error.

This was not a live Google Apps Script run and did not inspect the user's actual spreadsheet contents.

## Required user-side staging action

Because this session has no authorized Apps Script runtime, the audit must be run by the user in the confirmed staging/copy GAS project. Before running, verify the project is bound to the staging spreadsheet, not production. The returned Logger line begins with `ELR_PHASE11Z_READ_ONLY_TENANT_DATA_AUDIT`. Share only that aggregate JSON line; it contains no row-level personal data.

No integration or deployment should proceed until the real staging counts are reviewed.
