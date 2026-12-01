# 0.8.7 — Native sources only

Only native Helix record services are supported: Innovation Studio record definitions and Developer Studio AR forms (Request ID field 1). Legacy REST and AR_FORM configuration is rejected before any source request; create a new native area to replace it. The generic HTTP adapter, legacy AR REST mapping and examples are removed. No alternative authentication.

Configured grouping target editor is removed. New mappings and explicit Apply mapping on existing areas remove developer-defined non-selection target lists. Selection options remain metadata-based. Text/numeric groups use observed accessible rows; existing saved column layout and legacy configurations are preserved until explicitly edited. Existing area/board JSON is not rewritten automatically. Existing fixed targets in deployed views remain until Apply mapping and Save view. Empty non-selection groups cannot be newly configured as fixed targets; native selection options may be empty. Optional separate label mapping remains available.

No definition/schema migration or automatic server changes. Validate both SDK builds and native read/write as ordinary users, qualification, RLS, metadata visibility and drag/drop in sandbox.
