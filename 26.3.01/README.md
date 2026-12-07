# Yrell Kanban 1.0.0-rc.10 (native bundle 0.9.50) — clean Case demo and generic library

Modern Enterprise design system, flat workspace, neutral surfaces and consistent runtime/Designer controls. Existing tabs, native scrolling and performance improvements retained. Fresh installation of app and library, with one catalogue containing all 13 boards. See [RC.9 release notes](docs/RELEASE-1.0.0-rc.10.md) and [0.9.40 release notes](docs/RELEASE-0.9.40.md), [0.9.25 release notes](docs/RELEASE-0.9.25.md), [0.9.20 release notes](docs/RELEASE-0.9.20.md), [0.9.19 release notes](docs/RELEASE-0.9.19.md), [0.9.18 release notes](docs/RELEASE-0.9.18.md) and [0.9.17 release notes](docs/RELEASE-0.9.17.md) and [0.9.16 release notes](docs/RELEASE-0.9.16.md) and [0.9.15 release notes](docs/RELEASE-0.9.15.md) and [0.9.11 release notes](docs/RELEASE-0.9.11.md) and [0.9.8 setup guide](docs/RELEASE-0.9.8.md). Java 17, Maven 3.9.8, Node 22.23.2, Yarn 1.22.22. SDK 26.2.01 is ZIP-only, 26.3.01 supports deployment. The dual installer preserves `.git`, builds and release files; no Git operations. No native SDK/server available in the offline test environment.

For **each** SDK folder, run `bash doctor.sh && bash test.sh && YK_UPGRADE=0 YK_SEED_AVATARS=1 bash build.sh --all`. Unset inherited `YK_UPGRADE`, `YK_SEED_CASE_DEMO`, `YK_SEED_CASE_DELTA` first. The optional avatar demo seed requires a fresh installation. Both native ZIP files are generated in `release/<SDK>/0.9.50/`. After successful build and backup, remove old app then library in Helix Workspace. Check that other apps do not depend on the library. SDK 26.3.01 only: `export HELIX_URL=http://ars.sandbox:8008 HELIX_USERNAME=dice` then `YK_SEED_AVATARS=1 bash deploy.sh --all --first-deploy --built --reactor`. No server changes from 26.2.01. No automatic deletion or Git operations.

Application seed is complete, including 315 Case records, 12 example boards and the existing demo relationships. Avatar pictures are optional, generated illustrations for fictional demo identities only. Older release notes are historical. Developer Studio examples are schema/CSV/config fixtures, not import-ready AR .def files.

For the current repository-wide setup guide, see [Board configuration](../docs/BOARD-CONFIGURATION.md). For the full build procedure, see [Dual SDK installation](../README-SDK.md).

RC.9 is a sandbox acceptance candidate, not approved for production. The shared directory is loaded on demand, with native permission-aware queries. See the dual SDK instructions.

Design standard: [DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md).

Before RC sign-off, run the disposable sandbox authorization probe described in the root [server authorization guide](../docs/SERVER-AUTHORIZATION.md). It does not implement a server policy.

See [RC.10 release notes](docs/RELEASE-1.0.0-rc.10.md) for tag display and performance changes.
