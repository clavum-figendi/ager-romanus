import {appointed} from './civic-year.js';
// The governing house, the town's sacred year and its register of statuses (settlementRevision 'settlement-v6').
//
// The house. Office belongs to a man, power to his family. The player is the house: while any man of it holds the
// magistracy the player directs the town. A man may stand at thirty, or younger once he has served his campaigns
// (Tabula Heracleensis 89–94). Rome forbade a man to follow himself in the same office (Livy 7.42); here the voters
// simply give a man seeking a second year running none of the margin a sitting house otherwise enjoys, so a house
// with a brother or a grown son to put forward keeps office more easily than one man alone. Daughters and sons make
// alliances by marriage; a house without a second man may adopt one. All persons of the house are invented.
//
// The sacred year. Within ten days of taking office the magistrates lay before the council which days shall be festal
// and which sacrifices the town shall pay for (lex Ursonensis 64). Feasts fall on their civil dates, so when the
// calendar runs ahead of the sun the Cerialia may be kept over bare furrows.
//
// Statuses. Resident foreigners (incolae) are enrolled among the colonists only with Rome's leave: Cosa had to ask
// the senate before it could enrol a thousand in 197 (Livy 33.24), and Narnia complained in 199 of outsiders passing
// themselves off as colonists (32.2). In a Latin colony a man who had held the magistracy became a Roman citizen
// (Asconius, In Pisonem 3C); the right is usually dated after the revolt of Fregellae in 125, and is given here from 124.

import { townHousesYear, rivalGains, buyLand, farmPrice, forSale, houseOfActor, buyLandIssue, tieHouse, tieIssue, LAND_LOT, LAND_PRICE, TIE_YEARS, TIE_PRICE } from './town-houses.js';
import { roll } from './kernel.js';
import { townOf } from './towns.js';
import { civil, intercalationDay, NUNDINAE } from './civil-calendar.js';
import { changeGroupWealth, publishSociety, reconcileSociety } from './society.js';
import { legalPopulations } from './legal-population.js';
import { institutionalProfile } from './republican-governance.js';
import { yearOf } from './realm.js';
import { bump } from './settlement-story.js';
import { SONS, familyName, hers, singleNames } from './onomastics.js';
import { changeTie, marriedInto, marryOut } from './polity/people.js';
import { HOUSE, personOf } from './polity/state.js';

const YEAR = 360;
export const MAJORITY = 17, OFFICE_AGE = 30, SERVED_AGE = 20, SERVICE_YEARS = 3, SERVICE_COST = 150, DOWRY = 600, BRIDE_AGE = 14, ADOPTION = 300, ALLIANCE_YEARS = 5, PER_MAGISTRATUM = 124;
export const HOUSE_ACTS = Object.freeze(['stand', 'serve', 'wed', 'adopt', 'buy', 'bind']);
const TIES = Object.freeze(['head', 'wife', 'widow', 'brother', 'son', 'daughter']);
const PRAENOMINA = Object.freeze(['Marcus', 'Lucius', 'Gaius', 'Quintus', 'Publius', 'Titus', 'Gnaeus', 'Aulus', 'Sextus', 'Decimus']);
const BRIDES = Object.freeze(['Caecilia', 'Papiria', 'Hostilia', 'Vibia']);
const ORDINALS = Object.freeze(['', ' Secunda', ' Tertia', ' Quarta', ' Quinta', ' Sexta']);
// A Greek city of Sicily gives each person one name. The men's are names Cicero's Verrines give to Sicilians, in
// their Greek form (Sthenius of Thermae, Heraclius of Syracuse, Epicrates of Bidis, Sopater of Halicyae: 2.2); the
// women's are common Greek names.
const GREEK_MEN = Object.freeze(['Sthenios', 'Herakleios', 'Epikrates', 'Sopatros', 'Dion', 'Nymphodoros', 'Polemarchos', 'Xenon', 'Philinos', 'Apollonios']);
const GREEK_WOMEN = Object.freeze(['Aristokleia', 'Nikarete', 'Timareta', 'Kallisto', 'Sosistrata', 'Myrto']);
const GREEK_BRIDES = Object.freeze(['Damo', 'Xenokleia', 'Philinna', 'Theano']);
/** Whether the town is a Greek city under a Roman governor: its names, gods and feasts are its own. */
export const greekCity = w => institutionalProfile(w) === 'provincial-city';
const placeOf = w => w.geography?.placeId ?? '';
/** A bride from another family of the place. Towns without a constitution keep the short lists they were released with. */
function bride(w, id) {
  const greek = greekCity(w); if (!w.options.constitutionRevision) return (greek ? GREEK_BRIDES : BRIDES)[roll(w, 'house-bride', id, BRIDES.length)];
  if (greek) { const list = singleNames('greek', placeOf(w), 'f'); return list[roll(w, 'house-bride', id, list.length)]; }
  const own = hers(player(w).name.split(' ')[1] ?? ''); for (let t = 0; ; t++) { const name = hers(familyName(placeOf(w), (k, n) => roll(w, `house-bride-${t}`, id, n))); if (name !== own || t > 9) return name; }
}
const fail = (code, message) => ({ ok: false, code, message });

