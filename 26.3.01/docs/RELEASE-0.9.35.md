# 0.9.35 — pre-RC stabilization

No design, schema or feature expansion. Both native SDK source trees include the library and reference app with the existing 13-board catalogue and CASE.SHARED-PAGING (5 cards per load per column).

- Before loading another page, verify the previous last ID with one bounded identity-only read, and verify the previously observed lookahead ID against the first new row. Reject drift without advancing the failing stream. Keep the prior rows and require refresh; block movement/order when drift is detected.
- Serialize pager operations; wait for every read in an initial batch to settle before releasing the lock. Preserve the existing four-request primary concurrency bound and technical card cap.
- Use native result order when applying manual order in paged mode. Browser collation must not rearrange the base slots. The 500-ID manual rank limit remains.
- Guard asynchronous avatar enrichment against older request results.
- Prefer the previous 0.9.34 Yarn lockfile in the same SDK tree; no Git commands or SDK changes.
- Updated release documentation and server authorization acceptance contract.

## Limitations

Offset paging is not a database snapshot. The boundary check catches common insert/delete/reorder drift, not all concurrent changes. The extra read transfers one ID only; it is not a count-all or a full reload. Dynamic discovery, session-column historical rows, full reload following successful native mutation, manual order relative to unseen rows and memory cap remain as documented in SERVER-PAGING.md. Native SDK compilation and live server authorization/performance are not verified here. Server enforcement of dynamic board editing groups is not implemented. This is a pre-RC build, not a claim of production readiness.
