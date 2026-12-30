// The leading houses of the town (settlement campaigns): six families of the council besides your own, each with its land,
// its clients, a priesthood or none, a patron family at Rome and a trade it lives by. The first three stand for the
// magistracy (the society's candidate seats); the others sit in the council and wait their turn.
//
// Houses age and die out. Each year a head may die; his son succeeds, or a grown man is adopted into the name (taking
// the adoptive name with his own nomen as a cognomen in -ianus), or the line ends. Most Roman office-holding families
// failed to produce office-holders beyond two or three generations (K. Hopkins, Death and Renewal, 1983). When a
// line ends, its land is sold, a new man rises in its place (a freedman of the old house in the trading towns, where
// Strabo says Corinth was settled mostly with freedmen, 8.6.23), and the strongest house of the council takes up any
// seat it held among the candidates. A priest serves for life; the college fills a vacancy by co-optation, as the
// colonial charter of Urso has it (Lex Ursonensis 66–68).
//
// The houses that do not stand are not idle at the poll. Each follows one of the houses that do, and brings it the votes
// of its own clients and tenants: the canvass ran through friends and neighbours of the candidate (Q. Cicero, Comm. Pet.
// 16–19, 29–31), and the painted notices of Pompeii name the backers: Vesonius Primus rogat (CIL IV). A house follows the
// one nearest it (the same patron family at Rome, the same trade, the same stock, a seat in the same colleges) and,
// among those, the stronger. A loan from your purse binds one to your house for some years whatever its leanings.
import {roll} from './kernel.js';
import {leadingHouses} from './towns.js';
import {FASTI} from './fasti.js';
import {SONS, familyName, slaveName} from './onomastics.js';

const YEAR = 360;
export const TRADES = Object.freeze(['grain', 'wine', 'oil', 'wool', 'cloth', 'amphorae', 'fish', 'salt', 'iron']);
const PRIESTHOODS = Object.freeze(['', 'pontifex', 'augur']);
const ORIGINS = Object.freeze(['colonist', 'native', 'freedman']);
/** Roman families who take a colony's houses under their protection. */
export const PATRONS = Object.freeze(['Cornelius', 'Fabius', 'Claudius', 'Aemilius', 'Fulvius', 'Sempronius', 'Valerius', 'Caecilius', 'Licinius', 'Domitius']);
/** Iugera a house buys at a time, and their price from the family purse. */
export const LAND_LOT = 10, LAND_PRICE = 150;
/** Years a house stays bound to yours once you have lent it money, and the loan. */
export const TIE_YEARS = 5, TIE_PRICE = 180;
const PRAENOMINA = Object.freeze(['Marcus', 'Lucius', 'Gaius', 'Quintus', 'Publius', 'Titus', 'Gnaeus', 'Aulus', 'Sextus', 'Decimus']);
const NOMINA = Object.freeze(['Vibius', 'Pacuvius', 'Herennius', 'Cluvius', 'Seius', 'Lollius', 'Mamilius', 'Salvius', 'Trebius', 'Veturius', 'Allius', 'Numisius']);
const GREEK = Object.freeze(['Philinus', 'Eros', 'Hilarus', 'Antiochus', 'Diodotus', 'Pamphilus', 'Hermes', 'Philargyrus']);
const SEAPORTS = Object.freeze(['corinth-44', 'puteoli-194', 'brundisium-244', 'aquileia-181', 'narbo-118', 'carteia-171', 'turris-41']);
const STOCK = { grain: w => w.grain, iron: w => w.iron };
const ageOf = (w, born) => Math.floor((w.day - born) / YEAR);
const nomen = name => name.split(' ')[1];
const death = age => age < 50 ? 12 : age < 60 ? 40 : age < 70 ? 80 : 180;
export const housesOf = w => w.settlement?.realm?.houses ?? null;
export const houseOfActor = (w, actor) => housesOf(w)?.find(h => h.actor === actor) ?? null;

