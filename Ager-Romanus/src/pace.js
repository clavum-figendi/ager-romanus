// How finely the town is drawn, by what the graphics chip is seen to manage. No name of a chip decides it for long: the time
// between sending a picture and its being finished does. Pure, so it can be tested without a graphics chip.

/**
 * From the finest to the sparest. `density` and `road`: how many dots a picture has on the map and on foot (scene-scale.js);
 * `sight`: how many parcels off a walker still sees people. `kept`: the town that stands still is drawn once and kept, and only what moves is drawn into
 * each picture; while the view is on the move all of it is drawn at the share `glide` of the size. `samples` and `afoot`: smoothing of edges on the map and in the street. `sun` and `movers`: sides of the shadow
 * maps of the town and of what moves in it (0: people cast none). The rest are heights of view, in parcels from top to bottom,
 * below which water reflects (`mirror`), people have bodies and not figures (`bodies`), figures have limbs (`figures`), and
 * stones, bushes and columns have their finished shapes (`shapes`); on foot they have them within `street` parcels.
 */
export const LEVELS = [
  { density: 'high', road: 'high', sight: 44, kept: false, glide: 1, samples: 4, afoot: 4, sun: 3072, movers: 0, mirror: 17, bodies: 13, figures: 22, shapes: 22, street: 11 },
  { density: 'near', road: 'plain', sight: 30, kept: true, glide: .8, samples: 4, afoot: 2, sun: 3072, movers: 2048, mirror: 17, bodies: 8, figures: 22, shapes: 18, street: 11 },
  { density: 'plain', road: 'lean', sight: 22, kept: true, glide: .66, samples: 4, afoot: 0, sun: 2048, movers: 1024, mirror: 17, bodies: 5, figures: 13, shapes: 8, street: 7 },
  { density: 'lean', road: 'poor', sight: 18, kept: true, glide: .6, samples: 2, afoot: 0, sun: 1536, movers: 0, mirror: 0, bodies: 3.5, figures: 10, shapes: 5, street: 5 },
  { density: 'spare', road: 'poor', sight: 14, kept: true, glide: .6, samples: 0, afoot: 0, sun: 1024, movers: 0, mirror: 0, bodies: 2.5, figures: 7, shapes: 4, street: 4 }
];
const LAST = LEVELS.length - 1;
/** Milliseconds: a picture later than SLOW is too much, a whole town later than HEAVY makes dragging the map a labour; one sooner than EASY leaves room for more. */
const SLOW = 42, HEAVY = 260, EASY = 14, FRAME = 31, HAND = 15, SHORTEST = 2500, LONGEST = 20000;
const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Where to begin with a chip not yet measured: cards made for it at the finest, drawing without a chip near it, everything built into a processor or a phone below. */
export const firstLevel = (gpu, quality, software) => quality === 'ultra' ? 0 : quality === 'low' ? 3 : software ? 1 : /nvidia|geforce|quadro|rtx|radeon (pro|rx)|apple m\d|\barc\b/i.test(gpu) ? 0 : 2;

export class Pace {
  /** `level` is what was found out about this chip before; `onChange` hears of every change. */
  constructor({ gpu = '', quality = 'auto', software = false, level = null, onChange = () => {} } = {}) {
    this.finest = quality === 'ultra' ? 0 : quality === 'low' ? 3 : software ? 1 : 0; this.sparest = quality === 'ultra' ? 0 : LAST;
    this.level = Math.min(this.sparest, Math.max(this.finest, Number.isInteger(level) ? level : firstLevel(gpu, quality, software)));
    this.onChange = onChange; this.reset();
  }
  get at() { return LEVELS[this.level]; }
  /** How long the kept town may lag behind the sun: long enough that drawing it anew takes no more than a thirtieth of the time. */
  get lag() { return Math.min(LONGEST, Math.max(SHORTEST, 30 * (middle(this.towns) ?? 0))); }
  reset() { this.pictures = []; this.towns = []; this.latency = 0; }
  /** How long to leave the chip alone after a picture: the page and the browser draw with it too. */
  // In the street, rAF sets the cadence and the GPU fence prevents a backlog.
  // Allow the next display refresh as soon as the previous picture is done.
  rest(active, striding = false) { return striding ? 0 : Math.max(active ? FRAME : HAND, this.latency * 1.25); }
  /** A picture was finished `ms` after it was sent; `town`: the whole town was drawn for it. */
  done(ms, town = false) {
    const kept = town ? this.towns : this.pictures, size = town ? 5 : 9; kept.push(ms); if (kept.length > size) kept.shift();
    this.latency = middle(kept);
    if (kept.length < size) return;
    const usual = middle(kept);
    if (usual > (town && this.at.kept ? HEAVY : SLOW)) { if (this.level < this.sparest) { this.finest = Math.max(this.finest, this.level + 1); this.move(this.level + 1); } }
    else if (town && usual < EASY && this.level > this.finest) this.move(this.level - 1);
  }
  move(level) { this.level = level; this.reset(); this.onChange(level); }
}
