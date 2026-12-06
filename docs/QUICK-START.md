# Quick start — sandbox

1. Follow [installation](../README-SDK.md); build both packages for the chosen SDK, deploy the library first and app second only on 26.3.01.
2. In Helix Workspace, open Yrell Kanban → Case Kanban. Use the existing IT or Alla ärendetyper board. The demo has 13 boards and fictional cases.
3. Open Prestandatest – stegvis visning (CASE.SHARED-PAGING). Start with five cards per column. A `+` means more server rows are known; use Ladda fler to request the next bounded page. A `?` denotes an unknown total. Verify Network requests rather than expecting exact database totals.
4. Open Brädinställningar → Kolumner. Choose mapped sort field, direction and page size. Drag a card within one column; the Släpp här marker identifies the slot. Wait for Sparar kortordning… to finish before the next write.
5. Reopen or refresh the board and verify the saved order. Test one allowed status transition and one rejected transition. Switch between Flikar and Sektioner using Visning.
6. For a new source, follow [administrator guide](ADMIN-GUIDE.md) and the [mapping guide](BOARD-CONFIGURATION.md). Test with a normal user before allowing use beyond the sandbox.

The sample data is not a production security policy. Do not use the test app to store sensitive production data before authorization gates pass.
