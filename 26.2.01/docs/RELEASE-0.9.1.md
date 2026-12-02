# 0.9.1 — Move stability

Based on 0.9.0; no record definition, seed data, board preference schema or bundle ID changes.

- Normalize native numeric strings only for fields known to be numeric; keep character keys and leading zeros intact. This applies to related keys, transitions, transition context, membership and mapped update values.
- Use the same cell validation in the card menu and drag/drop; show the rejection reason during drag and on attempted moves. Empty configured destinations remain valid.
- Do not disable transition or membership validation to make testing easier. All-types demo is deliberately read-only.
- Upgrade without YK_SEED_CASE_DEMO=1 if demo data already exists. Use the seed option only for the initial Case demo installation.
- Offline tests use mock native SDK interfaces; actual SDK compile, transport serialization, permissions, browser rendering and deployment require sandbox verification.
