# Current configuration — 0.9.32

Use the [repository configuration guide](../../docs/BOARD-CONFIGURATION.md), [maintainer guide](../../docs/MAINTAINER.md) and [1.0 acceptance matrix](../../docs/ACCEPTANCE-1.0.md). The examples in `examples/` exercise the unified status source. Older versioned documents are historical; they are not current installation instructions.

See [Design system](DESIGN-SYSTEM.md) for visual conventions.

## Server paging (0.9.34)

Columns → Cards per load and column (1–100). The same value is used initially and for Load more. The technical maximum loaded board cards and API request page size are in View Designer. See dual-root docs/SERVER-PAGING.md.

For production shared editing, follow [server authorization and the direct sandbox REST probe](../../docs/SERVER-AUTHORIZATION.md). Invalid/missing board Version is rejected by the catalogue in 0.9.37.

In 0.9.37 the catalogue also requests Template Key. A missing/unreadable value disables board-definition editing, but does not prevent reading the board or authorized case actions.
