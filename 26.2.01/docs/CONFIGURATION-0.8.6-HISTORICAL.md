# Historical reference only — superseded by 0.8.7

REST and manual grouping target instructions below are obsolete.

# Configuring a Kanban area in another application

## Separation of responsibility

The developer configures a trusted Board Area in a view. The same reusable `com-yrell-kanban-board` component is registered by `com.yrell.kanban.lib`; it contains no hardcoded demo record names. Add one instance for each area. A board can only change allowed grouping, layout, fields, and filters. The fixed data source and qualification are taken from the area, not from the saved board. Settings are shared according to native record permissions; they are not automatically private boards. The area is a UI configuration boundary, not a security boundary. Protect the source record, board storage, endpoints and row/field permissions in Helix or the remote service. Never rely on client filters for access control.

## Graphical native Record mapping (0.5)

1. Add Yrell Kanban Board to a view. In Component properties select the source Record definition and, if users should save boards, a compatible Board storage record.
2. On the component design surface click Configure native mapping. The native metadata service loads field names, IDs and available selection option names. Select key/title/column/lane and assign roles in the field matrix. Explicitly enable write only for fields intended for card moves; the metadata check is conservative and does not replace record or field permissions. For newly configured selection fields the editor uses numeric option IDs; verify actual adapter returns compatible values in the sandbox. Character group values are discovered from loaded rows unless explicitly defined in advanced JSON.
3. Apply mapping, then Save the view. Existing area JSON is preserved as the format; users do not write JSON. Existing area/source key cannot be changed in this editor, to prevent reusing existing boards against another data source. To use a new source, add a new component with a unique area key. If removing roles would invalidate saved boards, review those board settings first; no automatic data migration occurs.
4. The field matrix is on the design canvas, not the narrow Inspector. The Inspector keeps the native definition picker and advanced legacy properties. Existing AR/REST areas remain in Advanced JSON; no graphical editor for these is included. Source/board storage record permissions and storage schema are not automatically provisioned. Localized selection option labels may require further SDK integration (option names are used, not localization GUIDs).

## Legacy simple native Record mapping (manual)

| Inspector property | Example |
|---|---|
| Area key | `MYAPP.TASKS` |
| Board storage record | `my.app:Board` |
| Initial board key | optional existing board key, plain literal |
| Record definition | `my.app:Task` |
| Card key field ID | `536870913` |
| Card title field ID | `536870914` |
| Default column field ID | `536870915` |
| Allowed fields | `536870915|Status|group,filter,write;536870916|Team|group,lane,filter,card,write;536870917|Priority|label,color,filter;536870918|Owner|assignee;536870920|Picture|avatar` (replace IDs with actual fields) |
| Column values | `TODO|To do;IN_PROGRESS|In progress;DONE|Done` |
| Card link template | `/your-application/item?id={id}` |
| Allow lane updates | `true` if lane writes are allowed |

Each field is `ID|friendly label|roles`, delimited by semicolon or newline. Roles `group` (columns), `lane`, `card`, `filter`, `write` (move allowed for this grouping field), `label`, `color`, `assignee`, `avatar`. Avatar-role fields should not also be mapped as filters or grouping fields. Simple mapping uses the first field declared for each presentation role as its default. For selection fields use `0|New|number;1|Assigned|number;2|Done|number` if the adapter returns numeric values. Omit values to discover values from loaded rows; explicit values allow empty columns. String is default; optional third part number/boolean/null. Always match the actual adapter field type. A field that is not marked write cannot be updated by moving cards. Simple mappings are for native records; for a fixed qualification, AR, REST, custom keys, typed values for other grouping fields and labels, use Area JSON. Clear Area JSON to use simple mapping. Do not quote a literal board key as a Helix expression; 0.4 uses literal text controls. Expression-bound legacy properties must be converted to literals or changed through the exposed runtime API.

## Advanced configuration

See `config/area-tasks.json`, `area-service.json`, `area-integrations.json` and `area-example-rest.json`. Paste the whole JSON as literal Area JSON in the inspector. In 0.7.6 the native AR preview uses `HELIX_RECORD`, `recordDefinition` equal to the exact form name, numeric field IDs and `recordIdField: 1`. Use the native AR form designer. Legacy `AR_FORM` JSON examples are retained for regression/migration reference only and are blocked at runtime. No manual JWT or service-account fallback. Generic external REST remains a separate integration with its own security model; direct AR REST endpoints are blocked. See release notes and live acceptance checklist.

## Board storage contract