const realm = w => w.settlement?.realm ?? null;
export const houseOf = w => realm(w)?.house ?? null;
export const ageOf = (w, m) => Math.floor((w.day - m.born) / YEAR);
const player = w => w.society.actors.find(a => a.id === w.society.player);
/** The family's own purse, and a payment out of it. */
export const purse = w => w.society.groups.find(g => g.id === player(w).group);
export const pay = (w, coins) => changeGroupWealth(w, purse(w).id, -coins);
const men = (w, h) => h.members.filter(m => m.sex === 'm' && ageOf(w, m) >= MAJORITY);
/** The town's own citizenship: Latin in a Latin colony, Roman elsewhere, and Roman everywhere once the town is a municipium. */
export const civicStatus = w => townOf(w.options.scenario)?.profile === 'latin-colony' && !realm(w)?.municipium ? 'latin' : 'roman';

function named(w, h, sex) {
  const [, nomen, cognomen] = player(w).name.split(' '), greek = greekCity(w), daughters = Math.min(ORDINALS.length - 1, h.members.filter(m => m.tie === 'daughter').length);
  const wide = w.options.constitutionRevision;
  if (sex === 'f') { if (!greek) return hers(nomen) + ORDINALS[daughters]; const list = wide ? singleNames('greek', placeOf(w), 'f') : GREEK_WOMEN; return list[((wide ? roll(w, 'house-daughter', 0, list.length) : 0) + daughters) % list.length]; }
  const pool = greek ? wide ? singleNames('greek', placeOf(w)) : GREEK_MEN : wide ? SONS : PRAENOMINA, taken = new Set(h.members.map(m => m.name.split(' ')[0])), k = roll(w, 'house-name', h.next, pool.length), order = pool.map((_, i) => pool[(k + i) % pool.length]);
  const first = order.find(p => !taken.has(p)) ?? order[0];
  return greek ? first : [first, nomen, cognomen].filter(Boolean).join(' ');
}
function join(w, h, tie, sex, age, served = false, name = named(w, h, sex)) {
  const m = { id: h.next++, name, sex, born: w.day - age * YEAR - (age ? 40 * h.members.length : 0), tie, served, service: 0, terms: 0, wed: '' };
  h.members.push(m); return m;
}
/** A house as the campaign opens: a head of forty, his wife, a younger brother who has served, and three children. */
export function createHouse(w) {
  const h = { members: [], next: 0, head: 0, candidate: -1, last: 0, citizenship: civicStatus(w), alliances: [] };
  join(w, h, 'head', 'm', 40, true, player(w).name);
  join(w, h, 'wife', 'f', 33, false, bride(w, 0));
  join(w, h, 'brother', 'm', 34, true); join(w, h, 'son', 'm', 16); join(w, h, 'daughter', 'f', 13); join(w, h, 'son', 'm', 6);
  return h;
}

