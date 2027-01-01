# EL-RAAINY Phase 11Z — Frontend argument-shape and tenant-validation compatibility inventory

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`  
Scope: read-only inspection of frontend transport wrappers and representative role/Exambro call sites. No application source, GAS project, spreadsheet, Firestore, deployment, or production configuration was changed.

## 1. Purpose

Patch A provides recursive checks for named tenant fields inside objects and arrays. Before any shared-gateway integration, the actual frontend argument shapes must be compared with that contract. This report records verified examples from the current work-branch HTML files and identifies where a recursive object scan alone is insufficient.

## 2. Transport boundaries confirmed

### 2.1 Main login/bootstrap page

In `index.html`:

- `elrRun()` captures the called method name and positional arguments.
- A fixed public/bootstrap allowlist is sent directly to `google.script.run`: login, credential update, parent self-registration, fast-init, help ticket, preview, Exambro session bootstrap, and logout.
- All other calls are wrapped as `panggilAman(elrToken(), nama, args)`.
- The wrapper passes the entire positional argument list as an array. It does not convert positional school IDs into named tenant properties.

### 2.2 School admin and Super Admin pages

In `admin_sekolah.html` and `super_admin.html`:

- The same general transport split exists: fixed bootstrap allowlist direct; other calls through `panggilAman(token, methodName, args)`.
- Therefore, the shared gateway receives positional arrays from these pages too.
- Super Admin behavior cannot safely be generalized from the role name alone. The operation and intended target school must be known before any cross-tenant exception is considered.

### 2.3 Exambro

In `exambro.html`:

- Calls use direct `google.script.run`, not the `elrRun()` / `panggilAman` wrapper.
- The page obtains `ID_SEKOLAH` from the URL parameter `sch`, with a legacy fallback.
- `exambroAmbilSoalAman(ID_SEKOLAH, ID_UJIAN)` receives the school ID positionally.
- `exambroKirimJawaban(ID_SEKOLAH, payload)` receives the school ID positionally and the answer payload as an object.
- These routes are outside a shared `panggilAman` Patch B check and require a separately reviewed server-side boundary. A gateway-only patch will not cover them.

## 3. Representative authenticated argument shapes

The following examples were verified in branch source:

| Page / operation | Positional arguments | Tenant location |
|---|---|---|
| `portal_guru_piket.html` — `piketGetMasterKelasSiswaGuru` | `(GLOBAL_SCH_ID)` | First positional string |
| `portal_guru_piket.html` — `walasGetAbsensi3JalurDanRekap` | `(GLOBAL_SCH_ID, bln, kelas, 'BULANAN')` | First positional string |
| `portal_guru_piket.html` — `piketSetujuiDispensasiSiswa` | `(GLOBAL_SCH_ID, idDisp, nm, kls, keg)` | First positional string |
| `portal_waka_humas.html` — `humasSimpanPengumuman` | `(GLOBAL_SCH_ID, {judul, target, status, isi})` | First positional string; payload has no tenant field |
| `portal_waka_humas.html` — `humasSimpanUndanganOrtu` | `(GLOBAL_SCH_ID, {acara, sasaran, tanggal})` | First positional string; payload has no tenant field |
| `portal_waka_humas.html` — `humasSimpanKegiatanEksternal` | `(GLOBAL_SCH_ID, {nama, tanggal, panitia, kebutuhanSarpras})` | First positional string; payload has no tenant field |
| `portal_waka_humas.html` — `humasSimpanMitraKerjaSama` | `(GLOBAL_SCH_ID, {namaMitra, lingkup, hibahBarang})` | First positional string; payload has no tenant field |
| `portal_waka_humas.html` — `humasKirimAspirasi` | `(GLOBAL_SCH_ID, {pengirim, isi})` | First positional string; payload has no tenant field |
| `portal_waka_humas.html` — `humasSimpanLogUmum` | `(GLOBAL_SCH_ID, kat, jdl, detail)` | First positional string |
| `portal_siswa.html` — `siswaKirimJawabanUjianDanRemedial` | `(GLOBAL_SCH_ID, {namaSiswa, kelas, mapel, kategori, ...})` | First positional string; payload identifies student by display name/class in this call shape |
| `exambro.html` — `exambroKirimJawaban` | `(ID_SEKOLAH, payload)` | First positional string; direct call bypasses shared gateway |

This is a representative sample, not a complete method-to-argument registry. The remaining call sites still require systematic extraction before a global gateway patch.

## 4. Patch A compatibility conclusions

### 4.1 Recursive payload helper does not validate positional tenant strings

`elrSecAssertPayloadTenant_(payload, expectedTenantId)` only compares values under recognized tenant property names inside objects/arrays. Given an argument array such as:

```javascript
['SCH-A', { judul: 'Info sekolah', isi: '...' }]
```

the first string is traversed as an ordinary primitive and ignored. This is intentional in the helper's current design, but it means the helper cannot by itself validate the common first-argument school ID shown above.

A future integration must use a per-method argument schema/registry to identify the tenant argument position, compare that value with the authenticated session, and then recursively inspect nested tenant-bearing fields. Do not infer the tenant argument by scanning arbitrary strings for a prefix.

### 4.2 Payload objects without tenant fields still need session binding

Several Humas calls carry the tenant only as the first positional argument. Their payload objects contain ordinary content fields and no tenant property. The server must derive the authoritative tenant from the session and compare it with the declared positional tenant argument. Merely calling the recursive payload helper would not bind those writes to the session tenant.

### 4.3 Student identity is separate from tenant consistency

The student task call includes a school ID and student display name/class. Passing a tenant check does not prove that the caller is the named student. The server-side identity must be resolved from a verified session and immutable student record; do not treat display name/class as identity.

### 4.4 Exambro requires its own boundary

Because Exambro uses direct Apps Script calls, the shared gateway patch does not protect its two inspected methods. Its server functions need explicit tenant status, exam ownership, student admission, and immutable student identity checks before data access or writes.

### 4.5 Method-name / payload-key normalization needs a deliberate contract

Patch A currently recognizes a fixed, case-sensitive set of tenant property names. Before integration, inspect actual backend and frontend payload schemas for alternate spellings/casing and define the canonical accepted keys. Do not silently accept malformed or blank tenant values; resolve optional legacy fields per method.

## 5. Required design for the next safe patch

Do not wire Patch A into every `panggilAman` request as a single generic operation yet. The minimum safe design is:

1. Build a method registry for protected operations: method name, role, tenant argument position (if any), nested tenant-bearing keys, read/write classification, and whether Super Admin cross-tenant access is explicitly allowed.
2. After session retrieval and existing role authorization, require a valid session tenant for all tenant-bound methods.
3. For methods with a positional tenant argument, compare the exact registered argument index with the session tenant. Missing or malformed values must reject or be derived only where the method contract explicitly allows it.
4. Run recursive nested-payload checks using the session tenant as the expected value.
5. Keep bootstrap/public routes and Exambro outside this generic rule until each receives its own explicit server-side validation.
6. Preserve existing role permissions. Super Admin cross-tenant exceptions must be per-method, permission-gated, and audited; never enable them globally.
7. Add tests for every registered argument shape before integrating the gateway change.

## 6. Status and blockers

- Frontend transport wrappers: inspected in `index.html`, `admin_sekolah.html`, and `super_admin.html`.
- Representative role and Exambro call shapes: inspected and recorded above.
- Full call registry: NOT COMPLETE.
- Patch A GAS runtime suite: NOT RUN.
- Patch B: NOT IMPLEMENTED.
- GAS staging deployment identity: NOT VERIFIED.
- Firestore: unchanged; rules remain deny-by-default.
- Production/main branch: unchanged.
- Paid services, Storage bucket, and live-data migration: none.

## 7. Next action

Complete the method-to-argument registry across all 26 HTML files and reconcile each method with its GAS server definition and role permission. Only then prepare the narrowly scoped Patch B gateway integration. Runtime testing still requires a separately verified disposable Apps Script staging deployment.