function house(w, id, name, trade, origin, born) {
  return { id, actor: '', backs: -1, bound: 0, name, born, heir: -1, land: 60 + roll(w, 'house-land', id, 60), clients: 4 + roll(w, 'house-clients', id, 8), priest: '', patron: PATRONS[roll(w, 'house-patron', id, PATRONS.length)], trade, origin, risen: w.day };
}
/** The houses as the campaign opens: the campaign's six (towns.js) and yours. */
export function createTownHouses(w) {
  const s = w.society, seats = ['fabia', 'junius', 'terentia'];
  const list = leadingHouses(w).map(([name, trade, origin], i) => {
    const age = 30 + roll(w, 'house-age', i, 31), born = w.day - age * YEAR, h = house(w, i, name, trade, origin, born);
    h.actor = seats[i] ?? ''; h.land = 100 + roll(w, 'house-land', i, 201); h.clients = 8 + roll(w, 'house-clients', i, 25); h.priest = ['pontifex', '', 'augur', '', 'pontifex', ''][i]; h.risen = 0;
    if (age >= 38 && roll(w, 'house-heir', i, 4)) h.heir = born + (22 + roll(w, 'house-heir-age', i, 14)) * YEAR;
    return h;
  });
  // The rivals bear their houses' names (a registry town's were given with the society).
  for (const h of list) if (h.actor) s.actors.find(a => a.id === h.actor).name = h.name;
  list.push({ id: list.length, actor: s.player, backs: -1, bound: 0, name: s.actors.find(a => a.id === s.player).name, born: 0, heir: -1, land: 240, clients: 24, priest: '', patron: PATRONS[roll(w, 'house-patron', list.length, PATRONS.length)], trade: 'grain', origin: 'colonist', risen: 0 });
  follow(w, list);
  return list;
}
// How near two houses stand to one another.
const nearness = (a, b) => (a.patron === b.patron ? 4 : 0) + (a.trade === b.trade ? 2 : 0) + (a.origin === b.origin ? 1 : 0) + (a.priest && b.priest ? 1 : 0);
/** Each house that does not stand chooses whom it follows; one bound by a loan keeps to your house until the term is out. Returns those that changed. */
function follow(w, list) {
  const standing = list.filter(h => h.actor), moved = [];
  for (const h of list) {
    if (h.actor) { h.backs = -1; h.bound = 0; continue; }
    if (w.day < h.bound) continue;
    let chosen = standing[0], best = -1;
    for (const c of standing) { const score = nearness(h, c) * 8 + Math.floor(c.clients / 20) + Math.floor(c.land / 200); if (score > best) { best = score; chosen = c; } }
    if (h.backs !== chosen.id) { h.backs = chosen.id; h.bound = 0; moved.push([h, chosen]); }
  }
  return moved;
}
/** The house a council house follows, or null for one that stands itself. */
export const followed = (w, h) => h.backs < 0 ? null : housesOf(w).find(x => x.id === h.backs) ?? null;
/** Votes a house's followers bring it. */
export const followerVotes = (w, h) => housesOf(w).reduce((votes, f) => f.backs === h.id ? votes + Math.floor(f.clients / 3) + Math.floor(f.land / 80) : votes, 0);
export function tieIssue(w, id, coins) {
  const h = housesOf(w).find(x => String(x.id) === id && !x.actor), you = houseOfActor(w, w.society.player);
  if (!h) return 'Choose a house of the council that does not itself stand for office.';
  if (h.backs === you.id && w.day < h.bound) return `The house of ${nomen(h.name)} is already bound to yours.`;
  return coins < TIE_PRICE ? `The loan is ${TIE_PRICE} coins from the family purse.` : null;
}
/** A loan binds a council house to yours. */
export function tieHouse(w, id) { const h = housesOf(w).find(x => String(x.id) === id); h.backs = houseOfActor(w, w.society.player).id; h.bound = w.day + TIE_YEARS * YEAR; return h; }
/** Votes a house brings its man at the poll: its clients, its land, a priesthood, a patron who is consul this year, and the houses that follow it. */
export function houseVotes(w, actor) {
  const h = houseOfActor(w, actor); if (!h) return 0;
  const consuls = w.historyMode !== 'counterfactual' ? FASTI[w.startYearBCE - Math.floor(w.day / YEAR)] ?? [] : [];
  return Math.floor(h.clients / 2) + Math.floor(h.land / 40) + (h.priest ? 6 : 0) + (consuls.some(c => c.split(' ').includes(h.patron)) ? 8 : 0) + followerVotes(w, h);
}
/** A rival's monthly work for the vote: land bought from smallholders, or new clients fed. */
export function rivalGains(w, actor, lean) {
  const h = houseOfActor(w, actor); if (!h) return;
  if (lean === 'landowners') h.land = Math.min(4000, h.land + LAND_LOT); else if (lean === 'people') h.clients = Math.min(400, h.clients + 2);
}
/** An estate that another landed family would sell: the poorest soil first, and never the seller’s last. */
export function forSale(w) {
  const you = w.society.actors.find(a => a.id === w.society.player).group, held = Map.groupBy(w.society.tenures, t => t.owner), area = t => w.estates.find(e => e.id === t.estate);
  return w.society.tenures.filter(t => t.owner !== you && !t.tenant && held.get(t.owner).length > 1 && w.society.groups.some(g => g.id === t.owner && g.cohort === 3)).sort((a, b) => area(a).soil - area(b).soil || a.estate - b.estate)[0] ?? null;
}
/** What a farm costs: by its size, at the going rate for a lot. */
export const farmPrice = (w, t) => { const e = w.estates.find(x => x.id === t.estate); return LAND_PRICE + Math.floor(e.area * e.soil * 6 / 100); };
export const buyLandIssue = (w, coins) => w.constitution ? forSale(w) ? coins < farmPrice(w, forSale(w)) ? `The farm costs ${farmPrice(w, forSale(w))} coins from the family purse.` : null : 'Nobody is selling a farm this season.' : coins < LAND_PRICE ? `${LAND_LOT} iugera cost ${LAND_PRICE} coins from the family purse.` : null;
export function buyLand(w) { const h = houseOfActor(w, w.society.player); h.land = Math.min(4000, h.land + LAND_LOT); return h; }

