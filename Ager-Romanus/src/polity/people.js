// The people whose names are known: your house and household, the leading families, the council, the men and women who
// sway others. About sixty of them. All are invented unless content/constitutions/holders.json names them.
// Everyone else in the town is a number in a household group, and everyone in the country a number in a district.
import { charterOf, sicilian as greek } from '../founding.js';
import { roll } from '../kernel.js';
import { houseOfActor, housesOf } from '../town-houses.js';
import { because } from './reasons.js';
import { YEAR, HOUSE, bodyDef, fit, recordOf, you, personOf } from './state.js';

const SKILLS = Object.freeze(['farming', 'law', 'war', 'trade', 'building', 'rites', 'speech']);
export const TRAITS = Object.freeze(['careful', 'greedy', 'honest', 'idle', 'bold', 'vain', 'devout', 'stubborn']);
/** Interests overlap and include people without a vote. */
export const INTERESTS = Object.freeze({ landed: 'the large landowners', smallholders: 'the smallholders', tenants: 'the tenants', labourers: 'the day labourers', traders: 'the traders', freed: 'the freed people', foreigners: 'the foreigners', earlier: 'the earlier inhabitants', veterans: 'the veterans', women: 'the matrons’ cults', old: 'the older colonists', new: 'the new settlers', soldiers: 'the garrison' });
/** Openings where an old and a new body of settlers share one town. */
const DIVIDED = Object.freeze(['cosa-197', 'placentia-190', 'aquileia-169', 'narbo-45', 'carthage-44', 'fregellae-177']);
export const divided = w => DIVIDED.includes(w.constitution?.id);

const LATIN = { first: ['Marcus', 'Lucius', 'Gaius', 'Quintus', 'Publius', 'Titus', 'Gnaeus', 'Aulus', 'Sextus', 'Decimus', 'Manius', 'Spurius'], family: ['Vibius', 'Herennius', 'Seius', 'Lollius', 'Mamilius', 'Trebius', 'Veturius', 'Allius', 'Numisius', 'Orbius', 'Tillius', 'Rubellius', 'Naevius', 'Oppius', 'Critonius', 'Satrius', 'Maecius', 'Turpilius', 'Carvilius', 'Duronius', 'Fadius', 'Hirrius', 'Ligustius', 'Nautius'] };
const SINGLE = {
  greek: [['Dion', 'Philinos', 'Nikon', 'Sosias', 'Archias', 'Damon', 'Herakleides', 'Apollonios', 'Menon', 'Zopyros'], ['Myrto', 'Nikarete', 'Eutychis', 'Timarete', 'Kleio']],
  etruscan: [['Larth Vipina', 'Arnth Velcha', 'Vel Tite', 'Avle Seianti', 'Laris Ane'], ['Thana Vipinei', 'Ramtha Velchai', 'Larthi Seianti']],
  iberian: [['Bilosti', 'Edekon', 'Baisebilos', 'Adimels', 'Sosimilos'], ['Unibelos’ wife', 'Galduriaunin']],
  gallic: [['Togirix', 'Litugenos', 'Segomaros', 'Bitutos', 'Andecamulos'], ['Litugena', 'Banona', 'Epona’s priestess Suadugena']],
  punic: [['Hanno', 'Bodmelqart', 'Himilco', 'Abdeshmun', 'Gisco'], ['Arishat', 'Batbaal', 'Shafat']],
  venetic: [['Voltiomnos', 'Kants', 'Ostiala', 'Enno', 'Lessa'], ['Frema', 'Fougonta', 'Nerka']],
  oscan: [['Pakis', 'Statis', 'Trebis', 'Numis', 'Maras'], ['Vibia', 'Statia', 'Ovia']],
  // The men’s names are on Messapian stones. Dasius of Brundisium and Blattius of Salapia are in Livy (21.48, 26.38), and the women’s are made from theirs.
  messapic: [['Dazimas', 'Blatthes', 'Platoras', 'Artas', 'Thaotor', 'Molonas'], ['Dasia', 'Blattia']],
};
/** Whose names the earlier inhabitants of each place bear. */
const NATIVE = Object.freeze({ cosa: 'etruscan', ostia: 'oscan', fregellae: 'oscan', 'alba-fucens': 'oscan', paestum: 'greek', brundisium: 'messapic', placentia: 'gallic', aquileia: 'venetic', tarraco: 'iberian', carteia: 'punic', puteoli: 'oscan', narbo: 'gallic', carthage: 'punic', corinth: 'greek', sinope: 'greek', lugdunum: 'gallic', palma: 'iberian', agyrium: 'greek', luna: 'etruscan', copia: 'greek', turris: 'punic', buthrotum: 'greek', aleria: 'etruscan', equestris: 'gallic', muranum: 'oscan' });
/** A name such as people of that tongue bear: used for those who are named once and never met. */
export function localName(w, tongue, key) {
  const r = (k, n) => roll(w, `${key}-${k}`, 0, n); if (tongue === 'latin') return `${LATIN.first[r('first', LATIN.first.length)]} ${LATIN.family[r('family', LATIN.family.length)]}`;
  const list = SINGLE[tongue][0]; return list[r('name', list.length)];
}
/** The name over a shop door: a free man of the place or of the settlers, a freedman with his master’s names before his own, or a slave with one. */
export function strangerName(w, key, stands) {
  const local = greek(w) || recordOf(w).status === 'command-post' || roll(w, `${key}-local`, 0, 4) === 0, one = () => FREED[roll(w, `${key}-one`, 0, FREED.length)];
  return stands === 'slave' ? one() : local ? localName(w, greek(w) ? 'greek' : NATIVE[w.geography?.placeId] ?? 'oscan', key) : `${localName(w, 'latin', key)}${stands === 'freed' ? ` ${one()}` : ''}`;
}
/** Farms where no Roman has marked out land are called after those who work them. Twenty different names from any list of five or more. */
const LIE = ['by the stream', 'on the terrace', 'at the ford', 'under the oaks'];
export function nameFarms(w) { const list = nativePool(w)[0]; w.estates.forEach((e, i) => { e.name = `${list[i % list.length]}’s farm ${LIE[Math.floor(i / list.length)]}`; }); }
const FREED = ['Hilarus', 'Eros', 'Philargyrus', 'Antiochus', 'Nicepor', 'Diphilus', 'Stephanus', 'Pamphilus'];
const nativePool = w => SINGLE[NATIVE[w.geography?.placeId] ?? charterOf(w.options)?.tongue ?? 'oscan'];

