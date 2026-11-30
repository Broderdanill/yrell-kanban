# 0.7.3 — Metadata Mapping Designer

Baseline 0.7.2, SDK 26.3.01. All app files unchanged. No new records, properties or storage schemas. Existing legacy property registration remains intact, but redundant Inspector controls are no longer shown. The design surface now contains display mode, language, branding and graphical mapping. Exact HEX values may be entered alongside the color picker.

## Native records

1. Select Record definition, Board storage record and optional Personal preferences record using existing Helix native pickers.
2. Open **Configure data mapping**. Select ID, title, optional grouping and swimlane using metadata; selection options are listed automatically. Search the allowed-field matrix or show mapped fields only. Grant write roles explicitly.
3. Choose explicit default label, color, assignee and avatar from role-enabled fields. None is a valid saved choice. Existing board-specific preferences retain priority. Extra move field remains optional and typed from metadata.
4. Apply mapping, then Save in Innovation Studio. Existing source and area identity remain locked; create a new area for a new source. Existing selection mappings are retained unless explicitly refreshed. Base qualification and URL templates are still developer-authored strings.

## Traditional AR forms

For a new area, set unique Area key and board/preference storage records. Leave native source picker empty. Open mapping, enter exact form name, click Configure AR form then Load form fields. For existing AR Area JSON the form name is already known. Uses same-origin GET `/api/arsys/v1.0/fields/{formName}?field_type=DATA`; if session is not accepted, supply an authorized temporary AR-JWT via the password input (use HTTPS outside a local sandbox). It is cleared on request and never included in view properties. No automatic privileged authentication or credentials storage. Form name is entered manually; there is no server-wide form list. Existing runtime AR authentication is unchanged and may require a separate user token.

Select Card ID/title, column/swimlane, field roles, default appearance and additional move marker. New AR area defaults read-only; enable writes explicitly via read-only and field role controls. Field 1 is used for actual REST record identity, separate from the display key. AR ENUM values use API strings; native enums use integer IDs. Metadata-supported scalar types only; writable roles are indicative, actual permissions enforced by AR. AR field names containing commas or parentheses are excluded because the current adapter uses `fields=values(...)`. Dynamic character menus are not discovered. Existing configurations with unsupported or missing fields require review instead of silent deletion. The AR editor does not validate preference/board storage metadata; configure the native records according to existing contracts. The new source and area are saved only after Apply AR mapping and Save view. REST external mapping still uses Area JSON.

BMC references: https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/BMC-Helix-Innovation-Suite/is261/Developing-an-API-program/Integrating-AR-System-forms-with-a-third-party-application-by-using-the-REST-API/Learning-about-the-REST-API/Example-of-using-the-REST-API-to-retrieve-field-metadata/ and https://docs.helixops.ai/bin/Service-Management/Innovation-Suite/AR-System/ars213/Developing-an-API-program/Integrating-AR-System-forms-with-a-third-party-application-by-using-the-REST-API/Syntax-and-schemes-for-the-REST-API/How-AR-System-data-types-are-represented-in-JSON/.

## Sandbox acceptance (not performed here)

- Build with actual SDK 26.3.01, check Angular template compilation and design component load; verify native Settings gear.
- Open existing YK Service Boards, check mapped values and explicit default card fields, Apply and Save, reopen. Check theme colors with picker and HEX, reset and test both host themes.
- Create a separate AR area against a test form with character and selection fields. Load metadata using current session and, if needed, a temporary JWT. Confirm names and exact values; test failed HTTP and source changes during load. Save, reopen, confirm no token in JSON. Verify record identity differs from display key if configured.
- Create boards, verify grouping and swimlane changes, extra marker field update/reset and read-only enforcement with ordinary users. Confirm legacy boards/favorites persist. Verify board and preference permissions independently.
- Confirm REST areas still load and can edit the existing optional marker. Qualification, URL templates, external REST mapping and dynamic AR menus remain manual. No native SDK/server/browser verification is claimed by offline tests.
