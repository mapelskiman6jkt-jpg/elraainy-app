# Phase 11Z — Sensitive method tenant precondition checkpoint

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: static comparison against the staged GAS source snapshot only. No GAS runtime, Firebase, Sheets, Drive, or production operation was performed.

## Registry extension

The isolated candidate `gas/patches/phase11Z_positional_tenant_guard_candidate.gs` now includes seven additional methods, each with a verified first positional parameter named `idSekolah` (argument index 0):

| Method | Verified signature | Data-layer concern found in source |
|---|---|---|
| `mapelGetJawabanEsaiUntukReview` | `(idSekolah, filterKelas, filterKategori, semester)` | Reads the answer sheet and filters by semester/class/category; no visible tenant row check in the inspected loop. |
| `mapelSimpanReviewNilaiEsai` | `(idSekolah, payload)` | Locates the source answer by `payload.idJawaban`; source row ownership is not checked before update. |
| `bkGetDaftarBerkasPrivat` | `(idSekolah, pin)` | PIN is checked, then the inspected loop returns rows without tenant/case-owner filtering. |
| `getLaporanKonselingLintasRole` | `(idSekolah)` | Inspected loop reads records without tenant filtering. |
| `piketGetDaftarKeterlambatan` | `(idSekolah)` | Inspected loop returns delay records without tenant filtering. |
| `universalSimpanDokumenPeran` | `(idSekolah, payload)` | Stores caller-supplied tenant value; the positional guard alone does not prove caller-to-school authorization or validate referenced Drive content. |
| `universalBacaDokumenPeran` | `(idSekolah, peran)` | Inspected loop filters by role only, not school. |

## Security interpretation

- The candidate positional guard can reject a missing, malformed, or mismatched first tenant argument before a registered function is invoked, once integrated at the correct gateway point.
- It does **not** establish row ownership, case ownership, student-to-school linkage, or safe access to shared sheets.
- The seven methods above therefore remain blocked from being treated as tenant-safe until their data-layer checks are designed and validated against actual sheet schemas.
- Do not add a Super Admin bypass globally. Any cross-school action requires a method-specific authorization rule and audit evidence.
- Do not wire this candidate into `panggilAman` yet. Patch A and this candidate still require Apps Script staging runtime tests, which have not been run.

## Next concrete work

1. Trace actual tenant columns/keys for each affected sheet and verify whether populated rows can be attributed unambiguously to one school.
2. Design narrow, method-specific row ownership checks (including safe failure for legacy rows with missing tenant).
3. Add synthetic negative tests for foreign-school row IDs and mixed-school result sets.
4. Only after schema and runtime tests pass, prepare a small gateway integration patch for staging review.

## Validation performed

- Compared all 24 registered method names against the staged GAS source snapshot: 24 found, 0 missing; all 24 have `idSekolah` as their first declared parameter.
- Ran the isolated Patch A + positional-guard synthetic JavaScript suite from the branch source: 11 passed, 0 failed.
- These are local source/synthetic checks only. The suite was not executed inside Google Apps Script.

## Test boundary

This checkpoint is a static source review plus local synthetic validation. It is not a live GAS test, exploit test, migration, deployment, or proof of tenant isolation.
