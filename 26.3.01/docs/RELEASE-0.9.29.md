# 0.9.29 — Quiet board, saved native qualifications and layout polish
- Successful card moves and reorders are silent. Per-card pending feedback and error/uncertain-state messages remain.
- Routine catalogue adaptations no longer display an information button; skipped incompatible boards remain visible.
- Search and data policy → Saved searches → Allow native AR qualifications from this saved search source. Off by default for existing configurations. Enabled in the shipped demo view. Accepts textual qualifications, not encoded ARQualifierStruct data. Expressions are checked for balanced composition and passed to Helix, AND-combined with base restrictions. Restrict write permissions on the saved-search source. Manual filter grammar stays restricted. Real EXTERNAL() context and native queryExpression support must be verified against Helix.
- Header gutter masking, corrected card-width dropdown, grouped-column disclosure and compact editing-group search.
- No database schema changes. Both packages retain the demo data. Native SDK and real Helix verification required.
