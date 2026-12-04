# 0.9.18 — compact board header (Option A)

- Title, back navigation, area label and actions share a compact responsive row. Search and quick filters remain on a separate row.
- A single expanded section with the same title as the board omits its duplicate heading; collapsed and multiple sections retain controls. The menu still offers expand/collapse all sections.
- Adjustment-only catalogue notices remain accessible through an information action; skipped/incompatible board warnings remain inline. Errors and other warnings remain visible.
- 0.9.17 scroll sizing and single-scope policy retained. No data model or demo seed changes.
- Both native bundles share version 0.9.18. For the compatible 0.9.17 demo schema, `YK_COMPATIBLE_APP_UPGRADE=1 bash deploy.sh --all --upgrade --reactor` explicitly acknowledges a reviewed app upgrade; no demo seed flags. Back up the database and verify both installed bundles first. Older/incompatible demo schemas require a reviewed migration or fresh installation. No automatic server removal.
- Offline checks do not replace proprietary SDK compilation or live Helix acceptance.
