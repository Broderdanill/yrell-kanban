# Yrell Kanban 1.0.0-rc.12 (native 0.9.52)

- Card description/title is plain text, with no hover underline or click action. The existing card ID link or select button remains available, subject to existing clickability configuration.
- Draggable cards use the standard four-direction `move` cursor, including the title, static ID, and priority icon. Interactive links, menu buttons, and relation expanders retain pointer cursors. Non-draggable and pending states have appropriate default/wait cursors.
- The draggable attribute and drag-start handler share the same eligibility check, including paging and pending search. No changes to data fetching or permitted destinations.
- Dual SDK source distribution; native SDK and Helix browser acceptance still required.
