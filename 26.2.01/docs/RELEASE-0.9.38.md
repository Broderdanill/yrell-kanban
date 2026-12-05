# 0.9.38 — board write conflict hotfix

- Fix false conflict detection when RecordInstance getters and DataPage projections differ. Compare field-instance scalar values, and on mismatch verify the exact persisted board using a single DataPage query (pageSize 2, record ID qualification, storage fields only). Do not relax real version/JSON/identity checks. An explicitly inconsistent SDK write carrier is blocked.
- Apply the same check to save, archive and manual card ordering, including confirmation after write where applicable. Show field names rather than configuration values in conflict diagnostics. Avoid the duplicate stale-settings banner.
- No change to case data, paging, visual drag/drop or storage schema. Native SDK/Helix verification remains required. Client checks are not atomic server authorization.
