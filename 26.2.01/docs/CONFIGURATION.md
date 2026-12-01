# Configuration (0.8.9)

1. Choose Innovation Studio record definition using the Inspector picker, or leave it empty and enter the exact Developer Studio form name in the mapping canvas. Load fields. Both use the current Helix session; native AR form metadata must expose Character Request ID (1).
2. Select card ID and title. Choose the field for columns and optionally swimlanes. Selection fields initially use Helix options; other column fields require explicit configured values. Swimlanes may be derived from accessible rows. Enable moves explicitly for writable fields. Optional swimlane display label maps IDs separately from visual labels.
3. Choose card appearance, extra fields and filters. Use advanced field roles only where needed. Choose board storage, display mode and area policy. Base qualification restricts data server-side; context placeholders and board filters remain available.
4. Apply mapping and Save view. Existing source and area identity are locked. Backup existing views and saved board records before remapping. Existing legacy fixed targets are removed from non-selection field mappings when applied, not by deployment. Existing saved board layout is not automatically migrated.

See README and RELEASE-0.8.9.md and RELEASE-0.8.7.md for limitations, and RELEASE-0.8.6.md for context inputs and URL navigation (historical grouping target controls no longer apply).

For older detailed examples (storage, navigation, appearance, context), see [historical configuration](CONFIGURATION-0.8.6-HISTORICAL.md). REST instructions in that document are obsolete.

Kanban is the only board layout. Legacy layout settings are removed from the in-memory preference object; existing records are not modified until explicitly saved.

## Explicit column configuration
The board's saved `columns` array is authoritative. Add a value, optional display name and order under Columns. Selection values use metadata; text/numeric values may be entered before cards exist. Removing a column hides its cards without changing source records. New values are never auto-added on refresh. For a standalone component use Default columns in View Designer (one `value | label` per line); metadata defaults are available for selections. Empty values can be represented by `|Unassigned`. Existing stored boards with no saved values need manual configuration. Ungrouped boards remain ungrouped.
