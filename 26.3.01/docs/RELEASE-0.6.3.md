# 0.6.3 — Native Board Deep Links

Based on the delivered 0.6.2 source. Uses native Helix View Input Parameters and expression evaluation, not a custom browser router or query-string parser.

- `linkedBoardKey` is an optional expression-enabled string property, exposed in Inspector via the native ExpressionFormControlComponent. The original `boardKey` property remains a literal, to avoid regressing literal board key handling.
- Demo views `YK Boards`, `YK Service Boards` and `YK Integration Boards` declare the native input `boardKey` and bind `linkedBoardKey` to `${view.inputParams.boardKey}`. No parameter means normal catalogue startup. A valid parameter selects the exact existing board in the area's accessible catalogue; no match shows the catalogue with a notice, not an arbitrary board. Single mode uses the linked key before the literal key and fails explicitly if unavailable. Selector mode remains unchanged.
- Catalogue consumes the linked key on initial load (or native config input change); returning to the catalogue and refreshing within the view does not reopen it. The existing internal catalogue navigation does not update browser history or the address bar; opening/reloading a URL with a key selects that key again. An optional `boardUrlTemplate` yields a normal HTTP(S) direct link in the board header; open in a new tab or copy via the browser context menu. No clipboard permission or secure HTTPS context required. The template is set by the developer, not by board users; the key is encoded. 
- Native authorization, area restriction, read cap of 500 boards, data model and application record definitions remain unchanged. The direct link cannot bypass these. No new record, GUID or data seed is introduced.

BMC documentation:
- https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is252/Developing-applications-by-using-BMC-Helix-Innovation-Studio/Developing-codeless-applications/ (native view URL parameters)
- https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is262/Tailoring-applications-and-automating-processes/Creating-the-definitions-for-a-tailorable-application/Defining-the-user-interface-through-view-definitions/Creating-or-modifying-view-definitions/ (View Input Parameters)
- https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is253/Getting-started/Tutorial/Module-2-Extending-your-Solution-in-Code/Using-Custom-JavaScript-in-your-solution/Creating-a-simple-view-component/ (expression-enabled property and native inspector control)

Offline checks exercise actual compiled runtime class with mocked SDK, definition export syntax, and URL template encoding/scheme validation. Real SDK compilation, import, view parameter resolution, and browser navigation/login remain acceptance gates.
