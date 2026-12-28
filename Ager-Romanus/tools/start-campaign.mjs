// The campaigns of the title screen, without a browser. Used by the audits and by the tests.
import { campaignNames, startCampaign } from '../src/new-campaign.js';
import { openings } from '../src/openings-ui.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent } from '../src/expansion.js';
export const scenarios = campaignNames();
export { startCampaign };
/** Every opening of the title page's chronology, or those of the named campaigns. */
export const openingList = (names = scenarios, options) => openings(expandedContent(frontierContent(bundledContent())), names, options);
