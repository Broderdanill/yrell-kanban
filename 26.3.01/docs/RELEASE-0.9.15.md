# 0.9.15 — Sections and nested swimlanes

This library-only release adds a distinct, optional section axis without changing the app or library record definitions. The 0.9.14 actions and avatars remain unchanged.

## Configure a new area

In View Designer, open **Case types and scope → Board structure**:

1. Select the primary CaseMode/CaseType field as **Available case types on boards** (Board scope). This controls the record selection, not the layout. Configure its related ID/name source if needed.
2. Select **Section grouping (top-level, optional)**, normally the same field. Choosing a scope initially suggests it as the section unless you explicitly choose another value or None. A section is read-only as a drag destination. The field only needs an allowed Filter or Swimlane role; the guided designer grants the Filter role.
3. Set **Default swimlanes within each section** to a different field, such as assignment group or assignee, or None. Configure that field's related labels and membership as usual. This is the default for new boards. Owners can change the grouping in Board settings → Structure.
4. Under **Status and workflow**, set the primary status field as columns, its related status ID/name/sort source, and the allowed-values membership context to the section field if the available statuses differ by section. Transitions may use a different context, such as CaseType, as in previous releases. Enable writable column and/or swimlane moves explicitly.
5. Apply configuration and save the view. In a board, select scope values in General, choose the section field and optional inner swimlane field in Structure, and configure status visibility under Columns.

## Runtime

- Each section contains one set of column headings and optional collapsible swimlanes. Empty allowed columns are drop targets. Status membership restricts each section's columns independently; use globally unique status IDs as before.
- The section title and column headings stick together within a shared vertically scrolling board viewport. A new section replaces the preceding header. Horizontal scroll is shared with the board's synchronized top scrollbar; each section independently sizes its columns using the personal width settings. Traditional boards without sections retain their column/swimlane layout and gain sticky headers.
- Counts reflect the displayed filtered cards. WIP counts for section headers are scoped to that section's base selection. Existing per-column WIP thresholds remain configured on the board.
- Collapse/expand sections and inner lanes independently. Both are stored in the user's existing personal settings when available. The board menu provides bulk collapse/expand. The existing personal-settings bounds still apply (100 saved collapsed section keys and 100 lane keys).
- Reordering uses a section + lane identity to avoid collisions. Old scope-as-lane order keys are retained when there is no inner lane. Changing the grouping in board settings clears the old ordering as it did for a lane change.
- Moves across sections are blocked, including indirect configured field updates that would change the section. A native pre-save DataPage check also verifies that the record still belongs to the dragged section. The current user must retain write access, valid status transitions and membership; no new API or write path is introduced.
- For large directories, inner lanes are based on observed values; small configured/membership-derived lanes (up to 30) can be shown empty when Hide empty swimlanes is disabled. A large directory is not expanded into thousands of empty cells per section. Selecting a group that has no visible lane requires adjusting the board/filter or using the case application.
- New headers use the existing canvas/column/foreground/accent/border theme variables, including dark mode. No global CSS is applied.

## Existing boards and installation

When an old board uses its scope field as swimlane and has no explicit section preference, it is interpreted as a section with no inner lane; filters, status values, and order keys are kept. Other boards keep their existing grouping unless a section default has explicitly been configured by the developer. Explicit None is supported. Old collapsed scope-lane keys are migrated in personal presentation when the section opens. The catalogue reports adjusted boards; save board settings to persist the new layout. No bulk rewrite of server records is performed.

The full source archive supports 26.2.01 (ZIP only) and 26.3.01 (build + deploy). Use the existing library upgrade workflow; no app removal or reseed is required. The demo retains its 12 existing boards and seed data. To try the nested layout, open the shared Case board, keep the CaseType scope as sections and choose CaseAssignmentGroupId under Structure.

Offline verification: structural TypeScript compile against mock SDK definitions, regression suite and section projection/migration/order/native guard tests. Chromium verification uses actual component stylesheet and a static reproduction of the section hierarchy; it is not an Angular/Helix integration test. Real SDK build and runtime testing in Helix are still required.