// Rank the survivors for one vacancy today, not a forecast of future births,
// marriages or deaths. Keep the original eldest-first fallback and ID tie break.
function successionPool(w,h) {
  const priority=m=>{
    const adult=m.sex==='m' && ageOf(w,m)>=MAJORITY;
    if(adult && m.tie==='son')return 0;
    if(adult && m.tie==='brother')return 1;
    if(m.tie==='wife')return 2;
    return 3;
  };
  return h.members.filter(m=>m.id!==h.head).sort((a,b)=>priority(a)-priority(b)||a.born-b.born||a.id-b.id);
}
export function successorOrder(w) {
  const h=houseOf(w); if(!h)return [];
  const head=h.members.find(m=>m.id===h.head);
  return [...(head?[head]:[]), ...successionPool(w,h)];
}
export function heirOf(w) {
  const h=houseOf(w);return h ? successionPool(w,h)[0]??null : null;
}
export const mayStand = (w, m) => m.sex === 'm' && !m.service && (ageOf(w, m) >= OFFICE_AGE || (m.served && ageOf(w, m) >= SERVED_AGE));
/** What a man's own name adds to the house's votes: terms held, campaigns served, headship of the house. */
export const standing = (h, m) => 2 * Math.min(4, m.terms) + (m.served ? 3 : 0) + (m.id === h.head ? 4 : 0);
/** Who the house puts forward: the man the player named if he may stand, else the best man who is not seeking to follow himself. */
export function houseRunner(w) {
  const h = houseOf(w); if (!h) return null;
  const able = h.members.filter(m => mayStand(w, m));
  return able.find(m => m.id === h.candidate) ?? able.sort((a, b) => (a.id === h.last) - (b.id === h.last) || standing(h, b) - standing(h, a) || a.id - b.id)[0] ?? null;
}
export const houseAllied = (w, actor) => !!houseOf(w)?.alliances.some(x => x.actor === actor && x.until > w.day);
// Colonies elected two chief magistrates with equal powers (duoviri, or praetors in the older Latin colonies): the winner
// of the vote for the town's office holds it, and the runner-up sits beside him as his colleague (Lex Ursonensis 62; Cicero, De lege agraria 2.93, on the duoviri of Capua who styled themselves praetors).
const secondOf = w => {
  if(appointed(w)||w.constitution)return null;
  const s = w.society, office = houseOf(w) && s?.offices?.find(o => o.id === s.primaryOffice), poll = office && s.elections.filter(x => x.office === office.id).at(-1);
  // Before the first vote the town's founding colleague is the first of the rival houses.
  if (!poll) return office && office.holder !== 'fabia' && s.actors.some(a => a.id === 'fabia') ? 'fabia' : null;
  if (poll.winner !== office.holder) return null;
  return poll.ballots.filter(b => b.actor !== poll.winner).sort((a, b) => b.votes - a.votes || (a.actor < b.actor ? -1 : a.actor > b.actor ? 1 : 0))[0]?.actor ?? null;
};
/** The two magistrates of the town's chief office: its holder and, when there is one, his colleague. */
export const magistrates = w => { const s = w.society, office = s.offices.find(o => o.id === s.primaryOffice), second = secondOf(w); return office ? [office.holder, ...(second ? [second] : [])] : []; };
/** Whether an actor sits in an office: as its holder or, in the town's chief office, as the colleague. */
export const sitsIn = (w, office, id) => office.holder === id || (office.id === w.society.primaryOffice && secondOf(w) === id);
/** The other of the two magistrates, seen from the player: his colleague when he sits, else the runner-up beside the holder. */
export function colleagueOf(w) {
  const s = w.society, second = secondOf(w); if (second === null) return null;
  const other = second === s.player ? s.offices.find(o => o.id === s.primaryOffice).holder : second;
  return s.actors.find(a => a.id === other) ?? null;
}
/** A colleague who speaks for the commons forbids a steep rise in the assessment (more than two points at once), unless married into the house. */
export function colleagueVeto(w, rate) {
  const c = colleagueOf(w), office = c && w.society.offices.find(o => o.id === w.society.primaryOffice);
  return c && sitsIn(w, office, w.society.player) && c.id !== w.society.player && rate > w.taxRate + 2 && c.appeal.people >= 60 && !houseAllied(w, c.id) ? c : null;
}

/** After the vote for the chief magistracy: the house's man takes his term, and a term completed in a Latin colony makes the house Roman. */
export function houseElection(w, office, served, runner, ctx) {
  const h = houseOf(w), s = w.society, r = realm(w), won = sitsIn(w, office, s.player);
  if (served && h.citizenship === 'latin' && yearOf(w) <= PER_MAGISTRATUM) {
    h.citizenship = 'roman'; r.rome.influence = Math.min(100, r.rome.influence + 10);
    ctx.report?.('politics', 'Roman citizens by the magistracy', 'A man who has held office in a Latin colony becomes a citizen of Rome, and his parents, wife and children with him. Your house may now appeal to the Roman people, and its word weighs more with the senate: influence +10.', 'significant');
  }
  if (!won) h.last = -1;
  if (!runner || !won) return;
  runner.terms++; h.last = runner.id; player(w).name = runner.name;
  if (office.holder !== s.player) ctx.report?.('politics', 'Second of the two magistrates', `${runner.name} comes second at the poll and sits beside ${s.actors.find(a => a.id === office.holder).name}. The two hold the same powers, and each may check the other.`, 'significant');
}

