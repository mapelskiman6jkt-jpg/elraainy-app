# Phase 11Z — Row-level tenant ownership checkpoint

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`  
Source inspected: staging/copy GAS source snapshot `Code(1).gs` (8,007 lines).  
No production source, live sheet data, Firebase data, or Apps Script runtime was accessed.

## Source-defined schemas confirmed

The source initializes these sheets with an explicit `id_sekolah` field in column B (zero-based index 1):

| Sheet | Header order relevant to ownership | Source finding |
|---|---|---|
| `jawaban_ujian_siswa` | `id_jawaban`, `id_sekolah`, ... | The existing AI scoring path already matches both answer ID and school ID; the teacher review read/save functions inspected in this checkpoint do not consistently do so. |
| `berkas_konseling_bk` | `id_berkas`, `id_sekolah`, ... | Private BK list function currently returns records without filtering by school. |
| `laporan_konseling_lintas_role` | `id_laporan`, `id_sekolah`, ... | Cross-role BK report function currently returns records without filtering by school. |
| `catatan_keterlambatan_piket` | `id_telat`, `id_sekolah`, ... | Delay list function currently returns records without filtering by school. |
| `ARSIP_DOKUMEN_LINTAS_PERAN` | `id_doc`, `id_sekolah`, ... | Read function currently filters by role only. Write function includes a legacy fallback tenant value and should not be treated as safe until that fallback is removed through a controlled, tested patch. |

The source-defined headers establish the intended schema only. They do not prove that every existing populated row has a valid school ID; actual staging sheet data must be checked before integration.

## Additive candidate created

File: `gas/patches/phase11Z_row_tenant_ownership_candidate.gs`

It adds:
- Exact, case-insensitive header lookup that fails closed if the tenant column is missing or duplicated.
- A row filter that returns only same-tenant rows and preserves 1-based sheet row numbers for safe updates.
- A unique record resolver that requires both record ID and tenant ID, and rejects duplicate IDs in the same tenant.
- Safe exclusion of rows with blank, malformed, or foreign tenant IDs.

The helper is isolated and is not wired into any application method.

## Local synthetic validation

- Patch A + row ownership helper suite: **9 passed, 0 failed**.
- Tests cover same-tenant inclusion, foreign/legacy row exclusion, record lookup, missing tenant column, duplicate tenant header, duplicate record IDs, and missing expected tenant.
- This is a local JavaScript simulation using source files fetched from the work branch. It is not a Google Apps Script runtime test.

## Required next gate

Before integrating any row-level helper into live methods:
1. Run a read-only staging data audit for these five sheets: count rows with valid tenant IDs, blank tenant IDs, malformed tenant IDs, and duplicate record IDs within a tenant.
2. Review legacy blank-tenant rows for safe attribution; do not automatically assign them to a school.
3. Apply narrow method-specific filters and update checks only after the audit confirms a safe migration path.
4. Run the tests inside the GAS staging copy. Do not publish or alter production.

## Explicit non-claims

No existing sheet rows were modified. No data was migrated. No Firebase collection or bucket was created. No billing was enabled. No GAS deployment or GitHub main-branch change occurred. Tenant isolation is not yet proven.
