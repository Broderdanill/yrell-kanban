# 0.9.40 — reliable, explicit in-column reorder

Scope: improve native drag handling and visual feedback on top of 0.9.38 storage checks and 0.9.39 geometry. Both SDK source trees include the generic library and all 13 demo boards. No record model, API paging or authorization policy change.

## Changes

- Capture native `dragover` and `drop` at the same board boundary. Resolve the actual column/swimlane from the event target and pass that element explicitly into the drop handler. Enter Angular only for the commit. The previous template-level drop handlers are removed; external drags are ignored. Descendant buttons and links are pointer-transparent only while an internal drag is active.
- Resolve the latest insertion slot synchronously for each native dragover, rather than delaying subsequent previews until an animation frame. A frame remains responsible for edge scrolling and updating the live geometry. Use the existing binary midpoint search, 6px hysteresis, and unchanged geometry checks before committing the displayed anchor.
- Keep the stationary source footprint and existing cross-column destination styles. A 4px insertion line and localized overlay label (“Släpp här” / “Drop here”) make the changed position visible. Display “Oförändrad placering” / “Same position” on the source for the original slot. Both indicators leave layout and hitboxes unchanged. Remove all transient classes and labels on completion/cancellation.
- Ignore ambiguous zero-coordinate, null-related-target dragleave events (some browsers emit them while crossing descendants). The next dragover/drop/dragend still resolves or clears the preview.
- While an order save is pending, show a wait cursor and replace the existing toolbar count with “Saving card order…”. Continue to serialize order writes, rather than racing the stored board version. If sorting is unavailable at drop or the anchor no longer belongs to the loaded cell, report it explicitly rather than silently accepting the gesture.
- No extra data reads during a drag. Preserve 0.9.38 snapshot verification, optimistic update/rollback, lazy loading, filtering, lane boundaries and the 500 persisted-ID cap. Last loaded slot is not the last record on the server.

## Sandbox acceptance

1. Drag from first to middle, middle to first, middle to bottom and bottom to middle repeatedly with varying card heights. Test card titles, bodies, gaps, buttons, and empty lower space. Do not pause before release. Verify the blue label matches the saved placement.
2. Hover around the 6px midpoint tolerance, cross quickly, return to the original slot and cancel with Escape/dragend. Original slot shows “Same position” and causes no save. Check marker and cursor cleanup.
3. Try another reorder while the first save is pending. The toolbar must say “Saving card order…” and the wait cursor must indicate the temporary lock; the next drag must work after confirmation. Reload and verify persisted order.
4. Test quick filters, tabs, swimlanes and the five-card paging board. Reorder and click Load more; no extra case reads during drag. Test auto-scroll up/down with sticky headers and existing native scroll owner.
5. Confirm cross-column moves and blocked transitions are unchanged. Test save failure and real board version conflict. No production authorization policy is added.

## Local verification

Run `bash test.sh` and `python3 tests/reorder-browser.py` in each SDK tree. The browser test compiles the actual component class and uses real Chromium DOM with mocked Angular/SDK services. It checks capture across nested elements, quick consecutive events before a frame, real mouse drag, source no-op, footer drop, cross-column dispatch, stable geometry and both scroll directions. Native Helix deployment and actual user acceptance remain required.
