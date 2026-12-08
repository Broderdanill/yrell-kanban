# Yrell Kanban 1.0.0-rc.10 (native 0.9.50)

## Card tags
In Board settings → Card layout → Additional fields, select an allowed card field (enable Card in View Designer if necessary), then choose **Tags (semicolon separated)** / **Taggar (semikolonseparerade)** in Display as. `test1;test2` displays two separate neutral chips in both preview and runtime. Leading/trailing whitespace and empty segments are ignored. Exact duplicates are hidden, order and case are retained. Up to 20 unique chips per field are shown, with +N and a tooltip for the rest. The value is not edited, split for server filtering, or sent back to the source. Normal Angular text interpolation escapes tag text. The mode is stored in the optional per-board `cardFieldDisplay` as `{"field":123,"mode":"tags"}`; all other modes and defaults stay unchanged. No demo schema/data changes are required.

## Performance changes
- Paged relation hydration reuses already-loaded, authorized target rows in the same pager instead of requesting them again. The set of source IDs queried remains the newly loaded page. Other targets continue to use bounded native requests, base qualification and the native session; no cross-user cache or new relation query.
- Cache the per-field lookup keys during one resolveBoardLookups invocation to avoid repeated scans of the same rows and preferences. Existing field selection, filters and request policy stay intact.
- Native list() validates IDs and row limits incrementally and no longer allocates a second full identity array/Set after finishing.
- Board projection combines initial filter passes and precomputes the axes with display fields. Retention uses a single time reference per projection. Short title strings avoid a Unicode-array allocation.
- Split tag presentation is cached by row/field/current display string in a WeakMap, with a bounded number of rendered chips. No additional API calls.
- Prefer the previous 0.9.49 SDK-specific dependency lock when available.

## Scope and safeguards
Review covered main read path, reference hydration, native paging, relation reads, projection, stored preferences, rendering, and installer/build versioning. Deliberately retain stable ordering and offset drift checks, maximum row limits, native authorization/RLS, transition validation before writes, explicit metadata mapping, and existing relation modes. Do not remove field mappings or broaden qualifications solely for speed. Existing primary field selection can be wide because configured fields also serve settings and filtering; narrowing that selection safely requires a separate design and live measurements. No actual Helix database, browser integration, proprietary SDK build, or production workload was available. No live performance/SLA claims.

## Test and deployment
Run `bash test.sh` for each SDK. The new `tags-performance.test.cjs` covers tag parsing and preference validation, default compatibility and a concrete paged relation reuse scenario (one target read becomes zero). Native SDK build and real Helix verification remain required. See root PERFORMANCE.md for live measurement guidance. Upgrade the library after backup; demo source stays included for both SDKs.