// ── Acts of the house ─────────────────────────────────────────────────────
export function houseIssue(w, c) {
  const h = houseOf(w), m = h.members.find(x => x.id === c.member), age = m ? ageOf(w, m) : 0, coins = purse(w).wealth;
  switch (c.act) {
    case 'stand': if (w.constitution) return fail('HOUSE', 'Men are put forward office by office, under Who decides.');
      return c.member === -1 || (m && mayStand(w, m)) ? null : fail('ELIGIBILITY', `A man stands at ${OFFICE_AGE}, or from ${SERVED_AGE} if he has served his campaigns, and not while he is with the army.`);
    case 'serve':
      if (!m || m.sex !== 'm' || age < MAJORITY || age >= OFFICE_AGE || m.served || m.service) return fail('ELIGIBILITY', `Only a young man of ${MAJORITY} to ${OFFICE_AGE - 1} who has not yet served can be sent to the army.`);
      if (m.id === h.last) return fail('OFFICE', 'He holds the magistracy this year.');
      return coins < SERVICE_COST ? fail('FUNDS', `A horse and arms cost ${SERVICE_COST} coins from the family purse.`) : null;
    case 'wed': {
      const rival = w.society.actors.find(a => a.id === c.house && a.id !== w.society.player && ['candidate', 'elite'].includes(a.kind));
      if (!rival || w.constitution && !houseOfActor(w, rival.id)) return fail('HOUSE', 'Choose one of the town’s other leading houses.');
      if (!m || m.wed || !['son', 'daughter', 'brother'].includes(m.tie) || m.service || age < (m.sex === 'f' ? BRIDE_AGE : MAJORITY)) return fail('ELIGIBILITY', `Only an unmarried daughter of ${BRIDE_AGE} or more, or an unmarried man of the house who is at home, can be given in marriage.`);
      if (houseAllied(w, rival.id)) return fail('ALLIED', `Your house is already allied to the house of ${rival.name}.`);
      return m.sex === 'f' && coins < DOWRY ? fail('FUNDS', `Her dowry is ${DOWRY} coins from the family purse.`) : null;
    }
    case 'buy': { const why = buyLandIssue(w, coins); return why ? fail('FUNDS', why) : null; }
    case 'bind': { const why = tieIssue(w, c.house, coins); return why ? fail(why.startsWith('The loan') ? 'FUNDS' : 'HOUSE', why) : null; }
    case 'adopt': return men(w, h).length > 1 ? fail('HEIRS', 'The house already has two grown men.') : coins < ADOPTION ? fail('FUNDS', `Adopting a grown kinsman costs ${ADOPTION} coins from the family purse.`) : null;
    default: return fail('MALFORMED', 'Unknown act.');
  }
}
/** Under a constitution the heads of the other houses are people, and remember what yours did for them. */
const warm = (w, house, by) => { if (w.constitution) changeTie(personOf(w, `r${house.id}`), HOUSE, by); };
export function executeHouse(w, c, ctx) {
  const h = houseOf(w), m = h.members.find(x => x.id === c.member), report = (...a) => ctx.report?.(...a);
  switch (c.act) {
    case 'stand': h.candidate = c.member; report('politics', m ? `${m.name} will stand` : 'The house will choose its man', m ? 'He is the house’s candidate at the next vote.' : 'At the next vote the house puts forward whichever of its men stands best.'); break;
    case 'serve':
      pay(w, SERVICE_COST); m.service = w.day + SERVICE_YEARS * YEAR; if (h.candidate === m.id) h.candidate = -1;
      report('politics', `${m.name} goes to the army`, `He rides with the cavalry of the allies for ${SERVICE_YEARS} campaigns. When he comes home he may stand for office before he is ${OFFICE_AGE}.`); break;
    case 'wed': {
      const rival = w.society.actors.find(a => a.id === c.house);
      h.alliances = h.alliances.filter(x => x.actor !== rival.id).concat({ actor: rival.id, until: w.day + ALLIANCE_YEARS * YEAR });
      if (m.sex === 'f') { pay(w, DOWRY); h.members = h.members.filter(x => x !== m); if (w.constitution) marryOut(w, m, houseOfActor(w, rival.id)); } else { pay(w, -DOWRY / 2); m.wed = rival.id; }
      warm(w, houseOfActor(w, rival.id), 35);
      report('politics', `A marriage with the house of ${rival.name}`, `${m.name} ${m.sex === 'f' ? `is given with a dowry of ${DOWRY} coins` : `takes a bride, who brings ${DOWRY / 2} coins`}. For ${ALLIANCE_YEARS} years ${rival.name} will not stand against your house.`, 'significant'); break;
    }
    case 'buy': {
      if (w.constitution) {
        // A real farm from a real seller: its field, its soil and its next crop.
        const t = forSale(w), price = farmPrice(w, t), seller = w.society.groups.find(g => g.id === t.owner), e = w.estates.find(x => x.id === t.estate); pay(w, price); changeGroupWealth(w, seller.id, price); t.owner = purse(w).id; t.expires = 0; t.rent = 0; t.arrears = 0;
        const mine = houseOfActor(w, w.society.player); mine.land = Math.min(4000, mine.land + Math.max(LAND_LOT, e.area)); publishSociety(w);
        report('politics', w.constitution ? `Your house buys ${e.name ?? 'a farm'}` : `Your house buys the ${e.name ?? `farm ${e.id + 1}`}`, w.constitution ? `${price} coins, paid before witnesses. The soil is ${e.soil >= 70 ? 'rich' : e.soil >= 45 ? 'fair' : 'tired'}, and the next crop is yours to sow.` : `${price} coins to ${seller.name}. The soil stands at ${e.soil}, and the next crop is yours to sow.`); break;
      }
      pay(w, LAND_PRICE); const mine = buyLand(w); report('politics', `Your house buys ${LAND_LOT} iugera`, `It now holds ${mine.land} iugera. Land brings clients${w.constitution ? '' : ' and the votes of the landed'}.`); break; }
    case 'bind': { pay(w, TIE_PRICE); const bound = tieHouse(w, c.house); warm(w, bound, 25); report('politics', `${bound.name} is bound to your house`, `A loan of ${TIE_PRICE} coins from your purse, and a place at your table. For ${TIE_YEARS} years ${w.constitution ? 'he speaks for your man before every vote' : 'his clients and tenants vote for your man'}.`, 'significant'); break; }
    case 'adopt': {
      pay(w, ADOPTION); const son = join(w, h, 'son', 'm', 24, true);
      report('politics', `${son.name} adopted`, 'A grown kinsman who has served takes the family’s name and its gods. He may stand for office.', 'significant'); break;
    }
  }
}