/** A new known person. `p` overrides whatever is drawn. */
export function makePerson(w, p) {
  const n = w.constitution.nextPerson++, r = (key, k) => roll(w, `person-${key}`, n, k), sex = p.sex ?? 'm', local = greek(w) ? 'greek' : p.native;
  let name;
  if (local) { const pool = local === 'greek' && greek(w) ? SINGLE.greek : nativePool(w), list = pool[sex === 'm' ? 0 : 1]; name = list[r('name', list.length)]; }
  else { const family = LATIN.family[r('family', LATIN.family.length)]; name = sex === 'f' ? family.replace(/us$/, 'a') : `${LATIN.first[r('first', LATIN.first.length)]} ${family}${p.condition === 'freed' ? ` ${FREED[r('cognomen', FREED.length)]}` : ''}`; }
  const roman = recordOf(w).status === 'latin-colony' ? 'latin' : recordOf(w).status === 'provincial-city' ? 'local' : 'roman';
  const person = { id: `p${n}`, household: `house:p${n}`, name, sex, born: w.day - (28 + r('age', 34)) * YEAR - r('day', YEAR), condition: 'freeborn', citizenship: local && !greek(w) ? 'local' : roman, roles: [],
    skills: Object.fromEntries(SKILLS.map(k => [k, 25 + roll(w, `skill-${k}`, n, 46)])), traits: [TRAITS[r('trait', TRAITS.length)]], where: 'town', since: w.day,
    interest: 'smallholders', standing: 35 + r('standing', 21), ties: { [HOUSE]: r('tie', 41) - 20 }, unit: r('unit', 10), past: [] };
  const { native: _native, ...given } = p; Object.assign(person, structuredClone(given)); // his own list: BROKERS serves every campaign of a session
  while (w.people.some(x => x.name === person.name)) person.name += ['', ' Rufus', ' Niger', ' Varus', ' Paetus', ' Silo', ' Cotta', ' Longus'][1 + w.people.filter(x => x.name.startsWith(person.name)).length % 7];
  w.people.push(person); return person;
}
export const tie = (p, household) => p.household === household ? 90 : p.ties[household] ?? 0;
export function changeTie(p, household, n) {
  if (!p || p.household === household) return;
  p.ties[household] = fit((p.ties[household] ?? 0) + n, -100, 100);
  const keys = Object.keys(p.ties);
  if (keys.length > 10) delete p.ties[keys.filter(k => k !== HOUSE).sort((a, b) => Math.abs(p.ties[a]) - Math.abs(p.ties[b]) || a.localeCompare(b))[0]];
}
export const ageOf = (w, p) => Math.floor((w.day - p.born) / YEAR);
/** What somebody wants is what his kind of property and following wants. */
function interestOf(w, i, n) {
  const mix = divided(w) ? ['old', 'landed', 'old', 'smallholders', 'old', 'traders', 'landed', 'old'] : ['landed', 'smallholders', 'landed', 'traders', 'smallholders', 'landed', 'tenants', 'veterans'];
  return mix[(i + roll(w, 'interest', n, 3)) % mix.length];
}

