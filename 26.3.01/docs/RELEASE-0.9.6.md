# 0.9.6 — presentation and settings

Upgrade only `com.yrell.kanban.lib` on existing 0.9.3+ installations. Do not remove the app or reimport seed data. The 0.9.5 native adapter is unchanged. The source archive includes both app and library, with identical demo definitions. 26.2.01 builds only; 26.3.01 library deployment uses `deploy.sh --library --upgrade --reactor`.

- Move and link feedback is out of the board layout; moves retain the old board until the confirmed reload completes. No optimistic writes, retry or changes to native update validation.
- Visible quick filters, compact group picker with outside click, header ellipsis includes personal view settings. Icon-only existing board actions, theme-aware favorite.
- Solid card labels with contrast foreground, deterministic assignee colors (collisions possible), colored secondary badges. An optional field selects which badge/color field a rule applies to; legacy rules without a field refer to the current card color field. Existing exact color rules remain exact; optional `match: "prefix"` applies literal prefixes (LIKE `prefix%`, case-sensitive). Exact overrides prefix; longest matching prefix wins. No evaluation of arbitrary LIKE/regex.
- Related `all` value sources control column order. Settings show an eye button rather than reorder/remove controls. Existing explicitly configured subset remains intact; hidden keys are separate from membership/values. Manual columns still editable. Old session-only visibility is interpreted as visible on read and omitted on the next settings save. No automatic rewriting of records.
- Retention is set in View Designer, Related values → Completed card retention; existing terminal keys OR optional inclusive numeric minimum. Only use numeric minimum when all relevant IDs are consistently ordered; otherwise use explicit status IDs (recommended for the demo). Modified date field and days are developer-owned. Existing per-board day overrides are ignored on read and omitted on next settings save. 0 days disables retention. Nothing is deleted.
- Filter configuration is clearer and related labels resolve from native data where available. Base and quick filter semantics are unchanged.

SDK/server compilation and rendering require local verification. Changes are source-only.

- Card relations use compact icon + label rows. Incoming single parent links are visible; outgoing and multiple links expand on demand. Relation type incoming/outgoing icons are selected in View Designer, with compatible default icons for existing configurations. Links use the area card URL template with the related record native ID (and required mapped fields), not the source card ID. Missing links remain plain text; no write operations.