/** A marriage ends: the alliance with it. A daughter comes home with her dowry; a daughter-in-law goes home with hers. */
export function divorce(w, actor, ctx) {
  const h = houseOf(w), rival = houseOfActor(w, actor); h.alliances = h.alliances.filter(x => x.actor !== actor); if (!rival) return;
  const back = marriedInto(w, rival), son = h.members.find(m => m.wed === actor);
  if (back) { w.people = w.people.filter(p => p !== back); const m = join(w, h, 'daughter', 'f', 0, false, back.name); m.born = back.born; pay(w, -DOWRY); }
  else if (son) { son.wed = ''; pay(w, Math.min(purse(w).wealth, DOWRY / 2)); }
  ctx.report('politics', `The marriage with the house of ${rival.name} is over`, `${back ? `${back.name} is home, with ${DOWRY} coins and her loom.` : son ? `Her people have fetched her, and her ${DOWRY / 2} coins.` : 'The gifts have been sent back.'} Their man is free to stand against yours again.`, 'significant');
}

// ── The house through the years ───────────────────────────────────────────
/** Deaths in a thousand, by age; a man with the army runs a soldier's risk besides. */
const mortality = (age, serving) => (age < 5 ? 60 : age < 50 ? 12 : age < 60 ? 40 : age < 70 ? 80 : 180) + (serving ? 40 : 0);
function succeed(w, h, ctx) {
  const widow = h.members.find(m => m.tie === 'wife'), extinct = !h.members.length;
  const heir = successionPool(w,h)[0] ?? join(w, h, 'head', 'm', OFFICE_AGE, true);
  h.head = heir.id;
  if (heir.sex === 'm') { heir.tie = 'head'; if (widow) widow.tie = 'widow'; if (heir.wed) join(w, h, 'wife', 'f', 24, false, bride(w, heir.id)); }
  ctx.report?.('politics', `${heir.name} heads the house`, extinct ? 'No one of the old line is left. A cousin from the mother city takes up the name, the land and the clients.'
    : heir.sex === 'm' ? 'The masks of the ancestors, the land and the clients pass to him.' : 'Until a son comes of age she holds the house together as its guardians allow.', 'significant');
}
/** Once a year: deaths, a succession, a boy's coming of age, a birth, alliances that have run their course. */
export function houseYear(w, ctx) {
  const h = houseOf(w), report = (...a) => ctx.report?.(...a); let orphaned = false;
  for (const m of h.members.slice()) {
    if (roll(w, 'house-death', w.day * 16 + m.id, 1000) >= mortality(ageOf(w, m), m.service > 0)) continue;
    h.members = h.members.filter(x => x !== m); if (h.candidate === m.id) h.candidate = -1; if (h.last === m.id) h.last = -1; if (h.head === m.id) orphaned = true;
    report('politics', `${m.name} has died`, m.service ? 'Word comes from the army that he fell on campaign.' : `${m.sex === 'm' ? 'He' : 'She'} was ${ageOf(w, m)}. The house keeps nine days of mourning.`, 'significant');
  }
  if (orphaned) succeed(w, h, ctx);
  for (const m of h.members) if (m.sex === 'm' && ageOf(w, m) === MAJORITY && m.tie !== 'head') report('politics', `${m.name} comes of age`, `He lays aside the boy’s toga. He can be sent to the army, or wait until he is ${OFFICE_AGE} to stand for office.`);
  const wife = h.members.find(m => m.tie === 'wife'), head = h.members.find(m => m.id === h.head);
  if (wife && head?.sex === 'm' && ageOf(w, wife) <= 42 && h.members.length < 12 && roll(w, 'house-birth', w.day, 100) < 16) {
    const child = roll(w, 'house-child', w.day, 2) ? join(w, h, 'son', 'm', 0) : join(w, h, 'daughter', 'f', 0);
    report('politics', `A ${child.sex === 'm' ? 'son' : 'daughter'} is born to the house`, `${child.name} is named on the ${child.sex === 'm' ? 'ninth' : 'eighth'} day.`);
  }
  for (const x of h.alliances.filter(x => x.until <= w.day)) report('politics', 'A marriage alliance has run its course', `The house of ${w.society.actors.find(a => a.id === x.actor).name} is free to stand against yours again.`);
  h.alliances = h.alliances.filter(x => x.until > w.day);
  townHousesYear(w, ctx);
}
/** Each day: a son home from his campaigns. One in six comes back decorated. */
export function houseDay(w, ctx) {
  const h = houseOf(w), r = realm(w);
  for (const m of h.members) if (m.service && w.day >= m.service) {
    m.service = 0; m.served = true;
    const decorated = roll(w, 'house-service', m.id, 6) === 0; if (decorated) { m.terms++; r.rome.influence = Math.min(100, r.rome.influence + 3); }
    ctx.report?.('politics', `${m.name} comes home from the army`, decorated ? 'He was decorated before the legions, and his commander knows his name: influence +3. He may stand for office.' : 'His campaigns are served. He may stand for office.', 'significant');
  }
  if (w.day % 30 === 15) rivalMoves(w, ctx);
}