For the demo, the existing `com.yrell.kanban:YK Board` record is reused. For another application, create an application-owned regular record with the same field IDs/types. No dependency on the demo app is required. Native record 379 is the instance ID. Core fields are native. The following seven custom fields must exist:

| ID | Existing demo name | Type / purpose |
|---|---|---|
| 536870913 | Board Key | Character, unique logical board key |
| 536870914 | Name | Character, board name |
| 536870915 | Template Key | Character, CUSTOM for user-configured boards |
| 536870916 | Dataset Record | Character; `area:<areaKey>` for v2 records (legacy field reused to avoid schema migration) |
| 536870917 | Board JSON | Character, unlimited; schemaVersion 2 preferences only |
| 536870918 | Version | Integer, revision counter |
| 536870919 | Enabled | Character, Y/N |

Make key unique if possible; configure permissions to read and create/edit only for intended board users. This release does not create a new permissions model or grant ordinary users access automatically. The demo definition has restrictive custom field permissions; admin runtime tests first, then explicitly grant appropriate test roles. Do not expose raw catalogue editing to untrusted users. The developer sets an area key unique in the board store. `legacyKeys` can explicitly migrate known 0.2 boards on read (not across arbitrary areas); their dataset is replaced with the trusted area dataset. Saving upgrades that board row to schema 2. Existing rows are not bulk migrated or deleted. New board keys use browser random IDs. If a create result is uncertain, cancel and refresh before retrying. Saving uses an optimistic read-before-write check, not an atomic CAS; concurrent edits are not fully serialized. Sharing and private ownership are governed by record permissions.

## Card presentation (0.4)

In advanced Area JSON, add role flags `labelRole`, `colorRole`, `assignee`, `avatar` to the corresponding `fields` elements. `defaultAppearance` contains `label`, `color`, `assignee`, `avatar` (each field ID/name/path or null), optional `colors` (list of `{ "value": "HIGH", "color": "#c9372c" }` rules), and optional `showLink` (boolean). The board settings allow selection only from the roles made available by the developer. Existing 0.3 preferences without appearance inherit these defaults. The color strip uses exact string matching on source values; otherwise a deterministic palette is used. Card labels and extra fields use configured value labels when available; grouping fields, label, assignee and avatar are not repeated as generic badges. Avatar roles are never rendered as badges.

Avatars: map a field/path already returned by the data source. Supported raw base64 or `data:image/...;base64,...` for PNG/JPEG/GIF/WebP, limited to roughly 256 KiB decoded. Raster header and format are checked, browser image errors fall back to initials. No SVG/HTML, external image URLs or automatic Person/People lookup. Use a join/record projection or REST payload containing the avatar if it is stored elsewhere. Avatar-only fields are requested from native/AR data sources only when selected (REST payload size is controlled by the endpoint). Demo native records have no avatar field: they show initials, without needing a schema change. To test a real avatar, map your own field or use the nested REST example in `config/area-example-rest.json` with a real authorized API.

The `linkTemplate` (Area JSON) or `Card link template` (Inspector for simple mapping) is developer-controlled, not stored as a user-editable URL. `{id}` is the displayed card key; `{recordId}` is the actual adapter ID (native 379 by default). A prefix ending in `=`, `/`, `#`, `?`, `&` or `-` also works, appending the displayed ID. Values are URL-encoded. Absolute HTTP(S), relative URLs and hash links are supported; javascript, data, protocol-relative URLs and URL credentials are rejected. Demo links target the existing native record edit views with `RecordId` query parameters (verify routing in 26.3.01). Links open a new tab with noopener/noreferrer; the card title still emits `selectedRecordId`. Set appearance.showLink=false per board to use the selection event only. Configure the actual URL for each target app and enforce its authorization.

## Columns, WIP, and lanes

Board settings can map a source value to another visible column. `aliases` is a list of `{source,target}` pairs; targets must be primary columns, no chains or cycles. All source values remain represented; unknown observed values are displayed separately (not automatically valid write targets). Dropping in a merged column uses its primary source value, explicitly shown in settings. Moving only between lanes within the same merged column preserves the current underlying status. `wip` stores `{column,max}`; counts include all loaded records after board filters, regardless of search/quick filters, and show a warning rather than blocking writes.

`allowLaneMove: true` in the area enables the board-level `moveLane` option for a lane field explicitly marked writable. Native and AR adapters check current values, write both fields in one save/PUT when needed, and read back confirmation. REST has only the pre-existing single update field, so cross-lane updates are unavailable. Hidden empty lanes are not drop targets; turn off hide-empty to expose configured lanes. No in-column rank persistence yet.

## Board management and authorization

