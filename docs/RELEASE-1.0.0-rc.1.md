# Yrell Kanban 1.0.0-rc.1 — acceptance candidate

Baseline: 0.9.40, whose improved reordering was accepted by the sandbox user. Native package version 0.9.41, for both the library and reference app, for SDK 26.2.01 and 26.3.01. The RC label is a distribution label; the numeric native bundle version avoids unverified prerelease-version handling in the SDK. No schema or visual changes. No change to the primary paging algorithm, move workflow or reorder logic.

## Changes

- Opt-in aggregate diagnostics on native DataPage and record calls and projection calculations; no row values, qualifications or identifiers in the new metrics. Disabled by default.
- Removed routine drag/move console messages and detailed record identifiers/server text from the move failure console log. User-facing native error handling remains unchanged; do not share raw screenshots or traces containing confidential data.
- Explicit release of relation/temporary projection and avatar references when the runtime component is destroyed.
- Reuse the matching SDK's 0.9.40 Yarn lockfile when available. Keep package identities and dependency versions paired.
- Standardized bounded-read benchmark, diagnostic tests, and updated documentation/navigation.

## Production blockers

The demo storage definitions do **not** implement a verified server policy for dynamic editor groups. Read-before-write and version checks in the client are not atomic. A deployment owner must configure and verify a native server policy and concurrency, or restrict shared editing through enforced server permissions. See SERVER-AUTHORIZATION.md. The candidate must not be used for production before passing the acceptance matrix, including non-admin live security tests. A fixed administrator-only server policy is a possible interim option, not equivalent to dynamic editor groups. This archive supplies no import-ready authorization workflow.

Native SDK compilation, deployment, actual browser/Helix behavior, database latency and live memory measurements remain open. No dependencies were installed or audited against the generated proprietary SDK dependency tree. No WCAG conformance claim; keyboard alternatives and focus/contrast must be tested. Offset pagination is not a snapshot; current boundary checks catch common drift but cannot detect every concurrent change. The 5,000 technical limit and 500-ID manual-order limit remain. No virtual rendering or unbounded server reads are introduced for primary cards; related catalogue reads retain their separate limits.

Use [RC results](RC-RESULTS.md) for what was actually run, [acceptance](ACCEPTANCE-1.0.md) for the live tests and [installation](../README-SDK.md) for deployment. Freeze functionality until the acceptance run has identified concrete defects.
