# 0.9.5 fresh-install acceptance

Use the fresh-install test order in [RELEASE-0.9.5.md](RELEASE-0.9.5.md) before the historical acceptance checklist below. Retired catalogues/seed paths do not apply.

# 0.7.6 security gate

For direct AR forms use the mandatory two-user live acceptance in [RELEASE-0.7.6.md](RELEASE-0.7.6.md). Old AR REST/JWT instructions in historical notes are superseded; those routes are disabled.

# 0.6.0 acceptance checklist on Helix 26.3.01

1. Database and definition backups. Verify installed 0.4.0 or 0.5.0 app and library. Upgrade using source release; confirm both versions 0.6.0, no demo seed files in app update ZIP, and no preexisting records reset. Check Helix deployment logs.
2. Workspace: add component in a clean view; verify palette, native Settings gear and no `Cannot parse expression` toast. Check simple native mapping inspector.
3. Open Uppgifter. Two old task boards should appear; no service/integration boards. Switch between tasks/status and tasks/team. Column/lanes should render with human-readable labels and no per-card dropdown. Open other two areas independently.
4. Create a task board from a layout; set name, group by status, disable or enable swimlanes, select allowed card fields, set a board filter and quick filter, save. Verify new native YK Board row with schemaVersion 2 and correct `area:DEMO.TASKS`. Reload; verify board still available and settings persisted. Open service area and verify task board is absent.
5. Edit board: change labels/order, quick filters and card layout, save and reload. Check data source remains fixed. Cancel changes, verify no save. Attempt editing with unauthorized user and verify no silent success. A plain default board without storage is read-only with respect to board configuration.
6. Move task by DnD or card menu; check actual record status and reload. Switch to team grouping and test move if mapped write permission; choose non-writable field and verify move controls disabled. Verify move failures surface error. Test source row filtering and empty columns. Test drag with actual browser and keyboard menu.
7. Test non-admin with explicitly assigned app record/field permissions, verify denial for unauthorized operations; don't grant public broad write to make demo work. Verify Swedish and English, dark theme, zoom and small screen, absence of expression errors.
8. Configure AR and REST areas in separate application views using examples; verify real auth, permission enforcement, pagination limits and read/write behavior for configured adapter. Test invalid config, 403/timeout, and scope mismatch. No live API evidence yet.

If any step fails, capture browser console, network response, server logs, or Maven error. Do not delete existing bundles/data as a troubleshooting shortcut.

## New 0.4 checks

- Existing user-created board `test`: settings and column mapping retained, area defaults applied without rewriting stored JSON. Reload after saving new appearance and verify values persist.
- Task board: change label and color fields; set a specific priority color, confirm distinct strip and initials, no duplicate status/team badges. Integration and service have separate defaults.
- Click ID and verify the existing edit view opens with correct internal RecordId; verify title still emits selectedRecordId. Check no unsafe URL when developer config is invalid; URL routing is not locally validated.
- Map a real avatar field (raw base64 or raster data URI), try invalid base64 and broken image; initials fallback; no external avatar requests.
- Merge REVIEW into IN_PROGRESS, set WIP max 1, move a card from TODO into merged column and verify actual IN_PROGRESS; verify quick filters do not change WIP count.
- Enable cross-lane moves in task board; drag from Platform to Integration in same column and then across columns. Confirm both native fields and check stale/denied write behavior. Disable moveLane and verify no cross-lane drop.
- Create, save, archive a disposable board and verify Enabled=N and task records unchanged; restore using native record editor. Verify access with non-admin, not just developer.
- In light/dark mode check board contrast, zoom, horizontal scroll, sidebar settings, keyboard card menu and native shell Settings gear.

## Native designer (0.5)
- Open an existing native demo view: expand Configure native mapping, verify loaded fields, role selections and existing color/qualification configuration. Apply without edits and save; existing boards continue to load.
- In a disposable view select a Record definition in native Inspector; expand mapper, select fields by name, grant explicit column/lane/card/filter roles, apply and save. Reload designer and verify mapping. Choose a selection field in a new area and compare numeric values/labels with actual runtime rows.
- For personal board storage choose a compatible record (see storage contract); verify normal create and edit. Storage picker is not a schema validator.
- Test rapid record switching, metadata denial, removed field, and existing AR/REST area. No silent write or source switch should occur. Test canvas interactions, native definition picker and Angular strict template compile on actual SDK 26.3.01.

## 0.6 additional acceptance