`allowCreate` and `allowEdit` can disable UI creation/settings (default enabled with a board storage record). `allowArchive: true` exposes a confirmable soft archive for persisted boards: only Enabled is set to N and revision increased, no source data removed. Restore by setting Enabled=Y using an authorized native board record editor. The UI shows a virtual default board if none are enabled. The board storage and data records must enforce real permissions; these area switches are UI capabilities, not authorization. Existing record schema/seed files and saved schemaVersion 2 records are retained; no bulk migration. Optimistic read-before-write is not atomic compare-and-swap. No automatic owner or sharing model or broad Public write grants have been introduced.

## Current scope and limitations

Board and quick filters are exact equality over loaded records, AND-combined; base qualification remains server-side. Max 500 rows and no hidden truncation (adapters report overflow). Filter options and dynamic column values are from loaded data; use configured values for stable complete lists. Native graphical field mapping is implemented (see 0.6 section below). Explicit per-board owner/sharing UI, manual card ranking, server-side dynamic board-filter compilation, graphical AR/REST mapping, and multi-field external REST writes are not implemented. These need a verified SDK/API or app-owned persistence/ACL design. Live Angular template/SDK build, dark/light host variables, demo deep links, native and remote API behavior and ordinary-user permissions require runtime acceptance. No raw query editor for end users. No arbitrary REST write mapping for user boards. Board settings do not modify source schema. Host application owns card detail/navigation actions.

## 0.6: Native Mapping Designer – area policies

Use the native Record Definition picker and **Configure native mapping** on the design surface. Select source fields by name. The **Area policy and source query** section lets you set a display name, fixed developer-owned qualification, page size (1–100), maximum rows (1–500), force read-only, and allow create/edit/archive. These capabilities do not grant permissions. A board storage record is optional for read-only display of the default board; if selected, the designer checks required storage field IDs and types (not permissions, lengths, indexes or runtime behavior). An existing source and area identity remain locked. Changing source requires a new area. Apply mapping, then save the view in Innovation Studio.

Selection value metadata is preserved on existing areas by default. The opt-in **Replace selection value mappings with current metadata** action updates defined numeric selection values; it may change default names and order. Export existing board records before changing area fields. At read time, a board with revoked move rights is made non-movable, and a changed declared column value set is reconciled by retaining matching layout entries and adding newly declared values. Obsolete aliases and WIP entries are removed from the in-memory layout. No board rows are rewritten until the user explicitly saves. Invalid filters or removed grouping fields are NOT silently discarded; incompatible boards are listed in a warning. Unknown observed source values are still displayed but are not writable targets when a declared list exists. This is not a general schema migration tool.

## 0.6: Sorting and filter combinations

General settings now offer a sort field (ID, title, or allowed non-avatar presentation/grouping/filter field) and ascending/descending direction. No sort option means source order, as before. Sorting is performed on raw scalar values; numeric values are numeric, strings use locale-aware natural sorting, empty values sort last, ties retain source order. This is not drag ranking. Preferences are optional schemaVersion 2 properties `sort: {field, direction}` and `filterMode: "all" | "anyPerField"`. Existing boards retain AND semantics. For OR within a field, select the second combination option in Filters. The base filter group and quick filter group are still ANDed together. Search and active quick filters are kept on manual refresh of the same board (unless the quick-filter definitions have changed). WIP counts use base rows, not the search or quick-filter results.

Native/AR move operations check the adapter's effective move capabilities in addition to runtime controls, reject no-op writes and invalid fields, and confirm server state after a write. HTTP requests use a 30-second per-request timeout with abort propagation; a timeout does not prove a write failed. REST update URLs require a literal `{id}` outside the authority; dot-segment IDs `.` and `..` are rejected for path safety. A failed/uncertain board create/save/archive blocks further writes in that settings draft; cancel to reload and check actual state. Native and AR writes remain read-before-write rather than atomic CAS. REST remains single-field and needs the target's own authorization and concurrency enforcement. Do not put secrets in area JSON or URL templates.

## No column grouping (0.6.1)

In Board settings > Columns select **No column grouping**. Set swimlanes independently, or choose None for a flat card grid. The source qualification and board filters remain active. Native mapping also supports this as a default for new boards. Advanced Area JSON uses `defaultBoard.grouping.column: null`; board preferences use `column: null`, `columns: []`, `move: false` (no aliases/WIP). When lane writes are permitted, only the lane field is updated. Switching to a real column field rebuilds its mappings. Older 0.6.0 builds cannot interpret ungrouped preferences.

## Board display modes (0.6.2)

