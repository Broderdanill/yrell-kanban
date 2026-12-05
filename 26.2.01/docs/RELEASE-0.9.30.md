# Yrell Kanban 0.9.30

## Visning
- Trepunktsmenyn → Visning → Visa ärendetyper som: Sektioner eller Flikar. Flikar erbjuds när sektionerna grupperas efter ärendetyp och flera typer finns. Flikar delar befintlig huvudrad; vid mindre utrymme används Fler eller en väljare. Endast aktiv sektion renderas. Ingen extra datainhämtning vid flikbyte.
- Visningsläget är personligt. Aktiv typ sparas lokalt i webbläsaren per identifierad användare och bräda när lokal lagring är tillgänglig.
- Sektionerna använder sammanhängande neutrala bakgrunder utan avdelare. Native scrollning behålls.

## Relationstyper
- Related cards: valfri mappning av kortets eget typfält och värden för moderärende, uppdrag eller båda. Relationstypens riktningar kan även mappas explicit till kortets egen roll eller None; Auto känner igen konventionella relationsnamn. Generella relationer skapar ingen typmarkering.
- Symbol och diskret kant för moderärenden/uppdrag; text vid tillräcklig kortbredd. Vanliga ärenden har ingen markering. Befintliga relationslänkar och progress behålls. Ingen markering utan relationskonfiguration.
- Demoapplikationen använder sitt befintliga CaseRole-fält. Ingen schemaändring.

## Verifiering
95 runtime-tester per SDK-träd mot mockade SDK-gränssnitt. Native SDK-build och faktisk Helix-rendering återstår.
