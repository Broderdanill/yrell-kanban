# Yrell Kanban 1.0.0-rc.8 (native 0.9.48)

## Recommended configuration: one-sided related cards and primary-field header roles

Based on the corrected RC.7 source. The recommended mode is **Per card – explicit relation rows (recommended)**. This restores the RC.6 access pattern without losing the RC.7 build and compatibility improvements. The relation query matches only the current-card field; no reverse lookup is needed to determine header roles. The header uses the already loaded primary-form field and never performs a separate read for a role.

1. Open Related cards. Choose Per card – explicit relation rows. For an existing RC.7 bidirectional configuration, explicitly change the mode, verify field mappings and configure each stored directional type. RC.7 modes are preserved until you make this change; no automatic migration or direction reversal is attempted.
2. Set Current card key to the unique key of the main form (e.g. Request ID 1). Set Match current card in relation field to the relation field holding that key (e.g. FromRID). Set Related card key to ToRID. Use the actual field IDs; Load relation fields is optional. Record identifier identifies the relation record itself, not the current case. Set Relation type field to the native relation type ID (e.g. RelationTypeID). Choose Character for text IDs with leading zeroes.
3. Set source qualification if needed (e.g. only rows for target type Ärende). Verify actual field name/type and values before applying a qualification.
4. Open **Own card role (header label from primary form)**. Select your existing primary-form field. Under **Custom own-role labels**, add exact stored field values, desired display labels and icons. For example, 1 → Moderärende/layers, 2 → Uppdrag/check, 3 → Dotterärende/branch. These are sample values only; use actual values. No additional primary-form field is required if an appropriate field already exists. The field is included in the normal card projection automatically. Native text and numeric values are matched as strings without discarding leading zeroes.
5. Leave **Also infer roles from visible relations (optional compatibility)** unchecked. With a primary role field selected, header flags are now independent of related records, including failed, absent or hidden relations. A custom exact-match rule has priority; legacy mapped role values and recognized names are still supported. Empty or unrecognized values do not infer a role from links. Selecting a different role field clears previous field-specific mappings, so configure rules for the new field. If no primary role field is selected, legacy relation-derived roles are still supported. To restore RC.6/RC.7 combined inference for an existing primary-field configuration, explicitly tick the compatibility checkbox.
6. Configure display labels, icons and list style for the relation types stored in your source. The following is an example, not a prescribed relation ID scheme:

| Stored type | Display label | Display style | Progress |
| --- | --- | --- | --- |
| Uppdrag | Uppdrag | Expandable list | Yes |
| A2 (Dotterärende) | Dotterärenden | Expandable list | Optional |
| A3 (Moderärende, if confirmed) | Moderärende | Compact link | No |
| Relaterat | Relaterade ärenden | Expandable list | No |

Per-card mode does not generate reverse links. To show a parent link on an assignment or daughter card, the relation source must include the corresponding row with that card as the current side. Confirm the type IDs and direction from your actual source. The header role is not affected by the presence of that row. Configure reverse stored types separately if they should be displayed.

## Query behavior

Current-card keys are batched in groups of 30, at most four concurrent queries. The relation-source qualification is combined with the key restriction. A 61-card example issues three relation-query batches rather than six in bidirectional mode (pagination can add underlying calls). Missing linked record details are still resolved by permission-aware bounded queries; already available targets are reused. The designer reads no relation rows for configuration or validation and no relation metadata unless requested. No changes to relation records, area identity, board storage or demo seeds. Index the current-card match field for large relation sources.

## Verification

Both SDK trees passed mock-SDK TypeScript compilation, new authoritative-field and selective-query regression tests, existing custom roles, bidirectional compatibility, relation designer and related-value tests, and all 120 runtime state tests per SDK. Native SDK build and actual Helix browser/server integration remain unverified. Demo app source and test data are preserved.
