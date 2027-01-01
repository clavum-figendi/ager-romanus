// The magistrate goes himself: to a neighbour, to a port across the sea, or to Rome. He is as long on the road as a messenger would
// be, and while he is away nobody else holds the wall, the games or the forum for him. On the spot he can do what letters cannot.
import { clamp, dice, lower, roll } from './kernel.js';
import { bump } from './settlement-story.js';
import { errandDays, passage, EMPORIA, listedMarket, ridingDays } from './realm.js';
import { daysToRome, isNeighbour, travellerDays, wayToRome } from './neighbourhood.js';
import { danger, WEATHER_RISK, monthOf } from './seaways.js';
import { changePublic, produceCommodity } from './logistics.js';
import { warm, hasPeers } from './peers.js';
import { ask, askIssue, credentials, waiting } from './polity/audience.js';
import { recordOf, yourOffices } from './polity/state.js';
import { plain } from './polity/voice.js';

export const ROME = 90, LINGER = 8;
const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
/** Where a number leads: 0 to 3 a neighbour, 4 and up a port, 90 Rome. */
export const kindOf = to => to === ROME ? 'rome' : to < 4 ? 'town' : 'port';
export const homeOf = (w, to) => to === ROME ? 'Rome' : to < 4 ? w.neighbors[to].name : EMPORIA[to - 4].name;
/** Days one way, and what the journey costs; null when there is no getting there. */
export function journeyTo(w, to) {
  const kind = kindOf(to);
  if (w.constitution) {
    if (kind === 'rome') { const legs = wayToRome(w), days = daysToRome(w); return { days, coins: 30 + days * 5, legs }; }
    if (kind === 'port') { const days = passage(w, to, 'sea'); return days === null ? null : { days, coins: 50 + days * 4, legs: [{ mode: 'sea', name: `the passage to ${EMPORIA[to - 4].name}`, days }], danger: danger(w, EMPORIA[to - 4]) }; }
    const road = w.routes.find(r => r.from === to && r.open && r.closedUntil <= w.day), days = travellerDays(w, to);
    return road && w.peers.towns[to].mood === 'well' ? { days, coins: 20 + days * 4, legs: [{ mode: road.type, name: `the way to ${w.neighbors[to].name}`, days }] } : null;
  }
  if (kind === 'rome') { const i = w.neighbors.findIndex(n => n.name === 'Roma'), days = i >= 0 ? ridingDays(w, i) : Math.ceil(errandDays(w, { type: 'realm.rome' }) / 2); return { days, coins: 30 + days * 5 }; }
  if (kind === 'port') { const days = passage(w, to, 'sea'); return days === null ? null : { days, coins: 50 + days * 4 }; }
  return w.neighbors[to].name !== 'Roma' && w.peers.towns[to].mood === 'well' && w.routes.some(r => r.from === to && r.open && r.closedUntil <= w.day) ? { days: ridingDays(w, to), coins: 20 + ridingDays(w, to) * 4 } : null;
}
// Keep historic command numbers valid when replaying older journeys. The
// journey picker itself must not sell a passage back to the current port.
const isHomePort = (w,to) => to>=4 && to!==ROME && w.geography?.placeId === EMPORIA[to-4]?.name.toLowerCase().replaceAll(' ','-');
export const placesToGo = w => [ROME, ...w.neighbors.keys(), ...EMPORIA.map((_, i) => i + 4)].filter(to => (to === ROME || listedMarket(w, to)) && !isHomePort(w,to) && !(to < 4 && w.neighbors[to].name === 'Roma') && !(to >= 4 && to !== ROME && isNeighbour(w, EMPORIA[to - 4].name))).map(to => ({ to, name: homeOf(w, to), kind: kindOf(to), way: journeyTo(w, to) }));
export const away = w => !!w.peers?.visit;
/** He stands in the place today. */
export const arrived = w => { const v = w.peers?.visit; return !!v && v.home === null && w.day >= v.arrive ? v : null; };

