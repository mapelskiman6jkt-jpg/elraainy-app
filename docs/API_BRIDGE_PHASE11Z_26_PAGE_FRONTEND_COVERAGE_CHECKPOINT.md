# EL-RAAINY Phase 11Z — 26-page frontend transport coverage checkpoint

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: read-only fetch and transport-pattern scan of the 26 root HTML files listed in Phase 5. No frontend or GAS application source was changed.

## 1. Coverage completed

All 26 root HTML files named in the Phase 5 inventory were fetched from the work branch and checked for `elrRun()` and/or `google.script.run` transport patterns:

### Main and role pages (16)
- `index.html`
- `admin_sekolah.html`
- `super_admin.html`
- `exambro.html`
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
- `portal_data_bab.html`

### Legacy/admin fragments (10)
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

The scan confirms the transport split previously identified: adapter-based calls, direct Apps Script calls, dynamic adapter dispatch, and pages with no transport call of their own. The `portal_data_bab.html` file had no direct `elrRun()` or `google.script.run` call in the inspected file.

## 2. Security-relevant results

1. `index.html`, `admin_sekolah.html`, and `super_admin.html` implement a method-name dispatch wrapper. Calls outside the fixed public/bootstrap allowlist are passed to `panggilAman(token, methodName, args)`.
2. `exambro.html` uses direct Apps Script transport. Its school ID is URL-derived and passed positionally to the exam-read and answer-submit functions. It is not protected by the shared `panggilAman` wrapper.
3. Role portals pass school IDs positionally in many calls. Examples include `GLOBAL_SCH_ID` as argument 0 for attendance, Humas, Sarpras, student task, and other role operations.
4. Several payload objects contain ordinary form fields but no tenant property. A recursive payload scan therefore cannot replace explicit positional-argument validation.
5. Legacy/admin fragments use direct Apps Script transport and require separate mapping before GitHub-hosted static deployment or API Bridge migration. Do not mass-replace their calls or add them to a public allowlist.
6. No blanket Super Admin cross-tenant exception is justified by this scan.

## 3. What this checkpoint does and does not prove

**Completed:** the 26-page source coverage pass and representative transport/argument-shape inspection.

**Not completed:** a fully enumerated method-to-server-definition registry. The scan did not yet prove every chained/multiline method name, exact argument schema, matching GAS definition, permission entry, tenant filter, read/write side effect, or direct-call protection. A simple line scan can miss method names on following lines and dynamic calls.

**Not run:** Apps Script staging runtime tests. No live deployment identity or disposable spreadsheet was verified.

## 4. Next safe work

The remaining static task is to extract every server method from each call chain, resolve its exact GAS definition, and record:
- source file and line;
- method name and positional argument count/shape;
- tenant argument position and nested tenant keys;
- public/bootstrap versus authenticated gateway route;
- allowed roles and existing permission entry;
- read/write classification and tenant-scoping evidence;
- test case and any Super Admin exception.

Patch B must remain blocked until this registry and the Patch A staging runtime result are available. This checkpoint does not authorize a gateway edit, a direct-call allowlist expansion, or a deployment.

## 5. Safety status

- Work branch only: yes.
- Main branch changed: no.
- GAS source changed: no.
- GAS deployment changed: no.
- Firestore rules/data changed: no.
- Paid Firebase service or Storage bucket enabled/created: no.
- Production data touched: no.
- Major progress: remains 10/15; Stage 11 remains open.
