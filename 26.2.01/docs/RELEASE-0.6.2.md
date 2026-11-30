# 0.6.2 — Board Catalogue

Based on actual delivered 0.6.1 source. New view-level display modes: catalogue, single, selector (backward-compatible default). All three demo board views use catalogue mode; existing IDs and record/seed files preserved. Search name/key, sorted catalogue, no initial source-card fetch, exact selection, separate detail screen, return preserving catalogue search, empty state, creation and archive behavior, selectedBoardKey output. Single requires an exact key and never falls back.

No separate browser route or cross-area directory in this release; no new permissions model. Local catalogue is limited by existing 500-record cap. Real BMC SDK and browser integration remain unverified. Tests include 138 offline checks (11 definition/package, 8 deployment tooling, 17 core, 15 area, 19 presentation, 13 native mapping, 26 regression, 13 ungrouped, 2 SDK export fixtures, 14 mocked runtime).
