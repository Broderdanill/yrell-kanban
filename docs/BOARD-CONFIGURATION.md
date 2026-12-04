# Current status mapping (0.9.19)

See [0.9.19 release notes](../26.3.01/docs/RELEASE-0.9.19.md) for the recommended three-source configuration. Earlier transition-derived instructions below are for Advanced / legacy mapping only.

# Board configuration guide

**0.9.13:** The View Designer now uses eight guided sections. See [the new configuration workflow](../26.3.01/docs/RELEASE-0.9.13.md) for the corresponding controls. The following reference describes the underlying mapping concepts retained for compatibility.

[Back to project overview](../README.md) · [Installation](../README-SDK.md) · [0.9.8 release notes](../26.3.01/docs/RELEASE-0.9.8.md)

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
3. Choose **Show data mapping**. Select card ID (display key), card title and **Group columns by**. Optionally select **Group swimlanes by**. Technical native identity is separate from the displayed card ID.
4. For manual columns enter one value/label pair per line under **Default columns**, or use Selection metadata. For example:

   ```text
   TODO | To do
   DOING | In progress
   DONE | Done
   ```

   Use the numeric enum value for a Selection field. Empty configured columns remain valid destinations. Unknown values do not create new columns.
5. Under **Card appearance**, map optional fields. In **Card movement**, explicitly allow writable grouping fields to be changed. Choose **Filters and extra card fields** for allowed board filter and card roles.
6. Choose storage and display mode. **Use built-in storage** is the simplest option for saved boards; **Board catalogue** lists boards in the same Area. A **Single board** may use a configured board key. A standalone board can use default configuration without a storage form.
7. Under **Area policy and source query**, configure a fixed qualification and creation/edit/archive permissions as needed. Use **Apply mapping**, save the Helix view and open it in runtime.
8. Create a board in the catalogue. Give it a name and optional description. Select columns, lanes, extra card fields and filters, then save.

For shared boards, all users must have appropriate access to the board storage record. Personal preferences do not grant rights to modify a shared board.

## 3. Related values and scope (Case example)

In **Related values and saved searches (optional)** expand the relevant mapped field. Load metadata for the secondary Record or AR Form, then choose key, label, sort and qualification. Technical keys are written back; labels are for display only. Do not use names as keys where distinct records may share a name.

| Primary Case field | Related source | Technical key | Display name |
| --- | --- | --- | --- |
| CaseTypeId | CaseType | CaseTypeId | CaseTypeName |
| CaseTypeStatusId | CaseTypeStatus | CaseTypeStatusId | StatusName |
| CasePriorityId | CasePriority | CasePriorityId | PriorityName |
| CaseAssignmentGroupId | CaseAssignmentGroup | CaseAssignmentGroupId | GroupName |
| AssigneeLoginId | CaseAssignmentUser | LoginId | FullName |

The table uses business field names; select actual fields and IDs from the metadata, not guessed IDs. The source definitions in `app/definitions/db/record` and the schema in `app/demo/case/developer-studio/field-schema.json` are the reference for the demo. In an existing application, use your own field names and native identifiers.

- Use **All matching values** for a status flow owned by the source. Use **Explicit saved values** when the application should select only a defined subset. Configure the sort field for stable order.
- To limit status values to a case type, use **Restrict by related values** on the status field. Map the related status key, related CaseTypeId and primary CaseTypeId. Set the **Board scope** to CaseTypeId.
- In Board settings select one or several types. Use CaseTypeId as section grouping and CaseTypeStatusId as columns for independent status flows. Optionally select a separate inner swimlane field. If choosing type-specific statuses without section grouping (or legacy scope lanes), select exactly one type. Alternatively use common base status across types; the supplied all-types base-status board is read-only.
- Source-owned columns are grouped by scope and can be hidden or shown, but not renamed/reordered/deleted as arbitrary manual values. Keep at least one visible column in each selected scope.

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

Enable the relevant field's write role in View Designer. In the status field's related settings, configure transition source `CaseTypeStatusTransition`, source From/To fields, and matching primary/related case-type context fields. Without configured transitions, moves use the basic grouping rules. With them, only matching moves are permitted.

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

Always test qualifications with real field metadata. Only the supported parser syntax is available; arbitrary Helix functions are not supported. Missing required context, missing saved search or incomplete lookup data must be addressed rather than broadening the query. Server-side record access remains the actual security boundary.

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

