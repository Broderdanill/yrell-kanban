# Yrell Kanban 0.6.0 — review and release notes

Baseline: delivered `Yrell-Kanban-0.5.0-Helix-26.3.01-FULL-SOURCE.zip`. This is a source release; no live BMC SDK or server was available. The user's 0.4 screenshots confirm runtime rendering, not 0.5 designer behavior. Both bundle IDs, SDK version, app definitions, demo data and record IDs are retained. No Git commands, Foundation bundle, server installation or database mutation performed.

## Review findings and changes

| Finding | 0.6 change |
|---|---|
| Repeated template scans of rows for every column and lane | Cached projection per input board, row reference, query, quick filters and language; indexed cells and WIP counts; trackBy for card and grouping identity |
| Refresh clears search/quick filters/lane collapse | Retain on same board; reset on board change or configuration scope change; reset quick selections if definitions change |
| Only source order and AND filter semantics | Optional stable natural/numeric sort, OR within field / AND between fields, clear quick search and filters |
| Stale scope during pending mutation | Defer config update while busy, abort stale reads, clear old board data after refresh failure and prevent stale moves |
| Uncertain board creation/save/archive can be retried in same draft | Block retry until cancel/reload; no automatic duplicate writes |
| Revoked move rights or changed column values can make stored board invalid | Read-time adaptation without changing filters, group fields or stored rows; show catalog diagnostics, persist only on explicit save |
| Adapter relies on caller for move permission | Additional read-only, move field, lane field, scalar and no-op guards; explicit effective lane permission; fixed REST update target validation |
| HTTP calls can hang | Per-request timeout and abort propagation, exact-origin AR token, no redirects or cross-origin credentials |
| Removing link in area can fall back to old Inspector URL | Area-owned link takes precedence, including absence of a link |
| Native designer cannot verify selected board store or edit basic area policies without JSON | Storage field contract validation, graphical native area display name, qualification, page/max rows, read-only and create/edit/archive controls; explicit selection metadata refresh |
| Sparse lane UI, unclear count | Lane count, tighter layout, visible focus and reduced-motion behavior; retained existing Helix theme variables |

## Compatibility and known limits

Existing schemaVersion 2 board preferences accept absent new sort/filter fields. No migration of definitions or data. Changed area settings may still render stored boards incompatible if grouping or filter fields were removed; the UI does not broaden scope by dropping filters. REST write URLs must contain `{id}`. This is a deliberately tighter contract. For manual order and personal/private/shared boards, use a reviewed application-owned rank/preference/ACL model rather than implementing pretend security in client storage. Avatar lookup from separate person registry needs an app-owned authorized projection or a dedicated adapter; inline base64 support remains. No server-side translation of dynamic board filters, graphical AR/REST mapping, multi-field external REST writes or arbitrary new SDK APIs. Real SDK compile and runtime tests (including the native picker APIs inherited from 0.5) are mandatory acceptance gates; offline mock tests cannot prove Angular template or Helix behavior.

## Test scope

Run `bash tools/test.sh` (uses SDK-installed or global TypeScript). 115 named offline tests: 84 previous, 26 new pure regression cases, 5 component state tests with mocked SDK boundary. TypeScript compilation of library source against simulated SDK declarations, shell syntax, package/definition tests and native exported metadata fixtures are included. This is not a production readiness certification. See `ACCEPTANCE.md` for live tests.
