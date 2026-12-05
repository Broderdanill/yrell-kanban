# Release acceptance matrix — 0.9.32 toward 1.0

This is a checklist for actual Helix deployment, not a claim that the tests below already passed on a server.

| Area | Verify on the native SDK/server |
| --- | --- |
| Build | Both packages for SDK 26.2.01 and 26.3.01; confirm bundle versions, generated view component and library-first deployment. |
| Catalogue | 12 demo boards; favorites, recent, search, sorting, create, edit, archive; normal-user read permissions. |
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
