import {immersiveContent} from './immersive-campaign.js';
import {provincialContent} from './provincial-scenario.js';

// Shared by new browser campaigns and --immersive hosts, after pack resolution.
// Embedded snapshots and unflagged legacy hosts do not use this constructor.
export const bundledContent=base=>provincialContent(immersiveContent(base));
