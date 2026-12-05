# 0.9.36 — persistence and authorization verification

Both SDK source trees include the generic library and the existing 13-board reference app. No data schema, paging or visual drag/drop changes.

- Validate positive signed-32-bit native board versions; do not silently default missing versions to 1. Reject overflow before a write.
- Verify record identity, key, JSON, Enabled, version and known persisted scope/name before shared board writes. Require expected version and exact persisted fields after save/reorder/archive. This is optimistic conflict detection, not a native atomic compare-and-swap.
- Failed settings writes leave confirmed cards and pager intact, show the error inside the settings dialog and preserve uncertain-write protection. Actual card-loading failures still clear stale data.
- Add an opt-in sandbox AR REST permission probe and offline tests; see root docs/SERVER-AUTHORIZATION.md for setup and limitations.
- Reuse the same-SDK 0.9.35 Yarn lockfile when available. Both packages retain the existing build/deployment layout.

Native permission policy is NOT installed by this release. Native SDK build, server authorization (including dynamic editing groups and atomic version checks), actual API performance and multi-user acceptance remain release gates. Source-only offline testing is not production certification. The release is pre-RC.
