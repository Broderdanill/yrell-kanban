# Yrell Kanban 1.0.0-rc.14 (native 0.9.54)

- View Designer → Advanced: allowed board fields / display names: optional friendly label per mapped field, independent of native field name and ID. Saved qualification aliases preserved; ambiguous names rejected. Existing per-board additional field labels override the area default.
- Use colored labels now opts into a deterministic palette for badge values and individual semicolon tags. Explicit exact/prefix rules still win. Plain text, named fields and overflow tags remain neutral; card edge coloring is unchanged and requires explicit rules.
- No new API calls or source field roles. Native SDK build and Helix acceptance remain required.
