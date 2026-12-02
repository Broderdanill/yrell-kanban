# 0.9.9 — appearance and quick filters

- Light is the default. Old `auto` preferences are interpreted as light; explicitly stored dark remains dark. System mode is temporarily removed.
- Dark is scoped to the component; Helix's surrounding shell is not modified. Use the existing fullscreen action for a fully dark workspace.
- Inactive quick filters are text links; active filters are filled, compact rectangles. The group menu and overflow toggle use the same style. `themePrimary` drives link color, `themeFilterActive` the selected background (fallback primary), and `themeFilter` the hover background. Foregrounds are derived for contrast. Dark mode retains custom accent/action colors but uses dark surfaces.
- View Designer theme preview uses the same palette and filter geometry.
- Existing board/app definitions, record data, avatar lookup, ordering and native movement code are unchanged. Upgrade the library only on an existing 0.9.8 installation. A clean deployment remains supported.
- Offline tests check palette, preference decoding, template/CSS source and mock SDK logic. Actual Helix browser rendering and proprietary SDK compilation must be verified locally.
