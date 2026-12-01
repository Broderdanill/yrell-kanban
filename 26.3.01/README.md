# Yrell Kanban 0.8.9 — dual SDK production-readiness candidate

Current release: [0.8.9 Explicit columns and compact toolbar](docs/RELEASE-0.8.9.md). Older release notes describe retired features.

SDK targets 26.2.01 and 26.3.01. Same source, separately generated SDK builds. Actual SDK builds and live QA approval are required before production. See [release notes and acceptance gates](docs/RELEASE-0.8.9.md).

## Install, build and deploy

This directory is installed by the dual-SDK installer; existing repository files and builds are preserved. No Git commands. Target is pinned by `config/sdk-target.txt`; conflicting `YK_SDK_TARGET` values are rejected. Defaults: 26.2.01 Node 22.23.2 (local build workaround; BMC documents 20.15.1), 26.3.01 Node 22.23.2; Java 17, Yarn 1.22.22. SDK path `~/bmc/sdk/com.bmc.arsys.rx.sdk-<target>` (override `YK_SDK_HOME`). Install the actual matching SDK separately. For 26.2.01 use `mvn -Dmaven.repo.local="$HOME/.m2/yrell-kanban-26.2.01" clean install` in SDK `lib`; for 26.3.01 keep the default Maven repository, unless `YK_MAVEN_REPO` is configured.

```
bash tools/doctor.sh
bash tools/test.sh
bash tools/build.sh --library
```

After matching server version has been verified and backup taken, `bash tools/deploy.sh --library --first-deploy --reactor` if absent, or `bash tools/deploy.sh --library --upgrade --reactor` for an existing library. Use `HELIX_URL` and `HELIX_USERNAME` to specify the real target; password prompted only for deployment. `--all` includes optional demo app, not required in production. Generated artifacts: `release/<target>/0.8.9/`. To build the other target, enter the sibling SDK directory. Each target must pass its own actual SDK and QA acceptance. No server version autodetection.

## Native mapping designer

Choose a Record definition using the Helix definition picker in Component properties. For AR forms, leave the regular record picker empty and enter the exact form name on the design surface; click **Load form fields**. Select card ID, title, optional column and optional swimlane by field name and assign allowed roles in the searchable field matrix. Apply mapping, then save the view normally. The editor writes the existing Area JSON schema internally; existing grouped board records require no migration; ungrouped records use a null column. Existing native Area JSON is read back into the editor. AR System Forms (preview) use the same native metadata and record services, with explicit Request ID (1). Legacy AR REST areas are blocked; create a new native area.  Existing area identity/source is locked; create a new area to change the source. Record permissions are enforced by Helix, not by the UI. For record metadata, the build verifies public SDK exports using local TypeScript; the real SDK compile and browser designer behavior remain acceptance gates. No new metadata request is made at runtime by the native mapping feature.

## Runtime

Three scoped demo views: Uppgifter (two existing boards), Serviceärenden, Integrationer (one each). Technical raw catalogue and template editors remain in source but are hidden from the normal menu (not a security boundary); demo data views stay available. In an area, search the board catalogue, open a board without a selector, return to the catalogue, toggle quick filters, create a new board by copying a layout, or edit settings with five sections: General, Columns, Swimlanes, Card layout, Filters. Disable column grouping entirely, independently of swimlanes. Collapse swimlanes, merge statuses into one column, set WIP warning limits, and move between permitted swimlanes (native/AR only). Card layout includes configurable label, color, initials or inline base64 avatar; key opens the developer-defined URL in a new tab if configured, and card title still emits selectedRecordId. Boards can be soft-archived if enabled by the developer. See docs/CONFIGURATION.md. The board is persisted using the native Helix record service getNew/create/get/save and confirmed by readback. Record permissions govern access; no privilege escalation, no service credentials.

## Tests and limitations

`tools/test.sh` exercises the pure TS core/adapters/area rules, source definitions, installer and trace, plus structural TS check with mock SDK declarations. Real Angular template compilation, actual target SDK types, native board create/save, importer, native Settings gear, native AR session and RLS behavior and native form behavior must be verified on the sandbox. No actual Maven build or server deploy has been performed in this environment. No claim of production readiness. See `docs/CONFIGURATION.md` and `docs/ACCEPTANCE.md`.

## Design references

- https://support.atlassian.com/jira-software-cloud/docs/configure-a-company-managed-board/
- https://support.atlassian.com/jira-software-cloud/docs/create-a-board-based-on-filters/
- https://support.atlassian.com/jira-software-cloud/docs/configure-columns/
- https://support.atlassian.com/jira-software-cloud/docs/configure-quick-filters/
- https://github.com/bmchelix/innovation-studio-developer/blob/main/23.3/test210500/_details/JAVASCRIPT_VIEW_COMPONENTS.MD (getNew/create API example; check against 26.3.01 SDK)

## 0.6 release notes

See `docs/RELEASE-0.6.0.md` for review findings, fixes, regression tests, and deferred items. Existing app definitions, demo records and GUIDs are unchanged; the runtime and native designer are enhanced without new app records.

## 0.6.1 release notes

See `docs/RELEASE-0.6.1.md`.

## 0.6.2 release notes

See `docs/RELEASE-0.6.2.md`.

## 0.6.3 release notes

See `docs/RELEASE-0.6.3.md`.

## 0.6.4 release notes

See `docs/RELEASE-0.6.4.md`. Quick filters show only the value; field names are available in tooltips, accessible names and settings.

## 0.7.1 / 0.7.2 / 0.7.3

See `docs/RELEASE-0.7.1.md` for server preferences `docs/RELEASE-0.7.2.md` for the optional move field and theme, and `docs/RELEASE-0.7.3.md` for metadata-driven mapping.

## 0.7.5: Built-in storage

See [release 0.7.5](docs/RELEASE-0.7.5.md) for the two library-owned records, guided setup, private-by-default policy and mandatory Helix acceptance tests. Existing app-owned board and preference stores are not migrated.

## 0.7.6: Native AR Forms (preview)

See [release 0.7.6](docs/RELEASE-0.7.6.md). Generic REST and legacy AR REST are removed; native AR is a sandbox preview until two-user server acceptance is complete.

## 0.8.1 features

See [RELEASE-0.8.1](docs/RELEASE-0.8.1.md) for dynamic URLs, board height, title trimming and custom qualification filters.

## 0.8.2
See [release notes](docs/RELEASE-0.8.2.md) for stable quick filters, personal card order, page scrolling and filter theme colors.

## 0.8.3
See [release notes](docs/RELEASE-0.8.3.md) for text-only quick filters and toolbar polish.

## 0.8.4
See [release notes](docs/RELEASE-0.8.4.md) for required board filters, query-before-pagination, audit columns and visibility.

## 0.8.5
See [release notes](docs/RELEASE-0.8.5.md) for historical changes and synchronized horizontal scroll. The alternate layout was retired in 0.8.8.

## 0.8.7
See [release notes](docs/RELEASE-0.8.7.md) for native-only sources and simplified grouping. Earlier navigation and context features remain.

## 0.8.9
Explicit columns, reliable empty drop targets and compact toolbar. Legacy layout settings are ignored on read and removed on explicit board save. See [release notes](docs/RELEASE-0.8.9.md).
