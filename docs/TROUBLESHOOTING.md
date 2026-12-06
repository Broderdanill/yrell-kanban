# Troubleshooting

| Symptom | Check |
| --- | --- |
| No boards or fields | Confirm installed library/app pair and correct SDK; inspect record/field permissions and Area mapping as the actual user. |
| No horizontal scroll | Check the Helix host scroll owner; ensure custom wrappers do not clip the board. See MAINTAINER.md. |
| Save reports conflict | Reload; verify persisted metadata, JSON and version. Do not bypass conflict checks. The exact-ID DataPage fallback is bounded. |
| Card cannot be moved | Check configured transition, role/membership, source and destination, server workflow and field permission. |
| Card moved but save failed | The result may be uncertain; reload before retrying. Do not issue compensating writes automatically. |
| Load more is stopped | Check `+`/`?`, technical cap, and boundary drift warning. Refresh or narrow the qualification. |
| Group missing | Search the directory with the current user; confirm direct membership, group permissions and source qualification. |
| Build/deploy failure | Run doctor.sh, ensure matching SDK, Java/Node/Yarn versions, Maven repository, artifact version and seed flags. Do not mix the two SDK directories. |

Use opt-in diagnostics in [PERFORMANCE.md](PERFORMANCE.md). For errors, record the operation, SDK and bundle version, sanitized error code, reproduction steps and whether the persisted state changed. Do not send passwords, tokens, full qualifications or personal record contents. Do not turn off RLS, grant broad write access or ignore server version conflicts to make tests pass.
