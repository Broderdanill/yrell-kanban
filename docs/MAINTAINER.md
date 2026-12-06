# Maintainer guide — 0.9.32

## Boundaries

The library (`com.yrell.kanban.lib`) is independent of the reference app (`com.yrell.kanban`). Both SDK source trees use the same runtime/shared implementation; SDK-specific tooling selects the correct native SDK. Do not mix generated dependencies, alter Git automatically, or put Case-specific business rules in the library.

## Source map

| Path under `library/src` | Responsibility |
| --- | --- |
| `view-components/yrell-kanban/design/` | Designer controls, metadata mapping, validation and serialized Area configuration |
| `view-components/yrell-kanban/runtime/` | Runtime presentation, native data orchestration, event handlers, optimistic overlays and personal settings |
| `shared/board-area.ts` | Area and board preferences contracts, policy and effective board |
| `shared/qualification.ts` | Restricted filter grammar, native saved-search composition and scope |
| `shared/data-adapters.ts` | Native pagination, data field selection, move validation and transport |
| `shared/related-values.ts` | Status catalogue, lookup and membership indexes, relation batches, directory queries |
| `shared/board-projection.ts` | Pure filtering, section/lane/column projection, WIP and counts, manual-order overlay |
| `shared/manual-order.ts` | Cell identity, rank merge and sorting |
| `shared/section-navigation.ts` | Personal display preference, active tab, overflow partition |
| `shared/native-scroll.ts` | Temporary lease on the existing native scroll owner and safe layout wrappers |
| `shared/personal-storage.ts` | Personal records and validation |

## Read and render lifecycle

1. Resolve the Area; obtain current-user membership, qualified scope catalogue and saved-search metadata. Saved-search reads run independently of the membership/scope chain. A scope backed by the directory must wait for membership.
2. Load the catalogue and personal preferences. Do not load case records for a catalogue-only view.
3. For an opened board, combine the fixed Area qualification with saved search, selected CaseMode and board group/filter restrictions. Read paginated cases through the user's native Helix session. Only mapped fields are requested. The default is 50 cards per column per load, with a separate developer technical cap of 5,000 for new areas. Existing configured caps are retained; manual rank storage remains limited to 500 IDs.
4. Fetch necessary display references, status rules, relations and assignment data in scoped/bounded queries. Group/user directory search is explicit and permission-aware, not an unrestricted initial fetch.
5. Project the immutable confirmed row snapshot into sections/lanes/columns. Projection caches are keyed by row/config/filter identity. Manual ranking reuses the base projection; only affected cell arrays are replaced. Status and membership lookups use indexed technical IDs. Tab mode renders only the selected section and uses a stable array identity; a first visit to an unloaded tab may create bounded page queries, while already loaded tabs reuse their rows.
6. Dragover handling runs outside Angular; DOM markers do not modify the row snapshot. A move creates a preview overlay, then performs native validation and save. On success the authoritative state is reloaded; on failure the preview is removed, with reconciliation for uncertain server responses. Successful moves are silent. Only one mutation at a time; no automatic database rollback write.

## Performance invariants

- Preserve OnPush and stable `trackBy` identities. Keep template getters cheap and cache only against stable snapshot identities. Invalidate when rows, board mapping, Area or filter state changes.
- Use map/set membership and batched reads; no per-card record requests during initial render. Directory read cache is local to the component (120 s, max 32 query results and 10,000 rows); display lookups use a separate short-lived cache. No directory browser storage. Clear caches when changing Area/session and verify access on the server.
- Keep drag indicators and pending states out of document flow. Do not add a per-frame full DOM measurement, a global scroll listener or an internal scroll container for the board.
- `native-scroll.ts` walks ancestors once when the board element is attached. It uses the existing vertical scroll owner, temporarily enables horizontal overflow if hidden, and releases non-scrolling clipping wrappers only when safe. Inline styles are reference counted and restored on teardown. Body/html locks and intentionally clipping vertical containers are not overridden. The actual Helix host must allow native overflow; if a custom host uses fixed/paint-contained wrappers, verify and configure that host. The horizontal scrollbar may be at the bottom of a long native page.
- The flat board sets a single min-width for header/body tracks. Sections have their own width and clip sticky paint at section boundaries. The sticky mask covers the actual scroll owner's padding rather than a fixed arbitrary strip. No new internal scrollport is created. Fullscreen uses the native root scrollport.
- Before optimization, measure network request counts, native server latency, JS scripting/layout, heap and rendered nodes separately. A projection benchmark is not an end-to-end render or database benchmark. Virtual rendering is not implemented; 5,000 DOM cards may still be costly in Sections mode.

