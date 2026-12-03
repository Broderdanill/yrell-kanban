# 0.9.13 — Guided View Designer

The runtime data adapter, board records, demo data and areaJson contract remain unchanged. The designer uses the existing native mapping model; automatic roles are read roles only. Status movement remains explicit. The optional `assignmentGroupField` view property remembers the guided group selector; old views infer it from the assignee membership where available.

## Configuration sections

1. Data source: choose a primary record in the Inspector, or enter an AR form. Select card ID and title. Configure storage.
2. Case types and scope: choose the primary scope field, connect a display value source or use native selection metadata. Optionally use scope as the default swimlane.
3. Status and workflow: select the real primary status field; explicitly enable moves. Connect DynStatus with matching ID, display name and sort order. Use status definitions for context restriction, select the matching context in DynStatus and the primary case field. Connect transition rules with From, To and optional context pair. Manual default columns and additional updates remain available.
4. Assignment and users: select primary group and login fields. Configure display name sources, then user membership using the primary group context. Use the same-directory button when the membership rows also contain group and user labels. For User Group List use delimiter `;`. Enable personal filters explicitly. Existing advanced identity selection remains accessible.
5. Card appearance: configure fields, avatars, priorities and navigation. The sample preview reflects chosen fields, not actual live cards.
6. Related cards: map explicit relation rows and presentation rules as before.
7. Search and data policy: fixed qualification, storage policy, retention and saved searches.
8. Advanced settings: generic field roles, other related sources and theme.

Click **Add required-field NULL checks** in a lookup, membership or transition editor to append required-field checks to the existing qualification. The existing expression is parenthesized; review the result before applying. It does not silently filter sources. Context fields are selected from primary metadata and receive the Filter role automatically.

**Test configuration** is a read-only sample in the scope, status, assignment and advanced sections. Complete required mapping first. It invokes the native DataPage service using the current session, reads at most 99 rows per request and at most 20 distinct requests, then reuses runtime lookup and rule validation. The result is not an exhaustive audit. Sample labels/rules may not represent every context; runtime expressions may require values unavailable at design time. A sample cannot verify save permissions or server workflow. Use actual ordinary users and test the saved board.

Apply configuration and save the view. Existing boards keep their own layout and movement settings. No schema migration or demo reseed is required for library upgrade. For a clean app installation use the existing full-seed workflow. The SDK synchronizer checks installed Adapt icon CSS for actual Kanban/column/grid glyphs and uses the best available native glyph. If no suitable glyph can be verified it retains `wall`. The selected icon is logged by the build. No global CSS override is introduced.
