# Yrell Kanban 1.0.0-rc.6 (native 0.9.46)

Based on RC.5. Existing configurations and demo data remain compatible. No schema or relation query changes. The library still supports manual relation field IDs without loading relation metadata.

## Configure the card's own label

In **Related cards**, each relation type has a related-record display label and a separate **Own role of current card**. Choose **Custom own-card label** and enter **Own card label** and **Own card icon**. Legacy mode has separate source/target labels. Only visible resolved relations establish an inferred role. Several distinct inferred labels are combined in the card header; identical labels are deduplicated. The first configured visible marker supplies the icon. Existing built-in roles remain supported, and unrelated cards have no marker. Custom labels are also visible in narrow card headers, subject to available width; full text is in the tooltip.

Example, per-card explicit relation rows (actual relation values depend on the source):

| Related type | Display label | Own role | Own label |
| --- | --- | --- | --- |
| Uppdrag | Uppdrag | Custom own-card label | Moderärende |
| Dotterärende | Dotterärenden | Custom own-card label | Moderärende |
| Moderärende (shared reverse type) | Moderärende | No role marker | — |
| Relaterat | Relaterade ärenden | No role marker | — |

If task and daughter both use the same reverse type, that type alone cannot distinguish them. Under **Own card role (optional field)** select the primary form's own-role field, then **Add own-role rule** for each exact raw value, label and icon (e.g. 1 → Moderärende, 2 → Uppdrag, 3 → Dotterärende). Matching custom rules take precedence over inferred markers. Unmapped or empty values fall back to the existing built-in role settings and visible relations. Leave legacy values empty when not needed; recognised legacy role text may still be inferred. No extra record requests are made for these markers; the existing role field is included in the primary projection. If the source instead has distinct reverse relation values, configure a different custom label for each direction without a primary field. No data or relation rows are changed.

Limits: 12 configured relation types (existing limit), up to 100 exact primary-field rules, labels up to 80 characters. Exact values are string-normalised with no numeric coercion of character IDs; leading zeros remain significant. Icons use the existing safe icon list. Existing own-role rules, data source, qualification and progress logic remain unchanged.

## Verification

Offline tests cover custom markers, matching raw field values, deduplication, multiple roles, legacy and per-record direction handling, empty/inaccessible resolved relations, and invalid mappings. The designer test also checks persistence through Apply without any record or metadata calls. Mock SDK compile and tests are not a native BMC SDK build or real browser verification. Existing native production acceptance gates remain in force.
