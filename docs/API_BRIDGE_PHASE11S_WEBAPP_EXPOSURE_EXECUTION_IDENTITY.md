# EL-RAAINY Phase 11S — Web App Exposure and Execution Identity Snapshot

**Status:** Read-only configuration evidence review. No live deployment settings were changed or queried.  
**Evidence:** User Library document "kode GAS elRaainy apps.docx" contains an appsscript.json excerpt; Code(1).gs and related HTML source snapshots were reviewed separately.  
**Branch:** work/elraainy-firebase-migration-prep

## Executive result

The supplied appsscript.json snapshot records:
- webapp.executeAs = USER_DEPLOYING
- webapp.access = ANYONE_ANONYMOUS

This is consistent with a public web application that executes server code using the deploying user's authority. It is not proof that the current staging deployment still has those exact settings: the manifest excerpt is a user-supplied source snapshot, and live Apps Script deployment settings have not been inspected.

The combination is security-sensitive. An anonymous visitor may be able to load the web app, and server-side functions can run with the deployer's authority. Therefore, every publicly callable server function must have a deliberate public purpose and strong server-side authorization. Hiding buttons or routing calls through a frontend wrapper is not sufficient.

Google's documentation explains that web-app execution identity depends on deployment settings and can be the deploying user or accessing user. See the official Apps Script authorization guide: https://developers.google.com/apps-script/guides/services/authorization

## Evidence from the source snapshots

1. The manifest excerpt is contained in the user Library document "kode GAS elRaainy apps.docx" and specifies USER_DEPLOYING plus ANYONE_ANONYMOUS.
2. Code(1).gs exposes doGet(e) and public top-level endpoints, including login, parent self-registration, Exambro session creation, public fast-init, and support ticket intake.
3. Phase 11R documented an explicit frontend list of functions called directly instead of through panggilAman, as well as direct google.script.run calls in the Admin HTML snapshot.
4. The Firestore project currently has deny-by-default rules; this remains correct and must not be opened to compensate for the legacy GAS access model.

## Risk interpretation

- USER_DEPLOYING means backend code may operate with the deploying user's authority, depending on the deployment configuration.
- ANYONE_ANONYMOUS means the web app is configured to accept anonymous visitors in the supplied manifest snapshot.
- These settings do not automatically mean every function is exploitable. Each endpoint's own authorization and data filtering determine what it can do.
- They do mean that public endpoint exposure must be treated as an explicit security boundary, not as an implementation detail.
- A public endpoint that accepts idSekolah from the caller must not treat that value as proof of tenant membership.
- The app must not rely on ELR_IZIN_ alone for authentication, because it is an execution-local flag and is set to true by several publicly callable functions.

## Required verification and remediation

1. Inspect the actual staging Apps Script deployment settings and current manifest before making changes; do not infer them from the supplied document snapshot.
2. Confirm whether staging deployment is configured to execute as deploying user and allow anonymous access.
3. Keep public access only if required by the product, but strictly restrict the callable endpoint surface.
4. Make every protected function derive user, role, and tenant from a verified server-side session.
5. Do not expose Firestore credentials, API keys, or OAuth tokens to browser code.
6. Keep Firestore deny-by-default rules. GAS should access Firestore server-side only after the identity and tenant gates are complete.
7. Add staging tests from an anonymous browser session, a logged-in low-privilege user, and two different tenant accounts.
8. Recheck the deployment after any security change; do not deploy to production without explicit approval.

## Explicitly not changed

- No Apps Script deployment settings or manifest changed.
- No GAS code, spreadsheet data, or access permissions changed.
- No Firestore rules, collections, or documents changed.
- No production or main-branch deployment.
- No credentials or personal records included.

## Progress

Major stages remain **10/15 complete (66.7%)**. Stage 11 remains in progress. Phase 11S records a configuration snapshot and its verification gap; it does not complete integration.
