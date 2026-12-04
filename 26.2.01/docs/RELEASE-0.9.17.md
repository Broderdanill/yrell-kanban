# 0.9.17 — Board scroll and scope policy

- Board scrollport measures its real viewport position and enclosing scroll container, including bottom spacing. One native horizontal and vertical scrollbar, sticky section/column headers retained. No global Helix style changes. On exceptionally short viewports, the shell may still scroll to keep content reachable.
- In View Designer → Case types and scope, enable **Require exactly one case type per board**. Default off. Board settings use a single-choice control and require exactly one value on save. Existing multi-scope boards remain readable and unchanged until explicitly edited; choose one value before saving.
- No top-toolbar redesign or demo data changes.

## Verification

Offline structural TypeScript compile and runtime state tests use mock SDK shapes. Chromium layout fixture exercises the actual scroll-sizing method and stylesheet with a simulated Helix shell; it is not an end-to-end live Helix test. The reference app has no schema or seed changes; existing installs should use a library-only upgrade.
