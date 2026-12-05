# Yrell Kanban

**Version 0.9.39 · BMC Helix Innovation Suite · Dual SDK**

A reusable, native Helix Kanban view component and a separate Case Management reference application. Build simple boards from one form or compose related status, assignment and search data without writing case-specific code in the library.

## What you can do

| Capability | Description |
| --- | --- |
| Native data | Innovation Studio Record Definitions and Developer Studio AR System Forms, using the current Helix session. |
| Board layouts | Manual, selection-based or related column values; optional swimlanes; different status columns in each case-type lane. |
| Movement | Drag and drop, optional transition and membership restrictions, direct mapped native field updates, shared within-cell order. |
| Filtering | Area qualification, saved searches, board filters, quick filters, Mine and My groups. |
| Presentation | Neutral cards, optional priority icons and colors, relation links, avatars and configurable extra field formats. |
| Personalization | Favorites, case-type tabs or sections, density/width, refresh and light/dark appearance (light by default). |
| Catalogue | Shared board list with searchable descriptions, creation, editing and archiving subject to Area policy. |

## Documentation

- [Board setup and mapping guide](docs/BOARD-CONFIGURATION.md) — start here for Basic, Advanced and Hybrid boards, AR forms, filters and card configuration.
- [Installation and SDK details](README-SDK.md) — local toolchain and deployment commands.
- [0.9.39 release notes](26.3.01/docs/RELEASE-0.9.39.md) — unified column reorder hit testing and drag auto-scroll.
- [0.9.36 release notes](26.3.01/docs/RELEASE-0.9.36.md) — strict persistence checks and direct sandbox authorization probe.
- [Production authorization contract](docs/SERVER-AUTHORIZATION.md) — mandatory deployment gate.
- [Server paging](docs/SERVER-PAGING.md) — bounded page reads and concurrency checks.
- [0.9.35 release notes](26.3.01/docs/RELEASE-0.9.35.md) — paging consistency and ordering.
- [0.9.34 release notes](26.3.01/docs/RELEASE-0.9.34.md) — bounded native server paging and per-column loading.
- [0.9.32 release notes](26.3.01/docs/RELEASE-0.9.32.md) — Modern Enterprise design standard and visual polish.
- [0.9.31 release notes](26.3.01/docs/RELEASE-0.9.31.md) — native scrolling and performance.
- [Design system](docs/DESIGN-SYSTEM.md) — normative tokens and visual rules.
- [0.9.27 release notes](26.3.01/docs/RELEASE-0.9.27.md) — UI polish and optimistic ordering.
- [0.9.25 release notes](26.3.01/docs/RELEASE-0.9.25.md) — grouped status columns, consistent sorting and compact widths.
- [0.9.20 release notes](26.3.01/docs/RELEASE-0.9.20.md) — unified status workflow and clean demo.
- [0.9.19 release notes](26.3.01/docs/RELEASE-0.9.19.md) — simplified contextual status mapping, designer restore and larger boards.
- [0.9.18 release notes](26.3.01/docs/RELEASE-0.9.18.md) — compact board header and paired package delivery.
- [0.9.17 release notes](26.3.01/docs/RELEASE-0.9.17.md) — single scrollport and designer-owned scope policy.
- [0.9.16 release notes](26.3.01/docs/RELEASE-0.9.16.md) — derive workflow columns from both transition endpoints.
- [0.9.15 release notes](26.3.01/docs/RELEASE-0.9.15.md) — collapsible sections, nested swimlanes and sticky headers.
- [0.9.11 release notes](26.3.01/docs/RELEASE-0.9.11.md) — explicit per-card relations, separate own-card role and scoped lookups.
- [0.9.8 release notes and limitations](26.3.01/docs/RELEASE-0.9.8.md) — changes, persistence, avatar permissions and verification boundary.
- [Maintainer guide](docs/MAINTAINER.md) — runtime architecture, caches, performance and native scrolling.
- [1.0 acceptance matrix](docs/ACCEPTANCE-1.0.md) — current release gate. Older release notes and acceptance files are historical.

## Repository structure

```text
.
├── README.md
├── README-SDK.md
├── docs/BOARD-CONFIGURATION.md
├── 26.2.01/                 # Build native ZIPs only
│   ├── library/             # com.yrell.kanban.lib
│   ├── app/                 # com.yrell.kanban
│   ├── tools/               # Build, deploy, package verification
│   ├── tests/               # Offline regression tests
│   └── docs/                # SDK-specific and historical notes
└── 26.3.01/                 # Build and deploy to a matching server
    └── ...                  # Same functional source structure
```

The library is independent of the reference application. The Case demo contains 315 fictional cases, 5 case types, 13 boards in one catalogue, 290 relation rows, 13 saved searches and assignment test data for the login `dice`. Optional illustrated demo avatars do not alter real system users or groups. AR demo examples are field specifications, CSV and mapping fixtures, not import-ready `.def` files.

## Quick start

Prerequisites: matching proprietary BMC SDK installed locally, Java 17, Maven 3.9.8 recommended, Node 22.23.2, Yarn 1.22.22. Keep the SDKs and generated dependency trees separate.

Extract `Yrell-Kanban-0.9.39-INSTALL.zip` and run the enclosed installer. It installs the source, backs up replaced files and never runs Git or deploys to Helix.

```bash
unzip -o ~/Downloads/Yrell-Kanban-0.9.39-INSTALL.zip -d ~/Downloads
bash ~/Downloads/install-yrell-kanban-0.9.39.sh
```

Build from the chosen SDK directory:

```bash
bash doctor.sh && bash test.sh && YK_UPGRADE=0 YK_SEED_AVATARS=1 bash build.sh --all
```

Omit `YK_SEED_AVATARS=1` if you do not want fictional profile pictures. The Case seed is included on a fresh install. See the [installation guide](README-SDK.md) before deploying. **0.9.39 requires a fresh demo install, not an in-place upgrade.** For a clean install: Build and back up first; remove the previous app before its library, and install the new library before the app. Never remove a library that is in use by other applications.

## Architecture and security

View Designer defines the permitted Area, primary source, relationships, qualifications and writable fields. Board settings select from that configuration. Personal preferences remain separate from shared board state. Related value sources are read-only; card changes are made to the primary record using native Helix services. Client-side checks are not a substitute for server-side permissions and business rules.

The offline suite uses mocked SDK interfaces. Actual SDK compilation, Helix imports, browser rendering, non-admin avatar permissions and multi-user persistence must be verified on a real matching environment before production use.

Generated release ZIPs are stored in `release/<SDK>/0.9.39/` inside each SDK tree. Git is managed by the repository owner; the tooling does not commit, push or modify Git history.

## Guided View Designer (0.9.15)

See [release notes and configuration workflow](26.3.01/docs/RELEASE-0.9.15.md).
