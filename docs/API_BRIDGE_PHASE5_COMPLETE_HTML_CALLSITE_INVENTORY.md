# API Bridge Phase 5 — Complete HTML Call-Site Inventory (Read-only)

Date: 2026-12-31
Branch: work/elraainy-firebase-migration-prep
Scope: 26 HTML files in the repository root. No application source was modified.

## Findings

### 1. Coverage
All 26 HTML files in the repository root were inspected for `elrRun(` and `google.script.run` call sites.

The inspection confirms three transport patterns:
- Adapter-based calls through `elrRun()`.
- Direct Apps Script calls through `google.script.run`.
- Dynamic adapter dispatch, including `elrRun()[fn](...)` in the main login/bootstrap page.

### 2. Main pages
- `index.html`, `admin_sekolah.html`, and `super_admin.html` each define an `elrRun()` adapter.
- `exambro.html` contains direct `google.script.run` calls and must be treated as a separate route.
- The adapter in `index.html` has a special allowlisted/open-call set and otherwise routes through `panggilAman(token,nama,args)`. This security distinction must be preserved; a generic global function dispatcher is not acceptable.

### 3. Role portal coverage
Adapter call sites were found in:
- `portal_siswa.html`
- `portal_orang_tua.html`
- `portal_guru_piket.html`
- `portal_guru_BK.html`
- `portal_guru_mapel.html`
- `portal_wali_kelas.html`
- `portal_kepala_madrasah.html`
- `portal_waka_humas.html`
- `portal_waka_kesiswaan.html`
- `portal_waka_kurikulum.html`
- `portal_waka_sarpras.html`

`portal_data_bab.html` was inspected and had no direct `elrRun()` or `google.script.run` call site in the file itself.

### 4. Legacy/admin fragments with direct Apps Script transport
Direct `google.script.run` call sites were found in:
- `adm_siswa.html`
- `adm_pengguna.html`
- `adm_alpa.html`
- `adm_geofencing.html`
- `adm_jadwal.html`
- `adm_kurikulum.html`
- `adm_periode.html`
- `adm_profil.html`
- `adm_raker.html`
- `adm_template.html`

These fragments cannot be assumed to work when hosted outside Apps Script. Their calls must be mapped and routed deliberately before any static frontend deployment.

### 5. Explicit examples verified in source
- Student exam submission calls `siswaKirimJawabanUjianDanRemedial` from `portal_siswa.html`.
- Attendance and school activity calls are present in the teacher, homeroom, and principal portals.
- `portal_guru_mapel.html` includes calls such as `mapelSimpanAbsensiDanJurnalKelas` and `mapelSalinBankSoalTahunLalu`.
- `portal_guru_piket.html` includes `piketGetMasterKelasSiswaGuru`, `piketSetujuiDispensasiSiswa`, and `piketSimpanKehadiranHarianKelas`.
- `portal_waka_humas.html` includes `humasKonfirmasiHadirOrtu`.
- `portal_waka_sarpras.html` includes `sarprasUbahStatusAlur`.

## Important limitation — no authorization changes implied
This is a call-site inventory, not an authorization approval. It does not mean that any newly discovered function should be added to `HAK_AKSES_` or exposed publicly.

The full exact method-to-server-definition and method-to-role matrix is still a required next audit. Static extraction must account for chained callbacks, multiline calls, helper wrappers, and dynamic function names; simplistic regex matches can mistake callback methods such as `withSuccessHandler` for the actual server method.

## API Bridge implications
1. Do not mass-replace `google.script.run`.
2. Do not expose `globalThis[nama]` or arbitrary server function names.
3. Preserve the existing `panggilAman` authorization and tenant checks.
4. Keep the existing public/bootstrap exception list separate from authenticated calls.
5. Audit upload/base64 payload paths, Exambro, and legacy admin fragments separately.
6. Before implementing a transport endpoint, verify the current staging GAS project itself for existing `doPost(e)`; the uploaded source copy alone is not proof of staging state.
7. No GAS production deployment, database change, or Firebase migration was performed.

## Next phase
Build a verified call registry: exact frontend method name, source file and line, arguments/payload type, matching server definition, authorization bucket, role permissions, tenant checks, and test case. Only after that registry is complete should a staging-only API Bridge prototype be implemented.