Set Display mode on the component design surface or `displayMode` in Component properties. This is a view-level property; it is not part of the area JSON or the user board record.

- `catalogue`: starts at a scoped board catalogue. Search names and keys, sorted alphabetically. Opens a board in a detail screen in the same Helix view without the selector. All boards returns to the catalogue and retains its search during that component session. No card source request until opening a board or starting creation. With a configured store, an empty catalogue stays empty rather than inventing a saved board. Without a store, the configured default board is listed. Create is available according to area policy; saving opens the new board. Archive returns to catalogue.
- `single`: requires an exact `boardKey` within the configured area. Missing/archived/inaccessible keys show an error, not a different board. No selector, create or archive button; edit existing board if area permissions permit. A configured standalone/default board can be used when its exact key matches.
- `selector`: existing behavior and default for old views. `boardKey` remains optional.

`selectedBoardKey` is a string output exposed in the common data dictionary. It is cleared when leaving a board. `api.setBoardKey(key)` can select a loaded board in selector/catalogue mode; single mode cannot switch away from its configured key. `boardKey` is a literal property, not expression-enabled in this release.

The catalogue/detail transition is internal to the component, not a separate Helix URL or browser history entry. No arbitrary URL or cross-area board opening is enabled. Search is local over the existing scoped catalogue read, subject to its 500-row cap; actual access is controlled by Helix record/field permissions. The three supplied demo views explicitly use catalogue mode. Existing custom views default to selector until changed.

## Native board deep links (0.6.3)

1. In the host View Designer, select the root view and add an Input parameter named `boardKey` (case-sensitive).
2. Select Yrell Kanban Board; use **Board key from view input (optional)** in the Inspector expression editor and select the View Input Parameter. The serialized expression is `${view.inputParams.boardKey}`. Do not put that expression into the literal `boardKey` property.
3. Use `catalogue` to support the search view without a key and exact direct selection with a key. Use `single` to show a single board only; the dynamic linked key takes precedence over the literal fallback. Selector behavior is unchanged.
4. Optionally set **Board URL template** to `/helix/index.html#/com.yrell.kanban/view/com.yrell.kanban:YK%20Boards?boardKey={boardKey}` (adjust application and view names for your own host). `Direct link` opens in a new tab; copy its URL with the browser context menu. The developer controls the template. The key is URL encoded. Existing internal catalogue navigation does not modify the address bar. Browser reload with a key opens it again.

Example: `http://ars.sandbox:8008/helix/index.html#/com.yrell.kanban/view/com.yrell.kanban:YK%20Boards?boardKey=DEMO-TASK-STATUS`.

The view input is evaluated by the Helix framework. No manual query parser, custom route, or changes to Helix shell are needed. The linked key is only matched against enabled, valid boards read through the configured area and native permissions; the existing 500-board read limit applies.

### Quick filters (0.6.4)
Quick filter buttons show the selection label or raw value only. Hover/accessibility names retain field and value; editing still shows the full mapping. Change quick filter order using the arrows in Filters. For a field without a fixed list, enter a value manually (including values not present in the loaded records); empty values are supported. The underlying stored field/value representation and AND/OR semantics are unchanged. Search and active quick filters are independent and transient; neither modifies the permanent board filter.

### Personal experience (0.7.0)

The Inspector section **Personal experience (optional)** exposes two native expression controls: `personalUserKey` for local favorites/recent, and `currentAssigneeValue` for My work. Bind each to the appropriate authenticated context value in the actual View Designer; do not use a URL input for the user's identity. Leave empty for memory-only preferences/no dynamic filter. Read `RELEASE-0.7.0.md` for storage boundaries, shared-browser considerations and testing. View controls are per component lifetime; no new required schema or properties.

## 0.7.1: Native personal preferences

In **Personal experience (optional)** select a separate **Personal preferences record (server storage)** using the native record picker. The demo views already select `com.yrell.kanban:YK User Preferences`. Other apps can create an equivalent app-owned record using the field contract and security checklist in `RELEASE-0.7.1.md`. Do not select the board storage or source record. The optional `personalUserKey` only controls legacy local storage when no server record is selected; it is not used to assign the server record owner. `currentAssigneeValue` remains a separate expression. The native mapping designer validates field types but cannot establish actual server permissions.

## 0.7.2: Optional move field and branding

See [RELEASE-0.7.2.md](RELEASE-0.7.2.md) for the native mapping editor, AR/REST typed marker, theme properties, safety constraints and examples. Both settings are developer-owned view configuration, not individual board or personal preferences. No transition engine is provided.
