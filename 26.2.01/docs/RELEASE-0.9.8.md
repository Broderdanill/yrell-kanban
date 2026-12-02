# 0.9.8 — clean installation

Based on 0.9.7. Native card update adapter unchanged. Use the existing local dual SDK toolchain; no Git operations. Build before removing either bundle, then uninstall application before library and deploy library before app. All 12 boards share CASE.SHARED. SDK 26.2.01 is ZIP-only. SDK 26.3.01 can deploy. Use `YK_UPGRADE=0 YK_SEED_AVATARS=1 bash build.sh --all` for the fresh demo, then `YK_SEED_AVATARS=1 bash deploy.sh --all --first-deploy --built --reactor` on 26.3.01 after removal. Keep the seed flag identical during build and deployment package verification. Leave it unset for production/fresh installation without fictional images; never set it during upgrade. A first install includes the complete Case demo seed without needing a Case seed flag. Back up existing boards and data; removal is destructive and library dependencies must be reviewed.

## Shared order and settings

Manual within-cell order is stored in the shared board JSON, not personal preferences. The board editor needs write access to the board record; a read-only board record does not offer reordering. No reset button. Initial sort still determines slots for unranked cards. Ranking is by native record ID and grouping identity. A copied board starts without ranks. Filtered-out IDs are retained. The bounded order holds up to 500 IDs; stale board versions and uncertain writes require refresh. Read/compare/save/read is optimistic conflict detection, not an atomic server lock. Native case move behavior is unchanged.

Columns from related lookup sources are grouped by their configured scope relationship, not guessed from the ID prefix or label. At least one visible column per selected scope, conflicting AND filters, duplicate filters, invalid field mappings and invalid display options are rejected. A single specific-status grouping without scope lanes requires exactly one scope. Filters disambiguate related values with scope names. Board description is optional (1000 characters) and searchable; catalogue shows description instead of grouping columns.

Quick filters use text-like links and a stable outline when active. Configured quick filters overflow to an expandable area; Mine and My groups stay accessible. The overflow control indicates hidden active filters. Dark mode lives in the ellipsis menu (System/Light/Dark). Native personal preferences are scoped by user/area; the configured browser fallback is used only when there is no native personal store. Dark palette overrides area colors for readable contrast. Helix surrounding UI is not modified.

## Extra card fields

Board settings → Card layout → Additional fields. Select field, choose neutral label, plain text, or named field. A custom name is optional, e.g. `System: ARS`. Defaults are labels for earlier boards. Priority, avatar and grouping information is not duplicated. Same template for preview and runtime. A field name is only presentation, never a new write mapping. Hybrid demo includes a named group field when available.

## Profile pictures

Default source `com.yrell.kanban.lib:YK User Avatar`, owner Created By (2, `$USER$`), image field 536870917, native identity 379. Uses configured personal assignee/login field first (otherwise configured assignee field). In View Designer choose Avatar lookup → custom native Record/AR Form, map primary login field, lookup login field, image field, optional qualification. Native Request ID (1) or Record ID (379) according to source. External mapping is read-only. Default lookup can be disabled. Existing directly mapped per-card avatar field takes precedence if valid.

Ellipsis → My profile picture: choose PNG/JPEG/WebP up to 5 MB; cropped to 128×128 JPEG and saved in native avatar record; remove clears image. Public read access to login and avatar is intentional within the Helix permissions model. Owner-only change is configured on the image field, unique index on owner. **Verify with two non-admin test users before production**: one can read the other's picture but must not be able to modify it. No external URL, SVG or image fetch. Optional 12 fictional illustrated seed images for demo logins, no real User/Group records touched. `dice` can upload their own picture. Batched exact-login lookup (20 keys per request, max 200 cached logins per component, 2 minute TTL, max 160000 base64 chars/image); missing/duplicate/invalid images show initials. No automatic photo sync to an external source. Actual Helix permission and import behavior unverified offline.

## Verification boundary

Tests compile against mocked SDK shapes. No proprietary SDK/server is available in the offline environment. Browser rendering in real Helix, avatar import, actual non-admin permissions and persistence across sessions must be tested. No claim of atomic shared-order concurrency. Source only, native packages built on user's workstation.
