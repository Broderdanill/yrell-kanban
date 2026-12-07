# Administrator guide

The View Designer defines the permitted data source, qualification, field mapping, record identity, editable fields, group directory and relationship/transition sources. The board settings choose from this allowed configuration. Use the detailed [mapping guide](BOARD-CONFIGURATION.md) and the SDK-specific `docs/CONFIGURATION.md` for exact properties and examples. Keep one stable record ID (IS 379 or AR 1 as appropriate) distinct from the user-visible Case ID.

Configure authoritative status and case-type catalogues independently of loaded records. Keep inactive types out using qualification. Configure merged status columns with an explicit destination. Only use `%` as a wildcard where enabled. For assignment groups, use scoped, permission-aware sources and trusted direct membership; application group IDs are not necessarily native security group IDs. Allow only the fields needed by moves and restrict source definitions/qualification at the server.

The primary data source uses bounded DataPage calls. Page size is per column per click, default 50; developer cap default 5,000. Use indexed qualification/sort fields suited to the local database and RLS policy, and review the query plan with the DBA. Never weaken a permission constraint to improve latency. See [performance](PERFORMANCE.md).

## Required security configuration

Follow [SERVER-AUTHORIZATION.md](SERVER-AUTHORIZATION.md) for the actual storage form/record definition. Enforce row/field permissions and allowed write rules on the server for boards, cases, saved qualifications, directory and user preferences. Protect the old board's editor group membership and version atomically on write. Client UI flags and preflight checks are not a security boundary. The RC contains an executable test probe but does not install a verified dynamic authorization workflow. Restrict shared editing through server permissions until the policy has passed negative tests. Run tests with at least two ordinary users; administrators are not sufficient for RLS testing.


## Custom card roles (RC.6)

See [release instructions](RELEASE-1.0.0-rc.6.md) for per-type own labels, separate display labels, exact own-field rules and shared reverse-relation disambiguation.
