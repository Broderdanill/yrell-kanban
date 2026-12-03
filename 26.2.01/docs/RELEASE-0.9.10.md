# 0.9.10 — native related keys and large assignment directories

This is a library-only upgrade from 0.9.9. The demo application's definitions, records and seed files are unchanged. No database migration or reinstallation is required.

## Key matching

- Exact character keys are preserved, including leading zeroes, case and whitespace. The primary field metadata determines the write type. Numeric `1001` and character `"1001"` match; character `"01001"` does not match `1001`. Numeric fields still normalize valid numeric transport strings.
- The designer persists the Character field type on Apply mapping; older native lookup configurations without numeric/boolean flags are interpreted as character keys. Native form metadata is authoritative for writes.
- Lookup validation reports the source and failed requirement rather than only `Invalid native lookup source`.

## Large directories

- The board card limit remains 500. Related value/transition/membership reads use an independent default of 20,000 records, paged at 100, configurable up to 50,000 per source (value and membership limits are exposed in View Designer). Existing explicitly configured limits are preserved. Saved searches and card-relation source defaults remain 500.
- Equal native source, identity, resolved qualification and row limit share one paginated read per board load, with a union of required fields. Only identical lookup keys with identical labels, sort and write values may be deduplicated when enabled.
- For all-mode axes with over 100 resolved values, render observed values and explicitly selected values, not the whole catalogue. A notice explains this. Selected columns are supported independently of source catalogue size. Empty destinations are retained for ordinary workflow-sized lists. To move to an unused value on a large axis, use a selected-column board with the target explicitly included or narrow the qualified lookup. This is not an unlimited rendering or server-side directory search implementation.
- `Load only values used on the board` is an optional efficient mode for large directories. Set the **source** key type (Character/Numeric) using the native metadata, not the primary Case field type. Fetches use exact qualification batches of 30 keys drawn from cards, configured axes and board/quick filters. Membership can use the same scoped queries when the same form/value field is used and no indirect update writes the assignee. Use ordinary all-mode for small status workflows where empty columns must remain visible.
- Display-only completed reads are cached for 30 seconds in the component (4 entries, up to 10,000 rows per entry); cleared on refresh and scope reset. Axis values, membership/transition rules and group restrictions are read fresh. No global user cache. Native paging stops on duplicate identities instead of repeatedly consuming pages.
- Settings filter/locked-column lists render at most 100 results at once and support search by name or ID. Settings still load the qualified catalogue up to the configured source limit; for larger directories narrow the qualification. Over-limit sources fail closed with the source name and configured limit. No silent truncation of permission rules.

## Normalized user/group membership directory

Example form `APP:AssignmentMembership` (example field IDs, substitute actual metadata):

| Login (536870913) | GroupId (536870914) | GroupName (536870915) | FullName (536870916, optional) |
|---|---:|---|---|
| dice | 1001 | Integration | Dice Example |
| dice | 1002 | Helix | Dice Example |
| anna | 1001 | Integration | Anna Example |

1. On the primary assignee login field, enable **Restrict by related values**. Choose the membership form and correct identity (AR Form 1 or Record 379). Map Related value field to Login, Related context field to GroupId, and Primary context field to the Case assignment group ID. Leave Context list delimiter empty. Use the directory qualification for permitted assignments; do not filter permanently to `$USER$`.
2. In the new optional directory helper, enter Group name field ID (`536870915`) and User display name field ID (`536870916`, or leave blank to display Login). Click **Use membership directory for both lookups**. This explicitly replaces the two existing value lookup mappings; review them before saving. It enables Allow repeated keys with identical labels automatically.
3. Set Personal filters → My cases: assignee field to the same primary login field. My groups queries only the current `$USER$` memberships. If group lookup and scalar membership share the source and qualification, the same native query can supply group names in used-only mode.
4. Optional: enable Load only values used on the board for each large directory lookup, select its source key type and set an appropriate source limit. Group ID may be Character on Case even when the directory GroupId is Integer; set Numeric for the directory key in this example. Set Character for Login.
5. For separate User/Group sources, keep the existing mappings; both one row per membership and semicolon-delimited Group List remain supported. If duplicate IDs have conflicting labels or update values, correct the source data. Avoid using a shared membership source if users or groups without membership must appear as valid destinations; separate directory forms work better for that case.

## Verification boundary

Tests are offline against native adapter mocks and generated membership data; actual BMC SDK compilation, Helix query behavior, permissions and browser rendering require sandbox verification. The existing native save sequence is unchanged. The only native-adapter change is read-side pagination/error handling. Concurrent membership changes are subject to native application-side authorization/workflow as before.
