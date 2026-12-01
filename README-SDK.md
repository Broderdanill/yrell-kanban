# Yrell Kanban 0.8.9 — Dual SDK

Independent 26.2.01 and 26.3.01 source trees, same library/application code. Both use Java 17, Maven 3.9.8, Node 22.23.2 and Yarn 1.22.22. SDK 26.2.01 retains the separate `~/.m2/yrell-kanban-26.2.01` Maven repository. Node 22 for 26.2.01 is the working local deviation from BMC's Node 20 baseline. AspectJ 1.16.1 explicitly pinned in both SDK projects; Jest DOM 6.9.1 pinned in 26.2.01.

Use `install-yrell-kanban-0.8.9-dual-sdk.sh [ZIP] [repository]` to install or upgrade the recognized 0.8.0/0.8.1/0.8.2/0.8.3/0.8.4/0.8.5/0.8.6/0.8.7/0.8.8/0.8.9 projects. Source files backed up to sibling directory; existing `.sdk-build`, `release`, `diagnostics`, `.git`, `.gitignore`, `.gitattributes` and unknown top-level files are preserved. Existing SDK folders and generated output are not deleted. No Git commands or deployment. The installer accepts an existing empty destination folder for a fresh install.

## Build both versions

```bash
(
 cd /mnt/storage_disk/projects/git/yrell-kanban/26.2.01 || exit 1
 unset YK_SDK_TARGET YK_SDK_HOME YK_MAVEN_REPO YK_ASPECTJ_PLUGIN_VERSION YK_ASPECTJ_TOOLS_VERSION
 bash doctor.sh && bash test.sh && YK_UPGRADE=1 bash build.sh --all
)
```

Output: `26.2.01/release/26.2.01/0.8.9/`. No deployment. Upgrade ZIPs exclude demo seed data. For fresh installation use `YK_UPGRADE=0 bash build.sh --all`. Optional demo app, library can be built alone with `--library`.

```bash
(
 cd /mnt/storage_disk/projects/git/yrell-kanban/26.3.01 || exit 1
 unset YK_SDK_TARGET YK_SDK_HOME YK_MAVEN_REPO YK_ASPECTJ_PLUGIN_VERSION YK_ASPECTJ_TOOLS_VERSION
 export HELIX_URL=http://ars.sandbox:8008 HELIX_USERNAME=dice
 bash doctor.sh && bash test.sh && bash deploy.sh --all --upgrade --reactor
)
```

Output: `26.3.01/release/26.3.01/0.8.9/`. Verify target and back up before deployment. Existing boards are not migrated or seeded again during upgrade. Read the release notes in each project's `docs/RELEASE-0.8.9.md` for explicit columns, empty drop targets, toolbar and acceptance checks. SDK compile, browser rendering, and native server qualification behavior are not validated by offline tests.

Same-SDK 0.8.8 (or earlier 0.8.x fallback) library yarn.lock is reused if present in the preserved generated project and the new workspace has no lockfile. No lockfile is bundled and frozen resolution is not guaranteed. Do not downgrade after saving new qualification filters without reviewing/restoring board data.
