// What the peoples on the borders bring to the town's market of their own accord, and what they take home for it. Every eighth day
// the country comes to market, and those from across the border come with it, as long as they are at least on friendly terms, a
// market stands, and the town has something to spare that they lack. Nobody has to order it. They pay in goods: the town's store
// takes its share of them for what it gave, and the traders sell theirs on. What each people had to offer follows the ancient
// writers where they speak of it (`source`); how much, how often and at what rate are game values.
import { builtTiles, functioning } from './built.js';
import { getBuildings, roleTable } from './content.js';
import { clamp, roll } from './kernel.js';
import { localDay } from './local-weather.js';
import { changePublic, openSea, publicStock } from './logistics.js';
import { PLACE_COORDINATES, HOUSE_GOODS } from './settlement-catalog.js';
import { TRADE, TRADERS, traded } from './private-trade.js';
import { changeGroupWealth, reconcileSociety } from './society.js';
import { HOME } from './settlement-world.js';
import { peoplesOf } from './towns.js';
import { miles } from './wars.js';

const WARES = Object.freeze({
  gallic: [['wine', 'oil', 'tools'], ['meat', 'cloth'], 'The Gauls gave a slave for a jar of wine (Diodorus 5.26). Salt pork and woollen cloaks went from Gaul to Rome (Strabo 4.4.3).'],
  padane: [['salt', 'wine', 'tools'], ['meat', 'wool'], 'Rome lived on the pigs of the plain of the Po, and much of Italy wore its wool (Strabo 5.1.12).'],
  ligurian: [['oil', 'wine', 'salt'], ['timber', 'leather'], 'They bring timber, herds, hides and honey down to Genua, and go home with oil and Italian wine (Strabo 4.6.2).'],
  alpine: [['wine', 'oil', 'salt'], ['timber', 'leather'], 'Resin, pitch, wax, honey and cheese came down from the Alps, where little else grows (Strabo 4.6.9).'],
  illyrian: [['wine', 'oil', 'fish'], ['leather', 'meat'], 'At Aquileia the peoples of the interior loaded wine, oil and what the sea yields on their waggons, and paid in slaves, cattle and hides (Strabo 5.1.8).'],
  lagoon: [['wine', 'tools', 'cloth'], ['fish', 'salt'], 'Seven hundred years later the people of the lagoons still lived on fish, and worked salt pans where others plough (Cassiodorus, Variae 12.24).'],
  balearic: [['wine', 'oil', 'tools'], ['wool', 'meat'], 'They made no wine and were very fond of it, had lard in place of oil, and let no silver or gold into the island (Diodorus 5.17).'],
  ebusitan: [['wine', 'tools', 'tiles'], ['wool', 'fish'], 'The best thing that the island had was its soft wool (Diodorus 5.16).'],
  iberian: [['wine', 'oil', 'tools'], ['wool', 'leather'], 'In the mountains of Iberia butter served for oil, wine was rare, and people bartered or cut pieces from a strip of silver (Strabo 3.3.7).'],
  baetic: [['tools', 'cloth', 'amphorae'], ['oil', 'wool'], 'Turdetania sent out grain, wine, oil and wool (Strabo 3.2.6).'],
  strait: [['tools', 'wine', 'cloth'], ['fish', 'salt'], 'The towns along the strait lived by salting fish (Strabo 3.1.8).'],
  punic: [['fish', 'tools', 'cloth'], ['oil', 'leather'], 'Vines, olives, sheep and cattle covered the country behind Carthage (Diodorus 20.8).'],
  numidian: [['wine', 'cloth', 'tools'], ['leather', 'wool'], 'They lived on milk and game, and asked for no salt (Sallust, Jugurtha 89).'],
  moorish: [['cloth', 'wine', 'tools'], ['timber', 'leather'], 'Table tops cut from a single trunk came from their mountains (Strabo 17.3.4).'],
  sardinian: [['salt', 'tools', 'wine'], ['wool', 'leather'], 'The Sardinians dressed in sheepskins, and the Romans laughed at them for it (Cicero, For Scaurus 45).'],
  corsican: [['salt', 'tools', 'wine'], ['timber', 'leather'], 'The island had paid its tribute to the Etruscans in resin, wax and honey (Diodorus 5.13).'],
  privernate: [['salt', 'fish', 'tools'], ['wool', 'wine'], 'Later accounts mention the wine of Privernum and pasture on the hills of Latium (Pliny, Natural History 14.65, Strabo 5.3.5).'],
  fundan: [['tools', 'cloth', 'tiles'], ['wine', 'fish'], 'Fundi has a lake beside the plain. Later writers praise the local vines (Pliny, Natural History 3.59, 14.65, Strabo 5.3.6).'],
  antiate: [['wine', 'oil', 'tools'], ['timber', 'leather'], 'Antium lost its fleet. The roads inland lead to woods and pasture (Livy 8.14, Strabo 5.3.5).'],
  apennine: [['salt', 'oil', 'tools'], ['wool', 'meat'], 'Salt went up into the mountains, and cheese came down. That of the Vestini had a name (Pliny, Natural History 11.241).'],
  lucanian: [['salt', 'tools', 'oil'], ['meat', 'wool'], 'Soldiers had learned from them to make the sausage that was called Lucanian (Varro, On the Latin Language 5.111).'],
  bruttian: [['salt', 'oil', 'tools'], ['timber', 'leather'], 'The forest of the Sila, well wooded and well watered, gave the best pitch (Strabo 6.1.9).'],
  apulian: [['tools', 'tiles', 'fish'], ['wool', 'oil'], 'The sheep about Tarentum wore jackets of hide, so fine was their wool (Varro, On Agriculture 2.2.18).'],
  campanian: [['fish', 'salt', 'cloth'], ['tools', 'wine'], 'Cato sends to Cales for iron tools, and to Capua and Nola for bronze vessels (On Agriculture 135).'],
  etruscan: [['salt', 'fish', 'wine'], ['timber', 'leather'], 'In 205 the Etruscan cities gave Scipio grain, iron, sailcloth and fir for his ships (Livy 28.45).'],
  greek: [['cloth', 'tools', 'fish'], ['oil', 'wine'], 'The wine of Thurii had a name (Strabo 6.1.14), and Sicyon pressed its olives (Vergil, Georgics 2.519).'],
  epirote: [['salt', 'wine', 'fish'], ['meat', 'leather'], 'Varro had talked about cattle with the owners of great herds in Epirus (On Agriculture 2, preface).'],
  pontic: [['wine', 'oil', 'cloth'], ['fish', 'leather'], 'The Black Sea sent salt fish and hides, and took wine and clothing (Strabo 7.4.6, 11.2.3).'],
  paphlagonian: [['oil', 'salt', 'wine'], ['timber', 'wool'], 'The hills behind Sinope had timber for ships, and maple and mountain nut for tables (Strabo 12.3.12).'],
  galatian: [['wine', 'oil', 'tools'], ['wool', 'leather'], 'Sheep did well on the dry uplands, though their wool was coarse. Amyntas had three hundred flocks there (Strabo 12.6.1).']
});
/** Which of these a people is, by its name. */
const KIND = Object.freeze(Object.fromEntries(Object.entries({
  gallic: 'Aedui|Allobroges|Atacini|Helvetii|Ruteni|Segusiavi|Sequani|Volcae Arecomici|Volcae Tectosages', padane: 'Anares|Boii|Cenomani|Insubres', ligurian: 'Apuan Ligurians|Friniate Ligurians|Ligurians', alpine: 'Carni|Raeti|Veragri',
  illyrian: 'Iapydes|Illyrians|Istri', lagoon: 'Veneti of the lagoons', balearic: 'Baliares|Baliares of the hills', ebusitan: 'Ebusitani', iberian: 'Bergistani|Cessetani|Ilergetes|Lacetani|Lusitani', baetic: 'Turdetani', strait: 'Bastuli',
  punic: 'Carthaginians|Libyphoenices', numidian: 'Gaetuli|Numidae|Numidians', moorish: 'Mauri', sardinian: 'Balari|Corsi', corsican: 'Macrini|Old Alerians|Syrbi', apennine: 'Aequi|Hernici|Marsi|Paeligni|Picentini|Samnites|Vestini|Volsci',
  privernate: 'Privernates', fundan: 'men of Fundi', antiate: 'Antiates',
  lucanian: 'Lucanians', bruttian: 'Bruttians', apulian: 'Messapians|Sallentini', campanian: 'Campanians', etruscan: 'Etruscans of the Albegna|Pisans',
  greek: 'Corcyraeans|Greeks of Emporion|Greeks of Neapolis|Greeks of Poseidonia|Greeks of Thurii|Greeks of the Corinthia|Sicyonians', epirote: 'Chaonians|Greeks of Buthrotum|Thesprotians', pontic: 'Bosporans|Sinopeis', paphlagonian: 'Paphlagones', galatian: 'Galatae'
}).flatMap(([kind, names]) => names.split('|').map(name => [name, kind]))));
/** What a people looks for and what it has to give, by kinds of goods, and the ancient word for it: `{ wants, brings, source }`, or null for an army. */
export function waresOf(def) { const kind = def.party ? null : KIND[def.name]; if (!kind) return null; const [wants, brings, source] = WARES[kind]; return { wants, brings, source }; }

