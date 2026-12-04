# Installation and Dual SDK workflow

[Project overview](README.md) · [Board setup](docs/BOARD-CONFIGURATION.md)

## Prerequisites

| Tool | Version / location |
| --- | --- |
| Java | 17 |
| Maven | 3.9.8 recommended |
| Node / Yarn | 22.23.2 / 1.22.22 |
| BMC SDK | `~/bmc/sdk/com.bmc.arsys.rx.sdk-<SDK>` (override with `YK_SDK_HOME`) |
| Maven repository (26.2.01) | `~/.m2/yrell-kanban-26.2.01` |
| Maven repository (26.3.01) | `~/.m2/repository` |

Use the matching SDK archetype, installed in the appropriate Maven repository. `YK_MAVEN_REPO` overrides the repository. Do not mix SDK-generated source trees or Maven artifacts. See `doctor.sh` for preflight checks.

## Install local source

```bash
unzip -o ~/Downloads/Yrell-Kanban-0.9.18-INSTALL.zip -d ~/Downloads
bash ~/Downloads/install-yrell-kanban-0.9.18.sh
```

Default existing project directory: `/mnt/storage_disk/projects/git/yrell-kanban`. An alternative existing directory may be passed as the second argument, after the source ZIP path. The installer verifies SHA-256 manifests, backs up replaced source and documents, preserves unrelated root files, `.git`, builds and release artifacts. It does not install SDKs, run Git, build or deploy.

## 26.2.01 — ZIP only

```bash
(
 cd /mnt/storage_disk/projects/git/yrell-kanban/26.2.01 || exit 1
 unset YK_UPGRADE YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA YK_SEED_AVATARS
 bash doctor.sh && bash test.sh && \
 YK_UPGRADE=0 YK_SEED_AVATARS=1 bash build.sh --all
)
```

No network deployment is performed. The deployment script rejects automated deployment for this SDK.

## 26.3.01 — build before removing the old demo

```bash
(
 cd /mnt/storage_disk/projects/git/yrell-kanban/26.3.01 || exit 1
 unset YK_UPGRADE YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA YK_SEED_AVATARS
 bash doctor.sh && bash test.sh && \
 YK_UPGRADE=0 YK_SEED_AVATARS=1 bash build.sh --all
)
```

Both packages are produced under the respective SDK tree:

```text
release/<SDK>/0.9.18/
├── com.yrell.kanban.lib-0.9.18.zip
└── com.yrell.kanban-0.9.18.zip
```

These are native deployment ZIPs, unlike the distributed FULL-SOURCE archive. For a fresh install, the app includes the complete Case seed; `YK_SEED_AVATARS=1` additionally includes fictional avatars. Keep this flag consistent for build and deployment. Leave it unset for a deployment without avatar demo data.

### Clean installation (sandbox)

1. Verify the build and back up both definitions and any data you want to keep. Removing bundles can remove stored boards and records.
2. Check that no other application depends on `com.yrell.kanban.lib`.
3. In Helix Workspace, remove `com.yrell.kanban` first, then `com.yrell.kanban.lib`. Confirm both are absent.
4. Deploy the new packages, library first. The script does this automatically:

```bash
(
 cd /mnt/storage_disk/projects/git/yrell-kanban/26.3.01 || exit 1
 export HELIX_URL=http://ars.sandbox:8008
 export HELIX_USERNAME=dice
 unset YK_UPGRADE YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA YK_SEED_AVATARS
 YK_SEED_AVATARS=1 bash deploy.sh --all --first-deploy --built --reactor
)
```

The script prompts for confirmation and password; it does not delete bundles. `--reactor` uses the full Maven deployment lifecycle and can rebuild packages. `--built` checks existing artifacts before deploying. Do not use `--upgrade` for this clean app installation. For other environments use HTTPS and a matching SDK. For a library-only upgrade, follow a reviewed migration plan and do not enable avatar demo seed on upgrade.

## Verify in Helix

Open the application from the Workspace and select **Case Kanban**. All 12 example boards appear in one catalogue. Follow the [setup guide](docs/BOARD-CONFIGURATION.md#acceptance-checklist) to test permissions, card movement, personal preferences, relations and images. The offline tests do not establish native SDK build or deployment success.

## Existing custom installations

0.9.11 changes the reference app's schema and seed data. Do not deploy the reference app as an in-place upgrade. Existing custom views can retain legacy relations through a reviewed library-only upgrade (`--library --upgrade` for 26.3.01; `YK_UPGRADE=1 bash build.sh --library` for 26.2.01). No seed flags on upgrades. To use the explicit relation model, update the view mapping using the [release notes](26.3.01/docs/RELEASE-0.9.11.md).

0.9.17 does not change the 0.9.11 application schema or seed. For an existing 0.9.11 installation, a library-only upgrade is sufficient.

## 0.9.18 paired upgrade (compatible 0.9.17 demo installation)

The app schema and seed are unchanged. Verify the currently installed compatible demo definitions and both bundle versions; back up database and custom definitions. Build both native ZIPs, and deploy both in library-first order. No demo seed flags during upgrade. If the deployed app is older or modified incompatibly, review the migration before setting the explicit compatibility acknowledgement.

```bash
( cd /mnt/storage_disk/projects/git/yrell-kanban/26.2.01 || exit 1; unset YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA YK_SEED_AVATARS; YK_UPGRADE=1 bash build.sh --all )
( cd /mnt/storage_disk/projects/git/yrell-kanban/26.3.01 || exit 1; unset YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA YK_SEED_AVATARS; export HELIX_URL=http://ars.sandbox:8008 HELIX_USERNAME=dice; YK_COMPATIBLE_APP_UPGRADE=1 bash deploy.sh --all --upgrade --reactor )
```

Fresh installations use the full seed procedure above. Native SDK compilation and live deployment must be performed locally. The source distribution is not an SDK-built ZIP.
