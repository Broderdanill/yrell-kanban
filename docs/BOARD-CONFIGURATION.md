# Board configuration guide — 1.0 RC (includes historical notes)

[Project overview](../README.md) · [Installation](../README-SDK.md) · [Maintainer guide](MAINTAINER.md) · [Release acceptance](ACCEPTANCE-1.0.md)

This is the current configuration reference. Older versioned release notes are historical. The library is generic; the demo is a separate example. All mappings refer to the current native form metadata.

## 1. Configuration layers

| Layer | Responsibility |
| --- | --- |
| View Designer / Area | Native sources, allowed field roles, qualification, value sources, restrictions, priority, avatars, relations, retention and storage. |
| Board settings | Name, description, selected scope, columns, lanes, card fields, filters and shared order. |
| Personal preferences | Favorites, card/column width, auto-refresh, appearance and other personal display choices. |
| Source application | Server permissions, business validation, history and workflow. |

A board may use manual values for one dimension and a related lookup for another. There is no separate Advanced component. The component uses the existing Helix session and never needs an alternative admin login.

## 2. Create a basic board

1. In Innovation Studio, open a view in View Designer and add **Yrell Kanban**.
2. Select a primary Record Definition in the Inspector, or leave it empty and use **AR System Form** in the mapping canvas. Enter the exact AR form name and load its fields. Native record identity is 379 for Innovation Studio and Request ID 1 for AR forms; confirm metadata and permissions.
3. Choose **Show configuration**. Select card ID (display key), card title and **Group columns by**. Optionally select **Group swimlanes by**. Technical native identity is separate from the displayed card ID.
4. For manual columns enter one value/label pair per line under **Default columns**, or use Selection metadata. For example:

   ```text
   TODO | To do
   DOING | In progress
   DONE | Done
   ```

   Use the numeric enum value for a Selection field. Empty configured columns remain valid destinations. Unknown values do not create new columns.
5. Under **Card appearance**, map optional fields. In **Card movement**, explicitly allow writable grouping fields to be changed. Choose **Filters and extra card fields** for allowed board filter and card roles.
6. Choose storage and display mode. **Use built-in storage** is the simplest option for saved boards; **Board catalogue** lists boards in the same Area. A **Single board** may use a configured board key. A standalone board can use default configuration without a storage form.
7. Under **Area policy and source query**, configure a fixed qualification and creation/edit/archive permissions as needed. Use **Apply**, save the Helix view and open it in runtime.
8. Create a board in the catalogue. Give it a name and optional description. Select columns, lanes, extra card fields and filters, then save.

For shared boards, all users must have appropriate access to the board storage record. Personal preferences do not grant rights to modify a shared board.

## 3. Related values and scope (Case example)

In the relevant View Designer section (Case types and scope, Status and workflow, Assignment and users, or advanced related values), expand the mapped field. Load metadata for the secondary Record or AR Form, then choose key, label, sort and qualification. Technical keys are written back; labels are for display only. Do not use names as keys where distinct records may share a name.

| Primary Case field | Related source | Technical key | Display name |
| --- | --- | --- | --- |
| CaseTypeId | CaseType | CaseTypeId | CaseTypeName |
| CaseTypeStatusId | CaseStatusWorkflow | CaseTypeStatusId | StatusName |
| CasePriorityId | CasePriority | CasePriorityId | PriorityName |
| CaseAssignmentGroupId | CaseAssignmentMembership (shared directory) | Group level IDs | Group level names |
| AssigneeLoginId | CaseAssignmentMembership (shared directory) | Login name | Full name |

For CaseMode, map a reference catalogue independent of board cards; set its source qualification to exclude inactive types and include only accessible rows. It is also used to scope the primary native query. The table uses business field names; select actual fields and IDs from the metadata, not guessed IDs. The source definitions in `app/definitions/db/record` and the schema in `app/demo/case/developer-studio/field-schema.json` are the reference for the demo. In an existing application, use your own field names and native identifiers.

