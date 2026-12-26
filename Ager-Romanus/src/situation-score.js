// Music for what the player is in the middle of. It borrows the music bus from the regional score, which fades out and waits: one piece at
// a time, played once, with silence after it. Nothing is queued: a situation that could not be heard in time is let go.
import { SCORE } from './sound-routing.js';

const rank = name => SCORE.order.indexOf(name);
export class SituationScore {
  /** `load(key)` decodes a recording, `drop(key)` forgets it. */
  constructor({ load, drop }) { this.load = load; this.drop = drop; this.world = {}; this.scenes = new Map(); this.lastEnd = -Infinity; this.lastHeard = new Map(); this.states = new Map(); this.current = null; this.quietUntil = -Infinity; }
  /** The situations of the town as they stand (situationsOf in situations.js). */
  setWorld(found) { this.world = found ?? {}; }
  /** A scene that knows its own beginning and end. Returns what ends it. */
  enter(name) {
    if (!Object.hasOwn(SCORE.scenes, name)) throw new Error('Unknown scene ' + name);
    const token = Symbol(name); this.scenes.set(token, name);
    return () => this.scenes.delete(token);
  }
  get playing() { return this.current?.name ?? null; }
  /** Whether a scene has the player's attention, heard or not. */
  get inScene() { return !!this.current || this.scenes.size > 0; }
  active(name) { for (const n of this.scenes.values()) if (n === name) return { seconds: Infinity, waits: false }; return this.world[name] ?? null; }
  /** Another town, or the title: what was going on is over. */
  forget() { this.world = {}; this.states.clear(); }

  /** One step of the scheduler: `out` is the music bus or null while it cannot be heard, `running` whether the town's clock runs. */
  tick(now, { ctx, out, score, running }) {
    if (this.current && (!out || !this.active(this.current.name))) this.end(ctx, now, out ? SCORE.fadeOut : .05);
    let next = null;
    for (const name of SCORE.order) {
      const found = this.active(name), rule = SCORE.scenes[name];
      if (!found) { this.states.delete(name); continue; }
      if (!this.states.has(name)) this.states.set(name, { since: now, done: now - (this.lastHeard.get(name) ?? -Infinity) < rule.rest });
      const state = this.states.get(name), age = now - state.since;
      if (age > rule.fresh) state.done = true;
      if (next || state.done || !out || age < rule.dwell) continue;
      if (found.waits && (!running || found.seconds < SCORE.least || now - this.lastEnd < SCORE.apart)) continue;
      if (this.current && rank(name) >= rank(this.current.name)) continue;
      next = name;
    }
    if (next) this.begin(next, ctx, now, out, score);
    const hold = !!this.current || now < this.quietUntil;
    if (score && hold !== !!score.held) hold ? score.hold() : score.release();
  }
  begin(name, ctx, now, out, score) {
    const key = 'ar-score-' + name, handover = this.current || score?.playing ? SCORE.handover : .1;
    if (this.current) this.end(ctx, now, SCORE.handover);
    this.states.get(name).done = true; this.lastHeard.set(name, now);
    const piece = this.current = { name, key, source: null, gain: null };
    this.load(key).then(buffer => {
      if (this.current !== piece) return;
      if (!buffer) { this.drop(key); this.current = null; return; }
      const start = Math.max(ctx.currentTime, now + handover, this.lastEnd), source = piece.source = ctx.createBufferSource(), gain = piece.gain = ctx.createGain();
      source.buffer = buffer; gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(SCORE.gain, start + SCORE.fadeIn);
      source.connect(gain); gain.connect(out);
      source.onended = () => { source.disconnect(); gain.disconnect(); if (this.current === piece) this.rest(ctx.currentTime); };
      source.start(start);
    });
  }
  /** Fades the piece out; the buffer goes with it. */
  end(ctx, now, seconds) {
    const { source, gain } = this.current;
    this.rest(now + (source ? seconds : 0));
    if (!source) return;
    gain.gain.cancelScheduledValues(now); gain.gain.setValueAtTime(gain.gain.value, now); gain.gain.linearRampToValueAtTime(0, now + seconds);
    try { source.stop(now + seconds + .05); } catch { /* it has ended by itself */ }
  }
  rest(from) { this.drop(this.current.key); this.current = null; this.lastEnd = from; this.quietUntil = from + SCORE.breath; }
  /** Sound was switched off, or the player chose another piece: silence at once, with no breath to wait for. */
  stop(ctx) { if (this.current) this.end(ctx, ctx.currentTime, .05); this.quietUntil = -Infinity; }
}
