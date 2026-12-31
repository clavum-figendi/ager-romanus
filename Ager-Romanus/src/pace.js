// How finely the town is drawn, by what the graphics chip is seen to manage. No name of a chip decides it for long: the time
// between sending a picture and its being finished does. Pure, so it can be tested without a graphics chip.

/**
 * From the finest to the sparest. `density` and `road`: how many dots a picture has on the map and on foot (scene-scale.js);
 * `sight`: how many parcels off a walker still sees people. `kept`: the town that stands still is drawn once and kept, and only
 * what moves is drawn into each picture; `glide` is the share of the size at which a turning view is drawn, which cannot be
 * kept. `samples` and `afoot`: smoothing of edges on the map and in the street. `sun` and `movers`: sides of the shadow maps of
 * the town and of what moves in it (0: people cast none). `frame`: milliseconds from one picture to the next. The rest are
 * heights of view, in parcels from top to bottom, below which water reflects (`mirror`), people have bodies and not figures
 * (`bodies`), figures have faces and limbs (`figures`), and stones, bushes and columns have their finished shapes (`shapes`); on
 * foot they have them within `street` parcels.
 */
export const LEVELS = [
  { density: 'high', road: 'high', sight: 44, kept: false, glide: 1, samples: 4, afoot: 4, sun: 3072, movers: 0, frame: 31, mirror: 17, bodies: 13, figures: 22, shapes: 22, street: 11 },
  { density: 'near', road: 'plain', sight: 30, kept: true, glide: .8, samples: 4, afoot: 2, sun: 3072, movers: 2048, frame: 31, mirror: 17, bodies: 5, figures: 12, shapes: 18, street: 11 },
  { density: 'plain', road: 'lean', sight: 22, kept: true, glide: .66, samples: 4, afoot: 0, sun: 2048, movers: 1024, frame: 31, mirror: 17, bodies: 2.6, figures: 6, shapes: 8, street: 7 },
  { density: 'lean', road: 'poor', sight: 18, kept: true, glide: .6, samples: 2, afoot: 0, sun: 1536, movers: 0, frame: 39, mirror: 0, bodies: 2, figures: 4.5, shapes: 5, street: 5 },
  { density: 'spare', road: 'poor', sight: 14, kept: true, glide: .6, samples: 0, afoot: 0, sun: 1024, movers: 0, frame: 47, mirror: 0, bodies: 1.5, figures: 3.2, shapes: 4, street: 4 }
];
const LAST = LEVELS.length - 1;
/**
 * Milliseconds: a picture later than SLOW is too much, and so is a whole town that takes longer than HEAVY in all its slices;
 * one done sooner than EASY leaves room for more. A slice of the town should take about SLICE.
 */
const SLOW = 42, HEAVY = 1200, EASY = 14, HAND = 15, SLICE = 9, SHORTEST = 2500, LONGEST = 30000, MOST = 32, PATIENCE = 160, AT_ONCE = 4;
const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Where to begin with a chip not yet measured: cards made for it at the finest, everything built into a processor or a phone in the middle, and one step below drawing without a chip or through a phone's browser that is slow with it (`lean`). */
export const firstLevel = (gpu, quality, lean) => quality === 'ultra' ? 0 : quality === 'low' || lean ? 3 : /nvidia|geforce|quadro|rtx|radeon (pro|rx)|apple m\d|\barc\b/i.test(gpu) ? 0 : 2;
/** The name under which a chip's level is remembered. Some browsers (Brave) make one up anew for every visit: those share a name. */
export const chipName = gpu => /intel|nvidia|geforce|amd|radeon|apple|mali|adreno|powervr|mesa|angle|direct3d|llvmpipe|swiftshader|software/i.test(gpu) ? gpu : 'a chip that does not give its name';

export class Pace {
  /** `level` is what was found out about this chip before; `onChange` hears of every change. */
  constructor({ gpu = '', quality = 'auto', software = false, serial = false, level = null, onChange = () => {} } = {}) {
    this.finest = quality === 'ultra' ? 0 : quality === 'low' ? 3 : software ? 1 : 0; this.sparest = quality === 'ultra' ? 0 : LAST;
    this.level = Math.min(this.sparest, Math.max(this.finest, Number.isInteger(level) ? level : firstLevel(gpu, quality, software || serial)));
    this.onChange = onChange; this.reset();
  }
  get at() { return LEVELS[this.level]; }
  /** What the still town costs in all, by the last times it was drawn. */
  get town() { return this.towns.length ? middle(this.towns) : 0; }
  /** How long the kept town may lag behind the sun: long enough that drawing it anew takes no more than a thirtieth of the time. */
  get lag() { return Math.min(LONGEST, Math.max(SHORTEST, 30 * this.town)); }
  reset() { this.pictures = []; this.towns = []; this.latency = 0; this.slices = this.at.kept ? 8 : 1; this.sum = this.over = this.under = 0; this.fresh = true; }
  /**
   * How long to leave the chip alone after a picture: the page and the browser draw with it too. One late picture
   * is no reason to stop; and while a `hand` moves the view or the walker walks, the picture is what it waits for: a quick
   * chip then draws every one the screen can show, for its fence alone keeps two from being sent together.
   */
  rest(moving, hand = false) { return hand ? this.latency < HAND ? 0 : Math.min(PATIENCE, this.latency * .2) : Math.max(moving ? this.at.frame : HAND, Math.min(PATIENCE, this.latency * 1.25)); }
  /** A picture was finished `ms` after it was sent. Where the town is not kept, each is a whole town. */
  done(ms) {
    if (!this.at.kept) { this.judge(this.towns, 5, ms, SLOW, ms); return; }
    this.judge(this.pictures, 9, ms, SLOW, null);
  }
  /** `count` slices of the still town were finished in `ms`, `alone` or in a picture; `last`: with them the town was complete. */
  sliced(ms, last, { count = 1, alone = false } = {}) {
    const all = Math.max(0, ms - (alone || !this.pictures.length ? 0 : middle(this.pictures))), own = all / count; this.sum += all;
    if (own > SLICE * 1.6) this.over++; else if (own < SLICE * .5) this.under++;
    if (!last) return;
    // The number of slices follows the last town as a whole. The first of a level says little: its shaders were being made.
    const slow = this.over * 3 > this.slices, quick = this.under * 3 > this.slices * 2, whole = this.sum; this.sum = this.over = this.under = 0;
    this.slices = slow ? Math.min(MOST, Math.ceil(this.slices * 1.5)) : quick ? Math.max(1, Math.floor(this.slices * .7)) : this.slices;
    if (this.fresh) this.fresh = false; else this.judge(this.towns, 3, whole, HEAVY, whole);
  }
  judge(list, size, ms, most, town) {
    list.push(ms); if (list.length > size) list.shift();
    if (list === this.pictures || !this.at.kept) this.latency = middle(list);
    // Four in a row that are all far too late need no more proof: a player sits through every one of them.
    if (list.length < (list.length >= AT_ONCE && Math.min(...list) > most * 2 ? AT_ONCE : size)) return;
    const usual = middle(list);
    if (usual > most) { if (this.level < this.sparest) { this.finest = Math.max(this.finest, this.level + 1); this.move(Math.min(this.sparest, this.level + (usual > most * 2 ? 2 : 1))); } }
    else if (town !== null && usual < EASY && this.level > this.finest) this.move(this.level - 1);
  }
  move(level) { this.level = level; this.reset(); this.onChange(level); }
}