- Use **All matching values** for a status flow owned by the source. Use **Explicit saved values** when the application should select only a defined subset. Configure the sort field for stable order.
- To limit status values to a case type, map the optional Case type ID (source) and Case type field on primary form under **Status and workflow**. Set Section grouping to that field or restrict the board to one matching case type.
- In Board settings select one or several types. Use CaseTypeId as section grouping and CaseTypeStatusId as columns for independent status flows. Optionally select a separate inner swimlane field. If choosing type-specific statuses without section grouping (or legacy scope lanes), select exactly one type. Alternatively use common base status across types; the supplied all-types base-status board is read-only.
- Source-owned columns are grouped by scope and can be hidden or shown, but not arbitrarily reordered or deleted. Keep at least one visible column in each selected scope. Under Columns, grouped status columns can merge several IDs under a custom label; select a destination ID for drops. Reordering within a merged column does not change the existing status.

### Example board combinations

| Board | Columns | Swimlanes | Extra restrictions |
| --- | --- | --- | --- |
| All types | Related specific status | Case type | Status-to-type membership and transitions |
| IT and Economy | Related specific status | Case type | Two selected scopes |
| Dispatcher | Assignment group | Assignee | Group membership |
| Hybrid | Manual priority values | Related specific status | Scope filter, optional transition restriction |
| All — base status | Common Status | Case type | Read-only in the demo |
| Fixed status columns | Explicitly selected values | Case type | Scope and valid transitions |

## 4. Moves, transitions and membership

Enable the relevant field's write role in View Designer. Under **Status and workflow**, connect `CaseStatusWorkflow`, map CaseTypeStatusId and StatusName, and optionally enable **Enforce status transitions** with ToStatus and ToStatusName. Without configured transitions, moves use the basic grouping rules. With them, only matching moves are permitted.

Additional related-source field mappings can update another writable primary field, such as the base Status, from the destination status record. **Additional field on move** also supports one fixed value or an explicit null. No `zzKanbanUpdate` fields are required. The source application remains responsible for authorization, business rules and follow-on changes.

For assignment, use a membership source linking the assignee login to a group ID. Both rows-per-membership and delimited context lists are supported. Validate the proposed new group when both dimensions change. Configure permitted empty destinations deliberately.

### Real AR User and Group forms

For standard Helix `User` records, typical mappings are Request ID 1, Login Name 101 and Group List 104. Use `;` as context list delimiter for data such as `1;299982;10000;111021;`. Confirm the actual native metadata and returned data in your environment. Use the `Group` form as group lookup and a qualification that limits it to allowed assignment groups. Match technical group IDs, not names or substrings. The library must not change actual User or Group records.

## 5. Qualifications and filters

- **Area qualification** is fixed by the developer and bounds the data set.
- **Board filters** and the optional selected **saved search** narrow the result further. Saved search ID, label and qualification fields are mapped to a native supporting form. The ID is stored; the current saved qualification is read again on reload.
- **Quick filters** allow users to turn additional predicates on/off, including saved searches. Use the configured filter modes deliberately. For alternative values of one field, choose OR within the same field rather than contradictory AND filters. Duplicate filters are rejected.
- Under **Personal filters**, map the assignee field to the existing `$USER$` context to enable **Mine**. My groups uses the assignee membership configuration and allowed group lookup. Select one or multiple groups in the toolbar menu.
- Inactive quick filters appear as text links; active ones gain an outline. **Show more** expands overflowing filters and indicates hidden active choices.

Always test qualifications with real field metadata. Manually entered filters use the restricted parser. For trusted saved-search sources only, enable **Allow native AR qualifications from this saved search source** to pass stored AR qualification text to Helix. It is AND-combined with the fixed Area and board restrictions. Serialized ARQualifierStruct values are not supported; EXTERNAL() expressions requiring a workflow field context must be tested separately. Restrict write access to the saved-search source. Missing required context, missing saved search or incomplete lookup data must be addressed rather than broadening the query. Server-side record access remains the actual security boundary.

## 6. Card presentation

Under **Card appearance**, set the card ID, title and optional presentation roles. Cards use neutral labels, a neutral edge, a small priority icon and a stable avatar color by default. In **Priority icon mapping (optional)** select a mapped field and match either technical values or resolved labels. Exact values take precedence over prefix rules. Typical priorities:

| Label | Icon | Standard color |
| --- | --- | --- |
| Critical / Kritisk | Double up | `#a63d40` |
| High / Hög | Up | `#a15e32` |
| Normal | Equal | `#687482` |
| Low / Låg | Down | `#47769a` |

