# Server paging (0.9.35)

## Board configuration

- Columns → Cards per load and column: one value, 1–100, default 50. It replaces the old initial rendering budget without a schema migration; stored values above 100 are clamped.
- View Designer → technical maximum loaded board cards: 1–5000. New configurations and the demo default to 5000; existing area limits are retained. The API request page size is a developer transport limit, also 1–100. The technical cap may reduce initial pages to distribute capacity.
- `50+` means more data verified by a lookahead row; `?` denotes an unvisited or unresolved partition. No count-all request is issued. Counts and WIP reflect loaded, visible cards, not the database total. Session visibility and shared swimlanes may affect visible counts.
- `CASE.SHARED-PAGING`: five cards per column; open a case type with a status containing more than five cards, select Load more, inspect the next bounded request.

## Native API contract

BoardPager builds disjoint qualifications with the base qualification, quick filters, search, case type and configured status values. Merged columns use OR. NativeAdapter.readPage passes startIndex, bounded pageSize, sortBy and mapped propertySelection to native DataPage. A unique identity is appended to the configured sort. One extra row indicates another page; if the transport cap cannot include that row, request a single identity at the next offset. Only the requested page is kept. At most four concurrent primary page reads are issued.

Text search is evaluated by Helix, not on all loaded rows; `%` and `_` can have native wildcard meaning, and unsupported quote/backslash/control characters are rejected. Native collation may differ from former browser sorting. All queries execute with the current Helix session. Server-side edit authorization for the board record remains separate.

The active case type alone is initially read in tab mode when its partition is authoritative. Loaded tabs are reused until refresh or a filter change. Unknown/dynamic axes use a single bounded discovery stream, with a board-level Load more control. This is necessary where permitted grouping keys cannot be enumerated without scanning records. Swimlanes share a column stream; a page can add cards to several swimlanes. The primary data query is never replaced with an unbounded full selection. Reference/transition/directory and relationship reads retain separately scoped, bounded catalogue readers; their costs must still be measured.

## Correctness and limitations

Offset paging is not a database snapshot. Concurrent inserts, deletes or changes can shift pages. Each committed stream stores the last loaded record identity and the next lookahead identity. On Load more, the pager issues one identity-only read at `offset - 1`, then reads the requested page and checks its first identity against the previous lookahead. Both reads use the identical qualification and sort. A shifted boundary, duplicate identity or wrong partition is rejected before that page is committed; no cursor is advanced. Refresh to reconcile. The runtime keeps the last confirmed rows and blocks card moves/order changes when paging drift is detected. A normal page read remains bounded by 100 rows; only one pager operation can be in flight, with up to four concurrent primary reads during initial loading. A failed batch waits for its outstanding reads to settle before the lock is released.

These checks detect common drift, not every concurrent change (e.g. changes entirely outside the checked boundary, or changes between independent requests). There is no snapshot or guaranteed complete enumeration during concurrent writes. The extra identity request is deliberately preferred to a full re-read or a count query. Native requests may still complete after logical cancellation; stale results are not applied. A successful native write triggers bounded reloading of previously loaded windows; a moved record can fall outside the newly loaded page. Session-only historical records may consume paging capacity before a session card is seen. This needs live acceptance testing before 1.0.

Manual ordering uses the native result order as its base in paged mode rather than re-sorting with browser collation. It applies to the loaded subset; it does not yet define an absolute order relative to unseen cards. The existing 500-ID manual-order storage limit remains. Technical caps stop further loading rather than silently dropping edited cards. Narrow filters or refresh the current tab to start a new window. There is no virtual scrolling or automatic eviction yet.

Small pages reduce response size, but do not guarantee low database cost. Check indexing and query plans for base/partition/sort fields and native text search.

## Verification

Run bash test.sh in each SDK tree. server-paging.test.cjs simulates a 100,000-row column without materializing it, checks caps, lookahead, merged columns, tab loading, duplicate handling, boundary deletion/insertion, overlapping requests, transport cap of one, cancellation and server search. Runtime tests exercise the real component against the mocked native boundary. Live Helix must verify native query syntax (including timestamps, wildcards, text matching, native field type coercion), AR/IS permission enforcement, database latency, relation hydration, scroll positions, and movement into/out of partially loaded columns. No live SDK build or database benchmark is claimed.
