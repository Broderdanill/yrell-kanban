# 0.9.39 — forgiving in-column card reorder

Scope: in-column reorder only; app/record definitions, native status moves, server paging and 0.9.38 board write conflict checks remain unchanged. Both SDK targets ship the generic library and all 13 demo boards.

- Delegate dragover to the complete column/lane cell. Drop bubbles to the same cell; the old card-specific drop path is removed.
- Exclude the dragged card from insertion candidates, retaining its original DOM footprint. A binary search over live card midpoints chooses a canonical insertion slot; 6px hysteresis around the adjacent boundary stabilizes the preview. The original slot is a no-op.
- The marker is an out-of-flow pseudo-element. Commit the displayed slot unless scrolling/layout invalidates its geometry, then resolve against live geometry. No writes while dragging; only a changed order uses the existing optimistic save/rollback flow.
- Cache card elements during the drag. Coalesce subsequent previews into animation frames outside Angular; read only the binary-search midpoints and adjacent boundaries, not all card positions each frame. Auto-scroll the existing vertical Helix/document scrollport progressively at its edges, accounting for pinned headers. Stop frames and markers on drop, cancel, departure or component teardown.
- Loaded/visible cards only: filtering, lane boundaries and manual ranks remain enforced by the existing reorder logic. Bottom placement means last visible/in-memory slot, not the last record on the server. No extra API page reads. The existing 500-ID persisted-rank limit remains.

## Verification

Both SDK trees: TypeScript structural compile (mock SDK), 111 runtime tests, geometry unit checks and Chromium reorder test passed. The browser test uses real DOM and compiled component with mocked SDK/Angular services, including a real mouse drag, nested target and gap events, unchanged geometry, both scroll directions and cancellation. The combined offline suite reached the execution time limit, so not claimed complete. Native Helix build/deployment and actual user acceptance remain required. No server authorization policy is added.

## Sandbox acceptance

1. Drag from first to middle, middle to first, middle to bottom, and bottom to middle. Drop on a card body, gap and empty lower space. Verify preview equals actual position and reload persists.
2. Hover around a midpoint, cross quickly, cancel via Escape/dragend, and drop in the original slot. Verify no flicker or write for an unchanged order.
3. Test different card heights, long columns with sticky header, browser/Helix vertical scrolling, both scroll directions, and teardown. No additional scrollbar or background scroll after release.
4. Test quick filters, sections, swimlanes and the five-card server-paging demo; load another page after manual reorder. Verify no server read while dragging, no change to other lanes and no hidden cards moved out of their slots.
5. Verify cross-column status moves, blocked transitions, save failure rollback and 0.9.38 conflict behavior.
