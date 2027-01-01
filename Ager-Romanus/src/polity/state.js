// The government of a town as its record describes it (content/constitutions), and the few facts a campaign adds to it:
// who holds what, since when, and under which decree. No town's politics are written in code.
import DATA from '../../content/constitutions/constitutions.json' with { type: 'json' };
import NAMED from '../../content/constitutions/holders.json' with { type: 'json' };
import { lower } from '../kernel.js';
import { affairsIn, AFFAIRS } from './check.js';

export { AFFAIRS };
export const CONSTITUTION_REVISION = 'constitution-v1';
export const YEAR = 360;
export const SOURCES = DATA.sources, RECORDS = DATA.constitutions;
const BY_ID = new Map(RECORDS.map(c => [c.id, c]));
/** Whether a campaign is governed by a constitution. */
export const governed = w => !!w.constitution;
/** The record of an opening. An imagined colony has one for each charter. */
export function recordFor({ scenario, founding }, startBCE, content = null) {
  // An imagined town has one record for each kind, whatever the year.
  if (founding) return RECORDS.find(c => c.scenario === (founding.charter === 'citizen' ? scenario : `${scenario}-${founding.charter}`)) ?? null;
  return [...RECORDS, ...(content?.government?.constitutions ?? [])].find(c => c.scenario === scenario && c.startBCE === startBCE) ?? null;
}
/** The record in force: the game's own, or one that came with a content pack. */
export const recordOf = w => BY_ID.get(w.constitution.id) ?? w.content.government.constitutions.find(c => c.id === w.constitution.id);
export const sourceOf = (w, id) => SOURCES[id] ?? w.content.government?.sources[id] ?? null;
export const phaseOf = w => recordOf(w).phases[w.constitution.phase];
/** Names the sources give for the first holders of an office in a phase. */
/** The holders whom the sources name: a list, or for a yearly command one man for each year BCE. The praetors of Hither Spain follow Livy from 32.28 to 41.1. */
export const namedHolders = (id, phase, office, year) => { const named = NAMED[id]?.[phase]?.[office] ?? []; return Array.isArray(named) ? named : named[year] ? [named[year]] : []; };
const IN_FORCE = new WeakMap();
/** The fifteen affairs as they are settled today. */
export function affairs(w) {
  const phase = phaseOf(w); if (!IN_FORCE.has(phase)) IN_FORCE.set(phase, Object.freeze(affairsIn(recordOf(w), w.constitution.phase)));
  return IN_FORCE.get(phase);
}
export const isOffice = (w, id) => Object.hasOwn(recordOf(w).offices, id);
export const officeDef = (w, id) => recordOf(w).offices[id];
export const bodyDef = (w, id) => recordOf(w).bodies[id];
/** The word the evidence allows for an office or a body. */
export const titleOf = (w, id) => { const o = officeDef(w, id); return o ? o.title.text ?? o.title.generic : bodyDef(w, id)?.name ?? id; };
/** A title inside a sentence: offices lose their first capital, bodies only that of their article. */
export const titleIn = (w, id) => titleOf(w, id).replace(isOffice(w, id) ? /^./ : /^(The|A)(?= )/, x => x.toLowerCase());
/** The same with an article: a commissioner from Rome, an aedile, the council. */
export const withArticle = t => /^(the|an?) /i.test(t) ? t : `${/^[aeiou]/i.test(t) ? 'an' : 'a'} ${t}`;
export const yearNow = w => w.startYearBCE - Math.floor(w.day / YEAR);

/** Those whose yes a proposal needs, in their order. Where leading men without office bring a thing forward, their own table comes first; what somebody pays for himself needs nobody else. */
export function table(w, affair, fund = 'public') {
  const { propose, decide } = affairs(w)[affair], own = propose.filter(id => bodyDef(w, id)?.filledBy === 'notables' && !decide.includes(id));
  return own.length ? fund === 'family' ? own : [...own, ...decide] : decide;
}

