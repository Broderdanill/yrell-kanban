# Yrell Kanban 0.9.27

UI/UX refinement; no record definition or seed data changes. Both library and demo application are versioned together for 26.2.01 and 26.3.01.

- Card priority moves to the top row, redundant section-field badges/labels are omitted, assignment group labels show the final hierarchy level while preserving the original tooltip, and avatars and relations use tighter spacing.
- Catalogue uses the available width, places descriptions below names, displays the case type and client-side editing eligibility, and supports ascending/descending header sorting. This indicator does not grant server write permission. Creator and modified date remain visible.
- Board settings separate Permissions and Advanced (including archive); the existing grouping controls remain in Columns and Swimlanes, with explanations for designer locks.
- Sorting a card within its cell shows an insertion line, including gaps between cards. Dropping on itself does nothing; cancelled drags clear the marker. Manual ordering is immediately projected, marked pending, and rolled back if the board write is rejected or cannot be verified. Existing revision check, permissions, 500-card saved-order limit, and server confirmation remain; uncertain writes require refresh. No case-record write is issued for reordering.
- Existing move transitions, scoped statuses, aliases, data sources and caching are unchanged. No new API calls for visual changes.

Offline verification: structural TypeScript compile and 88 mocked runtime tests per SDK. Actual Helix SDK build and browser rendering in Helix require the target environment.
