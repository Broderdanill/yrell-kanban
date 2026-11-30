# 0.7.2 — Additional move field and area branding

Baseline 0.7.1. Both bundles advance to 0.7.2; all app files (including the new personal preference definition from 0.7.1) remain unchanged. No new definitions, seed records, dependencies or Git commands. This is a source release; compile and verify against the installed proprietary SDK before deployment. No transition engine, arbitrary expressions, or workflow/process execution is introduced.

## Additional field on move

In the native mapping editor, open **Additional field on move (optional)**. Select an eligible writable field by name from actual record metadata, then set a fixed value. Selection fields offer their native numeric options with display labels. Supported native types: Character, Selection, Integer, Real, Decimal and Boolean; explicit NULL is available (subject to field requirements). Blank field disables the feature; empty text is distinct from NULL in the configured model (the server may normalize it). Select Apply mapping and save the view. The field does not need a presentation or filter role. Do not assign a grouping role to it.

For a configured AR or REST area, open the same editor and enter the exact AR field name or flat REST payload property, select the value type and value, then Apply move field and save the view. No AR/REST metadata discovery is assumed. The value is stored in the developer-owned `areaJson.defaultBoard.additionalMoveField`, never a user's board or preference record. This is also the advanced JSON contract:

```json
"additionalMoveField": {"field": 536870999, "value": "KANBAN_MOVE"}
```

AR Form uses the exact configured field name (e.g. `"field": "Kanban Action"`); REST uses a flat property (e.g. `"field": "kanbanAction"`). `value` is a JSON scalar (string, finite number, boolean, null). The property is omitted to disable. The field must be separate from identity, system/audit, column/swimlane and REST update fields; the area rejects collisions with *any* allowed grouping field. Native designer requires a writable supported metadata field. AR/REST names and permissions still must be verified by the app developer. Do not enable the marker in an area where the destination cannot accept it. This feature also accepts developer-owned standalone view `boardJson`; the legacy unscoped stored-board mode does not accept extra move fields from board records.

On a permitted, non-no-op movement, the same native save, AR PUT, or REST update carries the normal grouping change(s) and the marker. Both drag-and-drop and card-menu moves use the same adapter. Native and AR support column-only, lane-only and combined moves, including ungrouped boards. REST continues to support column moves only with its existing update mapping (no new REST lane semantics). Read-only, stale or rejected moves do not issue a marker write. The marker is not added to the list projection merely because it is configured. The normal grouping outcome is verified after a write; the marker is deliberately **not** required to remain at its assigned value, since application workflow may consume and clear it. No silent retries. A server rejection, required field error or unconfirmed grouping change is still reported, not suppressed.

Recommended workflow: dedicate a writable field e.g. `Kanban Action`, write `KANBAN_MOVE`, execute an application rule/filter on the update (for AR, e.g. Modify filter with `'TR.Kanban Action' = "KANBAN_MOVE"`), perform business logic on the server and clear the marker. If the marker is not reset, a subsequent move writing the same value may not be a new field change; actual SDK dirty-field serialization and trigger semantics must be verified. Server permissions, required fields and application validations apply. Do not treat this client setting as a security control or a way to bypass workflow.

## Area theme / branding

Expand **Area theme / branding** in the component design surface. Each of the following is independently optional, chosen using a color picker; Reset clears an individual value, Reset all clears all overrides. Inspector also accepts the exact six-digit hex value (`#RRGGBB`). Save the view after changing it. These five properties are literal component properties, not user-editable board settings:

| Property | Effect | Example |
|---|---|---|
| `themePrimary` | Primary actions, selection, focus and link accent | `#005B70` |
| `themeBoard` | Board canvas | `#EDF3F5` |
| `themeColumn` | Columns / lane tracks | `#DCE7EB` |
| `themeCard` | Card surface | `#FFFFFF` |
| `themeCardEdge` | Default left border when no field-driven color exists | `#008F91` |

Explicit surfaces derive contrasting foregrounds. A configured primary uses a black/white foreground; link colors are adjusted against explicit backgrounds; on inherited surfaces text is biased toward the host foreground. Validate actual light/dark contrast, hover, focus, WIP and disabled states in Helix. Overrides apply in both modes; separate per-mode palettes are not provided. Invalid colors are ignored (native fallback), not passed as raw CSS. Scoped to the component, so another area and Helix navigation are unaffected. Existing per-board field-based card color mappings have precedence over the fallback edge. No favorites or user preference records are changed. No custom theme is activated in existing demo views by default. Design preview is an illustrative card; runtime renderer uses the same tokens.

## Acceptance on Helix 26.3.01

1. Back up DB and definitions; run doctor and tests; upgrade both bundles. Verify existing 0.7.1 favorites, board settings, and preferences. If 0.7.1 is not installed, verify its record import and two-user ACL checklist first.
2. In a copy of a test view, choose a real dedicated marker field and a fixed value. Apply mapping, save and reopen designer to verify the mapping. Try selecting a field used for grouping: designer must reject it. Test native numeric zero, text and NULL only where permitted. Verify AR/REST property and scalar types on approved endpoints.
3. Test drag-and-drop and card menu: column-only, lane-only and combined (native/AR), ungrouped with lanes, no-op and read-only. Inspect server update and confirm marker accompanies grouping fields in a single update. Confirm workflow resets it and grouping remains as intended. Test twice, stale data, permission denied, and workflow error. Verify disabled marker produces original payload. Test REST only with column moves.
4. Configure a branded area with a distinct primary/canvas/column/card/edge. Confirm persistence after saving/reopening view. Test a second area with defaults, both host themes, catalogue, search filters, WIP, card settings preview, card-link contrast, fullscreen and card-menu movement. Confirm field-based colors override fallback edge. Reset one and all colors and verify Helix inheritance.
5. Verify two ordinary users cannot read each other's personal preference records; the 0.7.1 security prerequisites remain applicable. See RELEASE-0.7.1.md. No runtime security or proprietary SDK compilation is performed in the offline test environment.
