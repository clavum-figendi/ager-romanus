# Legal populations v1: integration and evidence

## Parent-owned main.js hookup (not changed by population work)

Import `POPULATION_REVISION` from `./legal-population.js`. In `case 'new'`, after the existing `newCampaignRuleOptions(...)` and scenario selection, before `startGame(createWorld(...))`, add:

```js
if (rules.contractRevision === 'contracts-v1' &&
    ['colony', SICILY_ID].includes(scenario)) {
  rules.populationRevision = POPULATION_REVISION;
}
```

The `rules` object is already spread into `createWorld`. Do not call the initializer separately. Do not add this option to Continue, loadWorld, replay import, remote snapshots, or an existing world. Classic/legacy choices remain unchanged. Core supports explicit programmatic opt-in:

```js
createWorld(240, {
  content: bundledContent(), scenario: 'colony', rules: 'living',
  evidenceProfile: 'mediterranean-v1', contractRevision: 'contracts-v1',
  populationRevision: 'legal-populations-v1'
});
```

No population edit to main.js, intro, audio, rural modules, historical content manifests, or released artifact files was made.

## Audit and model

Released groups partition four economic cohorts. Their legacy descriptions include citizen laborers, Latin tenants and freed artisans, but contracts-v1 synthesized one `legalStatus` per household, defaulting all colonial groups to citizen and all Sicily groups to resident. In consequence, freed artisan actors could qualify for office and dependent populations were absent. Office capabilities themselves already come from the selected scenario, including the trade+works lease-registration fallback; that jurisdiction remains intact.

New worlds with the explicit population revision instead persist independent `legalCondition` (freeborn/freed/enslaved), `citizenship` (roman/latin/local/peregrine/none), and dependent `controller`. They do not persist the contradictory one-axis legacy legalStatus. Nine groups partition the original residents, wealth, debt and grain inventory; no additional people or goods are generated. Freed households occur among wage workers, artisans and prosperous households. Peregrine freedom overlaps with freed condition. Sicily retains local civic citizenship rather than pretending all cultivators are Romans.

Free peregrine and freed groups can contract, lease, purchase land and use credit, but cannot buy office eligibility with wealth. Colonial ballots require Roman civic membership; the Sicilian invented delegation also admits local civic membership. Freed groups are excluded from the modeled civic office as an explicitly disclosed prototype restriction, not a reconstruction of every local constitution. Election faction weights now use the eligible household population share. Enslaved groups cannot independently buy title, register leases or contract credit; they retain ritual and finite food-relief participation. Wages transfer 80% to their controlling household and retain 20% in dependent provisioning accounts, with food financed from actual available controller coins and stock. They cannot independently emigrate through the hunger mechanism. No people commodity, people valuation, sale, purchase, capture or person-trading command exists.

Split inherits both axes and controller; merges require all to agree and rebind dependent controller references when controlling households merge. Save/replay validators reject forged conditions, controllers, debt on dependent people, and ineligible officeholders. Aggregate demographic flows retain their existing deterministic ownership/detail architecture.

The Households & food access panel opens by default for new population campaigns. It displays all conditions, citizenship, economic stratum, counts, per-action lawful rights and controlling household, plus prototype counts/rates, linked ancient sources, and later-law caveats. A day-zero public population event and society memory document the register opening.

## Historical boundaries

Gaius Institutes 1.9–17 is later imperial legal taxonomy, not evidence for a Republican census. Digest 50.2.7,9 is later juristic context for municipal office and free descent, not direct Ostian Republican law. Cicero Against Verres II.3 is partisan evidence for Sicilian grain administration. Source pages for Gaius and Digest were retrieved and inspected during implementation; no ancient source is presented as attesting the authored population counts or the 20/80 earnings split.

This remains a household-level prototype: no individual sex/age franchise, manumission procedure, citizenship grant, patronal operae accounting, capture/death model specific to slavery, or reconstructed Roman property-law doctrine. Dependents' stores represent administered peculium/provisions rather than independent legal ownership. Birth/death changes still come from the existing aggregate demographic model. These limits are disclosed rather than disguised as reconstructed institutions.

## Verification

Focused headless command (no browser):

```
node --test tests/legal-population.test.js tests/society.test.js tests/society-validation.test.js tests/society-ui.test.js tests/society-jurisdiction.test.js tests/society-food.test.js tests/contracts-boundary.test.js tests/sim-persistence.test.js tests/living-society-save.test.js
```

Result: **58 passed, 0 failed**. Eleven new tests cover stock conservation; independent axes and Latin rights; contract restrictions and lawful free-person transactions; office eligibility; split/merge; finite relief; unequal earnings and no fictitious provisions without stock; persistence/replay; forged states; sourced UI; and history.

Released seed-240 initial/day-90 hashes were recorded before editing and match afterward:

| Options | Initial | Day 90 |
|---|---|---|
| absent revisions | 1680f5a74eabc35f | a3c402158bb74761 |
| contracts-v1 | 2e176211aeebdabf | 1ef2cf325d35dbda |
| contracts-v1 + living | 32b285c3fba16351 | 41557580ff8b8b72 |

Additional actual bundled-content headless runs used living + mediterranean-v1 + contracts-v1 + legal-populations-v1, seed 240, through day 720. Both save/load and exported replay were bit-identical:

| Scenario | Groups | Population | Day-720 hash |
|---|---:|---:|---|
| colony / Ostia castrum | 9 | 518 | b0636d66b4abe00a |
| sicily-agyrium | 9 | 505 | a74964311f1480b9 |

Main hookup and visual browser verification remain parent-owned. UI evidence here is the actual societyPanel HTML and headless assertions, not a claim of browser screenshot verification.