/** Your kin are people like any others: they can be sent, asked, elected, and they die. Returns those who are no longer there. */
export function syncHouse(w) {
  const house = w.settlement.realm.house, ids = new Set(house.members.map(m => `h${m.id}`)), old = w.people.find(p => p.roles.includes('head'));
  const gone = w.people.filter(p => p.id.startsWith('h') && !ids.has(p.id)); if (gone.length) w.people = w.people.filter(p => !gone.includes(p));
  for (const m of house.members) {
    let p = personOf(w, `h${m.id}`);
    if (!p) {
      p = makePerson(w, { sex: m.sex, household: HOUSE, name: m.name, interest: 'landed', ties: {} });
      p.id = `h${m.id}`; p.born = m.born; p.standing = m.tie === 'head' || m.id === house.head ? 50 : 35;
      if (m.id === house.head && !old) p.skills = { farming: 50, law: 45, war: 45, trade: 40, building: 40, rites: 40, speech: 50 };
    }
    p.name = m.name; p.where = m.service > 0 ? 'army' : 'town';
    p.roles = [...(m.id === house.head ? ['head'] : []), 'kin', ...(m.id === house.head && p.sex === 'm' || p.past.length ? ['council'] : [])];
    // An heir takes over what people thought of the house; his own name is still to make.
    if (m.id === house.head && old && old.id !== p.id) p.standing = fit((old.standing + p.standing * 2) / 3, 0, 100);
  }
  for (const p of gone) depart(w, p, p === old ? personOf(w, you(w)) : null);
  return gone;
}
/** A daughter given in marriage lives in another house, and does not forget yours. */
export function marryOut(w, m, house) {
  const p = personOf(w, `h${m.id}`); if (!p) return; w.constitution.gone[p.id] = p.name;
  Object.assign(p, { id: `p${w.constitution.nextPerson++}`, household: `house:r${house.id}`, roles: ['broker', 'married'], interest: 'women', ties: { [HOUSE]: 70 }, where: 'town' });
}
/** Whoever of yours lives in that house by marriage, or null. */
export const marriedInto = (w, house) => w.people.find(p => p.roles.includes('married') && p.household === `house:r${house.id}`) ?? null;
/** The heads of the rival houses follow the register of houses. */
export function syncRivals(w) {
  for (const h of housesOf(w)) {
    if (h.actor === w.society.player) continue;
    const id = `r${h.id}`; let p = personOf(w, id);
    if (!p) { p = makePerson(w, { household: `house:r${h.id}`, name: h.name, interest: h.trade === 'grain' || h.trade === 'wool' ? 'landed' : 'traders', native: false }); p.id = id; p.standing = fit(40 + h.clients / 3, 30, 60); }
    p.name = h.name; p.born = h.born; p.roles = p.roles.includes('candidate') ? p.roles : ['council', 'candidate'];
    p.condition = h.origin === 'freedman' ? 'freed' : 'freeborn';
  }
  const live = new Set(housesOf(w).map(h => `r${h.id}`)); for (const p of w.people.filter(p => p.id.startsWith('r') && !live.has(p.id))) depart(w, p);
}
/** The heads of houses joined to yours: `kin` by a marriage that still counts, `bound` by a loan not yet run out. */
export function joined(w) {
  const mine = houseOfActor(w, w.society.player), wed = new Set(w.settlement.realm.house.alliances.filter(x => x.until > w.day).map(x => x.actor)), kin = new Set(), bound = new Set();
  for (const h of housesOf(w)) if (h.actor && wed.has(h.actor)) kin.add(`r${h.id}`); else if (h.backs === mine.id && w.day < h.bound) bound.add(`r${h.id}`);
  return { kin, bound };
}
/** Those who sway votes without sitting in the council, each at home in one voting unit. */
const BROKERS = [
  ['smallholders', { roles: ['broker'], title: 'speaks for the near farms' }], ['smallholders', { roles: ['broker'] }], ['tenants', { roles: ['broker'] }], ['tenants', { roles: ['broker'] }],
  ['labourers', { roles: ['broker'] }], ['labourers', { roles: ['broker'] }], ['traders', { roles: ['broker', 'boatman'] }], ['traders', { roles: ['broker', 'dealer'] }],
  ['freed', { roles: ['broker', 'association'], condition: 'freed' }], ['freed', { roles: ['broker'], condition: 'freed' }], ['veterans', { roles: ['broker'] }],
  ['women', { roles: ['broker', 'priestess'], sex: 'f' }], ['women', { roles: ['broker', 'widow'], sex: 'f' }], ['earlier', { roles: ['broker', 'elder'], native: true }], ['earlier', { roles: ['broker'], native: true, sex: 'f' }],
];
export function seedPeople(w) {
  w.people = []; w.constitution.nextPerson = 0;
  syncHouse(w); syncRivals(w);
  const council = Object.values(recordOf(w).bodies).find(b => b.kind === 'council' && b.filledBy !== 'own-custom'), seats = Math.min(24, council?.size ?? 12) - w.people.filter(p => p.roles.includes('council')).length;
  for (let i = 0; i < seats; i++) makePerson(w, { roles: ['council'], interest: interestOf(w, i, i), where: i % 4 === 3 ? 'country' : 'town' });
  BROKERS.forEach(([interest, { title: _title, ...p }], i) => makePerson(w, { interest: divided(w) && i < 2 ? 'old' : divided(w) && i < 4 ? 'new' : interest, unit: i % 10, ...p }));
}
/** What is owed to a man’s heirs, and by them: goods and money. That he would stand by somebody was his word alone. */
const INHERITED = Object.freeze(['seed', 'loan', 'rescue']);
/** Somebody dies, goes home or runs away. His name stays with what he did here, and what is open with him passes to his heir or ends. The heir of a house takes over its word as well. */
export function depart(w, gone, heir = null) {
  const g = w.constitution, whole = !!heir && gone.household === HOUSE; g.gone[gone.id] = gone.name; w.people = w.people.filter(p => p !== gone);
  for (const o of w.obligations) if (o.settled === null) for (const side of ['debtor', 'creditor']) if (o[side] === gone.id) { if (heir && (whole || INHERITED.includes(o.kind))) o[side] = heir.id; else o.settled = w.day; }
  if (heir) for (const x of [...g.estate.loans, ...g.estate.shops]) if (x.person === gone.id) x.person = heir.id;
}
/** Yearly: people age and die; their places in the council are filled at the next count. */
export function peopleYear(w, ctx) {
  for (const p of [...w.people]) {
    if (/^[hr]/.test(p.id) || p.roles.includes('roman')) continue;
    const age = ageOf(w, p), risk = age < 50 ? 12 : age < 60 ? 35 : age < 70 ? 80 : 180;
    if (roll(w, 'person-death', w.day * 128 + Number(p.id.slice(1)), 1000) >= risk) continue;
    w.people = w.people.filter(x => x !== p);
    const heir = p.condition === 'enslaved' || p.roles.includes('household') || p.roles.includes('married') ? null : makePerson(w, { roles: p.roles, interest: p.interest, household: p.household, unit: p.unit, sex: p.sex, native: p.citizenship === 'local', ties: Object.fromEntries(Object.entries(p.ties).map(([k, v]) => [k, Math.trunc(v / 2)])) });
    if (heir) heir.born = w.day - (22 + roll(w, 'heir-age', w.day + Number(heir.id.slice(1)), 14)) * YEAR;
    depart(w, p, heir);
    // Friends remember one another in their wills, and heirs look at the last tablet twice.
    if (heir && tie(p, HOUSE) >= 35 && p.standing >= 40 && roll(w, 'legacy-left', w.day + Number(p.id.slice(1)), 2)) ctx.open('legacy', { dead: p.name, heir: heir.id, sum: 60 + roll(w, 'legacy-sum', w.day, 90), forged: roll(w, 'legacy-forged', w.day, 3) === 0 });
    if (p.roles.includes('council') || Math.abs(tie(p, HOUSE)) >= 30) ctx.report('politics', `${p.name} has died`, heir ? `${heir.name} takes over his friends and his quarrels.`.replace('his friends and his', p.sex === 'f' ? 'her friends and her' : 'his friends and his') : 'The household buries one of its own.');
  }
}

