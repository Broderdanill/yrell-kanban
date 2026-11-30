# 0.6.1 — Optional Column Grouping

- Board settings > Columns > No column grouping. Swimlanes remain optional and independent. Board filters, source qualification, quick filters, sorting and card presentation are unchanged. Cards flow in a responsive grid inside each swimlane; without swimlanes there is one grid. No artificial column title or WIP control.
- Native mapping designer supports `No column grouping` as the default for new boards, independently of the lane. Existing saved boards retain their own grouping. For an advanced area the default `grouping.column` may be `null`.
- Board preferences (`schemaVersion: 2`) store `column: null`, `columns: []`, `move: false`, and no aliases or WIP limits. Switching grouping resets column-specific mappings and WIP; it preserves the selected lane (unless it is the new column field), filters and appearance. Existing grouped records need no migration. 0.6.0 and earlier cannot read new ungrouped records: export them and switch to a real grouping before rollback.
- Native and AR adapters support lane-only updates when explicitly enabled and allowed. REST remains read-only for lane movement. No synthetic field is read or written; the implicit UI bucket key is never sent to Helix as a field value. No manual rank/order writes.
- Same bundle IDs, SDK 26.3.01. No app definition or demo-data changes. Upgrade packages omit seed records. No Git operations.

## Acceptance in Helix

1. Back up database and export local view edits. Upgrade both bundles. Hard reload browser.
2. Existing grouped board shows same cards. Edit Columns, select No column grouping, save, refresh; compare card totals and base/quick filters. Try changing swimlane to Status, Team, or None; ensure only one section per lane, no phantom column title.
3. With a writable lane and lane moves enabled, move a card to another lane; verify underlying lane changes but previous status stays unchanged unless status is itself the chosen swimlane field. With lane moves off, cards must not be draggable. Switch back to grouped mode, configure columns again, verify.
4. In View Designer, set default column to No column grouping, choose optional swimlane, Apply mapping, save view. Existing saved board layouts remain independent.
5. Check native Settings gear, narrow viewport, light/dark themes and persistence under a normal user.

Offline tests and mock SDK structural TypeScript compilation do not verify actual BMC SDK template compilation, browser rendering or deployment.
