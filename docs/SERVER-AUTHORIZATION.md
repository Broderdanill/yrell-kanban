# Production authorization contract — release gate

## Scope and limitation

The library uses the current Helix user's native API and checks editing groups before changing a shared board. It reads the saved record and checks the original JSON, key, Enabled and version before saving. These checks are client-side and are not an atomic compare-and-swap. They do not protect a direct API write. This distribution does not include a verified server workflow or RLS configuration enforcing dynamic editing groups. Do not treat the demo storage definitions as a production authorization policy.

For shared board storage, the deployment owner must implement and verify an equivalent server-side write policy for the selected native Record Definition/AR Form. Group IDs in `editorGroupKeys` are application group IDs, which may not be native AR security group IDs; do not copy them into a security field without a trusted mapping. The source must use direct membership and current server identity. Read access is separate from edit access; readers may work on cases according to their case permissions but must not be able to change the board definition.

## Required server policy (implementation contract, not import-ready workflow)

Validate in the server write transaction using authenticated identity, trusted group membership and the persisted pre-update board. On create, reject untrusted editor groups or an empty/invalid list; require the creator to belong to at least one initial editor group unless an explicitly defined administrative policy allows otherwise. On update, including archive and manual order, authorize against the **old** persisted editor groups, not the submitted JSON or new group list. Revalidate permitted new groups against the deployment's sharing policy. Reject missing or malformed group information and membership lookup failure. Protect key, area, template, JSON, name, version and Enabled together. Reject unauthorized delete; archive only through the authorized operation. For updates, compare the expected version against the persisted version in the same transaction and increment only after successful validation. Never grant access based on a client-supplied login or a cached browser membership.

If the selected Helix storage model cannot enforce this rule on all write paths, disable shared editing or restrict direct write access using a reviewed server-side mechanism. A UI-disabled button is not a security control. Do not add a service account with wider rights just to bypass user permissions.

Board field contract (see `shared/board-storage.ts`): key 536870913, name 536870914, template 536870915, area/scope 536870916, JSON 536870917, version 536870918, Enabled 536870919; identity 379 in IS. Confirm the actual storage mapping before deployment.

## Required negative tests

Use two ordinary accounts A and B with disjoint direct group membership, and one explicitly authorized administrator if the deployment defines such an exception. Use an isolated sandbox board owned by A's group. Perform tests through the native API as well as Kanban; verify persisted values using a trusted read after each attempt.

| Operation | A | B |
| --- | --- | --- |
| Read shared board | Allow if server read permission | Allow if server read permission |
| Modify configuration or manual order | Allow with current version | Deny, persisted row unchanged |
| Archive (Enabled change) | Allow with current version | Deny |
| Change editorGroupKeys to B's group in submitted JSON | According to sharing policy | Deny; old groups authoritative |
| Direct change to JSON, version, name, scope or Enabled | Policy checks | Deny |
| Remove all editor groups | Deny | Deny |
| Stale version, simultaneous edits | Reject conflict | Reject unauthorized/conflicting write |
| Membership revoked after opening board | Deny next write | Deny |
| Membership query fails | Deny | Deny |
| Direct delete | Deny unless separately authorized | Deny |

Also test row and field restrictions for assignment directory, saved searches and case records, and prove that the two accounts never share cached catalogue results. Do not expose real personal data or full qualifications in collected test logs.

**Status in 0.9.36:** client checks strengthened and a direct AR REST test tool supplied; actual native server enforcement and atomic concurrency verification remain open. This is a mandatory production acceptance gate. The source-only offline tests cannot establish it.

## Native implementation choices

Use the native server policy of the *actual* board storage. The library is deliberately not hard-coded to the demo CaseBoard definition.

1. If all board administration can be restricted to a fixed administrative group, set the record and fields' native permissions accordingly: only the authorized administrators receive Change access, readers receive View where appropriate. Ensure ordinary users cannot submit new records or delete existing ones, and review all workflow/alternate write paths. Use the existing `allowCreate`, `allowEdit`, `allowArchive` area controls to mirror the policy in the UI when appropriate. These UI controls are not enforcement. This is a safe deployment option only after negative tests pass; it does not provide per-board dynamic editing groups.
2. For dynamic per-board editing groups, use a native security label (or equivalent AR RLS / filter design) whose trusted value is derived on the server from the persisted groups. In Records designer, grant read permissions independently of label-based Change permissions; use a native rule/process to populate the label. Remove broad field Change grants that would bypass the label. Protect the label, trusted group mapping and version from direct client manipulation. Do not equate application assignment group IDs with native permission groups. If the deployment's group IDs are not native IDs, create a trusted server-maintained mapping or implement a server rule validating membership in the assignment directory instead. A label alone is insufficient to validate create, group-list changes or stale versions; implement the transaction checks above. Test that the rule covers all native write paths, including native Innovation Studio API, AR REST, integrations and imports where enabled.
3. For AR forms, a server Filter can reject the transaction based on the authenticated user and pre-update persisted values, with the equivalent permissions and version checks. Do not implement the check in an Active Link or using a client-provided user/group ID.

BMC references (native record permission concepts and security-label setup; confirm exact behavior in the installed SDK/server):

- https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is261/Tailoring-applications-and-automating-processes/Creating-the-definitions-for-a-tailorable-application/Defining-record-definitions-to-store-and-manage-data/Record-definition-concepts/
- https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is261/Tailoring-applications-and-automating-processes/Creating-the-definitions-for-a-tailorable-application/Defining-record-definitions-to-store-and-manage-data/Creating-hierarchical-groups-through-security-label/Creating-or-modifying-security-labels-in-record-definitions-to-define-hierarchy/