Use the icon list in View Designer; an unmapped priority should not be guessed from text. The demo has a predefined mapping. Advanced colors are optional, not default decoration.

Under Board settings → **Card layout → Additional fields**, select an allowed field and choose a format:

| Format | Example |
| --- | --- |
| Label | `ARS` in a neutral chip |
| Text | `ARS` as plain text |
| Named field | `System: ARS` with a custom field label |

The optional name is presentation only. Grouping fields, mapped priority and assignee/avatar data are not duplicated by default. Use the preview to verify the card content before saving.

### Relationships

Choose **Related cards → Per card – explicit relation rows**. Map the current card key on the primary form, the field that matches it in the relation form (e.g. ToRID), the related key (e.g. FromRID) and RelationTypeName. Map each exact type name to a display label, icon and compact or expandable style. Map the optional own-role field and parent/task/combined values; outgoing and incoming relation role mappings can also identify the role. Generic relations never create a role marker. Parent/task cards display a compact symbol and edge; ordinary cards remain unmarked. See [the full mapping example](../26.3.01/docs/RELEASE-0.9.11.md). Legacy inferred-direction mappings remain supported. In RC.4, Load relation fields displays loading, metadata field count and errors; switching relation form clears its source-specific field IDs and qualification. Re-enter the qualification and review the field IDs before applying. Links use the configured card URL and the related native record ID. Relations are read-only. Progress reflects accessible related records; it is not an authoritative total when permissions hide some records.

### Completed-card retention

Enable **Completed card retention** in View Designer. Select the modification time field (typically 6), the status field and explicit terminal keys or a numeric lower threshold. Set the number of days (0 = all); use explicit terminal keys for case types with separate status ranges. Only visibility changes — no records are deleted.

## 7. Avatars

Default: `com.yrell.kanban.lib:YK User Avatar`, native ID 379, owner/login field 2 (Created By), image field 536870917. The mapped personal login/assignee field should contain a login ID, not a full name. The existing per-card avatar field takes precedence if it contains a valid image.

In **User avatars (optional)** choose Library avatar record, Custom Record / AR Form or Initials only. For a custom source map the primary login field, native record identity, lookup login field, Base64 image field and optional qualification. This lookup is read-only; a user setting never writes to the custom form.

From `...` → **My profile picture** choose PNG, JPEG or WebP (up to 5 MB). Images are cropped and resized to 128×128 and saved as JPEG in the library record. Removing a picture clears its value. The lookup requests only relevant identities in batches of 20, caches at most 200 logins for two minutes and falls back to initials for missing/invalid/ambiguous images. Larger boards may use initials for additional identities. No external URL or SVG is fetched.

Verify the owner-only write permission with two ordinary users on your actual server. Public read of the login and avatar within Helix is intended; one user must not be able to modify another user's image. The optional demo images are illustrations, not real employee photographs.

## 8. Shared order and personal appearance

Dragging a card within the same cell persists its rank in the board's stored configuration (up to 500 ranked IDs). It does not change the Case record. The reset-to-default button is removed. New/unranked cards still use the configured base sort. The board must be writable and stale/uncertain writes require refresh. Read/compare/save/read is optimistic conflict detection, not an atomic server lock.

Under `...` → **View → Appearance**, choose Light or Dark. Light is the default; stored System/auto preferences are interpreted as Light. Dark is scoped to Kanban; the Helix shell remains unchanged. Use Fullscreen for an entirely dark workspace. Quick filters use text links and a filled selection from the configured theme; the Filter color is used for hover. This is a personal preference scoped to the user/Area, not a change to the shared board or the surrounding Helix application. Favorites and display settings are also personal. Case-type tabs are the default when a board has multiple sections grouped by the CaseMode field. Existing explicit Sections preferences remain intact. Change via `… → Visning → Visa ärendetyper som`. Tabs stay on the existing title row, fall back to a compact selector, and render only the active type without new API reads. Single-type and unsectioned boards do not show unnecessary tabs. The native enclosing view owns both scroll axes; see the maintainer guide for host layout constraints.

## 9. Acceptance checklist

Run this on a matching Helix SDK/server after the offline suite. Use the detailed [1.0 acceptance matrix](ACCEPTANCE-1.0.md) as the release gate:

