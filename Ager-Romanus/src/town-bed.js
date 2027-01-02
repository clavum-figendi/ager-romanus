// The town and the listener's immediate surroundings each crossfade between loops.
import { TOWN } from './sound-routing.js';

export class TownBed {
  constructor({ load, drop, random, crossfade = TOWN.crossfade }) { this.load = load; this.drop = drop; this.random = random; this.crossfade = crossfade; this.beds = new Map(); this.key = null; this.retryAt = 0; this.bus = null; this.aim = null; }
  /** Whether the town's own bed is heard, or on its way: a recording that cannot be had leaves the street to the older ones. */
  get sounding() { return this.beds.has(this.key); }
  /** A local sound can turn with the listener. The town itself is always centred. */
  play(ctx, out, key, level, pan) {
    const now = ctx.currentTime;
    if (!this.bus) {
      this.bus = ctx.createGain(); this.bus.gain.value = 0;
      if (pan !== undefined) { this.panner = ctx.createStereoPanner(); this.panner.connect(out); }
      this.bus.connect(this.panner ?? out);
    }
    if (this.panner && pan !== this.pan) { this.pan = pan; this.panner.pan.setTargetAtTime(pan, now, .13); }
    if (this.aim !== level) { this.aim = level; this.bus.gain.setTargetAtTime(level * TOWN.gain, now, TOWN.ease / 2); }
    if (key === this.key && (!key || this.sounding || now < this.retryAt)) return;
    this.retryAt = 0;
    if (this.key) this.fade(this.key, now);
    this.key = key; if (!key) return;
    // Back again before it had gone: the same bed swells where it is.
    const old = this.beds.get(key);
    if (old?.source) { clearTimeout(old.ending); old.ending = null; this.ramp(old, now, 1); return; }
    const bed = { source: null, gain: null, ending: null }; this.beds.set(key, bed);
    this.load(key).then(buffer => {
      if (this.beds.get(key) !== bed) return;
      if (!buffer || this.key !== key) {
        this.beds.delete(key);
        this.retryAt = ctx.currentTime + 30;
        return;
      }
      const source = bed.source = ctx.createBufferSource(), gain = bed.gain = ctx.createGain(), at = ctx.currentTime;
      // The overlap is in the recording: the whole of it is looped, from another place at every visit.
      source.buffer = buffer; source.loop = true; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + this.crossfade);
      source.connect(gain); gain.connect(this.bus); source.start(0, this.random() * buffer.duration);
    });
  }
  ramp({ gain }, now, to) { gain.gain.cancelScheduledValues(now); gain.gain.setValueAtTime(gain.gain.value, now); gain.gain.linearRampToValueAtTime(to, now + this.crossfade); }
  fade(key, now) {
    const bed = this.beds.get(key); if (!bed) return;
    if (!bed.source) { this.beds.delete(key); this.drop(key); return; }
    this.ramp(bed, now, 0); bed.ending = setTimeout(() => this.remove(key), this.crossfade * 1000 + 100);
  }
  remove(key) {
    const bed = this.beds.get(key); this.beds.delete(key); this.drop(key); if (!bed) return;
    clearTimeout(bed.ending); if (!bed.source) return;
    try { bed.source.stop(); } catch { /* it never began */ }
    bed.source.disconnect(); bed.gain.disconnect();
  }
  /** Sound off, or the ambience at nothing. */
  stop() { for (const key of [...this.beds.keys()]) this.remove(key); this.key = null; }
}
