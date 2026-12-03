# 0.9.14 — Conditional card actions

Library-only upgrade from 0.9.13; no new records or seed changes.

## View Designer → Card actions

1. Add action and enter a name (max 80 characters).
2. Enter **Show when (qualification)** on the primary case form. Use the same supported grammar as quick filters; enable any additional fields with the selector in this section. Field names or numeric IDs in single quotes, strings in double quotes, numbers, `$USER$`, `$NULL$`, AND/OR/NOT and comparisons. Empty qualification means all readable cards.
3. Optionally enter a trusted HTTP(S) or relative link template, e.g. `/helix/index.html#/com.example.app/view/com.example.app:Edit?RecordId={recordId}`. `{recordId}` is the native record identity; `{id}` is the displayed case key. No URL means an intentionally disabled placeholder, not a save operation.
4. Apply mapping and save the view. Up to 12 actions per component, shared across its boards.

Example: **Edit IT case** with `'IDCaseMode' = "IT"`; **Assign to user** with `'AssignedLogin' = $NULL$`. Replace names with actual allowed field names/IDs.

The old move/reorder menu is removed. Drag-and-drop and shared manual card ordering are unchanged. No configured actions means the button is hidden. Opening a configured menu queries each action against only the current native record identity with the current Helix session; there are no per-card qualification queries on board load. Unmatched and failed checks do not expose the corresponding option. Results are not cached across openings. If no rules match, the menu shows a short empty state. A link opens in another tab; the destination still enforces its own permissions and workflow. No inline editing or arbitrary write/execute actions are implemented.

Unassigned cards no longer render an empty question-mark avatar. A configured assignee must have a nonblank identity; image-only layouts may show a valid explicit image. The card-layout preview uses the same visibility rule.
