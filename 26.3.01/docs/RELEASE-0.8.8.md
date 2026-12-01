# 0.8.8 — Kanban only

Removed the alternate circle layout, its runtime state, drag/drop handlers, layout selector, layout helper, circle-only theme properties, designer preview and styles. Native Helix record definitions and AR forms remain the only sources. Existing Kanban features and synchronized horizontal scrolling remain unchanged.

Existing schemaVersion 2 board preferences containing `viewLayout` are normalized on read: the obsolete key is removed from the in-memory copy, and the board renders as Kanban. The original stored JSON remains available for concurrency checks. Explicit board save persists the normalized settings; no automatic migration or record writes. Old circle-only theme settings in saved views are no longer used. No native definition changes or seed-data changes.

Before production, test both actual SDK builds, upgrade an existing board previously set to circle, verify card counts and filters, drag/drop, scroll, and save/reopen with ordinary users. Offline tests do not validate actual Angular rendering or Helix deployment.