/** What the town's own store keeps back of every kind of goods, and how many parties a market day sees at most. */
export const KEPT = 40;
const MOST = 3;
/** Days for which visitors are still to be met in the town: they come on the market day and leave the next morning. */
export const STAY = 2;
const WELCOME = new Set(['friendly', 'tributary', 'ally']);
const realmOf = w => w.settlement?.realm, defOf = (w, p) => peoplesOf(w.options)[p.id];
/** Whether a people is there and on terms that let its men lay down their spears before the gate. */
export const onTerms = (w, p) => p.strength > 0 && WELCOME.has(p.stance) && !defOf(w, p).party;

/** What the households and the taverns of the town will buy of it themselves within the month. */
function needed(w, k) {
  if (k === 'fish') return Math.ceil(w.population / 25);
  let n = 0; const defs = getBuildings(w); for (const t of builtTiles(w)) { const { type, level } = t.building; if (!functioning(t)) continue; if (type === 'housing') n += HOUSE_GOODS[level]?.[k] ?? 0; else if (k === 'wine' && defs[type]?.role === 'tavern') n += 2; }
  return n;
}
/** What strangers may buy today: the traders' stock and whatever lies in the town's store above what it keeps, less what the town needs itself. Nothing, if the council lets no goods out. */
export function toSpare(w, k) {
  if (!w.settlement.exports) return 0;
  const store = publicStock(w, k), theirs = traded(w, k); return theirs + store ? Math.max(0, Math.min(theirs + Math.max(0, store - KEPT), theirs + store - needed(w, k))) : 0;
}
/** The first thing a people looks for that the town can spare, or null: then nobody sets out. */
export const soughtHere = (w, p) => waresOf(defOf(w, p))?.wants.find(k => toSpare(w, k) >= 2) ?? null;

