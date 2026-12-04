# 0.9.16 — derive available statuses from transition rules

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

## Verification

Both SDK-target offline suites, structural TypeScript compile against SDK stubs, mixed-type matrix including derived membership, and section projection tests. Actual proprietary SDK compilation and Helix runtime behavior must be verified in the target environment.
