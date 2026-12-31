# EL-RAAINY Phase 11Q — Parent/Student Relationship and Tenant Boundary Audit

**Status:** Read-only continuation of Phase 11; no source, GAS, spreadsheet, or production changes.  
**Source:** staging/copy Code(1).gs and the previously supplied read-only sheet schema audit.  
**Branch:** work/elraainy-firebase-migration-prep

## Scope

This sub-audit follows the parent login and parent-child relationship path after Phase 11P. It focuses on daftarOrangTua_, ortuGetDaftarAnak, and the student master schema. No student names, NISN values, parent contacts, passwords, or row contents were read into this report.

## Findings

### 1. Parent self-registration can match a student outside the requested tenant

In daftarOrangTua_(idSekolah, form), around lines 1455–1464:
- The function scans the entire selected student sheet.
- It matches either the submitted NISN or the submitted child name.
- It stops at the first match.
- The matched student row is not visibly checked against idSekolah or a verified tenant owner.
- The resulting parent account is then written with the caller-provided idSekolah.

This means the parent account's tenant can be set from the request while the child match is established globally. A valid NISN/name match alone is not proof that the child belongs to that tenant.

### 2. Parent-child resolution does not visibly constrain parent account rows by tenant

In ortuGetDaftarAnak(idSekolah, usernameOrtu, namaOrtu, tugasDefault), around lines 5997–6050:
- The function reads the full MASTER_PENGGUNA table and scans parent-role rows.
- The matching condition uses username, or parent name when username is absent.
- The parent account row's tenant column is not visibly compared with idSekolah in the matching loop.
- The account's tugas field is split into child-name/class strings and used to populate the child map.
- The function also reads the student master and searches by child name to enrich class, NISN, and photo data.
- That enrichment loop does not visibly verify that each matched student row belongs to the same school as idSekolah.

The requested idSekolah is therefore not consistently used as a row-level boundary for either the parent account or the child record in this function.

### 3. Student master schema does not expose a clear tenant key

The read-only schema summary previously supplied for the active student master reported headers including Siswa_ID, NISN, Nama_Siswa, Kelas, Nomor_Ortu, and Status_Siswa, without an explicit id_sekolah field in the listed header set.

This does not prove that no external ownership mapping exists elsewhere, but the inspected functions do not show such a mapping being applied to the parent-child resolution path. Before a multi-tenant migration, the data model needs an authoritative, immutable student-to-school relationship. Names, NISN alone, class labels, and parent-name text matching must not substitute for that relationship.

### 4. Parent account task text is treated as relationship evidence

The parent account's tugas value contains child name/class text. ortuGetDaftarAnak trusts this field to seed the child map, then attempts to enrich the child details from the student master. The field is not a stable student foreign key and does not itself prove parent-child authority. Name changes, duplicate names, class promotion, or manually edited task text can create false associations.

### 5. Privacy consequence

The parent portal's visible child list is a sensitive authorization boundary. A parent account must only resolve to student records explicitly linked to that parent and tenant. Filtering later UI output by names is insufficient if the initial parent-child lookup has already selected records without verified ownership.

## Required remediation design (not implemented)

1. Add an authoritative student record key and school tenant key; do not infer school ownership from a name or class.
2. Store a verified parent-to-student relationship using immutable parent user ID, student ID, and tenant ID.
3. During parent registration, validate the student ID/NISN against the requested school using a tenant-scoped lookup and an independent verification step.
4. During parent login/bootstrap, derive the tenant from the authenticated parent account, then resolve only relationship rows matching both parent ID and tenant ID.
5. Remove name-only fallback as an authorization mechanism. Names may be display fields only.
6. Reconcile existing parent accounts and child links before migration; ambiguous relationships must be flagged for manual verification, not auto-linked.
7. Add negative tests: same NISN/name in another tenant, duplicate names across schools, mismatched parent tenant, edited tugas text, and a parent with no verified relationship.
8. Do not copy the current parent password columns into Firestore. Use a controlled credential reset/re-enrollment plan as recorded in Phase 11P.

## No changes made

- No GAS source edits or deployments.
- No spreadsheet values, structure, or permissions changed.
- No Firestore documents, collections, or rules changed.
- No production or main-branch changes.
- No personal or credential values included.

## Progress

Major stages remain **10/15 complete (66.7%)**. Stage 11 is still in progress; this is an additional audit substep and does not count as GAS–Firestore integration completion.
