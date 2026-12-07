# Yrell Kanban 1.0.0-rc.3 (native 0.9.43)

Based on the original RC.2 source delivery. No demo schema or persistent board schema changes.

- Refresh all form metadata retains the unsaved draft, area identity, storage and all auxiliary settings. Secondary metadata is obtained for all configured sources, not just the visible section. Explicit Load fields bypasses the component-local cache. The Helix SDK cache is still authoritative; reopen/reload Innovation Studio if the server still supplies stale metadata.
- Status source reset clears source-specific IDs, qualification and additional updates, while retaining the primary case-type selection, identity and whether transitions are enforced. Changing the status source form also resets these mappings. Remap required fields and review qualification before Apply. No stored records are deleted.
- Missing primary mappings are listed by label/ID and can be removed explicitly after dependencies are remapped. Missing secondary field IDs and failed metadata reads are reported; Apply is blocked until metadata and the mappings are valid. No silent widening of stored board filters. Existing boards with incompatible primary filter fields still require explicit repair.
- Validation uses current auxiliary mappings instead of stale mappings from previously saved area JSON. Existing source/area identity remains locked for in-place edits. An explicit Change primary data source action starts a new mapping in the same component, clears the old source-specific configuration and creates a new area key. Existing stored boards are retained under the old key; no migration is performed. A source change for other related sources requires loading metadata and explicitly reviewing field IDs and qualification.

## Verify in Helix
1. Upgrade the library with the existing supported library-only upgrade procedure (backup/export first). Do not remove the library or app to fix a View Designer mapping. The dual source still includes both packages; SDK 26.2.01 is ZIP-only. The existing clean demo deployment policy is unchanged.
2. Open the existing view, click Refresh all form metadata (keep draft), and inspect Status and workflow. Missing fields are identified by ID. If old metadata remains, reload Innovation Studio and check the AR form metadata again.
3. If the join was redesigned, click Reset status source field mappings, reselect Status ID and Status name, Case type ID, destination ID and optionally destination name; review qualification and additional updates. Apply and save the view.
4. Reopen, confirm all settings, run the current-user configuration sample and test moves/boards. Do not ignore a real conflicting status ID/name pair.

Offline verification uses mock SDK shapes, not a native Helix SDK or server. Native build, deployment and real browser metadata cache behavior must be verified in the target environment.