// The other houses work for the next vote on their own: a dole for their clients, loans to the landed, a banquet for
// the priests, each binding a part of the town to them; and against a sitting magistrate, a charge before the council.
// Favours fade: every year each house's hold on each part of the town slips by two.
const RIVAL_MOVES = { people: ['gives a grain dole to his clients', 'The commons he feeds will remember it at the vote, and two families become his clients.'], landowners: ['buys out a smallholder', `His house gains ${LAND_LOT} iugera, and the landed take note at the vote.`], priests: ['pays for a sacrifice and a banquet for the priests', 'The priesthood will remember it at the vote.'] };
const rivalFocus = a => Object.keys(a.appeal).sort((x, y) => a.appeal[y] - a.appeal[x] || (x < y ? -1 : 1))[0];
export const rivalStrategy = a => RIVAL_MOVES[rivalFocus(a)][0];
function rivalMoves(w, ctx) {
  const s = w.society, office = s.offices.find(o => o.id === s.primaryOffice), you = s.actors.find(a => a.id === s.player);
  if (w.day % 360 === 15) for (const a of s.actors) for (const f of Object.keys(a.patronage)) a.patronage[f] = Math.max(0, a.patronage[f] - 2);
  s.actors.forEach((a, i) => {
    if (a.id === s.player || !['candidate', 'elite'].includes(a.kind) || roll(w, 'rival-move', w.day * 8 + i, 100) >= 6) return;
    if (office && sitsIn(w, office, s.player) && roll(w, 'rival-charge', w.day * 8 + i, 4) === 0) {
      you.legitimacy = Math.max(0, you.legitimacy - 2);
      ctx.report?.('politics', `${a.name} brings a charge against you`, 'He accuses the magistrate of favouring his friends with the town’s contracts. Nothing is proved, but the charge is repeated in the forum: your house’s standing −2.', 'info');
      return;
    }
    const lean = rivalFocus(a);
    a.patronage[lean] = Math.min(100, a.patronage[lean] + 4); rivalGains(w, a.id, lean);
    ctx.report?.('politics', `${a.name} ${RIVAL_MOVES[lean][0]}`, RIVAL_MOVES[lean][1], 'info');
  });
}

