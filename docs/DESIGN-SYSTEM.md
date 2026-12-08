# Yrell Kanban — design system

**Modern Enterprise · 0.9.32 · normative for both SDK targets**

The board is an information-dense operational workspace, not a dashboard of decorative cards. Keep attention on cases and status columns. Preserve native Helix navigation, user permissions, data mapping and document scrolling. All custom styling is component-scoped; never override the host shell globally.

## Design tokens

The identical `YK design tokens` block at the start of the runtime and View Designer SCSS is the canonical geometry contract. The two components are compiled independently by the SDK, so the small block is replicated, checked by `tests/test_design_system.py`, and must be changed in both SDK trees. Colors are supplied by `library/src/shared/area-theme.ts` (`appearanceTheme`); custom configured branding continues to take precedence in light mode, with the established dark-mode policy. Designer preview uses the same palette function.

| Token | Value | Use |
|---|---|---|
| `--yk-radius-none` | 0 px | Workspace, flat tabs, table rows |
| `--yk-radius-tag` | 2 px | Metadata labels, counts, chips |
| `--yk-radius-control` | 4 px | Inputs, buttons, compact menus triggers |
| `--yk-radius-card` | 4 px | Case cards and preview cards |
| `--yk-radius-panel` | 4 px | Sections, columns, small groups |
| `--yk-radius-overlay` | 6 px | Settings container, floating menus and notices |
| `--yk-radius-round` | 50% | Avatars and circular spinners only |
| `--yk-space-1` through `--yk-space-4` | 4 / 8 / 12 / 16 px | New layout spacing; existing optical offsets and drag geometry are deliberate exceptions |
| `--yk-focus-width` | 2 px | Visible keyboard focus |
| `--yk-shadow-rest` | none | Cards, catalogue, normal panels |
| `--yk-shadow-overlay` | 0 4px 16px #00000024 | Floating layer separation |
| `--yk-shadow-drag` | 0 2px 6px #00000026 | Momentary interaction, no layout change |

### Default light palette

| Semantic role | Variable | Value |
|---|---|---|
| Workspace | `--yk-canvas` | `#f8f9fb` |
| Secondary background | `--yk-muted` | `#f3f4f6` |
| Column | `--yk-track` | `#eaedf1` |
| Soft surface | `--yk-soft` | `#f0f2f4` |
| Card / form | `--yk-card-bg`, `--yk-surface` | `#ffffff` |
| Border | `--yk-border` | `#d8dde4` |
| Primary text | `--yk-canvas-fg`, `--yk-card-fg` | `#273241` |
| Interaction | `--yk-accent` | `#3266a8` |

Section background is a 75/25 canvas/track mix. Dark mode uses the existing dedicated opaque palette rather than applying a filter to light mode. Use semantic variables instead of new hardcoded surface colors. Preserve explicit business colors and their role/priority meanings. Do not rely on color alone; keep role icons, text/tooltip, progress values and accessible labels. Aim for WCAG AA text contrast (4.5:1 for normal text); check actual computed foreground/background including configured colors, opacity and hover. Do not claim blanket accessibility compliance based on palette tests.

## Component rules

- **Header and navigation:** existing two rows only, tabs flat with active underline; no new toolbar. Keep overflow fallback and counts. Use visible focus, not a permanent border around every action.
- **Sections and columns:** no decorative divider or white gap between the section header and columns. Opaque sticky bands; shared column widths, compact counts without circular backgrounds. One native scroll owner. Keep empty drop targets.
- **Cards:** 4 px corners, 1 px border, no resting or hover shadow. On fine-pointer hover, use a theme-aware surface tint and clearer border without changing geometry; suppress during drag, save and insertion states. Preserve compact hierarchy (ID, summary, relations, assignment). Existing 150/170 px modes and actual-width role labels remain. No role symbol or edge on ordinary cards. Existing configured business edge wins over role edge. Avatar circles remain.
- **Drag and drop:** preserve insertion pseudo-elements, pending overlay, rollback and silent success; no layout-changing hover or animation. Shadows may be used for momentary interaction only. Respect reduced motion.
- **Catalogue:** flat table with clear row separators, favorite and permission information. No card-style framing on each row.
- **Settings:** use headings and single separators rather than nested boxes for filters, scope and assigned groups. Keep fieldsets for meaningful controls, aligned checkboxes, native scrolling and footer in flow. Compact selected-group rows. Primary action visually distinct; cancel secondary.
- **View Designer:** same radii, preview palette, restrained panels and chips. Keep native Helix property controls, visible keyboard focus and the existing draft/apply workflow. Do not break metadata field mapping.
- **Demo application:** the Case Kanban view uses the library style directly. The remaining views are native Helix record grids/editors/actions and inherit the installed platform theme. Use native primary Save/Create and secondary Cancel; Swedish presentation labels where appropriate. No speculative custom style attributes or global CSS; platform-owned radii are not controlled by this library.

## Maintenance and release gate

1. Update both SDK trees, keep token blocks identical and update this document for deliberate deviations. Do not add a separate theme preference for design revisions.
2. Run `bash test.sh` in each SDK tree; the design-system contract is part of the suite. Run `python3 tests/board-scroll-browser.py` and `python3 tests/design-system-browser.py` if Chromium and Python Playwright are available. These browser fixtures exercise actual CSS but are not the Angular/native Helix application.
3. In native Helix check light/dark, custom branding, 150/170/230/300px widths, sections/tabs/swimlanes, catalogue, settings, designer, native demo create/edit/list screens, focus and error states. Confirm no change in API counts, card movement, geometry or scroll owner. Check the acceptance matrix before 1.0.

Native SDK compilation and visual acceptance in Helix are required separately. Platform-owned controls may differ by SDK/Helix theme.

## Interaction refinements (0.9.33)
Selected tabs use a separate 2px pseudo-element, independent of hover and focus. Catalogue hover includes the favorite cell. Notices use a zero-height sticky rail; drag target colors and geometry are unchanged. Load-more controls use standard 4px button radius.

### 0.9.33 workspace surfaces
The default light canvas is white (#FFFFFF), matching the native light shell. Keep padding and column contrast; explicit board colors and dark mode are unchanged. The active navigation underline is independent of focus.

**In-column reorder (0.9.40):** one hit surface for the entire lane/column, 4px accent insertion line with localized “Drop here” label, no geometry change, 6px hysteresis. The original slot is explicitly labelled “Same position”. Overlay markers are pointer-transparent; interactive card descendants are pointer-transparent only during internal dragging. Keep the current cross-column drag affordance unchanged. Edge scrolling uses the existing scrollport and stops with the drag. While a board-order save is pending, use the existing toolbar count slot for “Saving card order…” and a wait cursor, not a new layout row or success toast.
