# Release acceptance matrix — 1.0.0-rc.5

This is a checklist for actual Helix deployment, not a claim that the tests below already passed on a server.

| Area | Verify on the native SDK/server |
| --- | --- |
| Build | Both packages for SDK 26.2.01 and 26.3.01; confirm bundle versions, generated view component and library-first deployment. |
| Catalogue | 13 demo boards; favorites, recent, search, sorting, create, edit, archive; normal-user read permissions. |
| CaseMode | Active catalogue independent of loaded cards; ID/name mapping; empty type/status columns; exact and shared `%` definitions. |
| Tabs | Fresh user defaults to tabs; explicit Sections survives reopening; type choice retained; narrow toolbar falls back; single type has no tabs. |
| Scroll | IT board at 150/230/300px and narrow browser: all columns reachable with native horizontal scroll; vertical scroll remains native. Dispatcher, sections, tabs, no-section single lane, fullscreen; no clipped final column. Return to another Helix view and verify host styles are restored. |
| Sticky headers | In both themes, scroll across long section boundaries and dispatcher swimlanes. No card pixels above/between headers, clipped search focus, stacked obsolete headings or horizontal misalignment. |
| Settings | Long group selection does not overlap save controls; checkbox and label align, own-group default and search results correct; filter and editing groups independent. |
| Movement | Valid/invalid transitions, group/user restrictions, merged destination, empty columns, optimistic preview and silent success. Error restores visual position; uncertain response reconciles; no duplicate writes. |
| Reordering | Drag across gaps, first/last positions, self-drop, cancellation, filtered subset and server failure; no scroll jump; reload verifies saved rank. |
| Relations | Ordinary cards unmarked; parent/task/both distinguishable; link and progress correct; small widths; no additional API request for symbol. |
| Permissions | Two non-admin users with different groups; restricted group must never become selectable via API cache; test direct write denial of unauthorized board edits/archive via server workflow (required, not yet supplied). |
| Filters | Native saved AR text; missing or invalid searches fail without widening query; fixed qualification remains; test actual EXTERNAL() context if used. |
| Performance | Test 500, 1,000, 2,500 and 5,000 cases; cold/warm loads, API count and response time, projection cost, browser scripting/layout and memory; compare Sections vs Tabs. Test on a normal non-admin user with realistic RLS. |
| Recovery | Backup source and server records; install archive CRC and SHA-256; preserve `.git` and release files; test rollback procedure in sandbox. |

For browser diagnostics use DevTools Network and Performance. Record the board, filters, visible rows, rendered mode, native response times and slowest data source. Do not log full sensitive qualifications or record values. Passing offline tests does not establish server-side authorization, native compilation or production performance.

**Design acceptance:** compare against [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md). Verify flat tabs, no card shadows, consistent tags and controls, clear focus, dark/custom colors, native app labels and settings without nested panels.


## Live production sign-off gate (paging and authorization)

| Scenario | Required result in native Helix |
| --- | --- |
| Initial paging | `CASE.SHARED-PAGING`, 5 cards per column; request bounded by the transport page cap. No full-selection primary query or count-all. |
| Load more | Identity-only request at the preceding offset, followed by the same column qualification and next page. Counters retain `+` while more data is known. |
| Concurrent changes | User B deletes/moves/inserts a card before or at the boundary while user A loads more. If checked IDs differ, keep confirmed rows, show refresh guidance, prevent further move/order until refresh. Changes outside the checked boundary may remain undetected. |
| Manual order | Native sort differs from browser numeric collation (e.g. CASE-1, CASE-10, CASE-2); move a visible card and load another page; verify ranks and reload. Test 500-ID limit. |
| Resource limits | Set technical cap small; exercise tabs, merged columns, discovery, swimlanes and repeated Load more. No request exceeds configured transport size; cap is visible and no confirmed cards are evicted. |
| Cancellation | Search while a slow read runs, switch board, destroy view, revoke access; stale pages/avatars must not overwrite new results. |
| Authorization | Complete the direct native API tests in SERVER-AUTHORIZATION.md with non-admin users; client tests alone do not satisfy this gate. |

Production sign-off requires a successful native build/deploy for each supported target, live paging/drag/sort checks, permission tests and a reviewed performance trace. RC.2 is a sandbox acceptance candidate, not approved for production.

## 0.9.36 additional checks

