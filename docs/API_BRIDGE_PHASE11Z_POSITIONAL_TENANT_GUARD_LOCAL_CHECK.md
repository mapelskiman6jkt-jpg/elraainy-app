# EL-RAAINY Phase 11Z — Positional tenant guard candidate and local logic check

Date: 2027-01-01  
Branch: `work/elraainy-firebase-migration-prep`

## Purpose

The frontend call-shape inventory identified a concrete gap: the existing Patch A recursive payload validator inspects tenant-bearing object properties, but common frontend calls pass `idSekolah` as a positional string argument (usually argument 0). A positional string is not a named tenant property and is therefore not checked by the recursive helper.

## Additive candidate created

File: `gas/patches/phase11Z_positional_tenant_guard_candidate.gs`

The candidate contains:
- an explicit allowlist registry for 17 methods whose first positional tenant argument and matching GAS function signature were checked against the current staged source snapshot;
- a strict helper that requires a valid server-side session tenant;
- exact comparison of the registered positional tenant argument to the session tenant;
- recursive checking of nested tenant-bearing payload fields after the positional comparison;
- fail-closed behavior for unregistered methods and missing/malformed tenant arguments;
- eight synthetic test cases.

The helper is intentionally **not wired into `panggilAman` or any application route**. It does not change permissions, does not grant Super Admin cross-tenant access, and is not a complete registry for all application functions. It is an isolated candidate only.

## Verified method signatures in staged source snapshot

| Method | GAS signature |
|---|---|
| `piketGetMasterKelasSiswaGuru` | `(idSekolah)` |
| `walasGetAbsensi3JalurDanRekap` | `(idSekolah, bulanTahun, filterKelas, periodeMode)` |
| `piketSetujuiDispensasiSiswa` | `(idSekolah, idDisp, namaSiswa, kelas, kegiatan)` |
| `humasSimpanPengumuman` | `(idSekolah, form)` |
| `humasSimpanUndanganOrtu` | `(idSekolah, form)` |
| `humasSimpanKegiatanEksternal` | `(idSekolah, form)` |
| `humasSimpanMitraKerjaSama` | `(idSekolah, form)` |
| `humasKirimAspirasi` | `(idSekolah, form)` |
| `humasSimpanLogUmum` | `(idSekolah, kategori, judul, detail)` |
| `siswaKirimJawabanUjianDanRemedial` | `(idSekolah, payload)` |
| `sarprasSimpanAset` | `(idSekolah, form)` |
| `sarprasSimpanRuang` | `(idSekolah, form)` |
| `sarprasLaporKerusakan` | `(idSekolah, form)` |
| `sarprasAjukanPeminjaman` | `(idSekolah, form)` |
| `sarprasAjukanPengadaan` | `(idSekolah, form)` |
| `sarprasSimpanHibah` | `(idSekolah, form)` |
| `sarprasUbahStatusAlur` | `(idSekolah, jenis, idItem, statusBaru, catatan)` |

## Local logic check

The exact committed Patch A helper and positional guard candidate were fetched back from the work branch and evaluated together in a local JavaScript simulation using synthetic values.

Result:
- Passed: **8**
- Failed: **0**

Cases included same-tenant acceptance, nested same-tenant acceptance, foreign positional tenant rejection, missing tenant rejection, nested foreign tenant rejection, unknown method rejection, and missing session tenant rejection.

**Important:** this is a local JavaScript logic simulation, not an Apps Script runtime test. It does not prove GAS compatibility, Cache/Script runtime behavior, integration safety, or production readiness. The Patch A GAS test suite remains NOT RUN.

## Safety and next gate

- No change to the 8,007-line GAS source snapshot.
- No wiring into the shared gateway.
- No deployment or production modification.
- No Firestore rule/data change.
- No paid service or Storage bucket.
- Main branch untouched.

Next: extend the method registry from representative methods to all authenticated call sites, then verify the candidate in a disposable GAS staging project before any gateway integration. Stage 11 remains open.
