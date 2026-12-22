// The ground a new campaign opens on, written once into its content. Both engines read it there as ordinary data, so
// saves and replays keep the ground they were made with.
import { approachContent } from './approach-streets.js';
import { canonicalHash } from './kernel.js';
import { deepFreeze } from './content.js';
import { campaignGoals } from './lessons.js';
import { openGround, surveyedContent } from './surveyed-towns.js';

/** `content` with the opening ground of the town of `w`, the world the unchanged content makes. */
export function openingContent(content, w, { surveyed = true, approach = true } = {}) {
  const plan = surveyed ? surveyedContent(content, w) : content;
  if (plan !== content) return plan;
  const { hash: _hash, ...next } = structuredClone(approach && campaignGoals(w) ? approachContent(content, w) : content);
  openGround(next.scenarios[w.options.scenario].initial, w.map.tiles);
  next.hash = canonicalHash(next);
  return deepFreeze(next);
}
