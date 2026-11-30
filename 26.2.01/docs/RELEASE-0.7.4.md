# 0.7.4 — Simplified native mapping

Source release for BMC Helix SDK 26.3.01. No new records or runtime data migrations.

## Configure a native record
1. Add Yrell Kanban Board to a view. Select **Data source > Record definition (native)** in Inspector. The mapping editor is open by default and fetches metadata using the existing SDK service.
2. Enter a unique Area key and a display name. New, entirely unmapped native records get suggestions for conventional core fields (Display ID 1, Description 8, Status 7, Assignee 4), only when the expected field types are available. Existing mappings and partially configured legacy mappings are not auto-replaced. Review these suggestions; they are not persisted until Apply mapping and the native view Save.
3. Choose card ID/title, column and optional swimlane directly. Select label, color, assignee and avatar in Card appearance; this enables the corresponding presentation role without using the field matrix. Selecting a grouping enables its grouping role only. Write is never inferred from metadata.
4. Explicitly enable column and/or swimlane movement if desired. A saved read-only configuration must have Force read-only source cleared before enabling moves. Helix field permissions and server workflow continue to govern actual writes. A disabled default movement switch does not remove rights from other grouping fields or replace native ACLs. Review Advanced: allowed board fields if changing those capabilities.
5. Optionally add allowed filter fields and extra card fields with the simple pickers. The advanced matrix is still available for more complex roles. Existing limits (40 area fields, up to 8 additional badges) remain in effect.
6. Optional sections: source qualification, extra move field, area theme. Set storage records in Inspector before editing a mapping to avoid discarding unapplied draft changes. Without storage, use Board selector or Single board. For Single board with no store and blank literal key, Apply mapping fills the default board key. An explicit key is never silently replaced. Catalogue with storage requires a board record to be created.
7. Click Apply mapping, then Save in Innovation Studio. Verify actual card rendering and writes with an ordinary user.

Example: `com.yrell.testapp:TA Case`, area `TA.CASES`, card ID Display ID, title Description, columns Status, no swimlanes, assignee Assignee. Status values are obtained from selection metadata. Start with read-only and enable moves only after permissions have been checked. Do not use the system field Notifier Listening as a move marker.

## Regression checks
- Existing board area JSON, runtime and app definitions remain compatible. The existing AR and REST editors are retained; the direct pickers are improved specifically for native records.
- Test with a fresh native view and an existing configured view. Verify that suggestions never replace existing selections, including no grouping. Confirm that selection values use numeric IDs and that group/appearance selections do not grant write permission.
- Check adding/removing filter and extra card roles; test native view save/reopen and unchanged existing area policies and theme. Check actual source permissions separately.
- Offline tests use simulated SDK types. The proprietary BMC SDK/Angular template compiler and actual Helix View Designer/runtime are not available in the build environment used to prepare this source release.
