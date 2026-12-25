// The older modules by themselves: a town with every power in one hand, as no player gets it. Tests of the government of
// a town use tools/start-campaign.mjs directly.
import { startCampaign as start } from '../../tools/start-campaign.mjs';
export { scenarios } from '../../tools/start-campaign.mjs';
export const startCampaign = (scenario, options = {}) => start(scenario, { ...options, constitution: false });