/** Miles between a people and the town: those of its own country are at the door. */
function milesTo(w, def) {
  if (def.subject) return 8; if (def.from === 'sea') return 100;
  const home = PLACE_COORDINATES[HOME[w.options.scenario]]; return def.at && home ? miles(def.at, home) : w.neighbors[def.from].distance;
}
/** How likely they are to come on a market day, in a hundred: the near more than the far, those with whom trade is agreed, allies and guest-friends more than others, and fewer in winter. */
function likely(w, p, def) {
  const doy = ((w.day % 360) + 360) % 360, warmth = (p.trade ? 15 : 0) + (p.stance === 'ally' || p.client ? 10 : 0), chance = clamp(55 - Math.floor(milesTo(w, def) / 4), 12, 50) + warmth;
  return doy >= 270 ? Math.floor(chance / 2) : chance;
}
/** Ships come where there is a landing, and in the season for them. */
const canSail = w => { const { seasonStart, seasonEnd } = openSea(w), doy = ((w.day % 360) + 360) % 360; return doy >= seasonStart && doy <= seasonEnd && builtTiles(w).some(t => functioning(t) && ['landing', 'harbor', 'shipyard', 'fishery'].includes(t.building.type)); };

/** What a private workshop still wants for its next two months: that much the traders keep for themselves. */
const forShops = (w, k) => w.constitution ? w.constitution.shops.reduce((n, { tile }) => n + 2 * (getBuildings(w)[w.map.tiles[tile].building?.type]?.production?.inputs[k] ?? 0), 0) : 0;
/** A mule carries about so much, at the prices of the counter; for what they bring they get three quarters of those prices. */
const LOAD = 12, WORTH = [3, 4], TOLL = 24;
/** The exchange of one party: takes the goods from whoever had them, gives him what was brought, and pays the town its toll. Returns what changed hands. */
function exchange(w, p, def, good) {
  const { prices } = w.logistics.market, book = w.logistics.ledger, market = w.logistics.market, { brings } = waresOf(def), worth = LOAD * (2 + Math.floor(p.strength / 15) + Number(p.trade));
  const quantity = Math.min(toSpare(w, good), Math.floor(worth * WORTH[0] / WORTH[1] / prices[good])); if (!quantity) return null;
  // Two kinds of things, half of the price in each.
  let owed = Math.ceil(quantity * prices[good] * WORTH[1] / WORTH[0]); const brought = [];
  for (const [i, k] of brings.entries()) { const n = i < brings.length - 1 ? Math.max(1, Math.round(owed / 2 / prices[k])) : Math.floor(owed / prices[k]); if (n > 0) { brought.push({ good: k, quantity: n }); owed -= n * prices[k]; } }
  const theirs = Math.min(quantity, traded(w, good)), ours = quantity - theirs; let coins = 0;
  if (ours) changePublic(w, good, -ours); if (theirs) TRADE.put(w, good, -theirs); book[good].boundaryOut += quantity;
  for (const { good: k, quantity: n } of brought) {
    const share = Math.round(n * ours / quantity), rest = n - share, kept = Math.min(rest, Math.max(0, forShops(w, k) - traded(w, k)));
    if (share) changePublic(w, k, share); if (kept) TRADE.put(w, k, kept); book[k].boundaryIn += share + kept;
    // What no workshop of theirs can use, the traders sell on to the next town.
    coins += Math.floor((rest - kept) * prices[k] * WORTH[0] / WORTH[1]);
  }
  const toll = Math.min(market.cash, 1 + Math.floor(quantity * prices[good] / TOLL)); coins = Math.min(market.cash - toll, coins); market.cash -= toll + coins; market.spent += toll + coins;
  if (coins) changeGroupWealth(w, w.society.groups.find(g => g.cohort === TRADERS).id, coins); w.treasury += toll; w.settlement.fees += toll;
  return { took: { good, quantity }, brought, ours };
}
const parcels = list => list.map(({ good, quantity }) => `${quantity} ${good}`).join(' and ');
/** What changed hands on a visit, as the reports, the scene and the pages say it. */
export const visitLine = v => `${parcels(v.brought)} for ${parcels([v.took])}`;

