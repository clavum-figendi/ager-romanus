// Every governed opening, one after another: each town in each of its years, and the kinds of imagined town.
import { scenarios, startCampaign } from '../../tools/start-campaign.mjs';
import { TOWNS } from '../../src/towns.js';
export function* openings(seed = 240) {
  for (const scenario of scenarios) for (let era = 0; era <= (TOWNS[scenario]?.eras?.length ?? 0); era++) { const w = startCampaign(scenario, { seed, era }); if (w.constitution) yield w; }
}
