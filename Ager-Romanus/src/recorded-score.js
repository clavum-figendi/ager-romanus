// The score, streamed and never decoded whole. Every kind of place has music of its own (music-plan.js): on going from one to another
// the piece changes, and a place come back to takes its piece up where it was left. What was heard longest ago is played first, across
// sessions too, so that no two openings sound alike.
import { SOUNDS } from './city-sounds.js';
import { levelOf, playlist } from './music-plan.js';

/** Seconds: how a piece rises and falls, when a piece that has faded may stop, how long one must have been somewhere before its music begins, and how long a place remembers its piece. */
const TIME = Object.freeze({ rise: .55, fall: .32, out: 1.6, settle: .6, doorstep: 2.4, keep: 900, least: 6 });
/** Eight samples of silence. Played once in the first gesture, it allows the second player to start by itself later (iOS). */
const SILENCE = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YRAAAAAAAAAAAAAAAAAAAAAAAAAA';
/** Between the street and what stands on it one wanders to and fro: there the music waits longer before it changes. */
const OPEN_AIR = new Set(['street', 'forum', 'temple']);

export class RecordedScore {
  /** `heard`: the pieces heard so far, the last one last. `onHeard` is told the list whenever a piece begins. */
  constructor(ctx, bus, { Audio = globalThis.Audio, random = Math.random, onStatus, heard = [], onHeard } = {}) {
    Object.assign(this, { ctx, bus, Audio, random, onStatus, onHeard, heard: heard.filter(key => SOUNDS[key]), decks: [], deck: null, absent: new Set(), scene: 'title', town: null, left: new Map(), key: null, asked: false, active: false, held: false, playing: false, disposed: false, generation: 0, wait: null, status: 'idle' });
  }
  /** The player in use, for the tests and the mixer. */
  get media() { return this.deck?.media ?? null; }
  get loadedKey() { return this.deck?.key ?? null; }
  setStatus(status) { this.status = status; this.playing = status === 'playing'; this.onStatus?.(); }

  /** Where the listener is now. Passing through somewhere for a moment changes nothing. */
  enter(scene, town = null) {
    if (this.disposed) return;
    const next = `${scene}|${town ?? ''}`;
    if (next === this.going) return;
    clearTimeout(this.wait); this.going = null;
    if (next === this.here) return;
    if (!this.active || !this.key) { this.arrive(scene, town); return; }
    this.going = next;
    this.wait = setTimeout(() => { this.going = null; this.arrive(scene, town); }, 1000 * (OPEN_AIR.has(scene) && OPEN_AIR.has(this.scene) ? TIME.doorstep : TIME.settle));
  }
  get here() { return `${this.scene}|${this.town ?? ''}`; }
  arrive(scene, town) {
    const now = this.ctx.currentTime, there = `${scene}|${town ?? ''}`;
    if (this.key && !this.asked) this.left.set(this.here, { key: this.key, at: this.deck?.key === this.key ? this.media.currentTime || 0 : 0, when: now });
    // The title page keeps its piece from town to town while that piece belongs to both.
    const stays = this.key && scene === 'title' && this.scene === 'title' && playlist('title', town).includes(this.key);
    this.scene = scene; this.town = town;
    if (this.asked || stays || !this.key) return;
    const kept = this.left.get(there), back = kept && now - kept.when < TIME.keep && kept.key !== this.key;
    this.key = back ? kept.key : this.pick(); this.from = back ? kept.at : 0;
    if (this.active && !this.held) this.play();
  }
  /** Of the pieces that belong here, one of those heard longest ago; never the one now playing. */
  pick() {
    const list = playlist(this.scene, this.town).filter(key => key !== this.key && !this.absent.has(key)), age = new Map(this.heard.map((key, i) => [key, i + 1])), first = Math.min(...list.map(key => age.get(key) ?? 0)), fresh = list.filter(key => (age.get(key) ?? 0) === first);
    return fresh[Math.floor(this.random() * fresh.length)] ?? this.key;
  }
  /** Plays a chosen piece to its end, wherever one goes (the soundtrack menu); without one, the music follows the place again. */
  choose(key) {
    if (this.disposed || key && SOUNDS[key]?.bus !== 'music') return;
    this.asked = !!key; this.key = key || this.pick(); this.from = 0;
    if (this.active && !this.held) this.play();
  }

