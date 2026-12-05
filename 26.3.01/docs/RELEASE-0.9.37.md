# 0.9.37 — pre-RC persistence and concurrency checks

- Include Template Key in catalogue projection and persisted metadata comparison before save/archive/manual ordering. When the template field is not readable, keep the board visible but disable editing its definition. This also applies to the catalogue permission indicator. Successful settings save must confirm the new CUSTOM template.
- Direct authorization probe now includes an unauthorized Board Key update. Optional `--check-concurrent-writes` sends two valid updates with the same version via the same authorized session and checks for exactly one success, one recognized conflict, and matching persisted values.
- The race test is an additional live probe, not proof of atomicity under every workload. Verify separate authorized sessions and server transaction behavior independently.
- No change to case record schema, data paging, visual design or drag/drop. No native dynamic editing-group policy supplied. No native SDK build or Helix server verification performed here.
- Both SDK trees; both library and app. Sandbox first-deploy as in the dual SDK instructions. Production gate remains in `docs/SERVER-AUTHORIZATION.md` and `docs/ACCEPTANCE-1.0.md` at repository root.
