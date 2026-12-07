# Yrell Kanban 1.0.0-rc.7 (native 0.9.47)

Based on RC.6. New **Bidirectional – selective From / To** mode under Related cards. Existing modes and configurations stay unchanged until explicitly switched. No primary-form role field required.

## Configure a relation source

- Current card key: unique identifier on the primary form (e.g. Request ID field 1).
- Record identifier: identifier of the relation row itself (usually 1 or 379, depending on source).
- From card key (source): field containing the first case identifier, e.g. FromRID; To card key (target): field containing the second identifier, e.g. ToRID. Confirm direction from real data. They must be distinct from the type field. Enter actual field IDs manually; metadata is optional.
- Relation match field type: Character for AR Request IDs; preserve leading zeroes. Both endpoints must use the same compatible type.
- Under Advanced: Own card role, choose Derive from visible relations only.

Example when source is parent and target is child (exact stored values, not necessarily display names):

| Type | From own label | From related label | From style | To own label | To related label | To style |
| --- | --- | --- | --- | --- | --- | --- |
| Uppdrag | Moderärende | Uppdrag | Expandable + progress | Uppdrag | Moderärende | Compact link |
| Dotterärende | Moderärende | Dotterärenden | Expandable | Dotterärende | Moderärende | Compact link |
| Relaterat | None | Relaterade ärenden | Expandable | None | Relaterade ärenden | Expandable |

Choose Custom own-card label on each side that needs a marker and select an icon. Progress is independently configurable per side, using configured terminal statuses. Same label on multiple resolved relationships is deduplicated. Multiple distinct roles can appear. If the stored direction is reversed, reverse these mappings. A source containing both forward and reverse rows should configure only canonical types (e.g. Uppdrag and Dotterärende, omit redundant reverse Moderärende rows). If the same asymmetric type is stored in both directions, a source qualification or canonical source view must distinguish which direction is authoritative. Symmetric relations with identical display rules are deduplicated. No records are written.

## Performance and permissions

Metadata is optional; the designer reads no relation records during configuration validation. Runtime uses separate scoped qualifications on each endpoint for current card keys, in batches of 30, up to four concurrent queries, and the existing paginated reader. Relation qualification is AND-combined with each batch. Duplicate identical triples are eliminated across query results. Related targets not currently on the board are resolved using bounded queries and the primary area qualification with current native session permissions; unreadable endpoints do not establish inferred roles or links. Index both endpoint fields for large sources. Existing row limits are retained; exceeding the limits fails rather than displaying incomplete results as complete. No role-specific per-card queries.

## Verification

Both SDK trees passed mock-SDK TypeScript compilation, targeted bidirectional runtime tests, relation designer tests and existing related-values and custom-role tests. The new tests cover selective two-sided queries, canonical types, multiple roles, symmetric duplicates, hidden endpoints, limits and a parent outside the board. Native SDK build, native Angular rendering and real Helix verification remain open. Demo application data remains unchanged for backward compatibility.

Build tooling also prioritizes the RC.6 dependency lock when upgrading to RC.7.
