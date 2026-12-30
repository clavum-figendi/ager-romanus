// The noise of a crowd, of hooves and of wheels. Voices come from the recorded assembly, laid over itself; the roar under it and the
// gallop are shaped noise. Everything ends with the scene.
export class StageSound {
  /** `place`: the kind of place the scene is, for the music (music-plan.js). */
  constructor(sound, place = null) { this.sound = sound; this.nodes = null; this.beat = 0; this.starting = false; this.leave = null; if (place) this.at(place); }
  at(place) { this.leave?.(); this.leave = this.sound?.visit?.(place) ?? null; }
  async open() {
    const bus = this.sound.stage?.();
    if (!bus || this.nodes || this.starting) return;
    this.starting = true;
    const voices = await this.sound.clip('assembly-recorded');
    this.starting = false;
    if (this.closed || !this.sound.stage()) return;
    const { ctx, out } = bus, all = ctx.createGain(), sources = [];
    all.gain.value = 0; all.gain.setTargetAtTime(1, ctx.currentTime, .4); all.connect(out);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = (last + .06 * (Math.random() * 2 - 1)) / 1.06; data[i] = last * 6; }
    const layer = (buffer, rate, type, frequency, q, pan) => {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner();
      source.buffer = buffer; source.loop = true; source.playbackRate.value = rate; filter.type = type; filter.frequency.value = frequency; filter.Q.value = q; gain.gain.value = 0; side.pan.value = pan;
      source.connect(filter).connect(gain).connect(side).connect(all); source.start(0, Math.random() * buffer.duration); sources.push(source);
      return gain.gain;
    };
    this.nodes = {
      ctx, all, sources, noise,
      voices: voices ? [layer(voices, .94, 'lowpass', 3200, .4, -.5), layer(voices, 1.07, 'lowpass', 3000, .4, .5)] : [],
      // Two bands where open vowels lie make a noise sound like many throats.
      roar: [layer(noise, 1, 'bandpass', 620, 1.4, -.25), layer(noise, 1.13, 'bandpass', 1150, 2, .25)], wheels: layer(noise, .5, 'lowpass', 210, .8, 0)
    };
  }
  /** How loud the crowd is, 0 to 1, and how much of that is shouting. */
  crowd(level, shout = 0) {
    const n = this.nodes;
    if (!n) return;
    const now = n.ctx.currentTime;
    n.voices.forEach(g => g.setTargetAtTime(.1 + level * .5, now, .18));
    n.roar.forEach((g, i) => g.setTargetAtTime(shout * shout * [.3, .2][i], now, .16));
  }
  /** The team's hooves: four beats and a rest to each stride, faster with the pace. */
  gallop(pace, dt, slide = 0) {
    const n = this.nodes;
    if (!n) return;
    n.wheels.setTargetAtTime(Math.min(.5, pace * .032 + Math.abs(slide) * .09), n.ctx.currentTime, .08);
    if (pace < 1.5) return;
    const before = this.beat; this.beat += dt * (.7 + pace * .135);
    for (const at of [0, .13, .42, .56]) if (Math.floor(this.beat - at) > Math.floor(before - at)) this.thud(.16 + Math.min(.2, pace * .014), 105 + 40 * at);
  }
  thud(level, pitch, length = .085) {
    const { ctx, all, noise } = this.nodes, now = ctx.currentTime, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise; source.playbackRate.value = 1.2 + Math.random() * .5; filter.type = 'lowpass'; filter.frequency.value = pitch * (2.6 + Math.random()); filter.Q.value = 2.2;
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(level * 2.4, now + .006); gain.gain.exponentialRampToValueAtTime(.001, now + length);
    source.connect(filter).connect(gain).connect(all); source.start(now, Math.random() * 3, length + .02);
    source.onended = () => gain.disconnect();
  }
  /** Something small and hard set down: a stone on a board, a die on a table. A short burst through two narrow bands, as the thing and the wood ring. */
  knock(level, pitch, length = .05) {
    if (!this.nodes) return;
    const { ctx, all, noise } = this.nodes, now = ctx.currentTime, source = ctx.createBufferSource(); source.buffer = noise; source.playbackRate.value = 3.2;
    for (const [rate, q, share, last] of [[1, 9, 1, 1], [.13, 3, .8, 1.6]]) {
      const band = ctx.createBiquadFilter(), gain = ctx.createGain(); band.type = 'bandpass'; band.frequency.value = pitch * rate * (.94 + Math.random() * .12); band.Q.value = q;
      gain.gain.setValueAtTime(level * share * 5, now); gain.gain.exponentialRampToValueAtTime(.001, now + length * last); source.connect(band).connect(gain).connect(all);
    }
    source.start(now, Math.random() * 3, length * 2); source.onended = () => source.disconnect();
  }
  crash() { if (this.nodes) for (let i = 0; i < 9; i++) setTimeout(() => this.nodes && this.thud(.5 - i * .045, 300 + Math.random() * 900, .14), i * 45 + Math.random() * 30); }
  close() {
    this.closed = true; this.leave?.(); this.leave = null;
    const n = this.nodes; this.nodes = null;
    if (!n) return;
    n.all.gain.setTargetAtTime(0, n.ctx.currentTime, .15);
    setTimeout(() => { for (const s of n.sources) try { s.stop(); } catch { /* already ended */ } n.all.disconnect(); }, 700);
  }
}
