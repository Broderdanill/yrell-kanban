# 0.8.9 — Explicit columns and compact toolbar

- Configured columns are authoritative. Unknown/missing values do not contribute to cards, counts, WIP or lanes. Empty columns remain drop targets; saved labels and order remain stable. Existing stored boards are not modified automatically. No-column boards must configure values; no-grouping mode is unchanged.
- Add or remove values in board settings; use metadata options or manually enter native text/numeric/boolean values. Configure defaults in View Designer for standalone boards. Selection additions are explicit; invalid removed metadata options are reconciled on read.
- Filters are in a compact panel; My work, search, clear and count remain directly accessible. Secondary actions and view settings are grouped.
- Integrates 0.8.8 HOTFIX1 production regression test. Source-only release; actual SDK/browser/server verification must be performed locally.

Acceptance: create a board with TODO and DONE text values, move the last TODO card to DONE, then move it back. Repeat with native Selection IDs (integer), a nonconfigured status and a saved subset. Check that the unconfigured status produces no column, card or count. Open Filters and View menus at desktop and narrow widths, confirm quick filters, refresh, copy link and fullscreen. Check current user's native ACLs. Existing 0.8.8 boards with a saved columns array keep that exact subset; if no values were saved, configure them in settings or View Designer. No database migration or source record change happens on upgrade.