- Open **Case Kanban**; verify all twelve boards are in the same catalogue. Search a description and create a board with a description.
- Select IT and Economy, verify independently scoped status columns and filters, hide/show a column, and verify hiding every column in a scope is blocked.
- Move a valid card within a lane into an empty status column, and verify native persistence on reload. Try an invalid transition and a cross-type move; both should be blocked.
- Reorder two cards within a column and refresh. Check shared order from a second authorized user; check a user without write rights cannot change it.
- Test Mine and My groups with `dice`, including semicolon-list matching on a separate AR test source. Check saved search updates and filter overflow.
- Test `IT-DICE-1` and its related assignments, open related links, and verify read-only relation data.
- Add a named extra field and compare preview and board rendering. Change appearance and reopen the same Area as the same user; verify the setting is retained without affecting another user's preference.
- Set and remove your own avatar. Verify optional fictional pictures and fallback initials, and check two non-admin users cannot edit each other's avatar.
- Verify record ID handling and read/write permissions for Developer Studio forms separately. The provided AR schema/CSV/config fixtures require native form creation; they are not ready-to-import AR `.def` exports.

The code and regression tests in this repository are not a replacement for server-side business rules, permissions or production acceptance testing. Older versioned release notes are historical, not current setup instructions.

## Large directories and normalized membership (0.9.10)

See [release notes and configuration example](../26.3.01/docs/RELEASE-0.9.10.md). The card limit remains separate from the lookup limit. Use a single normalized directory with one row per user/group membership and the optional designer helper, or keep separate User and Group forms.

## Mixed status and case-type keys (0.9.12)

Map the technical IDs, not their labels. From/To and rule context can be either CHAR or INT; normalization follows the primary field metadata. Numeric text with surrounding whitespace is accepted for numeric primary fields; character keys stay exact (including leading zeros). See [release notes](../26.3.01/docs/RELEASE-0.9.12.md).


# Conditional card actions

## View Designer → Card actions

1. Add action and enter a name (max 80 characters).
2. Enter **Show when (qualification)** on the primary case form. Use the same supported grammar as quick filters; enable any additional fields with the selector in this section. Field names or numeric IDs in single quotes, strings in double quotes, numbers, `$USER$`, `$NULL$`, AND/OR/NOT and comparisons. Empty qualification means all readable cards.
3. Optionally enter a trusted HTTP(S) or relative link template, e.g. `/helix/index.html#/com.example.app/view/com.example.app:Edit?RecordId={recordId}`. `{recordId}` is the native record identity; `{id}` is the displayed case key. No URL means an intentionally disabled placeholder, not a save operation.
4. Apply mapping and save the view. Up to 12 actions per component, shared across its boards.

Example: **Edit IT case** with `'IDCaseMode' = "IT"`; **Assign to user** with `'AssignedLogin' = $NULL$`. Replace names with actual allowed field names/IDs.

The old move/reorder menu is removed. Drag-and-drop and shared manual card ordering are unchanged. No configured actions means the button is hidden. Opening a configured menu queries each action against only the current native record identity with the current Helix session; there are no per-card qualification queries on board load. Unmatched and failed checks do not expose the corresponding option. Results are not cached across openings. If no rules match, the menu shows a short empty state. A link opens in another tab; the destination still enforces its own permissions and workflow. No inline editing or arbitrary write/execute actions are implemented.

Unassigned cards no longer render an empty question-mark avatar. A configured assignee must have a nonblank identity; image-only layouts may show a valid explicit image. The card-layout preview uses the same visibility rule.

# Board structure

See [release notes and configuration examples](../26.3.01/docs/RELEASE-0.9.15.md). Under **Case types and scope → Board structure** choose Section grouping (usually the scope field), then an optional separate default swimlane field. Board owners can override both in **Structure**. Sections are not writable drop destinations; the status and assignment movement rules still apply. The selected CaseMode/CaseType scope and section grouping are independent.


# Unified status source

Use one form for definition rows and transition rows, separate from the CaseMode catalogue. Configure **Include shared case type rows (%)** if shared definitions/transitions must apply to every eligible CaseMode. Exact type-specific definitions take precedence for labels and update fields. With wildcard disabled, match the exact type only. Multiple matching rows may share the same technical status ID and name. Map ToStatus only when transitions are enforced; leave ToStatus empty for isolated or terminal definitions. See the release notes for the four combinations, conflict rules and optional additional updates.