No import-ready workflow is supplied in this release. Native group mapping, rule export/import and atomic version behavior must be established on the target system. Do not change the generic library to use a privileged service account.

## 0.9.36: executable AR REST authorization probe

Both SDK trees contain `tools/verify-board-authorization.py` (Python 3 standard library). It tests selected actual direct write paths against a **disposable sandbox board only**. It intentionally changes that board, even on a successful run. It does not create, delete or restore boards automatically. Never use a real shared board or production accounts. The default field names match the demo record definition; inspect the actual AR form and override `--field-*` where necessary. AR REST uses Request ID (field 1), not the Innovation Studio GUID (379). If the AR form is not exposed via REST, the probe is not applicable; perform the equivalent negative tests via the native IS record API.

Before running:

- Create a dedicated test board whose name starts with `YK-RC-AUTH `, with schema-2 JSON, Enabled Y, a valid positive integer Version and A's editing group. Confirm the exact board key and underlying form/Request ID.
- Prepare two ordinary accounts A and B in distinct direct groups. Verify neither is Administrator or has unrelated privileged rights. Both must be able to read the test board; only A is intended to edit. B's own application group ID must not be in the original editor group list.
- Implement the native server policy first if evaluating enforcement. A baseline run may intentionally expose a missing policy; stop at the first unexpected write and inspect the disposable board.
- Use HTTPS outside an isolated local sandbox. HTTP credentials are unencrypted; `--allow-http-sandbox` is an explicit opt-in. The script prompts for both passwords, does not print tokens or full record data, rejects redirects and logs out on completion. Review custom denial and conflict AR error numbers with the server administrator. Never supply arbitrary codes simply to get a PASS.

Example for the demo, replacing all placeholders with the actual test values:

```bash
python3 tools/verify-board-authorization.py \
  --url http://ars.sandbox:8008 --allow-http-sandbox \
  --form 'com.yrell.kanban:CaseBoard' \
  --request-id 'REPLACE_WITH_AR_REQUEST_ID' \
  --board-key 'REPLACE_WITH_BOARD_KEY' \
  --user-a 'REPLACE_WITH_EDITOR_LOGIN' \
  --user-b 'REPLACE_WITH_READER_LOGIN' \
  --group-b 'REPLACE_WITH_READER_GROUP_ID' \
  --confirm-disposable-sandbox
```

The tool first verifies shared read access, then performs an authorized update as A (positive control). It tests B's edit, editor-group replacement, archive and isolated writes to protected fields, and A's empty group list and stale version. After each rejected write it reads persisted values again and verifies the caller can still read. HTTP 401, unknown 400 errors, invalid setup and network failures are **INCONCLUSIVE**, not a pass. Use `--denial-code` / `--conflict-code` with independently verified custom AR error numbers when the server returns workflow errors rather than HTTP 403. A successful response to a prohibited write or an unexpected persisted change is a **FAIL**. Stop and inspect the dedicated test record; no automatic recovery is attempted. Exit codes: 0 selected tests passed, 1 policy failure, 2 inconclusive/setup failure.

The probe covers selected AR REST paths, not all native IS writes, creation, deletion, membership revocation or concurrent atomicity. Complete the other tests in this guide separately. The scripts' offline tests simulate outcomes; a pass offline is not proof of actual Helix authorization.

The runtime in 0.9.36 also rejects missing/invalid versions, checks record identity and persisted metadata before writes, and verifies the incremented version after saving/archive/reorder. These are optimistic checks only, not a server transaction lock. A settings write failure leaves confirmed case rows intact and reports the error in the settings dialog.

## 0.9.37: concurrent write check

The probe now additionally tests an unauthorized direct Board Key change. Add `--check-concurrent-writes` to the documented command to send two distinct valid writes using the same authorized session and expected version. This is intentionally opt-in and mutates the disposable board. One response must be HTTP 204, the other HTTP 409 or a configured, independently verified AR conflict code, and the persisted row must exactly match the winning update. Two successes fail the check. Other errors are inconclusive. The two requests are dispatched concurrently by the client but the server may serialize them; this is a useful negative test, not proof of transaction atomicity for all schedules. Also test separate authorized sessions, membership revocation, create/delete and native IS API paths.

The runtime compares Template Key as part of its pre/post-write metadata. An unreadable template field prevents definition edits but not board viewing or permitted case updates. This is still a client check. No verified dynamic server policy is supplied.

## Native Administrator exception (RC.2)

For shared boards restricted by `editorGroupKeys`, a verified native AR Administrator (group ID 1) may edit existing boards even without membership in their application assignment groups. The runtime reads only the current authenticated user's Group List (User field 104, qualification `'101' = $USER$`, max two rows); it requires exactly one row and a complete semicolon-delimited ID 1, never a business group name or a configured login. No admin exception is granted on unreadable or ambiguous results. Recheck before writing. Explicit area capabilities, required metadata, version checks, validation of new editor groups, native permissions and owner-only built-in board storage remain in effect. User personal preferences are unaffected. Implement the corresponding trusted Administrator exception in the server write policy; a browser check is not server enforcement. Test an Administrator outside the editor group, a reader with an assignment group named Administrator, and revoked Administrator membership. Verify native AR User access and field representation on the actual server.

## RC.2 disposition

The RC is a sandbox test candidate. The server policy is still not implemented or verified in this source distribution. No production sign-off before all native negative and concurrency tests pass.