- Native designer: test source/board-storage pickers, successful metadata lookup, invalid store (missing field/wrong type), read-only source, new area without board storage, qualification/page/row limits, write capabilities, explicit selection refresh. Save view and reopen. Verify fields and selection labels in actual SDK.
- Existing boards: compare saved JSON and record IDs before and after upgrade, no automatic writes. With an exported test area, revoke move rights and confirm boards stay visible; change one declared column value and verify preserved order/filters; remove a filter role and verify warning instead of broadened results.
- Runtime: refresh current board with search and quick filters, switch board, confirm search resets only for a different board; verify WIP counts and lane counts; sort by key, title, number, and blanks. Toggle AND and OR-per-field; ensure base filters and quick filters remain ANDed. Verify light/dark, horizontal scroll, keyboard navigation, card move menu, and native Settings gear.
- Updates: use a test record and verify combined native/AR moves, permissions, no-op behavior, stale server value, invalid target, HTTP timeout and uncertain save. Do not repeat a potentially committed write until readback. Test external REST separately with an authorized endpoint.
- Confirm normal users only see and can change records permitted by actual Helix ACLs. The app must provide any per-user preferences, sharing, rank or avatar join record security; 0.6 does not add those server-side contracts.

## Board catalogue (0.6.2)

- On all three demo area tabs, verify initial catalogue, names/keys and field labels, no card source request until opening. Search by name and key, including non-ASCII characters. Test zero matches.
- Open a result; verify selected board and no selector, no create button. Check the All boards button, preserved catalogue search, cleared card search when opening another board, and refresh on the selected board.
- Create from catalogue (including when empty); cancel, copy a board, save and confirm opening exactly the saved board. Archive a disposable board and verify return to catalogue and unchanged source records.
- In a separate disposable view configure Single board and exact key, then an unavailable or wrong-area key; verify no fallback, no selector or create/archive buttons. Check editing of existing boards if allowed. Selector mode remains compatible.
- Verify displayMode select in real View Designer, save/reopen, common data dictionary selectedBoardKey output. Verify keyboard access, narrow view and Helix light/dark theme.
- Test non-admin accounts, disabled/archived and incompatible records. Verify scoped query, permissions and no leaks between areas. Verify real SDK compilation and deployment.

## Native deep links (0.6.3)

- In each demo view, open without parameters: catalogue, no initial source-card read.
- Open `YK%20Boards?boardKey=DEMO-TASK-STATUS`: exact board, no selector. Refresh browser: same board. Use All boards: catalogue; component refresh must not reopen the linked board. Browser address is not rewritten by internal navigation.
- Open `YK%20Boards?boardKey=DEMO-TASK-TEAM` and a user-created key: correct board. Test an unknown key, an archived key and a key from another area: no unrelated board opens; no source data is loaded for missing keys.
- Switch a native input binding between valid keys, empty and unknown. Confirm current view follows actual framework config emissions.
- Use Direct link, copy its browser URL and open in a new tab; verify correct encoded key and same view. Test existing boardKey literal and single mode with no dynamic expression.
- Confirm view save/reopen preserves input parameter and expression (no parse error); check first login and login redirect with URL, native Settings gear, normal-user access controls and unchanged seed records.

## 0.6.4
See `RELEASE-0.6.4.md` for the quick filter, stale editing and board navigation acceptance checks.

## 0.7.0
See `RELEASE-0.7.0.md` for personal catalogue, user expression bindings, timers, scroll/fullscreen, preview, copy and identity-isolation acceptance checks.

## 0.7.1
See `RELEASE-0.7.1.md` for the required two-user permission tests, native query keyword verification, preference restore, failure handling and upgrade checks.

## 0.7.3
Follow the marker and branding runtime checklist in `RELEASE-0.7.2.md`, including a repeated move after server workflow resets the marker, both host themes, and unchanged behavior when the optional settings are absent. Also follow the new mapping designer checklist in `RELEASE-0.7.3.md`.

### 0.9.38 persistence hotfix
Verify repeated board saves and manual reorders in one session, then a genuine competing update in another session. Check version increment and persisted order after refresh. See the root acceptance matrix for additional checks.

### 0.9.39 reorder acceptance

See [release-specific verification](RELEASE-0.9.39.md#sandbox-acceptance). Run `node` geometry/runtime tests through `bash test.sh`; with local TypeScript, Playwright and Chromium installed, run `python3 tests/reorder-browser.py`.

### 0.9.40 reorder acceptance

Repeat the 0.9.39 acceptance cases and the new [0.9.40 checks](RELEASE-0.9.40.md#sandbox-acceptance). In particular, move quickly then release without pausing, alternate up/down, test source/target card bodies and empty column space, and wait for the pending save state to finish before the next reorder. The indicator must say “Drop here” for a changed slot and “Same position” for a no-op.