Choose **Related cards → Per card – explicit relation rows**. Map the current card key on the primary form, the field that matches it in the relation form (e.g. ToRID), the related key (e.g. FromRID) and RelationTypeName. Map each exact type name to a display label, icon and compact or expandable style. The own-card type is a separate primary card field, not derived from relations. See [the full mapping example](../26.3.01/docs/RELEASE-0.9.11.md). Legacy inferred-direction mappings remain supported. Links use the configured card URL and the related native record ID. Relations are read-only. Progress reflects accessible related records; it is not an authoritative total when permissions hide some records.

### Completed-card retention

Enable **Completed card retention** in View Designer. Select the modification time field (typically 6), the status field and explicit terminal keys or a numeric lower threshold. Set the number of days (0 = all); use explicit terminal keys for case types with separate status ranges. Only visibility changes — no records are deleted.

## 7. Avatars

Default: `com.yrell.kanban.lib:YK User Avatar`, native ID 379, owner/login field 2 (Created By), image field 536870917. The mapped personal login/assignee field should contain a login ID, not a full name. The existing per-card avatar field takes precedence if it contains a valid image.

In **User avatars (optional)** choose Library avatar record, Custom Record / AR Form or Initials only. For a custom source map the primary login field, native record identity, lookup login field, Base64 image field and optional qualification. This lookup is read-only; a user setting never writes to the custom form.

From `...` → **My profile picture** choose PNG, JPEG or WebP (up to 5 MB). Images are cropped and resized to 128×128 and saved as JPEG in the library record. Removing a picture clears its value. The lookup requests only relevant identities in batches of 20, caches at most 200 logins for two minutes and falls back to initials for missing/invalid/ambiguous images. Larger boards may use initials for additional identities. No external URL or SVG is fetched.

Verify the owner-only write permission with two ordinary users on your actual server. Public read of the login and avatar within Helix is intended; one user must not be able to modify another user's image. The optional demo images are illustrations, not real employee photographs.

## 8. Shared order and personal appearance

Dragging a card within the same cell persists its rank in the board's stored configuration (up to 500 ranked IDs). It does not change the Case record. The reset-to-default button is removed. New/unranked cards still use the configured base sort. The board must be writable and stale/uncertain writes require refresh. Read/compare/save/read is optimistic conflict detection, not an atomic server lock.

Under `...` → **View → Appearance**, choose Light or Dark. Light is the default; stored System/auto preferences are interpreted as Light. Dark is scoped to Kanban; the Helix shell remains unchanged. Use Fullscreen for an entirely dark workspace. Quick filters use text links and a filled selection from the configured theme; the Filter color is used for hover. This is a personal preference scoped to the user/Area, not a change to the shared board or the surrounding Helix application. Favorites and display settings are also personal.

## 9. Acceptance checklist

Run this on a matching Helix SDK/server after the offline suite:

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


# 0.9.14 — Conditional card actions

Library-only upgrade from 0.9.13; no new records or seed changes.

## View Designer → Card actions

1. Add action and enter a name (max 80 characters).
2. Enter **Show when (qualification)** on the primary case form. Use the same supported grammar as quick filters; enable any additional fields with the selector in this section. Field names or numeric IDs in single quotes, strings in double quotes, numbers, `$USER$`, `$NULL$`, AND/OR/NOT and comparisons. Empty qualification means all readable cards.
3. Optionally enter a trusted HTTP(S) or relative link template, e.g. `/helix/index.html#/com.example.app/view/com.example.app:Edit?RecordId={recordId}`. `{recordId}` is the native record identity; `{id}` is the displayed case key. No URL means an intentionally disabled placeholder, not a save operation.
4. Apply mapping and save the view. Up to 12 actions per component, shared across its boards.

Example: **Edit IT case** with `'IDCaseMode' = "IT"`; **Assign to user** with `'AssignedLogin' = $NULL$`. Replace names with actual allowed field names/IDs.

The old move/reorder menu is removed. Drag-and-drop and shared manual card ordering are unchanged. No configured actions means the button is hidden. Opening a configured menu queries each action against only the current native record identity with the current Helix session; there are no per-card qualification queries on board load. Unmatched and failed checks do not expose the corresponding option. Results are not cached across openings. If no rules match, the menu shows a short empty state. A link opens in another tab; the destination still enforces its own permissions and workflow. No inline editing or arbitrary write/execute actions are implemented.

