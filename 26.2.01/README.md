# Yrell Kanban 0.9.5 — consistent native move validation

**Existing 0.9.3/0.9.4:** upgrade only the library. See [0.9.5 move validation](docs/RELEASE-0.9.5.md). The following fresh-install instructions are only for new environments.


Based on 0.9.2. Two separately built SDK targets, same library and application source. **This demo release is a fresh installation, not an in-place migration of the old app.** The library remains generic. All 12 Case boards are in the single Case Kanban catalogue, using one BoardArea (`CASE.SHARED`). No legacy case-type launchers or YK task/service/integration demo definitions are deployed. Old regression fixtures are isolated under tests/fixtures.

See [installation and tests](docs/RELEASE-0.9.5.md). Full-source archives are not native deployment archives; the matching local BMC SDK must compile and package the app and library. No SDK/server access in the offline environment.

## Build and deploy

The dual installer preserves `.git`, existing builds and release files; no Git commands. The target is pinned by config/sdk-target.txt. SDK 26.2.01 uses the isolated Maven repository `~/.m2/yrell-kanban-26.2.01`, SDK 26.3.01 uses the standard repo by default. Java 17, Maven 3.9.8, Node 22.23.2 and Yarn 1.22.22 as in 0.9.2. `doctor.sh` checks the local SDK. SDK 26.2.01 is ZIP-only; do not deploy it.

```bash
unset YK_UPGRADE YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA
bash doctor.sh && bash test.sh && YK_UPGRADE=0 bash build.sh --all
```

This produces two fresh-install ZIPs in `release/<SDK>/0.9.5/`. Back up and remove old app then old library in Workspace only after successful build. Check other dependencies before removing the library. SDK 26.3.01 only, with both bundles absent:

```bash
export HELIX_URL=http://ars.sandbox:8008 HELIX_USERNAME=dice
unset YK_UPGRADE YK_SEED_CASE_DEMO YK_SEED_CASE_DELTA
bash deploy.sh --all --first-deploy --built --reactor
```

The first-deploy path includes full seeds; no delta or upgrade flags. The script deploys the library first, then app; it stops if deployment is not confirmed. No server deletion is automated. The application cannot be deployed in upgrade mode for this cleanup release. For library-only build use `--library`.

## Native mapping designer

Choose a Record definition using the Helix definition picker in Component properties. For AR forms, leave the regular record picker empty and enter the exact form name on the design surface; click **Load form fields**. Select card ID, title, optional column and optional swimlane by field name and assign allowed roles in the searchable field matrix. Apply mapping, then save the view normally. The editor writes the existing Area JSON schema internally; existing grouped board records require no migration; ungrouped records use a null column. Existing native Area JSON is read back into the editor. AR System Forms (preview) use the same native metadata and record services, with explicit Request ID (1). Legacy AR REST areas are blocked; create a new native area.  Existing area identity/source is locked; create a new area to change the source. Record permissions are enforced by Helix, not by the UI. For record metadata, the build verifies public SDK exports using local TypeScript; the real SDK compile and browser designer behavior remain acceptance gates. No new metadata request is made at runtime by the native mapping feature.

## Runtime

One catalogue, four shell menu items: Case Kanban, Ärenden, Sparade sökningar, Konfiguration. Default board layout is CaseType swimlanes with scoped status columns. Single-type, multi-type, dispatcher, manual columns, hybrid and common base status examples are included. Empty cells remain available as drop targets; saved search filters, personal filters, terminal retention, card relations, and native mapping are retained. The demo has 315 cases and 15 assigned to dice. See release notes for exact tests and limitations.

## Historical notes

Older notes remain under docs for reference only. They are not instructions for 0.9.5. The native definition files under app/definitions are authoritative, with portable Developer Studio CSV/schema fixtures under app/demo/case/developer-studio. Old generation scripts that re-created the retired menus have been removed.
