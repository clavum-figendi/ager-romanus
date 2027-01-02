// Shared between synchronous first sight and background preparation.
import { tailoredBody } from './tailor.js';
import { sculpt } from './sculpt.js';
import { faceShape, streetHair, wholeHead } from './heads.js';
import { person, horseShape, oxShape, sheepShape, goatShape, dogShape, pigShape, henShape, gooseShape } from './creatures.js';

/** Hats and veils carry their own sculpted silhouette. Keep separate locks clear of them. */
export const COVERED = new Set(['rusticus', 'paenula', 'punicus', 'veles', 'velesCap', 'palla', 'corbularia', 'miles', 'legionary', 'hastatus', 'bellator', 'italicus', 'iberus', 'libycus']);
/** A cap or helmet covers the hair, never the beard. */
export function hairKey(kind, head) {
  if (!COVERED.has(kind)) return `hair ${head}`;
  return head === 'beard' || head === 'greybeard' ? `hair ${head} covered` : null;
}
/** Shape, height at the withers in metres as it is modelled and as it stands. */
export const BEASTS = { mule: [horseShape, 1.42, 1.33], ass: [horseShape, 1.42, 1.06], ox: [oxShape, 1.42, 1.36], cattle: [oxShape, 1.42, 1.3], sheep: [sheepShape, 1.32, .68], goat: [goatShape, 1.4, .72], dog: [dogShape, 1.3, .58], wolf: [dogShape, 1.3, .78], pig: [pigShape, 1.3, .7], hen: [henShape, 1.8, .4], goose: [gooseShape, 2.22, .8] };

export function streetShape(key, fine) {
  if (key.startsWith('face ')) return faceShape(key.slice(5), fine);
  if (key.startsWith('whole ')) return sculpt(wholeHead(key.slice(6)), fine ? .017 : .026);
  if (key.startsWith('hair ')) {
    const [, head, covered] = key.split(' ');
    return streetHair(head, fine ? .009 : .013, covered === 'covered');
  }
  if (key.endsWith('+')) return tailoredBody(key.slice(0, -1), fine);
  if (BEASTS[key]) return BEASTS[key][0](fine ? .042 : .06, key);
  return person(key, fine ? .05 : .075, !COVERED.has(key));
}
