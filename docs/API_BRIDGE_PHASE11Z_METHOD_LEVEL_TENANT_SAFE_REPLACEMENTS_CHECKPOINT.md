# Phase 11Z — Method-level tenant-safe replacement candidates

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`

## Candidate created

File: `gas/patches/phase11Z_method_level_tenant_safe_replacements_candidate.gs`

This file contains isolated replacement implementations for:
- `mapelGetJawabanEsaiUntukReview`
- `mapelSimpanReviewNilaiEsai`
- `bkGetDaftarBerkasPrivat`
- `getLaporanKonselingLintasRole`
- `piketGetDaftarKeterlambatan`
- `piketSetujuiDispensasiSiswa`
- `universalSimpanDokumenPeran`
- `universalBacaDokumenPeran`

It adds a strict active-session tenant precondition and row tenant matching. Rows with blank, malformed, or foreign tenant IDs are excluded. The essay review save and dispensasi approval resolve record IDs only within the active tenant and reject duplicate matches. Universal document save rejects missing/mismatched tenant payloads and removes the hard-coded tenant fallback in the candidate.

**Important:** this is a patch candidate for careful replacement of existing method bodies. It must not be pasted alongside duplicate old function definitions. It is not wired into the application and has not been installed in GAS.

## Local synthetic validation

Using source fetched from the work branch and mock in-memory sheets:
- BK private list returned only the same-tenant row.
- Cross-role BK list returned only the same-tenant row.
- Piket delay list returned only the same-tenant row.
- Universal document read returned only the same-tenant row.
- A mismatched requested tenant was rejected.
- Foreign-school dispensasi ID returned an error before any write.
- A nested foreign tenant in a document payload was rejected before any upload/write path.

Results: **7 checks passed, 0 failed**.

This was local JavaScript simulation with synthetic data. It is not a GAS runtime test and did not access real spreadsheet data.

## Additional blocker found

The existing BK PIN verifier has a hard-coded fallback value when the Script Property is absent. The replacement candidate retains the existing PIN verifier to avoid silently changing credentials or locking out authorized users. This fallback must be removed through a separate controlled credential migration and staging test; do not publish or expose the value.

## Next gates

1. Run the read-only data audit in the confirmed GAS staging copy.
2. Review aggregate results, especially blank tenant rows and duplicate IDs.
3. Replace one function group at a time in staging, using the candidate only after the data audit.
4. Run tests inside Apps Script staging and compare frontend response shapes.
5. Separately migrate the BK PIN configuration without exposing the current value.
6. Do not deploy to production or main until the user explicitly approves and all staging gates pass.

No live rows were modified. No Firebase, billing, bucket, or production configuration was changed.