## Single case type per board

View Designer → Case types and scope → **Require exactly one case type per board**. Default off. Board settings require one explicit scope; existing boards remain readable until explicitly saved.


# Unified assignment directory

Fresh deployment of both bundles. Configure **Assignment and users** with one native AR Form (including a join form) or Innovation Studio record. Map the primary assigned group and assigned user fields, source native unique row ID, login name, full name, and ordered group ID/name pairs (1–32 levels). Use a qualification to exclude inactive entries. The deepest populated level on each row represents direct membership; ancestors are visible groups but do not imply membership. Include a row with blank login for groups without users if those groups must be selectable. Use a unique native row ID, not a group ID or login. Repeated memberships and group IDs are deduplicated; conflicting names/paths or gaps in hierarchy levels raise an error.

The directory is never fetched in full during normal startup. First query the current user, then fetch board-relevant users and group IDs in bounded native batches. Group and person searches query the same source on demand. The in-memory query cache is bounded to 32 entries / 10,000 rows and a 120-second TTL; directory and search limits are separate from the card limit. Missing full name falls back to login; incomplete hierarchy does not grant a membership. Conflicting hierarchies raise an error. No persistent browser storage for the directory.

Optional **Default new boards to my groups** creates an editable native group restriction in Filters, combined with other qualifications by AND, before card pagination. Selected groups are ORed. Empty enabled selection fails closed; disable the restriction explicitly to search all groups. Up to 500 group values and 10,000 qualification characters are supported. The base group restriction is independent of the editing groups. With editing-group policy enabled, a new board initially selects the first own group (natural ID order) for editing; all users with server read permission may view the board. Only a member of an existing editing group can edit/archive through the client. The client also rechecks membership before writing. Production must implement equivalent server-side validation of existing editing groups; otherwise direct API writes may bypass the client. Neither the base filter nor the UI is an authorization boundary.

Demo CaseAssignmentMembership contains flattened join-shaped test rows, three group levels and full names. The same record is mapped for both group and person. It is an editable stand-alone demo record, not a native live join; changes to separate reference tables do not synchronize into it. In production map your native join directly. No migration of old demo boards/records is supplied. Status workflow from 0.9.20 remains unchanged.

Local TypeScript and fixture tests are not a native Helix SDK build or deployment. Validate real join performance and view rendering on the target server.

## Server-side card paging (0.9.35)
Set cards per load and column and default card sort under Columns. Load more requests the next bounded native page for the column and section (shared by swimlanes). The View Designer technical maximum limits the number of loaded primary records. Manual order overrides the default sort for loaded cards until explicitly reset. The pager verifies the previous page boundary before appending. If the selection changed, refresh before continuing. See [SERVER-PAGING.md](SERVER-PAGING.md).

## RC.2: join-backed status catalogues

Map the primary status field (e.g. IDStatus) as the column/write target and IDCaseMode as the primary case-type context. Map the source status ID, label and source CaseMode separately, then optional destination status. Multiple identical status definitions and multiple transitions are allowed in a CaseMode. Status names may differ across CaseModes. A genuine conflicting name or mapped extra update within one context remains invalid. A field used as another grouping axis stays visible but disabled with an explanation.

Native Administrator (AR group 1) may edit existing shared boards regardless of their editor groups, subject to native permissions and explicit area capabilities. See SERVER-AUTHORIZATION.md.

### RC.5: configuring large relation joins without metadata

Enter the three numeric source field IDs directly. Load relation fields (optional) is not required, and does not request records. Test configuration under Related cards only validates structure and available metadata. Use per-card explicit relation rows for large sources; runtime queries remain separate. Verify all IDs and data types in Developer Studio when metadata is not loaded.

### Own-card header role display (RC.9)

Under Related cards → Own card role, Header role display controls the role marker next to the card ID. Choose Icon + text, Icon only, Text only, or Automatic (legacy responsive behavior). This does not change relation groups or data fetching.

## RC.10 — tags and performance

See [RC.10 release notes](RELEASE-1.0.0-rc.10.md) for the new Tags display mode and the bounded relation target reuse.
