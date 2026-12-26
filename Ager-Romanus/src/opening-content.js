// The ground a new campaign opens on, written once into its content. Both engines read it there as ordinary data, so
// saves and replays keep the ground they were made with.
import { approachContent } from './approach-streets.js';
import { canonicalHash } from './kernel.js';
import { deepFreeze, getContent } from './content.js';
import { campaignGoals } from './lessons.js';
import { wordGoverned } from './governed-wording.js';
import { openGround, surveyedContent } from './surveyed-towns.js';

const sealed = next => { next.hash = canonicalHash(next); return deepFreeze(next); };
/** `content` with the opening ground of the town of `w`, the world the unchanged content makes. */
export function openingContent(content, w, { surveyed = true, approach = true } = {}) {
  const plan = surveyed ? surveyedContent(content, w) : content;
  if (plan !== content && !w.constitution) return plan;
  const { hash: _hash, ...next } = structuredClone(plan !== content ? plan : approach && campaignGoals(w) ? approachContent(content, w) : content);
  if (w.constitution) wordGoverned(next);
  if (plan !== content) return sealed(next);
  // The founded colony is not in the catalogue until a survey puts it there; on the older survey it comes with the world.
  const scenario = next.scenarios[w.options.scenario] ??= structuredClone(getContent(w).scenarios[w.options.scenario]);
  openGround(scenario.initial, w.map.tiles, w.options.scenario);
  return sealed(next);
}
