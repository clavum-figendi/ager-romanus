// How the eye moves over the country: panning by the ground under the hand, zooming towards the pointer, a tilt that
// flattens as one comes down to the roofs, glides that run out by themselves, and flights from one place to another.
// Pure numbers, so that it can be tested without a graphics chip. `span` is the height of the view in parcels.
import { clamp } from './scene-model.js';

export const FOV = 40;
/** The nearest and the farthest view, in parcels from top to bottom, and the flattest and steepest tilt. */
export const NEAREST = .85, FARTHEST = 330, FLATTEST = .1, STEEPEST = 1.38;
const SLOPE = Math.tan(FOV * Math.PI / 360);
/** How far the eye stands from what it looks at. */
export const distanceFor = span => span / (2 * SLOPE);
/** The tilt a view of this span has when nobody has turned it: low over the roofs, higher over the country. */
export const naturalPitch = span => { const t = clamp(Math.log(span / 3) / Math.log(120 / 3), 0, 1.25); return .4 + .33 * t * t * (3 - 2 * Math.min(1, t)) + .1 * Math.max(0, t - 1); };
const ease = t => t < .5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Rig {
  constructor() { this.sx = 0; this.sy = 0; this.x = 48; this.z = 48; this.span = 22; this.yaw = Math.PI / 4; this.pitch = naturalPitch(22); this.wish = null; this.drift = null; this.flight = null; this.bounds = { x0: 0, z0: 0, x1: 96, z1: 96 }; }
  /** `sx`, `sy`: how far what is looked at stands off the middle of the picture, to the left and up, as shares of it: room for a card. */
  get state() { return { x: this.x, z: this.z, span: this.span, yaw: this.yaw, pitch: this.pitch, sx: this.sx, sy: this.sy }; }
  /** Puts the eye somewhere at once, and stops whatever was carrying it. */
  set(to) { for (const k of ['x', 'z', 'span', 'yaw', 'pitch']) if (Number.isFinite(to[k])) this[k] = to[k]; this.sx = to.sx ?? 0; this.sy = to.sy ?? 0; this.halt(); this.hold(); }
  halt() { this.wish = null; this.drift = null; if (this.flight) { const { done } = this.flight; this.flight = null; done(false); } }
  hold() { const b = this.bounds; this.x = clamp(this.x, b.x0, b.x1); this.z = clamp(this.z, b.z0, b.z1); this.span = clamp(this.span, NEAREST, FARTHEST); this.pitch = clamp(this.pitch, FLATTEST, STEEPEST); }
  /** Moves the ground by a drag of (dx, dy) shares of the view's height. */
  pan(dx, dy) {
    const s = this.span, c = Math.cos(this.yaw), n = Math.sin(this.yaw), deep = 1 / Math.max(.28, Math.sin(this.pitch));
    this.x -= (dx * c + dy * n * deep) * s; this.z += (dx * n - dy * c * deep) * s; this.hold();
  }
  /** Lets the ground run on after the hand has let go, at (vx, vy) shares of the view's height a second. */
  fling(vx, vy) { const v = Math.hypot(vx, vy); this.drift = v > .12 ? { vx: clamp(vx, -4, 4), vy: clamp(vy, -4, 4) } : null; }
  turnBy(yaw, pitch) { this.yaw += yaw; this.pitch = clamp(this.pitch + pitch, FLATTEST, STEEPEST); }
  /** Zooms by `factor` (above 1 comes nearer) about the point (x, z) of the ground, now or as a glide. */
  zoom(factor, at = null, glide = false) {
    const from = this.wish?.span ?? this.span, to = clamp(from / factor, NEAREST, FARTHEST);
    if (glide) { this.wish = { span: to, at }; return; } this.near(to, at);
  }
  near(span, at) {
    const k = span / this.span, tilt = naturalPitch(span) - naturalPitch(this.span); this.span = span; this.pitch = clamp(this.pitch + tilt, FLATTEST, STEEPEST);
    if (at) { this.x = at.x + (this.x - at.x) * k; this.z = at.z + (this.z - at.z) * k; } this.hold();
  }
  /** Carries the eye to another view in `seconds`; resolves true on arrival, false if something else took it over. A long way is flown high. */
  fly(to, seconds = 1.6) {
    this.halt(); const from = this.state, goal = { ...from, sx: 0, sy: 0, ...Object.fromEntries(Object.entries(to).filter(([, v]) => Number.isFinite(v))) }; if (to.pitch === undefined && to.span !== undefined) goal.pitch = naturalPitch(goal.span);
    const way = Math.hypot(goal.x - from.x, goal.z - from.z), top = Math.max(from.span, goal.span), rise = to.level ? 0 : Math.max(0, Math.log(Math.min(FARTHEST, way * 1.1) / top));
    return new Promise(done => { this.flight = { from, goal, seconds, t: 0, rise, done }; });
  }
  /** Moves on by `dt` seconds; true while there is motion to draw. */
  update(dt) {
    if (this.flight) {
      const f = this.flight; f.t = Math.min(1, f.t + dt / f.seconds); const k = ease(f.t), a = f.from, b = f.goal, mix = (p, q) => p + (q - p) * k;
      this.x = mix(a.x, b.x); this.z = mix(a.z, b.z); this.span = Math.exp(mix(Math.log(a.span), Math.log(b.span)) + f.rise * Math.sin(Math.PI * k)); this.yaw = a.yaw + turn(a.yaw, b.yaw) * k; this.pitch = mix(a.pitch, b.pitch); this.sx = mix(a.sx, b.sx); this.sy = mix(a.sy, b.sy); this.hold();
      if (f.t >= 1) { this.flight = null; f.done(true); } return true;
    }
    let moving = false;
    if (this.wish) {
      const k = 1 - Math.exp(-dt * 13), next = Math.exp(Math.log(this.span) + (Math.log(this.wish.span) - Math.log(this.span)) * k), there = Math.abs(next / this.wish.span - 1) < .002;
      this.near(there ? this.wish.span : next, this.wish.at); if (there) this.wish = null; moving = true;
    }
    if (this.drift) { const d = this.drift, k = Math.exp(-dt * 4.2); this.pan(d.vx * dt, d.vy * dt); d.vx *= k; d.vy *= k; if (Math.hypot(d.vx, d.vy) < .02) this.drift = null; moving = true; }
    return moving;
  }
}