// ── The sacred year ───────────────────────────────────────────────────────
export const SACRA = Object.freeze(['lean', 'customary', 'lavish']);
export const SACRA_COST = Object.freeze([15, 20, 45]);
export const SACRA_DAYS = 10;
/** [civil month, day, name, the leanest observance that keeps it]. */
export const FERIAE = Object.freeze([
  [0, 1, 'the Kalends of March', 0], [0, 17, 'the Liberalia', 2], [1, 19, 'the Cerialia', 1], [1, 21, 'the Parilia', 0], [1, 25, 'the Robigalia', 2], [3, 9, 'the Vestalia', 1],
  [5, 19, 'the Vinalia', 2], [5, 21, 'the Consualia', 1], [7, 11, 'the Meditrinalia', 1], [9, 17, 'the Saturnalia', 0], [10, 3, 'the Compitalia', 2], [11, 23, 'the Terminalia', 0]]);
/** The feast of the civil calendar that falls on a day, kept or not. */
export const feria = (w, day) => { const c = civil(day, w.startYearBCE, !w.options.constitutionRevision); return FERIAE.find(f => f[0] === c.month && f[1] === c.day) ?? null; };
/** The feast the town keeps at public cost on a day, if any: no assembly meets on it. */
// Assemblies met only on comitial days. Kept clear: the Kalends, Nones and Ides and the day after each (dies atri), the
// public feasts, and the market days (nundinae, closed to assemblies after the lex Hortensia, Macrobius 1.16.29–30). The
// Nones and Ides fall on the 7th and 15th in March, May, Quinctilis and October, the 5th and 13th otherwise.
const LONG = [0, 2, 4, 7];
export function comitial(w, day) {
  if (!realm(w)) return true;
  const c = civil(day, w.startYearBCE, !w.options.constitutionRevision), nones = LONG.includes(c.month) ? 7 : 5, ides = nones + 8;
  return ![1, 2, nones, nones + 1, ides, ides + 1].includes(c.day) && !feria(w, day) && day % NUNDINAE !== 0;
}
export const feriaOn = (w, day) => { const r = realm(w), f = r && !greekCity(w) ? feria(w, day) : null; return f && f[3] <= SACRA.indexOf(r.sacra) ? f : null; };
/** The feasts of the coming year in the order they fall, with the day each lands on: `[day, name, level]` (presentation). */
export function feriaeAhead(w, span = 378) {
  const out = [];
  for (let day = w.day; day < w.day + span && out.length < FERIAE.length; day++) { const f = feria(w, day); if (f) out.push([day, f[2], f[3]]); }
  return out;
}
export const termStart = w => w.society.offices.find(o => o.id === w.society.primaryOffice).termStart;
export const sacraIssue = (w, c) => !w.authority.ritual ? fail('AUTHORITY', 'Only the sitting magistrate lays the festal days before the council.')
  : w.day - termStart(w) > SACRA_DAYS ? fail('CALENDAR', `The festal days are fixed within ${SACRA_DAYS} days of taking office; this year’s are settled.`) : null;
export function executeSacra(w, c, ctx) {
  realm(w).sacra = c.plan;
  ctx.report?.('religion', 'The festal year is fixed', `The council votes a ${c.plan} observance: ${FERIAE.filter(f => f[3] <= SACRA.indexOf(c.plan)).length} feast days at ${SACRA_COST[SACRA.indexOf(c.plan)]} coins each.`);
}
/** A feast day: the town pays for the sacrifice, or lets it lapse; and the day the pontiffs' extra month begins. */
export function sacraDay(w, ctx) {
  const r = realm(w), f = feria(w, w.day), plan = SACRA.indexOf(r.sacra), report = (...a) => ctx.report?.(...a);
  if (w.day === intercalationDay(w.day, w.startYearBCE)) report('religion', 'The pontifices put in a month', `Word from Rome: after the Terminalia a month of 27 days is put in. The year, and the term of every magistrate in it, runs ${civil(w.day, w.startYearBCE).added} days longer.`, 'significant');
  if (!f || greekCity(w)) return; // the Roman feasts are not a Greek city's to keep
  if (f[3] > plan) { if (f[3] === 1) bump(w, [0, 0, -1]); return; }
  if (w.treasury < SACRA_COST[plan]) { bump(w, [0, 0, -2]); report('religion', `${f[2].replace(/^t/, 'T')} unkept`, 'The treasury could not pay for the victims. The priests warn that the gods keep accounts.', 'significant'); return; }
  w.treasury -= SACRA_COST[plan]; w.society.religion.lastRitual = w.day; if (plan === 2) bump(w, [1, 0, 1]);
}