const rome = w => w.settlement.realm.rome, influence = (w, n) => { rome(w).influence = clamp(rome(w).influence + n, 0, 100); };
const goodOf = (w, to) => { const e = EMPORIA[to - 4]; return e.offers[dice(w, 'visit-good', w.peers.visit.arrive, e.offers.length)]; };
/** What can be done on the spot, each once: `[name, text, coins, effect]`. `at` says beside what it is done. */
export const ACTS = Object.freeze({
  council: { in: 'town', at: 'curia', name: 'Speak in their council', text: 'A man who comes himself is listened to: trust +9.', run: (w, to) => { warm(w, to, 9); return 'They heard you out standing, and the oldest of them walked you to the door.'; } },
  gift: { in: 'town', at: 'temple', name: 'Give a bronze to their temple', text: 'It stands there with your town’s name on it: trust +8, priests +2.', coins: 60, run: (w, to) => { warm(w, to, 8); bump(w, [0, 0, 2]); return 'The smith fixed it with lead into the step while they watched.'; } },
  stores: { in: 'town', at: 'granary', name: 'Walk round their stores and walls', text: 'See for yourself what they have to eat and who would fight.', run: (w, to) => { const n = w.neighbors[to], p = w.peers.towns[to]; return `${n.population} people, about ${p.men} men who can stand in a line, and bread for ${Math.floor(n.grain * 3 / Math.max(1, n.population))} months.`; } },
  pact: { in: 'town', at: 'forum', name: 'Swear a pact of defence', text: 'For two years they send men when raiders come to your walls: defence +12. Needs their trust at 60.', issue: (w, to) => w.neighbors[to].trust < 60 ? 'They do not trust the town enough (60).' : w.peers.towns[to].pact > w.day ? 'The oath has been sworn.' : '', run: (w, to) => { w.peers.towns[to].pact = w.day + 720; return 'The two of you held the knife together over the pig. It was read out in both forums.'; } },
  cargo: { in: 'port', at: 'market', name: 'Buy at the source', text: 'Fifty measures of what they sell best, at three-fifths of the price at home. It comes back in your ship.', issue: (w, to) => w.treasury < cargoPrice(w, to) ? `The town’s purse has not the ${cargoPrice(w, to)} coins.` : '', run: (w, to) => { const good = goodOf(w, to), price = cargoPrice(w, to); w.treasury -= price; w.peers.visit.cargo = good; return `Fifty ${good} for ${price} coins, weighed in front of you and sealed.`; } },
  guest: { in: 'port', at: 'temple', name: 'Exchange tokens of guest-friendship', text: 'Half a bronze ram’s head for each house. Goods sold here fetch the full price again, and your purse opens fewer hands.', coins: 40, run: (w, to) => { w.settlement.realm.glut[to] = 0; bump(w, [0, 2, 0]); return 'You have one half and he the other. Your grandsons will be able to fit them together.'; } },
  harbour: { in: 'port', at: 'quay', name: 'Drink with the captains', text: 'News of every sea, and a good word for your harbour.', run: w => { const s = w.settlement.world; s.repute = clamp(s.repute + 5, 0, 100); return 'By the third cup they had told you which harbours cheat, and had sworn that yours does not.'; } },
  senate: { in: 'rome', at: 'curia', name: 'Speak for the town in the Senate', text: 'A friend brings you in, and you have as long as a water-clock runs: influence +6.', governed: { name: 'Ask to be heard by the senate', text: 'You need letters from the town, a friend to bring you in, and patience: the fathers choose the day.' }, issue: w => w.constitution ? askIssue(w) : '', run: w => { if (w.constitution) return ask(w); influence(w, 6); return 'Two consulars talked through it. The third put down his tablet and asked you a question.'; } },
  patron: { in: 'rome', at: 'forum', name: 'Attend your patron to the forum', text: 'At the door before dawn and beside him all morning: influence +4.', coins: 30, run: w => { influence(w, 4); const f = rome(w).friends[0]; f.favour = clamp(f.favour + 10, 0, 100); return `${f.name} walked down to the forum with you at his elbow, where everybody could see it.`; } },
  capitol: { in: 'rome', at: 'temple', name: 'Sacrifice on the Capitol', text: 'A white ox to Jupiter for the town: priests +5, common households +2.', coins: 50, run: w => { bump(w, [2, 0, 5]); return 'The liver was clean. You have sent the news home already.'; } }
});
/** What an act is called and says in this campaign. */
export const actWords = (w, act) => { const said = w.constitution && ACTS[act].governed || ACTS[act]; return w.constitution ? { ...said, text: plain(said.text) } : said; };
export const cargoPrice = (w, to) => Math.ceil(50 * w.logistics.market.prices[goodOf(w, to)] * 3 / 5);
export function actIssue(w, act) {
  const v = arrived(w), a = ACTS[act];
  if (!v) return 'You are not there.';
  if (a.in !== kindOf(v.to)) return 'That cannot be done here.';
  if (v.done.includes(act)) return 'That is done.';
  if (a.coins && (!w.authority.spend || w.treasury < a.coins)) return `This needs ${a.coins} coins.`;
  return a.issue?.(w, v.to) ?? '';
}
export const go = Object.freeze({
  syntax: c => Object.keys(c).length === 2 && (c.to === ROME || int(c.to, 0, 3 + EMPORIA.length)),
  issue(w, c) {
    if (away(w)) return 'You are on the road already.';
    if (!w.authority.spend) return 'Only a sitting magistrate travels for the town.';
    const way = c.to < 4 && w.neighbors[c.to].name === 'Roma' ? null : journeyTo(w, c.to); if (!way) return 'There is no safe way there now.';
    // An officer at a post answers to his commander for the place.
    if (w.constitution && way.days > 3 && recordOf(w).status === 'command-post' && yourOffices(w).length && !credentials(w)) return 'An officer does not leave his post for so long without orders. Ask for envoys to be decreed, and go as one of them.';
    return w.treasury < way.coins ? `The journey costs ${way.coins} coins.` : '';
  },
  run(w, c, ctx) {
    const way = journeyTo(w, c.to); w.treasury -= way.coins;
    w.peers.visit = { to: c.to, left: w.day, arrive: w.day + way.days, home: null, done: [], cargo: null };
    ctx.report('politics', `You set out for ${homeOf(w, c.to)}`, `${way.days} days ${kindOf(c.to) === 'port' ? 'by sea' : 'on the road'}. Your colleague has the keys until you are back.`, 'info');
  }
});
export const act = Object.freeze({
  syntax: c => Object.keys(c).length === 2 && typeof c.act === 'string' && Object.hasOwn(ACTS, c.act),
  issue: (w, c) => actIssue(w, c.act),
  run(w, c, ctx) { const v = w.peers.visit, a = ACTS[c.act]; if (a.coins) w.treasury -= a.coins; v.done.push(c.act); ctx.report('politics', `At ${homeOf(w, v.to)}: ${lower(actWords(w, c.act).name)}`, a.run(w, v.to)); }
});
const turnBack = (w, v) => { v.home = Math.max(w.day + 1, w.day + Math.min(w.day - v.left, v.arrive - v.left)); };
export const home = Object.freeze({
  syntax: c => Object.keys(c).length === 1,
  issue: w => !away(w) ? 'You are at home.' : w.peers.visit.home !== null ? 'You are on the way home.' : '',
  run(w, c, ctx) { turnBack(w, w.peers.visit); ctx.report('politics', 'You turn for home', `You will be at your own door on day ${w.peers.visit.home}.`); }
});
/** Arrival, the time a guest may decently stay, and the homecoming. */
export function visitDay(w, ctx) {
  const v = w.peers.visit; if (!v) return;
  const name = homeOf(w, v.to);
  // A crossing is not a road: the wind may shut a ship in for days, in winter more often than not.
  if (w.constitution && v.home === null && w.day === v.arrive && journeyTo(w, v.to)?.legs.some(l => l.mode === 'sea') && roll(w, 'visit-wind', v.left, 1000) < WEATHER_RISK[monthOf(w.day)] * 8 && v.arrive - v.left < 90 && !w.constitution.hulls.includes(-v.left - 1)) { const wait = 2 + roll(w, 'visit-wait', v.left, 8); w.constitution.hulls = [...w.constitution.hulls, -v.left - 1].slice(-24); v.arrive += wait; ctx.report('politics', 'Shut in by the wind', `The master will not leave the roads. ${wait} more days, he says, and looks at the sky.`, 'info'); return; }
  // Nor is a road only a road. A man with a servant and a mule is worth stopping, and most of all where the town is not feared.
  const halfway = v.home === null ? v.left + Math.max(1, (v.arrive - v.left) >> 1) : null, legs = w.constitution && w.day === halfway ? journeyTo(w, v.to)?.legs : null;
  if (legs?.some(l => l.mode === 'road') && roll(w, 'ambush', v.left, 100) < (w.settlement.world.repute < 40 ? 9 : 4) + (w.settlement.world.threats.some(t => t.kind === 'brigands') ? 6 : 0)) {
    const purse = w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group), taken = Math.min(purse.wealth, 20 + roll(w, 'ambush-purse', v.left, 30)); purse.wealth -= taken; w.cohorts[0].wealth += taken; if (w.day < v.arrive) v.arrive++;
    ctx.report('politics', 'Stopped at the ford', `Five men came out of the willows, and two more were behind you. They took ${taken ? `${taken} coins, ` : ''}your cloak and the mule, and one of them wished you a good journey.`, 'urgent');
  }
  if (v.home === null && w.day === v.arrive) ctx.report('politics', `You are at ${name}`, kindOf(v.to) === 'rome' ? 'The road runs in between the tombs, and then the noise begins. You can walk down to the forum.' : kindOf(v.to) === 'port' ? 'The ship is tied up. You can go ashore.' : 'They have opened the gate for you. You can walk in.', 'significant');
  if (v.home === null && w.day >= v.arrive + LINGER && !(w.constitution && waiting(w))) turnBack(w, v);
  if (v.home !== null && w.day >= v.home) {
    if (v.cargo) { changePublic(w, v.cargo, 50); produceCommodity(w, v.cargo, 50); }
    w.peers.visit = null; ctx.report('politics', `Home from ${name}`, v.done.length ? 'Your household met you at the last milestone.' : 'You went a long way to look at another town’s roofs.', 'info');
  }
}
export function validateVisit(w, must, record) {
  const v = w.peers.visit; if (v === null) return;
  record(v, 'to left arrive home done cargo');
  must(hasPeers(w) && (v.to === ROME || int(v.to, 0, 3 + EMPORIA.length)) && int(v.left, 0, w.day) && int(v.arrive, v.left + 1, 1e9) && (v.home === null || int(v.home, v.left, 1e9)) && Array.isArray(v.done) && v.done.length <= 6 && new Set(v.done).size === v.done.length && v.done.every(a => Object.hasOwn(ACTS, a)) && (v.cargo === null || typeof v.cargo === 'string' && Object.hasOwn(w.logistics.market.prices, v.cargo)), 'visit');
}