/** What somebody without an office is here. */
const PARTS = Object.freeze({ roman: 'sent from Rome', struck: 'no longer in the council', association: 'speaks for an association' });
export const partOf = p => { const r = p.roles.find(r => !['broker', 'freed'].includes(r)); return PARTS[r] ?? r ?? 'known in the town'; };
/** What a tie, or a name, amounts to in words. */
export const feeling = v => v >= 45 ? 'a friend' : v >= 15 ? 'well disposed' : v > -15 ? 'neutral' : v > -45 ? 'cool' : 'an enemy';
export const standingWord = v => v >= 70 ? 'highly respected' : v >= 55 ? 'respected' : v >= 40 ? 'of ordinary standing' : v >= 25 ? 'of doubtful standing' : 'in bad repute';

// ── Obligations: who owes whom, for what, and who knows ──
export function owe(w, debtor, creditor, kind, { caseId = null, open = false, due = null } = {}) {
  const o = { id: w.constitution.nextDebt++, debtor, creditor, kind, caseId, public: open, due, settled: null };
  w.obligations.push(o);
  if (w.obligations.length > 256) w.obligations.splice(Math.max(0, w.obligations.findIndex(x => x.settled !== null)), 1);
  return o;
}
export const debtsOf = (w, person) => w.obligations.filter(o => o.settled === null && (o.debtor === person || o.creditor === person));
export function settle(w, o) { o.settled = w.day; }
/** Promises that are kept or broken on the day on which they are asked for (`standBy`), and lapse if nobody asks. */
const ASKED_FOR = ['support', 'vote'];
/** Somebody who has your word brings something before the council: now it is seen what your word was worth. `stood` is what you did: for him, against him, or nothing. Returns what is said of it, or null when you owed him nothing. */
export function standBy(w, creditor, debtor, stood) {
  const o = w.obligations.find(o => o.settled === null && o.debtor === debtor && o.creditor === creditor && ASKED_FOR.includes(o.kind)), p = personOf(w, creditor), d = personOf(w, debtor); if (!o || !p || !d) return null; o.settled = w.day;
  because(w, stood > 0 ? `you stood by ${p.name}, as you had promised` : `${p.name} had your word, and you ${stood < 0 ? 'spoke against him' : 'said nothing'}`, () => { changeTie(p, d.household, stood > 0 ? 8 : -30); d.standing = fit(d.standing + (stood > 0 ? 1 : o.public ? -4 : -2), 0, 100); }); return stood > 0 ? 'kept' : 'broken';
}
/** Whether somebody has your word that you will stand by him. */
export const hasYourWord = (w, id) => w.obligations.some(o => o.settled === null && o.debtor === you(w) && o.creditor === id && ASKED_FOR.includes(o.kind));
/** Promises left past their day are remembered, and their witnesses talk. */
export function obligationsDay(w, ctx) {
  for (const o of w.obligations) if (o.settled === null && o.due !== null && w.day > o.due) {
    o.settled = w.day; if (ASKED_FOR.includes(o.kind)) continue;                   // he never asked, and does not hold it against anybody
    const p = personOf(w, o.creditor), d = personOf(w, o.debtor); if (!p || !d) continue;
    because(w, `a promise to ${p.name} was not kept`, () => { changeTie(p, d.household, -30); d.standing = fit(d.standing - (o.public ? 4 : 1), 0, 100); });
    if (o.debtor === you(w)) ctx.report('politics', `A promise to ${p.name} is not kept`, `You had promised: ${KINDS[o.kind] ?? o.kind}. The day has passed.`, 'significant');
  }
}
export const KINDS = Object.freeze({ support: 'to stand by him when he asks', vote: 'a vote in the council', seed: 'seed lent, to be returned after the harvest', patronage: 'to receive his son as a client', surety: 'to stand surety', loan: 'money lent without a tablet', freedom: 'freedom', word: 'a word to the magistrate', rescue: 'the price of a rescue' });
export { bodyDef };