// ── People in office ──
// The roster is small, but a day repeatedly asks about the same people.
// A promotion, death or transfer may replace the list or reorder it in place.
const positions=new WeakMap();
export function personOf(w,id){
  const people=w.people;
  let slots=positions.get(people);
  if(!slots)positions.set(people,slots=new Map());
  const i=slots.get(id);
  if(i!==undefined && people[i]?.id===id)return people[i];
  for(let k=0;k<people.length;k++)if(people[k].id===id){
    if(slots.size>2*people.length)slots.clear();
    slots.set(id,k);
    return people[k];
  }
  return null;
}
/** Whether an id is that of a person, still here or not: a letter and a number. */
export const isPerson = id => /^[a-z]\d+$/.test(id ?? '');
/** Whoever has died or gone away is still known by his name where something that he did is told. Saves from before 6.4 did not keep it. */
export const nameOf = (w, id) => personOf(w, id)?.name ?? w.constitution.gone[id] ?? (isPerson(id) ? 'somebody who is no longer here' : id ? titleOf(w, id) : '');
/** You are the head of your house, whoever that is today. */
export const you = w => `h${w.settlement.realm.house.head}`;
export const player = w => w.society.actors.find(a => a.id === w.society.player);
export function purse(w) {
  const { group } = player(w);
  return w.society.groups.find(g => g.id === group);
}
export const HOUSE = 'house:you';
export const holdersOf = (w, office) => w.constitution.offices[office] ?? [];
export const holds = (w, person, office) => holdersOf(w, office).some(h => h.holder === person);
export const officesOf = (w, person) => Object.keys(w.constitution.offices).filter(o => holds(w, person, o));
/** Offices of the present phase that decide something and that you hold. */
export const yourOffices = w => officesOf(w, you(w));
/** Whether somebody is in the town today. */
export const inTown = (w, id) => id === you(w) ? !w.peers?.visit : personOf(w, id)?.where === 'town';
export const councillors = w => w.people.filter(p => p.roles.includes('council'));
export const councilId = w => phaseOf(w).bodies.find(b => bodyDef(w, b).kind === 'council' && bodyDef(w, b).filledBy !== 'own-custom') ?? null;
export const voters = w => phaseOf(w).bodies.find(b => ['assembly', 'meeting'].includes(bodyDef(w, b).kind)) ?? null;
/** Whether the leading men sit in council. Where they do not, and a meeting decides, the pages name the meeting. */
export const inCouncil = w => !w.constitution || !!councilId(w) || !voters(w);
export const assembled = w => inCouncil(w) ? 'the council' : titleIn(w, voters(w));
/** What one of the leading men is called there, and what several are. */
export const notables = w => inCouncil(w) ? ['councillor', 'councillors'] : ['leading man', 'leading men'];
// These foundations distinguish the colonial roll from occupation. Preserve the
// mixed electorates of earlier campaigns and their journals.
export function colonialRoll(w) {
  const id = w.options?.scenario;
  if (id !== 'tarracina-329' && id !== 'fregellae-328') return null;
  return BY_ID.get(id).status === 'latin-colony' && !w.settlement?.realm?.municipium ? 'latin' : 'roman';
}
function inAssembly(w, person) {
  const p = personOf(w, person), roll = colonialRoll(w);
  if (!roll) return p?.citizenship !== 'none';
  return p?.citizenship === roll && p.sex === 'm' && w.day - p.born >= 17 * YEAR && p.condition !== 'enslaved' && !p.roles.includes('roman');
}
/** What an actor may do in an affair: any one name in `propose`, `carryOut` or `block` may act, every name in `decide` must agree. */
export function rights(w, person, affair) {
  const a = affairs(w)[affair], held = officesOf(w, person), has = list => list.some(x => held.includes(x));
  const sits = x => bodyDef(w, x)?.kind === 'council' && bodyDef(w, x).filledBy !== 'own-custom' ? !!personOf(w, person)?.roles.includes('council') : ['assembly', 'meeting'].includes(bodyDef(w, x)?.kind) && inAssembly(w, person);
  return {
    propose: has(a.propose) || a.propose.some(sits), carry: has(a.carryOut) || a.carryOut.some(x => ['meeting', 'assembly'].includes(bodyDef(w, x)?.kind) && sits(x)),
    alone: a.decide.length === 1 && held.includes(a.decide[0]), decides: has(a.decide), votes: table(w, affair).some(sits),
    // An office named in its own affair's `block` means a fellow holder, not the man himself.
    block: a.block.some(x => held.includes(x) ? !a.carryOut.includes(x) || holdersOf(w, x).length > 1 : bodyDef(w, x)?.filledBy !== 'notables' && sits(x)),
  };
}
/** The first person who can act in one step of an affair, other than `not`. */
export function actorFor(w, ids, not = null) {
  for (const id of ids) if (isOffice(w, id)) { const h = holdersOf(w, id).find(x => x.holder !== not && inTown(w, x.holder)) ?? holdersOf(w, id).find(x => x.holder !== not); if (h) return h.holder; }
  return null;
}
/** A title with "the" before it, whatever it begins with. */
export const theTitle = (w, id) => titleIn(w, id).replace(/^(?!the |an? )/, 'the ');
/** Whoever it is, inside a sentence: a person by name, an office or a body with its article. */
export const nameIn = (w, id) => personOf(w, id) || !id || isPerson(id) ? nameOf(w, id) : theTitle(w, id);
/** Who settles an affair, in words: "the council", "the chief magistrate Lucius Titius", and only his name if his office is `named` before. */
export function whoDecides(w, affair, named = []) {
  const ids = affairs(w)[affair].decide;
  if (!ids.length) return 'nobody here';
  return ids.map(id => isOffice(w, id) && holdersOf(w, id)[0] ? `${named.includes(id) ? '' : `${theTitle(w, id)} `}${nameOf(w, holdersOf(w, id)[0].holder)}` : theTitle(w, id)).join(' and ');
}
/** The name of a district after another word: “river farms”, but “Crathis farms”. */
export const afterWord = name => /^(?:Trebia|Natiso|Arar|Iberian|Crathis|Sybaris|Macra)\b/.test(name) ? name : lower(name);
/** The name of a district inside a sentence: “the river farms”, “the farms beyond the lagoon”, “Val d’Oro”. */
export const placeIn = name => name.startsWith('The ') ? `the ${name.slice(4)}` : name.startsWith('Beyond ') ? `the farms b${name.slice(1)}` : name.startsWith('Val ') ? name : `the ${afterWord(name)}`;
/** Whoever has a matter on his table, in words. */
export const ownerName = (w, id) => personOf(w, id)?.name ?? (isOffice(w, id) || bodyDef(w, id) ? theTitle(w, id) : 'somebody else');
/** Whether a verb after `whoDecides` is in the plural: several who must agree, or a body named in the plural (the decurions, the colonists). */
const several = (w, affair) => { const ids = affairs(w)[affair].decide; return ids.length > 1 || ids.length === 1 && !isOffice(w, ids[0]) && many(theTitle(w, ids[0])); };
/** Whether a body is named in the plural. */
/** A district and its verb, as a sentence begins: “The hill slopes are”, “Val d’Oro is”. */
export const placeIs = name => { const n = name.startsWith('Beyond ') ? `The farms b${name.slice(1)}` : name; return `${n} ${/^(?:The (?:far )?)?farms\b|s$/i.test(n) ? 'are' : 'is'}`; };
export const many = title => /^the .*s$/i.test(title.split(/ (?:of|in|at) /)[0]);
/** Whether an affair is settled by one office, and you hold it. */
export const yourCall = (w, affair) => { const [id, more] = affairs(w)[affair].decide; return !!id && !more && isOffice(w, id) && holdersOf(w, id)[0]?.holder === you(w); };
/** The same as a clause: "the council decides", "the decurions decide", or "you decide" where it is your office alone. */
export const settles = (w, affair, verb = 'decide', named) => yourCall(w, affair) ? `you ${verb}` : `${whoDecides(w, affair, named)} ${verb}${several(w, affair) ? '' : 's'}`;
/** Why somebody without the office cannot do a thing: whose it is. Null in a town that one magistrate rules by himself, which keeps its own words. */
export function notYours(w, affair) {
  if (!w.constitution) return null;
  const a = affairs(w)[affair]; if (!a.decide.length && !a.carryOut.length) return 'Nobody here does this.';
  if (a.decide.length === 1 && a.carryOut.includes(a.decide[0])) return `This is for ${whoDecides(w, affair)}.${instead(w, affair)}`;
  return `${a.carryOut.length ? `This is for ${a.carryOut.map(id => theTitle(w, id)).join(' or ')}` : 'Nobody here does this'}; ${settles(w, affair, 'decide', a.carryOut)}.${instead(w, affair)}`;
}
/** What somebody who may not do a thing can do about it. */
export function instead(w, affair) {
  if (rights(w, you(w), affair).propose) return ' You may propose it.';
  const near = affairs(w)[affair].propose.filter(id => isOffice(w, id)).flatMap(id => holdersOf(w, id)).map(h => h.holder).find(id => id !== you(w) && inTown(w, id));
  return near ? ` Ask ${nameOf(w, near)} to bring it.` : '';
}
export const AFFAIR_NAMES = Object.freeze({ spend: 'Public money', works: 'Public works', lease: 'Public land', market: 'Market and dealers', tax: 'Special levies', coin: 'Coinage', levy: 'Soldiers for Rome', alarm: 'Defence of the town', foreign: 'War, peace and envoys', justice: 'Lawsuits', capital: 'Trials for life or property', elections: 'Elections', census: 'The rolls', admission: 'New settlers', rites: 'Rites and festivals' });
/** The name of an affair inside a sentence. */
export const affairIn = id => AFFAIR_NAMES[id].replace(/^./, x => x.toLowerCase());
/** A duty is in force only while the one it is owed to is there. */
export const dutiesNow = w => recordOf(w).duties.filter(d => phaseOf(w).offices.includes(d.owedTo) || phaseOf(w).bodies.includes(d.owedTo));
/** Integers only, and never outside a range. */
export const fit = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(x)));
