# Yrell Kanban 1.0.0-rc.11 (native 0.9.51)

- Incompatible stored boards are still excluded; technical catalogue warnings are written to `console.warn` under `[YK catalogue]`, including count and up to five board/reason examples. Current board errors remain visible. No data migration or deletion.
- Card search uses a 700 ms trailing debounce for both local projection and native filtering; Enter applies immediately and cancels the pending timer. Clear applies immediately. The search stays enabled during filter reloads; the other loading/write guards remain. No automatic focus stealing. Pending search is cleared when changing boards or destroying the component.
- Both SDK trees, library and demo remain included. Prior dependency lock 0.9.50 preferred. Existing tags and relations unchanged. Native SDK/browser acceptance still required.
