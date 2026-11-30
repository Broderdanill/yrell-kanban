# 0.7.6 — Native AR form preview, session-only transport

## Scope and security

BMC documents direct use of AR forms in views/processes and support for AR form metadata in the native recorddefinition API (25.3.01 release notes). This candidate reuses the already imported public SDK `RxRecordDefinitionCacheService`, `RxRecordInstanceDataPageService` and `RxRecordInstanceService`; it does not assume a new SDK symbol, a separate login, a credential-exchange endpoint or an undocumented impersonation header. The source form name is exact, field IDs numeric, and the runtime identity is Request ID 1 (separate from the display ID). Native listing sorts on 1, requests that field, rejects duplicate/missing IDs, and moves check Request ID before and after a single native save. The actual SDK's behavior for traditional AR forms is not verified here. No guarantee of RLS or Modified By until live acceptance passes. No direct AR REST fallback on failure.

- Old `AR_FORM` areas are kept intact but deliberately cannot read/write in 0.7.6. Manual JWT controls and transport removed. The generic REST adapter blocks direct AR/JWT paths, but arbitrary external REST/proxy integrations have their own trust model and are not certified as Helix-session access. Do not configure such a proxy to bypass this policy.
- Regular records continue using native SDK services and the default identity 379. No migration of native boards, app definitions, library storage definitions or existing preference records.
- No External Record support added. No automatic migration of name-based legacy AR field mappings to numeric field IDs. Use a new component/area, keep the prior configuration for reference. No new database records or seed data added by the release.
- Storage buttons stage the store, mode and key locally; Apply mapping publishes them with validated Area JSON. New components start in single/default mode with no storage; select Use built-in storage for a catalogue. Inspector edits can discard an unapplied draft; Apply before other edits. Custom storage selection in Inspector is not staged by these buttons.
- Empty data diagnostic distinguishes zero source records from a nonempty response filtered down by board rules. Fetch/write errors clear displayed rows; not a session-logout event listener. The platform controls authentication expiry; a rejected request does not trigger any fallback.

## Configure an AR test form

1. Add a new Yrell Kanban component in a test view. Leave regular Record definition empty. Enter the exact Developer Studio form name under **AR System Form (native session · preview)** on the design surface and click **Load form fields**. This is manual name entry, not a searchable form picker.
2. Verify Request ID (1) exists and title (often Short Description 8), Status (7) and allowed fields are correctly mapped. No GUID 379 requirement for this path. Status selection values are numeric according to the native metadata; verify actual values in the view.
3. Use Single board without storage initially; Base qualification empty; page size 100, maximum rows 500. Moves disabled initially; save read-only view and verify two normal users see only their respective rows. After this, explicitly allow moving between columns and clear Force read-only source if set. Apply mapping, then Save in Helix.
4. Optionally choose built-in storage, Apply mapping and Save. Create a board in the catalogue. Existing regular record configurations continue to work.

## Mandatory live acceptance before production

Use a dedicated Developer Studio test form, two non-admin users A/B, an admin, and three rows: A-only, B-only, common. Configure real server RLS, not client filters, and set field change rights separately. Compare each user's native Record Grid and Kanban under the same qualification and field mappings. Do not use actual production incident forms for early mutation tests.

| Case | Required result |
|---|---|
| Metadata load | Native record definition returns fieldDefinitions with Request ID 1; no AR JWT calls. |
| A and B read | A/B each see exactly their permitted rows. Inspect response, not just UI; no unauthorized row returned. |
| Field visibility | Restricted field values absent from actual response and UI for denied user. |
| A permitted move | Same record Request ID changes Status; field 5 and server Filter `$USER$` show A; original form data changes; no elevated identity. |
| B permitted move | Same test as B. |
| Unauthorized move | Denied by server (including a direct request to a B-only row from A using A's session); no changes to original row or audit trail indicating successful update. |
| Field change denied | Server rejects update; no silent impersonation or retry with other credentials. |
| Swimlane and marker | Both grouping changes and optional marker use one native save; server workflow is respected. |
| Expired/logout session | Refresh/move requests fail or platform reauthenticates as the same user; no AR REST retry or service account, no stale cards after rejected request. |
| Regular record regression | Existing TA Case and demo views work with ordinary native identity 379. |
| Storage | Apply publishes valid area and store together; create board and favorite as A/B; verify Submitter ACL and server isolation. |

Inspect Network for native record-definition, datapage and record-instance calls; do not share session cookies/authorization headers. Capture sanitized request/response shapes, HTTP status and AR server API/filter logs if failures. The exact AR native record instance ID semantics, returned payload shape, selection typing and server permission handling remain live SDK acceptance gates. No Maven build or real deployment was performed here.

References: BMC best practices for Innovation Studio (25.1, AR forms directly accessible from views/processes); BMC 25.3.01 enhancements (native record definition metadata for AR System forms). Offline tests use mock SDK types and injected services, not proof of Helix permissions.