// ── Statuses and enrolment ────────────────────────────────────────────────
/** Free resident foreigners of the working households, and the citizen households they would join. */
export const incolae = w => legalPopulations(w) ? w.society.groups.find(g => g.cohort === 0 && g.citizenship === 'peregrine' && g.legalCondition === 'freeborn') ?? null : null;
const citizens = w => w.society.groups.find(g => g.cohort === 0 && g.legalCondition === 'freeborn' && g.citizenship !== 'peregrine');
/** Influence the senate's leave costs: a Latin colony admits Latins; only Rome makes Romans. */
export const enrolLeave = w => civicStatus(w) === 'latin' ? 4 : 8;
export const ENROL_FEE = 2;
export function enrolIssue(w, c) {
  const r = realm(w), g = incolae(w);
  if (!w.authority.tax) return fail('AUTHORITY', 'Only the sitting magistrate keeps the register.');
  if (!g || g.count - 1 < c.count) return fail('REGISTER', `There are not ${c.count} households of resident foreigners to enrol.`);
  if (r.rome.influence < enrolLeave(w)) return fail('INFLUENCE', `The senate’s leave needs ${enrolLeave(w)} influence (you have ${r.rome.influence}).`);
  return !w.authority.spend || w.treasury < c.count * ENROL_FEE ? fail('FUNDS', `Surveying their lots costs ${c.count * ENROL_FEE} coins.`) : null;
}
export function executeEnrol(w, c, ctx) {
  reconcileSociety(w);
  const r = realm(w), from = incolae(w), to = citizens(w);
  for (const k of ['wealth', 'debt', 'inventory']) { const share = Math.floor(from[k] * c.count / from.count); from[k] -= share; to[k] += share; }
  from.count -= c.count; to.count += c.count;
  r.rome.influence -= enrolLeave(w); w.treasury -= c.count * ENROL_FEE; r.enrolled += c.count; bump(w, [3, -2, 0]);
  ctx.report?.('politics', `${c.count} households enrolled`, `With the senate’s leave they are written into the register as ${civicStatus(w) === 'latin' ? 'colonists of Latin right' : 'Roman citizens of the colony'}: they vote, they are liable for the dilectus, and they draw lots for land. The old colonists grumble.`, 'significant');
}
/** A law of Rome makes every Latin of the town a Roman citizen and the town a municipium. */
export function enfranchise(w) {
  const r = realm(w); r.municipium = true; r.house.citizenship = 'roman';
  for (const g of w.society.groups) if (g.citizenship === 'latin') g.citizenship = 'roman';
  if (w.governance) w.governance.institution = institutionalProfile(w);
}

export function validateHouse(w, requireState, int) {
  const r = realm(w), h = r.house, keys = o => Object.keys(o ?? {}).sort().join(), actors = w.society.actors.map(a => a.id);
  requireState(keys(h) === 'alliances,candidate,citizenship,head,last,members,next' && int(h.next, 0, 100000) && ['latin', 'roman'].includes(h.citizenship) && h.members.length > 0 && h.members.length <= 16, 'house record');
  requireState(h.members.every((m, i) => keys(m) === 'born,id,name,served,service,sex,terms,tie,wed' && int(m.id, 0, h.next - 1) && (!i || m.id > h.members[i - 1].id) && typeof m.name === 'string' && m.name.length <= 80 && ['m', 'f'].includes(m.sex)
    && Number.isSafeInteger(m.born) && m.born <= w.day && TIES.includes(m.tie) && typeof m.served === 'boolean' && int(m.service) && int(m.terms, 0, 1000) && (m.wed === '' || actors.includes(m.wed))), 'house members');
  const ids = h.members.map(m => m.id);
  requireState(ids.includes(h.head) && (h.candidate === -1 || ids.includes(h.candidate)) && (h.last === -1 || ids.includes(h.last)), 'house head and candidate');
  requireState(h.alliances.length <= 8 && h.alliances.every(x => keys(x) === 'actor,until' && actors.includes(x.actor) && x.actor !== w.society.player && int(x.until, w.day + 1)) && new Set(h.alliances.map(x => x.actor)).size === h.alliances.length, 'house alliances');
  requireState(SACRA.includes(r.sacra) && int(r.quartered) && int(r.enrolled, 0, 1000000) && typeof r.municipium === 'boolean', 'realm sacra and register');
}