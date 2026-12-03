# 0.9.12 — mixed INT/CHAR rule keys

Transition From/To and context values are normalized according to the mapped primary field metadata, as are related membership and lookup values. Numeric targets accept numeric text with surrounding whitespace; INT targets still require safe whole numbers. Character targets keep exact text, including case, whitespace and leading zeros, and convert native numbers to text. Thus `100` matches `"100"`, but a CHAR key `"001"` does not match `1`. A numeric primary field cannot distinguish `"001"` from `1`. Arbitrary status names are not converted to IDs.

Linear and indexed membership matching share one scalar comparison key. Invalid transition data reports the source, native record ID, From/To/Context field ID, value/type and expected primary field type. Invalid rules remain blocking.

No mapping schema or demo record changes relative to 0.9.11. Upgrade the library only on an existing 0.9.11 installation. For a clean reference app install, use the full source and first-deploy workflow in README-SDK.md.