/** The strangers' part in a market day. The first visit of a people is reported; the others stand in the book of the market. */
export function borderMarket(w, report) {
  const r = realmOf(w); if (!r || !w.settlement.exports || localDay(w).sky === 'storm') return;
  reconcileSociety(w); let parties = 0;
  for (const p of r.peoples) {
    const def = defOf(w, p); if (parties === MOST || !onTerms(w, p) || !waresOf(def) || def.from === 'sea' && !canSail(w) || roll(w, `border-market-${p.id}`, w.day, 100) >= likely(w, p, def)) continue;
    const good = soughtHere(w, p), deal = good && exchange(w, p, def, good); if (!deal) continue; parties++;
    const { ours, ...visit } = deal, known = r.guests?.find(g => g.people === p.id);
    if (known) Object.assign(known, visit, { day: w.day, visits: known.visits + 1 });
    else {
      (r.guests ??= []).push({ people: p.id, first: w.day, day: w.day, visits: 1, ...visit }); r.guests.sort((a, b) => a.people - b.people);
      report('economy', `The ${def.name} at market`, `Nobody had sent for them. They brought ${visitLine(visit)}. ${ours ? 'What they paid for the town’s own goods lies in its store. ' : ''}They will come again on market days, as long as there is peace and the town has something to spare that they lack.`, 'significant');
    }
  }
}
/** Who from across the border is in the town for its market today: `{ people, def, day, took, brought, … }`. */
export const atMarket = w => (realmOf(w)?.guests ?? []).filter(g => w.day >= g.day && w.day < g.day + STAY).map(g => ({ ...g, def: peoplesOf(w.options)[g.people] }));
/** Whether the town has a market for them to come to. */
export const hasMarket = w => { const roles = roleTable(w); return builtTiles(w).some(t => roles.get(t.building.type) === 'market' && functioning(t)); };
/** Why a people comes to market or stays away, in a sentence for the pages. */
export function marketWord(w, p) {
  const good = soughtHere(w, p);
  return !onTerms(w, p) ? 'They will not come to your market before there is peace.' : !hasMarket(w) ? 'They would come on market days if the town had a market.' : !w.settlement.exports ? 'The council lets no goods out, so they stay at home.' : good ? `They come to market by themselves, for the town can spare ${good}.` : 'They stay at home, for the town has none of it to spare.';
}
/** The last visit of a people and how many there have been, or null. */
export const visitsOf = (w, id) => realmOf(w)?.guests?.find(g => g.people === id) ?? null;

export function validateGuests(w, requireState, int) {
  const { guests } = realmOf(w); if (guests === undefined) return;
  const keys = o => Object.keys(o ?? {}).sort().join(), goods = o => keys(o) === 'good,quantity' && Object.hasOwn(w.logistics.market.prices, o.good) && int(o.quantity, 1, 1000);
  requireState(Array.isArray(guests) && guests.length > 0 && guests.every((g, i) => keys(g) === 'brought,day,first,people,took,visits' && int(g.people, 0, realmOf(w).peoples.length - 1) && (!i || g.people > guests[i - 1].people)
    && int(g.first, 0, w.day) && int(g.day, g.first, w.day) && int(g.visits, 1) && goods(g.took) && Array.isArray(g.brought) && g.brought.length > 0 && g.brought.length < 3 && g.brought.every(goods)), 'market guests');
}
