# Yrell Kanban 0.9.31

- Default to case-type tabs for users without an explicit existing preference. Sections remain selectable; no extra title row or API calls.
- Native scroll owner bridge: enable horizontal scrolling on the existing vertical Helix scrollport when it hides the X axis; restore temporary styles on teardown. No extra board scrollbar. Flat layouts align headers and swimlanes on one width; sticky masks use the actual scroll owner's padding.
- Compact assigned-group selection, correctly aligned checkboxes, explicit API search and preserved selected labels; footer in normal document flow. Only own groups and explicit accessible search results are offered initially. Existing permissions remain unchanged.
- Targeted performance work: stable active-section projection, membership indexes, link field index, independent saved-search request, stronger projection invalidation. Existing optimistic moves, silent success and bounded caches remain.
- Revised current setup, maintainer and acceptance documentation; historical release notes remain separate. Both SDKs include library and unchanged demo schema/data.

The native SDK and real Helix server were not available during offline verification. Scroll bridge tests simulate host geometry; custom containers with intentional vertical clipping or global scroll locks may need host configuration. Server-side edit-group enforcement remains a production prerequisite. No full code-wide security or native performance audit is claimed.