  setActive(value) {
    value = Boolean(value);
    if (this.disposed) return Promise.resolve(false);
    if (this.active === value) return this.pending ?? Promise.resolve(this.playing);
    this.active = value;
    if (value) return this.play();
    this.generation++; for (const deck of this.decks) { clearTimeout(deck.timer); deck.media.pause(); }
    this.setStatus('paused'); return Promise.resolve(false);
  }
  /** A situation has music of its own: this score fades out and waits at the place it had reached. */
  hold() { if (this.held || this.disposed) return; this.held = true; this.generation++; if (this.active && this.deck) { this.fade(this.deck); this.setStatus('paused'); } }
  release() { if (!this.held || this.disposed) return; this.held = false; if (this.active) this.play(); }

  fade(deck) {
    const now = this.ctx.currentTime; clearTimeout(deck.timer);
    deck.level.gain.cancelScheduledValues(now); deck.level.gain.setTargetAtTime(0, now, TIME.fall);
    deck.timer = setTimeout(() => deck.media.pause(), TIME.out * 1000);
  }
  makeDecks() {
    this.decks = [0, 1].map(() => {
      const deck = { media: new this.Audio(), key: null, timer: null }, source = this.ctx.createMediaElementSource(deck.media);
      deck.media.preload = 'metadata'; deck.level = this.ctx.createGain(); deck.level.gain.setValueAtTime(0, this.ctx.currentTime); source.connect(deck.level); deck.level.connect(this.bus); deck.source = source;
      deck.media.onended = () => { if (deck !== this.deck || deck.key !== this.key) return; this.playing = false; this.asked = false; this.from = 0; this.key = this.pick(); if (this.active && !this.held) this.play(); };
      return deck;
    });
    const spare = this.decks[1].media; spare.src = SILENCE; Promise.resolve(spare.play()).then(() => { if (this.decks[1].key === null) spare.pause(); }).catch(() => {});
  }
  play() { this.pending = this.start(); return this.pending; }
  async start() {
    if (this.disposed || !this.active || this.held || !this.Audio) return false;
    const token = ++this.generation; this.key ??= this.pick();
    const key = this.key;
    try {
      if (!this.decks.length) this.makeDecks();
      const old = this.deck, deck = old?.key === key ? old : this.decks.find(d => d !== old), { media, level } = deck, stale = () => token !== this.generation || !this.active || this.disposed;
      if (old && old !== deck) this.fade(old);
      clearTimeout(deck.timer); this.deck = deck;
      if (deck.key !== key) {
        // In the single file the later pieces lie in a file beside it: without that file the others take their place.
        let { url } = SOUNDS[key];
        if (typeof url?.then === 'function') { url = await url.catch(() => null); if (stale()) return false; }
        if (!url) { this.absent.add(key); this.asked = false; this.key = this.pick(); this.from = 0; if (this.key !== key) return this.start(); throw new Error('No music'); }
        deck.key = key; media.src = url; media.load();
      }
      if (this.from !== undefined) { if (this.from || media.currentTime) media.currentTime = this.from; this.from = undefined; }
      this.setStatus('loading'); level.gain.cancelScheduledValues(this.ctx.currentTime); level.gain.setValueAtTime(0, this.ctx.currentTime);
      await media.play();
      if (stale()) { if (!this.active || this.held || this.disposed || this.deck !== deck) media.pause(); return false; }
      level.gain.setTargetAtTime(levelOf(key), this.ctx.currentTime, TIME.rise);
      this.heard = [...this.heard.filter(k => k !== key), key]; this.onHeard?.(this.heard);
      this.setStatus('playing'); return true;
    } catch {
      if (token === this.generation && !this.disposed) { this.setStatus('failed'); this.media?.pause(); }
      return false;
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.active = false; this.setStatus('destroyed'); this.generation++; clearTimeout(this.wait);
    for (const { media, source, level, timer } of this.decks) { clearTimeout(timer); media.pause(); media.onended = null; media.src = ''; media.load(); source.disconnect(); level.disconnect(); }
  }
}