## Safety and authorization

Server record access is authoritative. Follow [SERVER-AUTHORIZATION.md](SERVER-AUTHORIZATION.md) before production. Client editing-group checks are helpful but do not prevent direct API writes; add server-side workflow/permissions before production, checking the existing groups on the board before changing JSON, ordering, Enabled or groups. Native saved searches require a trusted writable source and are always combined with fixed restrictions. Keep developer qualifications and per-card workflow on the server. Avoid putting passwords or sensitive data in logs, cache diagnostics or test fixtures.

## Testing

Run `bash test.sh` in each SDK tree. It uses Python fixture tests, strict TypeScript with mock SDK shapes and runtime regression tests; it does not compile against the proprietary SDK. For real browser geometry, install Playwright + Pillow and Chromium, then run `python3 tests/board-scroll-browser.py` (override `CHROMIUM_BIN` if needed). The browser fixture uses actual component CSS and compiled native-scroll helper, not the live Angular/Helix shell. Use the [acceptance matrix](ACCEPTANCE-1.0.md) after native builds. Prefer regression tests before changes to projection or permissions.

## Visual design

Follow [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md). Keep both component token blocks and SDK trees synchronized. Do not change scroll geometry to achieve cosmetic effects.

## Server paging

The primary board uses BoardPager and NativeAdapter.readPage. Reference catalogues retain separately bounded readers. Read SERVER-PAGING.md before changing paging, ordering, filtering, or relation hydration. Do not reintroduce a full primary list() call to discover columns or count rows. BoardPager checks the previous boundary and lookahead before advancing; it rejects concurrent operations and waits for pending batch reads to settle on error. Use server order for manual ranking in paged mode. Avatar enrichment is guarded by a monotonically increasing request sequence so a slower earlier page cannot replace newer avatar state.

## Board persistence and server authorization (0.9.36)

`shared/board-storage.ts` defines the persisted field contract and strict version/snapshot helpers. The runtime compares the native record identity, key, raw JSON, Enabled, version and known persisted metadata before updating. Confirm the same identity and incremented version after writes. A client-side read before write is not atomic; native server enforcement remains mandatory. Settings-specific errors use a separate path so they do not reset confirmed case paging. The opt-in `tools/verify-board-authorization.py` tests selected AR REST paths; see SERVER-AUTHORIZATION.md. Keep it separate from deployment and ordinary offline tests (which use fakes only).

0.9.37 adds Template Key to the board storage snapshot and makes unreadable template metadata read-only for board administration. The direct REST probe optionally checks concurrent same-version writes; it does not install a server policy.

0.9.38: `boardConflict` compares scalar values from native field instances. If the RecordInstance comparison fails, it verifies the complete expected snapshot via one bounded DataPage lookup qualified by field 379. Explicitly inconsistent ID/JSON/version in the write carrier is not accepted. The fallback handles SDK representation differences without suppressing actual conflicts. This remains a non-atomic client-side check; no server authorization policy is installed.

### 0.9.40 — reorder hit testing

`shared/reorder-geometry.ts` supplies canonical midpoint slots, adjacent-boundary hysteresis and scrollport/edge helpers. Runtime owns one transient drag preview per cell. `nativeDragOver` and `nativeDrop` capture at the board and resolve the same cell. `queueReorder` resolves the preview synchronously for every native dragover; the frame is reserved for scrolling and geometry updates. `previewReorder` caches DOM identities, binary-searches live geometry and paints only changed anchors. Source no-op and changed slots have distinct localized labels. The actual drop enters Angular exactly once, with the cell passed explicitly; the template must not register a second drop handler. `onDrop` commits the rendered anchor or revalidates the live geometry if it changed; the existing `reorderVisible` and `setManualOrder` own persistence. `clearReorderPreview` cancels the frame and removes references on drop, cancellation, board departure or teardown. No API read or Angular CD in the reorder frame. See SDK `tests/reorder-browser.py` for the real DOM/mocked SDK test.

## RC.1 diagnostics and teardown

`shared/performance-diagnostics.ts` is an opt-in aggregate counter with no retained sample arrays. Instrument the native transport and projection calculations, not individual card template getters. Reports are cumulative per component; see PERFORMANCE.md. The runtime drops projection/window/relation/avatar references on destroy in addition to existing timers, observers, scroll leases and generation guards. Native in-flight requests may finish after a logical abort; do not claim a transport cancellation or memory-leak fix without profiling.
