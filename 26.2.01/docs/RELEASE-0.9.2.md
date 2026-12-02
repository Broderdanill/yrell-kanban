# 0.9.2 — Case Kanban, native page reads and relationships

Based on 0.9.1. Same bundle IDs and native Record/AR adapters. No new required records or schema fields. Existing saved boards and demo cases are not automatically rewritten.

## Upgrade and new demo data

For an existing 0.9.0/0.9.1 Case demo, use `YK_SEED_CASE_DELTA=1` with an upgrade once. This includes only the 59 appended demo rows: eight shared boards, one demo user `dice`, ten memberships, fifteen cases, fifteen flags and ten parent-child links. The original seed row IDs are unchanged and excluded from the delta. Native import uses MERGE: backup first and do not repeat the delta if its rows have been edited; other locally created records can still conflict with imported identities. If the Case demo was never seeded, use `YK_SEED_CASE_DEMO=1` instead. Neither flag is needed on ordinary upgrades. Never combine both flags.

SDK 26.2.01: `YK_UPGRADE=1 YK_SEED_CASE_DELTA=1 bash build.sh --all` (ZIP only). SDK 26.3.01: `YK_SEED_CASE_DELTA=1 bash deploy.sh --all --upgrade --reactor` (sandbox only). Use both bundles for this release. Deployment and native import must be verified on the real server.

## Case catalogue and grouping

Open Case – Kanban in the shell. New boards use the shared Area `CASE.SHARED`. Choose one or more Case Types (no selection = all matching the Area scope); the catalogue displays the selected types. Default columns are type-specific statuses, with Case Type as swimlane. Membership mapping from status ID to type ID determines available columns for each swimlane. A board with a single selected type can use other swimlanes; otherwise use type swimlanes or common base status. The base-status example is intentionally read-only, because mapping a shared base status back to a specific status is ambiguous. Type moves are not enabled. Existing type-specific boards remain available in Case – Äldre brädor; no automatic migration or rewriting of user boards. No empty cell placeholder; the entire cell remains a drop target.

## Mapping and personal filters

View Designer: load related metadata and choose field name (ID); the numeric IDs remain the stored values. Configure optional scope field, saved searches and membership source. Board settings support a reference to a saved search both for the base qualification and as a named quick filter. Native qualifications are combined with AND; supported syntax is the existing constrained qualification grammar. My cases adds a native assignee = $USER$ condition. My groups reads memberships for the current user, intersects them with the qualified group source, then filters the already loaded base rows by one or more selected groups. This is a display filter, not an access boundary. For AR User map the login field (101) and Group List (104), use Request ID (1), and set the delimiter to `;`. Map the group ID and label from the qualified Group form separately. Verify actual metadata/permissions and native return shape. Bounded lookups fail visibly rather than silently truncate.

Completed retention: the developer maps the modified date field and explicit terminal status IDs. The shared demo includes Closed/Cancelled in all five types, default 7 days; board settings can change this value (0 = unlimited). This hides cards, not records. Unknown timestamps stay visible. Retention uses Modified Date, not a separate completion timestamp.

## Card relationships

Optional Area-level `cardRelations` configuration: native relation record/form, identity field 379 or 1, primary match key, source key, target key, relation type key, qualification, and per-type outgoing/incoming labels. In View Designer choose Card relations under the optional related values section. Load metadata for the related source. Type key `2` in the demo means PARENT_OF; the source is the parent and target is the child. Configure outgoing `Moderärende · uppdrag`, incoming `Moderärende`, and optionally progress. Progress counts readable related cases in configured terminal statuses; it is not a workflow rule. Children outside the board selection are looked up in batches under the trusted Area base qualification and native permissions. Unreadable targets are omitted. Relation lookup has a configurable limit up to 500 records; errors do not prevent the main board from loading. No per-card query, no relationship updates, no external URL rendering. Additional internal relation types can be configured later. The demo has 315 cases and 160 relations; each type has a DICE-1 parent with DICE-2 (terminal) and DICE-3 (active) children. Their native flags agree with the new links. `dice` is only a demo user, not a modified Helix User record.

## Moves and diagnostics

Use `RxRecordInstanceDataPageService.post({params})` for page reads, including related sources, saved searches and personal preferences. Single record reads still use `RxRecordInstanceService.get` and writes use `save`. Console markers: `[YK move] drag started`, `drop received`, `native update started`, `native update confirmed; reloading board`, `board reload confirmed`. Blocked moves and failures have a visible message. Native structured error messages and read/save stages are preserved. No retry of writes. A drag ending without a drop is reported separately. Links inside cards are not independently draggable.

## Verification boundaries

Offline TypeScript structural compile against mock SDK boundaries, runtime state tests, related-value tests, and native demo structure tests. No actual BMC SDK/server build, Angular template compiler, live browser drag/drop or server import validation. The exact deployed root cause of a missing drop/save remains unconfirmed. Capture the lifecycle markers and the relevant single-record save HTTP status/response if it persists (redact sensitive values). AR examples remain field specifications, CSV and configuration, not verified importable AR .def files. No server workflow is added; native permissions and server rules must enforce business validation.
