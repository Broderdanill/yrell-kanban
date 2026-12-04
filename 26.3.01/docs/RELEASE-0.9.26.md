# 0.9.26 — optimistic card moves

- Drop immediately projects a speculative card into its destination; a compact saving indicator distinguishes it from confirmed data. The confirmed row stays immutable. Session-only columns and filters use the original card's visibility until the server answers.
- Native read-before-write, transition/membership checks, mapped destinations, additional updates, server permissions and read-after-write verification are unchanged. The full board still reloads to reconcile workflow, qualifications and related data.
- Only one move at a time; the existing mutation guard prevents concurrent moves and refreshes. No additional write is issued on rejection or timeout.
- On error the speculative position is removed immediately. Reconciliation may show the target if the server actually committed, or a different authoritative result. If server reconciliation fails, refresh is required before further moves. No automatic compensating update.
- Both library and demo app are versioned together. Demo schema/data unchanged. Existing clean demo deployment policy is retained.
- Offline tests use mocked SDK boundary, not a native Helix build or real database transaction.