- Verify an ordinary reader with permitted server access sees shared boards; missing/invalid Version is reported as an incompatible board rather than assumed to be 1. Check old board data before upgrading.
- Confirm save, archive and manual reorder reject stale identity, JSON, scope, name or version. After a successful write, verify persisted ID, raw JSON and incremented version. Test an error/timeout in settings: previous loaded cards remain behind the dialog, error is shown inside it, uncertain writes cannot be repeated without refresh.
- Run the opt-in disposable sandbox AR REST authorization probe documented in SERVER-AUTHORIZATION.md, followed by equivalent native IS API tests and the remaining manual security matrix. Do not call a generic HTTP failure a permission pass.
- Record evidence for actual native build, live performance with ordinary accounts and server authorization. No production sign-off until the deployment owner has confirmed these gates.

## 0.9.37 additions

- Verify catalogue display and edit controls with Template Key visible/unreadable. Change Template Key on the server after opening the settings; save/archive/manual ordering must reject stale metadata. After saving, verify CUSTOM.
- Use the disposable authorization probe with `--check-concurrent-writes` and review actual server responses and persisted state. Do not mark the gate passed based on offline mock results.
- Stop incrementing pre-RC versions just to repeat the server gate: gather actual native SDK build, live security and performance evidence before deciding RC status.

## 0.9.38 hotfix acceptance

- In a single session, save settings twice, reorder a card within one column twice and reload. No false conflict. Confirm incremented versions and persistence.
- In a second session, edit the board after opening settings; verify stale write rejection. Test missing field access, archive and an uncertain result.
- If SDK metadata differs, the fallback must issue only a bounded DataPage read for the exact board record ID, not re-read case data. Conflict diagnostics must contain field names, never field contents.

## 0.9.39 reorder acceptance

Run the SDK release-specific sandbox tests in `docs/RELEASE-0.9.39.md` in each SDK tree. Verify the same displayed and committed slot on nested card content and gaps; no save in the original slot; edge scrolling starts and stops cleanly. Test filtered subsets and paging without fetching hidden cards during drag. Chromium mock-boundary tests do not replace native Helix acceptance.

## 0.9.40 reorder acceptance

Run the SDK [release checks](../26.3.01/docs/RELEASE-0.9.40.md) in both SDK trees. Verify rapid consecutive pointer events before a frame, nested content, footer drops, repeated up/down moves, original-position no-op feedback, and the pending save toolbar/cursor. No new data reads while dragging. The user must verify real native Helix behavior; mock-boundary Chromium tests alone are insufficient.

## RC.2 additional gates

- Build and verify both native packages with version 0.9.45, with matching app dependency; do not deploy 26.2.01 from the automated script. Confirm clean install and source rollback, and rehearse server rollback from backup. No automatic deletion.
- Run all offline checks and three Chromium scripts for both SDKs; see RC-RESULTS.md for evidence and outstanding items.
- Enable diagnostics as documented in PERFORMANCE.md, exercise cold/warm reads, load-more and reorder; disable and reload. Confirm no new log output with identifiers or record data. Capture a sanitized performance trace, including heap after repeated board switches.
- Accessibility: test keyboard focus, menus, visible focus, contrast in all themes, browser zoom 125/150/200%, long labels, and availability of an alternative to drag for each required operation. Do not claim conformance if any essential action is inaccessible.
- Review generated Yarn/Maven dependencies with the actual installed SDK and organizational vulnerability tooling. Fix material findings or document an explicit release exception.
- Verify server policy with two ordinary accounts (native IS and exposed AR paths), simultaneous same-version saves, and group membership revocation. No 1.0 production approval before passing these tests.

Record SDK/bundle version, tester, date, evidence, result (PASS/FAIL/NOT RUN), defect and disposition for each live check. Do not mark the gate passed merely because a mock test passed.

## RC.2 targeted acceptance

- AR join with repeated IDStatus rows and distinct destinations; two CaseModes with the same status ID and different names. Verify correct labels, no duplicate columns and valid moves. Verify a real conflicting label within one context is reported.
- Open, apply, save, close and reopen View Designer repeatedly. Switch between status, scope and assignment metadata; verify both primary/source CaseMode mappings, status destination, appearance and other configured IDs survive.
- Native Administrator (group 1) outside the board's editor groups can edit existing shared board settings and reorder; archive only where allowed. Ordinary reader and similarly named application group remain restricted. Test revoked membership, missing permissions, and direct native write policy separately.
