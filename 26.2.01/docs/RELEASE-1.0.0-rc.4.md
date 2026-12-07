# Yrell Kanban 1.0.0-rc.4 (native 0.9.44)

Based on RC.3. No changes to the runtime relation query model, app schema, stored board schema or area identity.

- The relation-field row getter used to create new objects on every Angular check. This can recreate ngModel dropdowns repeatedly once metadata arrives. Stable row descriptors and trackBy keys prevent this churn. The exact cause of the reported freeze in the native browser is not yet confirmed.
- Relation metadata shows pending, field count and error feedback. Existing 15-second observable timeout is retained. The button loads field definitions, not relation rows. SDK cache and network behavior remain outside the component's control.
- Changing the relation form explicitly clears its three source field IDs and qualification, retaining primary key, role and display type rules. Review and re-enter the qualification for the new form before Apply. Refresh of the same form retains mappings and shows unavailable field IDs.
- Metadata deduplication uses a Set rather than a quadratic scan; retains the first occurrence of each field ID and existing sorting.

## Native verification
Upgrade the library only with SDK 26.3.01 (backup/export first). Reopen the existing view in a refreshed Innovation Studio session. Enable Related cards, select the exact form and identity (AR Request ID 1 or Record ID 379 as appropriate), click Load relation fields, select and save mappings. Check the same form refresh, mode switch, invalid source, and retry. If the editor still hangs, capture DevTools Network timing/status for the metadata request and Console errors; a completed request plus high CPU suggests rendering, while a pending request suggests SDK/server retrieval. Do not send sensitive record values or session tokens.

Both SDK trees passed structural TypeScript compilation against mock SDK shapes and the targeted relation-designer regression suite. This does not execute Angular rendering, the proprietary SDK build, or a real Helix deployment. Full offline regression suite and native acceptance remain open. See RC.3 release notes for earlier schema-repair behavior.
