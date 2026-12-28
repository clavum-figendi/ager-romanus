// Flashing the fingers. Both throw out a hand and call a number at the same moment; whoever has called what the two hands show together has
// the point. Cicero knows it as a way to settle a thing by chance (On Duties 3.90; On Divination 2.85) and as the measure of an honest man:
// one “with whom you could play it in the dark” (On Duties 3.77). Nobody then wrote down the rules; these are those of the Italian morra.

export const HAND = 5, GOAL = 5;
/** `heard` keeps every throw as [your fingers, his, your call, his call]; in the dark one of the two has to be taken at his word, by turns. `favourite` is the number the other side likes best. */
export const begin = ({ dark = false, goal = GOAL, favourite = 3 } = {}) => ({ score: [0, 0], goal, dark, favourite, heard: [], lies: [0, 0], doubts: [0, 0], told: [0, 0] });
export const sums = fingers => Array.from({ length: HAND }, (_, i) => fingers + i + 1);
/** Who has the point: 0, 1, or −1 when neither called it, or both did. */
export const point = (a, b, callA, callB) => { const sum = a + b, x = callA === sum, y = callB === sum; return x === y ? -1 : x ? 0 : 1; };
/** Who must be taken at his word in the next throw: you first, then he. */
export const teller = s => s.heard.length % 2;
const add = (s, side, n = 1) => { const score = [...s.score]; if (side >= 0) score[side] += n; return score; };
/** A throw is an array of two hands, each { fingers, call }. */
export function play(s, [a, b]) { const won = point(a.fingers, b.fingers, a.call, b.call); return { won, state: { ...s, heard: [...s.heard, [a.fingers, b.fingers, a.call, b.call]], score: add(s, won) } }; }
/**
 * The same in the dark. The teller says he showed `said`; the other believes it or sends for the lamp. A lie that comes to light gives the
 * other the point. A man wrongly doubted has what he claimed, and one more.
 */
export function playDark(s, [a, b], said, lamp) {
  const who = teller(s), true_ = [a, b][who].fingers, lied = said !== true_, shown = [a.fingers, b.fingers]; if (!lamp) shown[who] = said;
  let won = point(...shown, a.call, b.call), score; if (lamp && lied) { won = 1 - who; score = add(s, won); } else if (lamp) { score = add(s, won); score[who]++; } else score = add(s, won);
  const count = (list, on) => { const c = [...list]; c[who] += on; return c; }, doubts = [...s.doubts]; doubts[1 - who] += lamp;
  return { won, lied, state: { ...s, score, doubts, told: count(s.told, 1), lies: count(s.lies, lamp && lied ? 1 : 0), heard: [...s.heard, [a.fingers, b.fingers, a.call, b.call]] } };
}
export const outcome = s => { const [a, b] = s.score; return Math.max(a, b) < s.goal || a === b ? null : { winner: a > b ? 0 : 1 }; };

// ── The other hand ──
const even = () => Array(HAND).fill(1 / HAND), draw = (p, random) => { let r = random() * p.reduce((a, b) => a + b, 0), i = 0; while (i < p.length - 1 && (r -= p[i]) >= 0) i++; return i; };
/**
 * What a player will show next, guessed from what he has shown. Every habit has a voice: which number he likes, what he shows after a number,
 * after two, and after winning or losing. Each is trusted as far as it has been right so far. `side` is whose hand is guessed.
 */
export function expect(heard, side, memory = Infinity) {
  const list = memory === Infinity ? heard : heard.slice(-memory), shown = list.map(h => h[side] - 1), ways = [() => '', i => i > 0 ? shown[i - 1] : null, i => i > 1 ? `${shown[i - 1]}${shown[i - 2]}` : null, i => i > 0 ? `${shown[i - 1]}/${point(...list[i - 1])}` : null], tables = ways.map(() => new Map()), trust = ways.map(() => 1);
  const told = (table, key) => { const n = table.get(key); if (!n) return null; const all = n.reduce((a, b) => a + b, 0) + 1.5; return n.map(x => (x + 1.5 / HAND) / all); };
  for (let i = 0; i <= shown.length; i++) {
    const says = ways.map((way, k) => { const key = way(i); return key === null ? null : told(tables[k], key); });
    if (i === shown.length) { const out = Array(HAND).fill(0); let all = 0; says.forEach((p, k) => { const w = trust[k] ** 2; all += w; (p ?? even()).forEach((q, j) => { out[j] += q * w; }); }); return out.map(q => q / all); }
    ways.forEach((way, k) => { const key = way(i); if (key === null) return; if (says[k]) trust[k] = trust[k] * .92 + says[k][shown[i]] * HAND * .08; const n = tables[k].get(key) ?? Array(HAND).fill(0); for (let j = 0; j < HAND; j++) n[j] *= .94; n[shown[i]]++; tables[k].set(key, n); });
  }
}
/** How much his favourite and the numbers after it are to his liking; he seldom shows the same twice. */
const LIKES = [2.9, .7, .3, .35, 1.3];
/** Fingers and call of the other side. `habit` is how much he goes by his own likings, `eye` how well he reads yours. */
export function think(s, { habit, eye }, random = Math.random) {
  const last = s.heard.at(-1)?.[1], own = Array.from({ length: HAND }, (_, i) => 1 + (LIKES[(i + 1 - s.favourite + HAND) % HAND] * (i + 1 === last ? .4 : 1) - 1) * habit), seen = expect(s.heard, 0, eye === 1 ? 12 : Infinity);
  // Whoever is read himself shows what is least expected of him.
  if (!habit && s.heard.length > 3) { const calls = s.heard.map(([a, , c]) => [0, Math.min(HAND, Math.max(1, c - a)), 0, 0]), feared = expect(calls, 1); feared.forEach((q, i) => { own[i] = Math.max(.25, 1.6 - q * HAND * .6); }); }
  const fingers = draw(own, random) + 1, guess = eye ? draw(seen.map(q => q ** (eye * 3)), random) : draw(even(), random); return { fingers, call: fingers + guess + 1 };
}
/** What he says in the dark that he showed. He lies when the truth gives him nothing, and less often to somebody who likes to fetch the lamp. */
export function claim(s, [a, b], { lies }, random = Math.random) {
  const truth = b.fingers, wanted = b.call - a.fingers; if (point(a.fingers, b.fingers, a.call, b.call) === 1 || wanted < 1 || wanted > HAND) return truth;
  const caught = (s.doubts[0] + 1) / (s.told[1] + 2); return random() < lies * 1.6 * (1 - caught) ? wanted : truth;
}
/** Whether he sends for the lamp when you have said what you showed. Only a word that gives you the point is worth doubting. */
export function doubt(s, [a, b], said, { lamp }, random = Math.random) {
  if (point(said, b.fingers, a.call, b.call) !== 0) return false; const lied = (s.lies[0] + .5) / (s.told[0] + 1.5); return random() < Math.min(.9, lamp * (.6 + lied * 1.6));
}