Unassigned cards no longer render an empty question-mark avatar. A configured assignee must have a nonblank identity; image-only layouts may show a valid explicit image. The card-layout preview uses the same visibility rule.

# 0.9.15 — Board structure

See [release notes and configuration examples](../26.3.01/docs/RELEASE-0.9.15.md). Under **Case types and scope → Board structure** choose Section grouping (usually the scope field), then an optional separate default swimlane field. Board owners can override both in **Structure**. Sections are not writable drop destinations; the status and assignment movement rules still apply. The selected CaseMode/CaseType scope and section grouping are independent.


# Appendix: 0.9.16 — derive available statuses from transition rules

This library-only update adds an opt-in alternative to separate status membership mappings. Existing mappings and persisted boards are not automatically replaced. No app record definitions or seed files have changed.

## Configure a workflow

1. In **Case types and scope**, choose the primary field that identifies the workflow (for example `IDCaseType`) as Section grouping. Board scope may use the same field or a different case category. Existing boards must also select the correct section in Structure. A warning and a shortcut in Status and workflow help align the default section with the status context.
2. In **Status and workflow**, select the primary status field. Enable moving between columns explicitly if desired. Connect display values to `DynStatus`: its technical ID, display name, optional sort and qualification. Use All matching values and leave Load only values used on the board disabled.
3. Configure **Allowed transitions** with `DynStatusTransition`, native identity (1 for AR forms, 379 for IS records), From status, To status, rule context in the source and corresponding primary case field. Exclude incomplete records with qualification as appropriate. Repeated rows are allowed.
4. Return to **Available statuses per case type** and choose **Derive available statuses from transitions** (or **Replace separate restriction with statuses from transitions** when a separate mapping exists). This explicitly replaces the old separate restriction. The membership is derived from the same qualification and context dynamically; no extra fields or separate source configuration are needed. Both endpoints contribute to the available status set, without adding reverse transitions. A standalone status that has no qualified transition must use a separate membership mapping instead.
5. Run Test configuration (read-only sample), inspect the sample available IDs by context, then Apply mapping and save the view. In a saved board, check Structure and Column grouping. Set visibility as required. The sample reads at most 99 rows per source and does not prove that the entire live catalogue is valid.

## Comparison and validation

- INT/INT, INT/CHAR, CHAR/INT and CHAR/CHAR are supported. Normalize to the primary field metadata; CHAR values are exact and preserve leading zeros, case and whitespace. INT values can consume integer-compatible numeric strings, including surrounding whitespace. No semantic conversion from a display name to an ID occurs.
- Status membership deduplicates pairs and uses both endpoints when derived. Directional transitions remain directional. The transition and derived membership runtime query share a single qualified, paginated source read. The source qualification remains authoritative; this is not server-side per-CaseType query scoping.
- Missing lookup key/label and malformed membership diagnostics include source record and field identifiers; empty scoped transition context is rejected. Blank membership values do not create an implicit permission. The board reports cases with no valid status membership in a scoped section, rather than silently excluding them.
- Indirect destination updates cannot bypass restrictions simply because the target field is not a grouping axis.
- A catalogue with more than 100 statuses across several contexts no longer loses empty status columns due to the global grouping threshold. Workflows with over 100 available columns in one context in a large catalogue fail with an explicit diagnostic. Related row limits remain 20,000 by default / 50,000 maximum. Settings still render at most 100 results at once with search. Board rows remain separately bounded.
- Derived mode with All matching values reads all status definitions, including newly available values not present in legacy saved column snapshots. Existing column visibility settings are retained. The horizontal scroll track uses the widest open section rather than the sum of all workflow columns.
- If section grouping differs from the status context and the board is not restricted to a single matching scope, the component cannot infer which CaseType belongs to which CaseMode. Use the same context field for section grouping or a separate membership source that matches the actual section. The designer indicates the mismatch. Board scope and section grouping may be different if the status context matches the section.
- No change to native RecordInstance write sequence, relations, card actions or theme variables. Server-side validation remains required for business-critical transitions.


## Single case type per board (0.9.17)

View Designer → Case types and scope → **Require exactly one case type per board**. Default off. Board settings require one explicit scope; existing boards remain readable until explicitly saved.
