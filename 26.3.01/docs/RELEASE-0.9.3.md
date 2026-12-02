# 0.9.3 — Clean installation

## Scope

Fresh app only. Bundle IDs remain `com.yrell.kanban.lib` and `com.yrell.kanban`. Delete existing app first, then library, manually and after backup; do not delete the SDK source tree or Git repo. A library may be used by other apps; check dependency use first. No data migration. Existing app data, board preferences and library storage are lost if the old bundles/records are removed. Restore or export anything required first.

- One `Case Kanban` view, one `CASE.SHARED` area, `CaseBoard` record for all boards. Twelve saved examples. 54 app views, 19 app record definitions (18 Case records including CaseBoard plus existing personal preferences record). Two library storage definitions unchanged.
- Case management, saved searches and configuration remain. No old case-type views, separate Basic demo task/service/integration catalogues, or obsolete container references. Legacy fixture files are retained only for automated regression tests.
- Shared area allows direct status, priority, group and assignee changes when selected. The group and priority mappings constrain values to the selected CaseType. Group changes also validate the current or new assignee membership. CaseType itself is not writable through the board. Manual column selection narrows related-value columns; an empty selection for all-mode lookup uses the qualified values. The base status overview is read-only to avoid ambiguous status mapping.
- Old delta seed data and generators removed. Full seed on first-deploy: 315 Case records, 160 relations, 15 cases assigned to dice, 10 memberships for dice, 13 searches, 12 saved boards, 3431 demo rows total. No modification of native User or Group records. Retention uses seven days by default, based on actual Modified Date; sample completed cards have fixed timestamps, so use 0 days to see all if testing later.

## Install and test

1. Install source using the dual-SDK installer. Build both with the appropriate local SDK. `YK_UPGRADE=0 bash build.sh --all` creates both fresh deployment archives with all seeds. No deployment for 26.2.01. In 26.3.01 build and test before removing anything on server.
2. Back up any existing definitions/data and check library dependencies. In Workspace remove/uninstall the old `com.yrell.kanban` first, then `com.yrell.kanban.lib`. Confirm absence of both. If the platform leaves records behind or reports dependencies, resolve in supported admin tools; do not delete DB tables manually. No uninstall performed by scripts.
3. For 26.3.01 run `bash deploy.sh --all --first-deploy --built --reactor` with HELIX_URL and HELIX_USERNAME configured. No upgrade or seed delta flags. Confirm target at prompt. Alternatively manually install the two generated ZIPs in Workspace, library first. Do not mix SDK versions.
4. Open application in a new browser session and select Case Kanban -> Alla brädor. All 12 example boards should appear together. If no boards appear, check fresh seed import and native permissions rather than repeatedly reimporting seed data.
5. Open Alla ärendetyper: IT, HR, Ekonomi, Fastighet, Säkerhet have independent status columns. Use Mina ärenden (dice), search for EK-DICE-1 and drag Registrerad -> Granskning, in Ekonomi only. Check lastMoveStatus and `[YK move]` console diagnostics; no move across case types. Verify persisted status and base status after reload.
6. Test IT and Ekonomi together; create a board selecting multiple types. Test Dispatcher – IT (group/assignee membership), Hybrid – IT (fixed priorities and status lanes), IT – fasta statuskolumner, and IT – hög prioritet (saved search). On Alla – basstatus, movement is deliberately disabled.
7. On Alla ärendetyper, search IT-DICE-1 and expand its two child relations. Test retention by setting 0 days. Open Sparade sökningar to inspect the query source, and add saved searches as quick filters. Test Mina grupper (dice has 10 memberships).

## Acceptance limits

Offline checks exercise shared source, actual stored demo board JSON, fixture qualifications, mock SDK transport, native view/container references, full seed staging, and package validation. No real BMC SDK compile, AR form import, server deployment or browser integration is claimed. Native record permissions, native UI actions and server workflow need live tests. The Developer Studio companion remains schema/CSV and a single Area mapping, not directly importable AR definitions. Case data and history are demonstration data, not a fully implemented production workflow.
