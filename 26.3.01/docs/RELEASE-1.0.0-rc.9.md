# Yrell Kanban 1.0.0-rc.9 (native 0.9.49)

In Related cards → Own card role (header label from primary form), choose Header role display: Automatic (previous behavior), Icon + text, Icon only or Text only. The setting is area-wide for all own-role header markers, including legacy roles. Existing configurations without the property retain RC.8 behavior. Explicit text is ellipsized when space is limited; the full label remains in the tooltip and accessible name. No changes to relation group icons, labels, queries, roles, area identity, or demo data.

Stored optional property: `cardRelations.ownRoleDisplay` (`auto`, `iconText`, `icon`, `text`). Default: `auto`. Native SDK and real Helix rendering require verification.
