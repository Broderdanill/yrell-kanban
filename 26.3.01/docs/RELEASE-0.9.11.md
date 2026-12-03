# 0.9.11 — explicit per-card relations

Complete library and reference app source for a clean installation. The demo schema adds `Case.CaseRole` (536870924) and `CaseRelation.RelationTypeName` (536870920); no new library database definitions. Use first-deploy for the reference app after a backup and removal of the old app and library. Library-only upgrades of custom applications retain the legacy relation mode; switching to the new mode requires review of the mapping, not an automatic reinterpretation of old edges.

## Configure related cards in View Designer

Open Related values and saved searches → Related cards. Enable card relations. Choose **Per card – explicit relation rows** (default for new mappings). Map these fields:

| Setting | Typical AR form example | Supplied IS demo |
| --- | --- | --- |
| Relation record / form | `APP:Relations` | `com.yrell.kanban:CaseRelation` |
| Native identity | Request ID (1) | Record ID (379) |
| Current card key (primary form) | Request ID (1) | CaseId (536870913) |
| Match current card in relation field | ToRID | CaseId (536870914) |
| Current-card match field type | Character | Character |
| Related card key | FromRID | RelatedCaseId (536870916) |
| Relation type field | RelationTypeName | RelationTypeName (536870920) |
| Relation source qualification | Optional; filters only relation rows | Empty |
| Maximum matching relation rows | Optional; defaults to 20,000 | Default |

`ToRID` is an example of the field that contains the current card's key; select your real field, regardless of its name. `FromRID` contains the key of the related record. The example uses the same primary source for both endpoints and the primary match key must be unique. For Request IDs, preserve leading zeros and use Character. The source key type describes the *relation form's matching field*. The library records primary key metadata independently for fetching targets.

| ToRID (current) | FromRID (related) | RelationTypeName |
| --- | --- | --- |
| 000000000001001 | 000000000001002 | Uppdrag |
| 000000000001001 | 000000000001003 | Uppdrag |
| 000000000001002 | 000000000001001 | Moder |
| 000000000001003 | 000000000001001 | Moder |

Every row describes what the *related* card is to the current card. No reverse link or own type is inferred. Define each exact relation type in the display mappings (case-sensitive):

| Type value | Display label | Display icon | Display style | Progress |
| --- | --- | --- | --- | --- |
| Uppdrag | Uppdrag | Branch | Expandable list | On |
| Moder | Moderärende | Layers | Compact link (one related card) | Off |
| Relaterat | Relaterade ärenden | Link | Expandable list | Off |

A compact mapping with multiple related cards falls back to an expandable list. Progress uses the central terminal-status configuration (explicit keys and numeric threshold) and only the readable related cards. Unknown type names are not displayed until mapped. Relations are read-only and links use the existing area card URL template, using the related record's native ID. The current card's type is an ordinary primary field, e.g. CaseRole; enable the Card role under Advanced: allowed board fields and add it as an extra card field in the board's Card layout. It remains visible independently of relations and can use existing label/text/named-field presentation.

The runtime requests only relation rows whose current key is in the loaded board card set, in batches of 30 exact keys. It then fetches missing related targets in batches of 40 from the same primary form with the fixed Area qualification and native permissions, not transient board filters. Duplicate links are deduplicated, self-links and unknown/unreadable targets are omitted, and an ambiguous primary business key is not linked. The total matching relation row limit is checked; on failure the board remains usable and a relation warning appears. No global cache or write-side changes are introduced. Index the relation match field and primary key on large forms.

## Reference app and verification

315 cases and 12 boards in one catalogue. 290 relation rows (160 original rows plus 130 explicit reverse rows; 30 external references retained as demo data but not rendered by the native same-form mapping). CaseRole is populated on 75 cases; all 12 boards include it in their card layout. IT-DICE-1 has two Uppdrag; IT-DICE-2 and IT-DICE-3 each have a separate Moder row. Both fields appear in the reference app list/create/edit views and the AR field specifications/CSV. Native save code and library storage definitions are unchanged. Offline tests cover legacy behavior, scoped relation queries, explicit directions, duplicate links, unreadable targets, own type, progress, XML/CSV consistency and fresh-seed staging. Actual SDK compilation, import and browser verification remain sandbox tasks.
