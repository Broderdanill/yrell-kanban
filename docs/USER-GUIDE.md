# User guide

## Find and open a board

Use the catalogue search, favorites and recent tabs. Select a board to open it. Permission indicators are advisory; Helix server permissions govern reads and writes.

## Work with cards

Use text search and quick filters to limit the server selection. Mine/My groups depend on configured field mappings and the current user's directory membership. Case-type tabs fetch an unloaded type on first visit, then reuse loaded rows until refresh. Use sections if multiple types must be visible together. The board uses the existing native scroll owner for horizontal and vertical movement.

A column shows its loaded count; `+` means another row was found, `?` means the total is unknown. Ladda fler fetches another page for the column (or a bounded discovery page for dynamically discovered axes). If the technical cap or a changed server selection prevents loading more, narrow the selection or refresh. Search also includes records not yet loaded. Do not interpret loaded counts as exact database counts.

Drag a card to an allowed column or swimlane to update the mapped record fields. The card moves optimistically and is reconciled with server data. An error may mean an uncertain write; refresh before retrying. Normal success is silent. When reordering within a cell, use the Släpp här marker; Oförändrad placering makes no write. Wait for Sparar kortordning… to finish. Reordering operates on loaded cards; the last loaded card is not necessarily the last server record.

Relations identify parent/task roles only when configured. Ordinary cards have no role marker. Use links to open related records subject to Helix permissions.

## Board and personal settings

Shared settings include column values, merged columns, sorting, filters, editing groups and layout within the designer's allowed configuration. Manual order is saved separately from base sort; reset manual order to restore the default. Personal settings include favorites, tabs/sections, widths, appearance and refresh. Shared edits affect other readers; personal preferences do not. If saving reports a conflict, refresh and reapply the intended change.

See [configuration](BOARD-CONFIGURATION.md) and [troubleshooting](TROUBLESHOOTING.md).

## RC.10 — tags and performance

See [RC.10 release notes](RELEASE-1.0.0-rc.10.md) for the new Tags display mode and the bounded relation target reuse.

### Card search (RC.11)
Type a search and pause for 700 ms, or press Enter to search immediately. Clear applies immediately. The search remains editable while results load. Technical warnings about other incompatible boards are in the browser console.
