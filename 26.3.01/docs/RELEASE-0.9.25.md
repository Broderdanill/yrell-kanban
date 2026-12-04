# 0.9.25

- Catalogue-owned status column order is consistent in settings and runtime, including case-specific order and wildcard definitions. Missing explicit sort values go last, ties use native status ID.
- Board settings / Columns / Grouped status columns: choose a column name, a native destination status and additional statuses. Existing cards keep their status; moving from another column writes the configured destination and still enforces transitions. Same-column reorder does not change status. The visual column occupies the destination status's sort position. For a multi-case board the destination must exist in each selected case type where a grouped member exists. Ungroup restores native columns.
- View options: minimum column widths 150 and 170 px, persisted as personal settings. Existing widths remain.
- Both library and demo application are versioned together. Demo schema and seed are unchanged; grouping can be tested using existing statuses. See prior releases for server authorization limitations.
