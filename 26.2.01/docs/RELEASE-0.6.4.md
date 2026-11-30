# 0.6.4 — Quick Filter & Board Polish

Baseline: complete delivered 0.6.3 source. SDK remains 26.3.01. Both bundle IDs, record IDs, view definitions, input bindings, area JSON schema and preferences schema remain unchanged. This is a source release, not a proprietary SDK build.

## Changes
- Quick filter pills display the value or the configured selection label only. Field + value remain in the title, accessible name and settings. Blank values have a translated label. Two fields with the same value remain separate filters; hover or accessible name disambiguates them.
- Active pills are visually marked with a check and selected styling. Search and quick filters clear independently; empty result state can clear both, without altering the board's permanent filter.
- Quick filter order can be changed in settings. Active selections survive refresh or saving the same board when the same field/value is still present, including reordering; removed selections are dropped. A different board resets transient search/filter state.
- For fields without configured values, the editor accepts explicit values not present in the current results. Configured selection fields use known options plus blank. Duplicate filter definitions and invalid new choices are disabled. Existing persisted filters retain their previous semantics.
- Collapse/expand all visible swimlanes; preserve search and filters. Changing the actual swimlane field clears stale collapsed state. Reselecting the same column field does not reset WIP or aliases.
- The area default can be selected again when creating a board from a template. New board identity/name remain unchanged.
- A stale board edit now blocks repeat saving/archiving until cancelling and refreshing. A duplicate key in the scoped catalogue is excluded rather than arbitrarily opening one of the duplicates. Cancelled catalogue reads do not publish stale warnings.
- Cards with disabled click actions are rendered as plain text unless a developer-configured ID link exists. No empty footer when no extra fields or avatar are configured. Escape closes the move menu.

## Upgrade
Follow README. Back up the server and local custom definitions first. The library contains the functional changes; upgrading both packages keeps versions aligned. The upgrade excludes seed data; no Git commands, no undeploy or database changes. The installer backs up replaced project files and preserves `.git`, `.sdk-build`, `release`.

## Acceptance on real Helix
- Test a quick filter on a selection field, character field, blank, and two different fields with identical visible values. Check Swedish/English and keyboard focus. Confirm permanent board filters still apply after clearing temporary filters.
- Reorder quick filters and save; verify active values and search remain. Remove one filter, check it no longer affects results. Switch boards and confirm temporary selections clear.
- Enter a future assignee value for a dynamic field; verify it can be saved even without matching cards. Confirm invalid enum values cannot be added.
- Test collapse/expand all, ungrouped mode, read-only cards and narrow screens in light/dark mode.
- Test create from another board then restore area defaults. Edit same board in two sessions; saving stale configuration must block and cancel must reload. This is a pre-save check, not atomic server-side compare-and-swap.
- Test catalogue and native URL deep links (no new router). Verify duplicate keys show a warning and neither duplicate opens. Test live SDK Angular compilation and deployed browser rendering.

## Limitations
No server-side ranking, favorites, user-specific persistence, external avatar lookup or new server-side permissions. Filter search still operates on loaded records under existing row limits. Offline tests use mock SDK types; live SDK, browser UI and integration with actual Helix remain unverified.
