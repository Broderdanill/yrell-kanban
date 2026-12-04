# 0.9.22 — authoritative statuses and on-demand assignment directory

- A mapped status catalogue defines all columns, even with no matching cases or a stale stored column list. Scope uses exact CaseMode; literal `%` rows are ignored for scoped statuses and transitions.
- View Designer Board structure: independent locks for default column, section and swimlane grouping. Existing incompatible grouping is reconciled on read without dropping filters.
- Page startup reads only `$USER$` memberships. Board load reads distinct assigned login names and missing groups, and eligible group members when grouping by assignee. Group ID source types are inferred from related metadata. Queries are batched and combine the configured source qualification with exact IDs. Group/person searches in filter settings run against the native source, with a 1,000-row cap and at most 100 displayed choices.
- Cache is component-local, query-keyed, capped at 32 entries/10,000 rows, 120-second expiry, cleared on component reset/destruction. Search results are not cached. Source access is enforced by native Helix permissions, not by client-side filtering. No elevated API account.
- Missing full names fall back to login; incomplete hierarchy rows never create memberships. Conflicting group hierarchies still fail closed.
- The demo uses the same shared status and assignment records as 0.9.21; its view config is explicitly marked as authoritative. Both packages build for both SDKs; 26.2.01 remains ZIP-only. Clean deployment recommended, no schema migration.
- Offline tests use native API mocks; actual Helix permission/field security and query performance require environment validation.
