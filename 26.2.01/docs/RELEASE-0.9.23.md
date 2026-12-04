# 0.9.23

- CaseMode source is independent of cards. Configure its own source qualification to exclude inactive entries. The reference catalogue also narrows native case reads; an empty catalogue yields no cases.
- Assignment directory continues to use scoped API reads. New boards start with all accessible own memberships as case filters and the first group in numeric-aware ID order as editor.
- Editing groups are separate from case filters. The client checks fresh memberships before saving, archiving or persisting shared card order. All boards visible to the native board storage API remain visible regardless of editing group. Existing private built-in board storage remains owner-scoped.
- Demo board JSON contains editing groups, and the demo view enables the policy.
- Native authorization boundary: the client is not a trusted security enforcement point. Before shared production use, enforce group membership on the server for modifications of board JSON/name/version/enabled (and deletion), using the original stored group assignments and the authenticated user. Reject changes with no authorized prior membership; on create, validate at least one authorized editor group; validate proposed editor groups, and reject any alternate API bypass. Do not grant unrestricted change access to board records. Native read and write permissions must be tested separately using non-admin users. The demo has no installed server-side rule for these custom membership IDs.
- SDK build/deployment and actual RLS tests require a real Helix installation.
