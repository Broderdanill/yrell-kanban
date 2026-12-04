# Current board configuration (0.9.9)

See the [repository board setup guide](../../docs/BOARD-CONFIGURATION.md) for the current configuration steps, and the [0.9.9 release notes](RELEASE-0.9.9.md), plus the [0.9.8 release notes](RELEASE-0.9.8.md) for version-specific limitations. Earlier configuration documents and release notes are retained as historical references only.

## Explicit per-card relations (0.9.11)

See [relation mapping and examples](RELEASE-0.9.11.md).

## Mixed rule field types (0.9.13)

See [mixed INT/CHAR rules](RELEASE-0.9.13.md). Map From/To to technical status keys, and Rule context / Primary context to the corresponding case-type keys. No source-type selector is required for transitions or membership.

See [0.9.16 workflow configuration](RELEASE-0.9.16.md) for derived status membership.

### Single case type (0.9.18)

In View Designer → Case types and scope, enable **Require exactly one case type per board**. The policy is stored in the area mapping, not in user preferences. Existing boards are not silently narrowed.
