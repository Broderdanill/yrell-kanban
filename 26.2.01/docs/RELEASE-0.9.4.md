# 0.9.4 — native move diagnostics

Library-only upgrade for existing 0.9.3 installation. No app definitions or seed data changed. Do not remove the app or library. 26.2.01: `bash test.sh && YK_UPGRADE=1 bash build.sh --library`. 26.3.01: `bash test.sh && bash deploy.sh --library --upgrade --reactor`. No deployment for 26.2.01.

The reported stack trace points to the SDK single-record GET, but does not identify whether the initial read, save, or confirmation read failed. This release reports the stage, HTTP status, selected server messages and technical move context in the browser console. It does not change the native API signature, switch record IDs, retry writes, or bypass permissions. Inspect the failed Network request and its response if needed; redact credentials and session tokens. Real SDK build/server verification remains necessary.