/** Fill a vacant priesthood: your house if the priests favour it and holds none, else the strongest house without one. */
function coopt(w, office, ctx) {
  const list = housesOf(w), you = houseOfActor(w, w.society.player), priests = w.factions.find(f => f.id === 'priests')?.support ?? 0;
  const chosen = !you.priest && priests >= 60 ? you : list.filter(h => !h.priest && h !== you).sort((a, b) => b.land + b.clients * 10 - a.land - a.clients * 10 || a.id - b.id)[0];
  if (!chosen) return;
  chosen.priest = office;
  ctx.report?.('religion', `${chosen.name} is co-opted ${office === 'augur' ? 'augur' : 'pontifex'}`, chosen === you ? 'The college chooses the head of your house to fill the vacant place. He will sit with the priests for life.' : 'The college fills the vacant place from another house.', chosen === you ? 'significant' : 'info');
}
/** The family of a new man: one that the council has not got. The short list is that of towns without a constitution. */
const listed = (w, key, taken) => { const k = roll(w, 'house-nomen', key, NOMINA.length); return NOMINA[[...NOMINA.keys()].map(i => (k + i) % NOMINA.length).find(i => !taken.has(NOMINA[i])) ?? k]; };
function risen(w, key, taken) { for (let t = 0; ; t++) { const name = familyName(w.geography?.placeId, (k, n) => roll(w, `house-nomen-${t}`, key, n)); if (!taken.has(name) || t > 40) return name; } }
/** Once a year, with your own house: deaths, heirs, adoptions, lines that end and new men who rise, and the year's trade. */
export function townHousesYear(w, ctx) {
  const list = housesOf(w), s = w.society, report = (...a) => ctx.report?.(...a), you = houseOfActor(w, s.player), key = h => w.day * 8 + h.id;
  you.name = s.actors.find(a => a.id === s.player).name; you.clients = Math.min(400, you.clients + Math.floor(you.land / 150));
  for (const h of list.slice()) {
    if (h === you) continue;
    const good = (STOCK[h.trade] ?? (x => x.inventory[h.trade] ?? 0))(w) >= 20;
    h.land = Math.min(4000, h.land + (good ? 6 : 2)); h.clients = Math.min(400, h.clients + (good ? 1 : 0));
    if (h.heir < 0 && ageOf(w, h.born) >= 22 && ageOf(w, h.born) <= 55 && roll(w, 'house-son', key(h), 100) < 10) h.heir = w.day;
    if (roll(w, 'house-head', key(h), 1000) >= death(ageOf(w, h.born))) continue;
    const old = h.name, priest = h.priest, wide = w.options.constitutionRevision, first = wide ? SONS : PRAENOMINA, praenomen = first[roll(w, 'house-praenomen', key(h), first.length)];
    if (h.heir >= 0) {
      h.name = `${praenomen} ${old.split(' ').slice(1).join(' ')}`; h.born = h.heir; h.heir = -1; h.priest = '';
      report('politics', `${old} has died`, `${h.name}, his son, heads the house${ageOf(w, h.born) < 17 ? ', with guardians until he comes of age' : ''}.`);
    } else if (roll(w, 'house-adopt', key(h), 2)) {
      const from = list.find(x => x !== h && x !== you && x.heir >= 0) ?? list.find(x => x !== h && x !== you);
      h.name = `${praenomen} ${nomen(old)} ${nomen(from.name).replace(/ius$/, 'ianus')}`; h.born = w.day - (25 + roll(w, 'house-adopt-age', key(h), 11)) * YEAR; h.priest = '';
      report('politics', `${old} has died`, `He leaves no son. A grown man of the ${nomen(from.name)} family is adopted into the house and takes its name: ${h.name}.`);
    } else {
      const buyer = list.filter(x => x !== h).sort((a, b) => b.land - a.land || a.id - b.id)[0], seat = h.actor;
      buyer.land = Math.min(4000, buyer.land + Math.floor(h.land / 2));
      const freed = roll(w, 'house-new', key(h), 10) < (SEAPORTS.includes(w.options.scenario) ? 6 : 2), taken = new Set(list.map(x => nomen(x.name)));
      const name = freed ? `${old.split(' ')[0]} ${nomen(old)} ${wide ? slaveName(0, (k, n) => roll(w, `house-${k}`, key(h), n)) : GREEK[roll(w, 'house-greek', key(h), GREEK.length)]}` : `${praenomen} ${wide ? risen(w, key(h), taken) : listed(w, key(h), taken)}`;
      const rise = house(w, Math.max(...list.map(x => x.id)) + 1, name, freed ? ['wine', 'oil', 'cloth', 'amphorae'][roll(w, 'house-trade', key(h), 4)] : h.trade, freed ? 'freedman' : 'colonist', w.day - (35 + roll(w, 'house-new-age', key(h), 16)) * YEAR);
      list.splice(list.indexOf(h), 1, rise);
      report('politics', `The house of ${old} dies out`, `${old} leaves no heir. ${buyer.name} buys half the land. ${name}${freed ? ', freed by the old house and grown rich in trade,' : ', a new man,'} takes its place in the council.`, 'significant');
      if (seat) {
        const next = list.filter(x => !x.actor && x !== you).sort((a, b) => b.land + b.clients * 40 - a.land - a.clients * 40 || a.id - b.id)[0];
        next.actor = seat; s.actors.find(a => a.id === seat).name = next.name;
        report('politics', `${next.name} stands among the candidates`, `With the old house gone, the house of ${nomen(next.name)} takes its place among those who stand for the magistracy.`, 'significant');
      }
    }
    if (h.actor && list.includes(h)) s.actors.find(a => a.id === h.actor).name = h.name;
    if (priest) coopt(w, priest, ctx);
  }
  for (const [h, chosen] of follow(w, list)) report('politics', `${h.name} follows ${chosen === you ? 'your house' : chosen.name}`, `The house of ${nomen(h.name)} will bring its clients to the poll for ${chosen === you ? 'your man' : `the house of ${nomen(chosen.name)}`}.`, chosen === you ? 'significant' : 'info');
}
export function validateTownHouses(w, requireState, int) {
  const list = housesOf(w), keys = o => Object.keys(o).sort().join(), s = w.society;
  requireState(Array.isArray(list) && list.length === leadingHouses(w).length + 1 && list.every(h => keys(h) === 'actor,backs,born,bound,clients,heir,id,land,name,origin,patron,priest,risen,trade'
    && Number.isSafeInteger(h.bound) && h.bound >= 0 && (h.actor ? h.backs === -1 && h.bound === 0 : list.some(x => x.actor && x.id === h.backs))
    && int(h.id) && typeof h.name === 'string' && h.name.length <= 60 && Number.isSafeInteger(h.born) && h.born <= w.day && Number.isSafeInteger(h.heir) && h.heir <= w.day && int(h.land, 0, 4000) && int(h.clients, 0, 400)
    && PRIESTHOODS.includes(h.priest) && PATRONS.includes(h.patron) && TRADES.includes(h.trade) && ORIGINS.includes(h.origin) && int(h.risen, 0, w.day) && (h.actor === '' || s.actors.some(a => a.id === h.actor))), 'town houses');
  requireState(new Set(list.map(h => h.id)).size === list.length && list.filter(h => h.actor).length === new Set(list.filter(h => h.actor).map(h => h.actor)).size && list.some(h => h.actor === s.player), 'town house seats');
}
