import { economy } from '../economy-engine.js';
import { rulesOf } from '../civic-engine.js';
// The desk: matters with one owner each, the people you leave them to, and the hours of a day. Whatever is not yours
// belongs to somebody, and he settles it whether you look at it or not.
import { tally } from '../number-words.js';
import { roll, settledAs, upper } from '../kernel.js';
import { HOUSE, affairs, bodyDef, councillors, fit, holdersOf, inCouncil, inTown, isOffice, isPerson, nameOf, officesOf, many, nameIn, ownerName, personOf, rights, you } from './state.js';
import { changeTie, owe, tie } from './people.js';
import { MATTERS, affairOfPetition } from './matters.js';
import { carrier, execute } from './government.js';
import { left, no, openDecrees, opinion } from './decrees.js';
import { memberOf } from './familia.js';
import { seenAt } from './renown.js';
import { changed, keep, maySettle, ruleFor } from './custom.js';
import { judged } from './regard.js';
import { contingent, lirisMuster } from '../settlement-world.js';
import { monthlyUpkeep } from '../civic-costs.js';
import { sources } from './voice.js';
import { vouches } from '../citations.js';
import { REALM_PETITIONS } from '../realm.js';
import { because } from './reasons.js';
import { hearing, persuaded, reckoned, record, sentTo, wordTaken } from './answers.js';
import { answered, note, opening, stale, tell, words } from './tales.js';
import { CALLERS } from './callers.js';
import { PETITION_SIGHTS, SIGHTS } from './sights.js';
import { callToArms, partSource } from './raids.js';
import { deed, fades, suffers, thanked } from './absence.js';
import { PURPOSES } from './purposes.js';
import { TOWN_MATTERS } from './matters-town.js';
import { STORY_MATTERS } from './matters-stories.js';
import { FIRST_DAYS_MATTERS, firstDays, firstDaysStill } from './first-days.js';
import { PRIVATE_MATTERS, privateDay } from './private-matters.js';
import { AFTERMATHS } from './aftermath.js';

/** Where petitions are heard. */
const hall = w => inCouncil(w) ? 'The council house' : 'The forum';

const gov = w => w.constitution;
// ── The day ── four parts: dawn, morning, afternoon, evening. Costs are whole parts, taken when something begins.
export const PARTS = Object.freeze(['Dawn', 'Morning', 'Afternoon', 'Evening']);
const DAY = PARTS.length;
function occupied(w, person, day) {
  let mask = 0;
  for (const a of w.agenda) if (a.person === person && a.day === day) mask |= ((1 << a.parts) - 1) << a.part;
  return mask;
}
/** Four bits for the four parts of the day. Longer acts need consecutive whole days. */
export function slot(w, person, day, parts) {
  if (parts > DAY) { for (let left = parts, d = day; left > 0; left -= DAY, d++) if (occupied(w, person, d)) return -1; return 0; }
  return rulesOf(w).civic_slot(occupied(w, person, day), parts);
}
export function freeParts(w, person = you(w), day = w.day) {
  let n = DAY;
  for (let bits = occupied(w,person,day); bits; bits &= bits-1) n--;
  return n;
}
/** Sets an act down. What is to be done then (`order`) goes with the first day of it. */
export function book(w, person, day, parts, act, caseId = null, order = null) {
  for (let left = parts, d = day; left > 0; left -= DAY, d++) w.agenda.push({ person, where: 'town', day: d, part: slot(w, person, d, Math.min(left, DAY)), parts: Math.min(left, DAY), act, caseId, order: d === day ? order : null });
  if (w.agenda.length > 128) w.agenda.splice(0, w.agenda.length - 128);
}
/** The first day from today on which an act fits. */
export function firstFree(w, person, parts, within = 6) { for (let d = w.day; d <= w.day + within; d++) if (slot(w, person, d, parts) >= 0) return d; return -1; }
/** So many parts, said in words. */
export const partsWord = n => n > DAY ? `${n / DAY} whole days` : n === DAY ? 'the whole day' : n === 1 ? 'one part of the day' : `${tally(n, 'parts')} of the day`;
/** What the ordinary orders cost of your day. Anything else is done by a word in passing. */
const HOURS = Object.freeze({ 'civic.speech': 4, 'games.open': 4, 'battle.fight': 4, 'battle.pursue': 4, 'caller.deal': 2, 'envoy.receive': 2, 'civic.answer': 2, 'civic.case': 2, build: 2, field: 2, furrow: 2, decide: 2, 'society.resolveDispute': 4, 'realm.dedicate': 2, 'board.open': 1 });
const ONCE = new Set(['build', 'field', 'furrow']);
export function hoursOf(w, c) { const n = c.type === 'battle.fight' && w.constitution.raid?.line ? 0 : HOURS[c.type] ?? 0; return n && ONCE.has(c.type) && w.agenda.some(a => a.person === you(w) && a.day === w.day && a.act === c.type) ? 0 : n; }

// ── Matters ──
const TALES = Object.entries({ ...CALLERS, ...TOWN_MATTERS, ...STORY_MATTERS });
// Tales are scheduled by tell(), and their opens() always returns false. These may come on any day.
const DATED = TALES.filter(([, m]) => m.dated || m.chain);
const DAILY = Object.entries(MATTERS).filter(([, m]) => !m.tale);
/** A matter by its kind, out of the catalogue of the town or of what people bring for themselves; undefined where there is none. */
export const matterOf = kind => [MATTERS, PRIVATE_MATTERS, AFTERMATHS, FIRST_DAYS_MATTERS].find(m => Object.hasOwn(m, kind))?.[kind];
export const matter = c => c.kind === 'petition' ? null : matterOf(c.kind);
const stepOf = c => matter(c)?.steps?.[c.step] ?? matter(c);
const petitionOf = (w, c) => c.kind === 'petition' ? w.decisions.find(d => d.id === c.data.decision) ?? null : null;
/** What can be done: a fixed list, or one made from the matter itself (the bids for a contract). */
const optionsOf = (w, c, s = stepOf(c)) => typeof s.options === 'function' ? s.options(w, c) : s.options;
/** What comes of an answer to a caller is told afterwards, by the one who came. Before it you see what it costs. */
const paid = o => { const leans = paysFor(o.leans); return leans === o.leans ? o : { ...o, leans }; };
/**
 * Of the other matters, the answers whose sentence names a price, a risk or a term: these are known before one chooses. What
 * every other sentence tells is what came of it, and is read afterwards.
 */
const KNOWN = new Set(('guardian/near guardian/far legacy/fight divorce/end divorce/keep own-count/less creditors/field creditors/patron temple-loan/borrow last-gate/leave last-gate/buy coinage/light river-moves/black cistern-contract/cheap audit/open approval/back spokesman/promise receipts/send billets/receipt hearing/settlers hearing/men hearing/guard dry-week/hire charge/exile command-gap/marcius command-gap/fonteius tithe/go tithe/write exemption/senate refuse-rome/speak consul-orders/slow members-or-tenants/enrol accusation/deny accusation/first false-wreck/rich serapis/let who-reads/self who-reads/haruspex who-reads/priest kiln-smoke/move muster/stand ships-owed/ships ships-owed/old empty-farm/buy rising/promise seed-ship/shed seed-ship/beach seed-ship/usual seed-ship/surety seed-ship/advance chest-short/favour taken/wait fevers/move plot/plough two-waters/plan last-gate/praetor dry-week/own audit/summary taken/pay seed-ship/decline').split(' '));
const untold = o => o.closed ? o : { ...o, text: '', after: o.text };
/** How firmly a petition stands: its passages tell part of it, unless it may come to any town or they only tell of something like it. */
const firmness = (kind, source) => { const p = REALM_PETITIONS[kind]; return p && !p.town && !p.yearBCE || !vouches(source) ? 'inferred' : 'partly'; };
/** Where a matter is about, as its step says or the whole of it. */
const placeName = (w, c) => { const place = stepOf(c).place ?? matter(c).place; return typeof place === 'function' ? place(w, c) : place; };
export function view(w, c) {
  if (c.kind === 'petition') { const d = petitionOf(w, c); const [said, source] = d ? sources(d.text) : []; return d && { title: d.title, text: said, place: hall(w), source: source || null, sure: firmness(d.kind, source), fallback: 'It is settled without you.', options: d.choices.map(x => ({ id: x.id, label: x.label, text: x.description })) }; }
  const m = matter(c), s = stepOf(c); return { title: s.title(w, c), text: opening(w, c, s.text), place: placeName(w, c), where: m.where?.(w, c), source: partSource(c) ?? (typeof m.source === 'function' ? m.source(w, c) : m.source), fallback: ending(w, c, s), grave: !!m.grave, options: optionsOf(w, c, s).map(x => paid(m.tale || m.afterwards || Array.isArray(s.options) && !KNOWN.has(`${c.kind}/${x.id}`) ? { ...untold(x), narrated: !m.tale } : x)) };
}
/** An answer that takes no part of the day by itself. */
const light = (w, c, id) => c && c.kind !== 'petition' && optionsOf(w, c).some(o => o.id === id && o.light);
/** Somebody who has come to you: you need not go anywhere to hear him. */
export const atHome = c => { const home = matter(c)?.home; return typeof home === 'function' ? home(c) : !!home; };
/** What happens if nobody does anything, in words. */
const ending = (w, c, s) => typeof s?.fallback === 'function' ? s.fallback(w, c) : s?.fallback;
const affairNow = (w, c) => stepOf(c)?.affair ?? c.affair;
/** What was chosen in a settled matter, in the words of the choice; a contract is told by the man who got it, whose bid the money left would no longer allow. */
export function chosen(w, c) {
  const id = c.outcome.option, x = id.startsWith('bid-') && gov(w).contracts.find(q => q.id === c.data.contract), bid = x?.bids?.[+id.slice(4)];
  return bid ? `${nameOf(w, bid.person)}, for ${tally(bid.price.toLocaleString('en'), 'coins')}` : c.data.answer ?? view(w, c)?.options.find(o => o.id === id)?.label ?? id.replaceAll('-', ' ');
}
/** Whose door it lies at: whoever decides the affair, or your own when it is your house’s. */
function ownerOf(w, affair, avoid = null, keep = null) {
  if (affair === 'house' || affair === 'social') return you(w);
  const a = affairs(w)[affair], step = a.decide[0] ?? a.carryOut[0]; if (!step) return you(w);
  if (!isOffice(w, step)) {
    // A body meets when it is called: small things are left to those who carry its decrees out.
    const hands = a.carryOut.filter(x => isOffice(w, x)); return bodyDef(w, step).kind === 'council' && hands.length ? holder(w, hands, avoid, keep) ?? step : step;
  }
  return holder(w, [step], avoid, keep) ?? step;
}
/** Of two holders with the same right, whoever has it in hand already (`keep`), or the one with less on his table; in the first days you. */
function holder(w, ids, avoid, keep) {
  const list = ids.flatMap(id => holdersOf(w, id)).map(h => h.holder).filter(p => p !== avoid && inTown(w, p)), load = p => w.desk.cases.filter(c => c.state !== 'settled' && c.owner === p).length;
  if (list.includes(keep)) return keep; if (firstDaysStill(w) && list.includes(you(w))) return you(w);
  return list.sort((a, b) => load(a) - load(b) || (roll(w, 'door', w.day, 2) ? 1 : -1) * a.localeCompare(b))[0] ?? null;
}
/** What there is to be seen in a matter as it stands, and nobody tells: the facts of its own, or the one in sights.js. */
function toSee(w, c) {
  if (c.kind === 'petition' && lirisMuster(w, c.data.kind)) return [{ id: `${c.step}.v`, claim: 'A man by the gate is tightening the thong on his shield.' }];
  const own = (c.kind === 'petition' ? [] : stepOf(c)?.facts?.(w, c) ?? []).flatMap((f, i) => f.seen ? [{ id: `${c.step}.${i}`, claim: f.claim }] : []), at = c.data.stage ?? c.step;
  const sight = own.length ? null : c.kind === 'petition' ? PETITION_SIGHTS[c.data.kind] : c.kind === 'street' ? SIGHTS[`street/${c.data.site}`] : SIGHTS[`${c.kind}/${at}`] ?? SIGHTS[c.kind];
  return sight ? [{ id: `${c.step}.v`, claim: sight }] : own;
}
const unseen = (w, c) => toSee(w, c).filter(f => !c.facts.some(x => x.id === f.id));
/** Whether it is worth going: there is something that nobody has told you, or an answer that only somebody there can give. */
export const worthGoing = (w, c) => !c.seen && (unseen(w, c).length > 0 || (view(w, c)?.options ?? []).some(o => o.present));
/** What you saw yourself in the step it has reached. */
export const seenByYou = (w, c) => c.facts.filter(f => f.seenBy === you(w) && f.id.startsWith(`${c.step}.`));
/** A petition that was withdrawn during the day takes its matter with it, though the desk is cleared only at night. */
export const openCases = w => w.desk.cases.filter(c => c.state !== 'settled' && (c.kind !== 'petition' || petitionOf(w, c)));
export const isYours = (w, c) => c.owner === you(w);
/** Matters another settles and you may speak to. */
export const mayspeak = (w, c) => { const a = affairNow(w, c); return a !== 'house' && !isYours(w, c) && (personOf(w, you(w))?.roles.includes('council') || rights(w, you(w), a).propose || gov(w).phase === 'roman-rule'); };
export function open(w, kind, data, ctx, scene = null) {
  const m = matterOf(kind), cause = `${kind}:${w.day}`; if (w.desk.cases.some(c => c.state !== 'settled' && c.kind === kind)) return null;
  const c = { id: `case-${gov(w).nextCase++}`, kind, affair: m.steps ? m.affair : m.affair, cause, petitioner: null, owner: '', place: '', opened: w.day, due: w.day + (m.steps?.[0].days ?? m.days ?? 12), fallback: '', households: [], witnesses: [], facts: [], state: 'open', outcome: null, step: 0, seen: false, word: null, data: { ...(m.data?.(w) ?? {}), ...data, ...scene } };
  c.place = placeName(w, c); note(w, kind, scene?.stage);
  c.petitioner = Object.values(c.data).find(v => typeof v === 'string' && personOf(w, v)) ?? null; c.witnesses = Object.values(c.data).filter(v => typeof v === 'string' && personOf(w, v)).slice(0, 4);
  place(w, c); trim(w); w.desk.cases.push(c); announce(w, c, ctx); return c;
}
// Whoever is charged answers for himself, whoever may judge him.
function place(w, c) { const s = stepOf(c), hand = matter(c).chain ? w.desk.cases.findLast(x => x !== c && x.kind === c.kind)?.owner : null; c.owner = c.kind === 'charge' ? you(w) : ownerOf(w, affairNow(w, c), null, hand); c.fallback = ending(w, c, s) ?? c.fallback; const facts = s?.facts?.(w, c) ?? []; for (const [i, f] of facts.entries()) if (!f.seen) c.facts.push({ id: `${c.step}.${i}`, claim: f.claim, heardFrom: f.from ? c.data[f.from] ?? null : null, seenBy: null, day: w.day }); }
function announce(w, c, ctx) { if (isYours(w, c)) { w.constitution.lastCall = w.day; const v = view(w, c); ctx.report('politics', v.title, v.text, v.grave ? 'urgent' : 'significant'); } }
const trim = w => { while (w.desk.cases.length > 63) { const i = w.desk.cases.findIndex(c => c.state === 'settled'); w.desk.cases.splice(i < 0 ? 0 : i, 1); } };
/** A petition of the older modules becomes a matter with an owner. */
function openPetition(w, d, ctx) {
  const affair = affairOfPetition(w, d.kind), c = { id: `case-${gov(w).nextCase++}`, kind: 'petition', affair, cause: `${d.kind}:${w.day}`, petitioner: null, owner: ownerOf(w, affair), place: hall(w), opened: w.day, due: Math.min(d.expires - 2, d.kind === 'threat' ? Math.max(w.day + 1, w.settlement.world.threats[0].arrives - 3) : Infinity, w.day + (affair === 'house' ? 20 : 10 + roll(w, 'petition-due', w.day, 8))), fallback: 'It is settled without you.', households: [], witnesses: [], facts: [], state: 'open', outcome: null, step: 0, seen: false, word: null, data: { decision: d.id, kind: d.kind, title: d.title } };
  trim(w); w.desk.cases.push(c); return c;
}
/** Two people in the same matter who both hold your word: nobody but you can break one of them. */
const collides = (w, c) => { const owed = c.witnesses.filter(id => w.obligations.some(o => o.settled === null && o.debtor === you(w) && o.creditor === id)); return owed.length > 1 ? owed : null; };
/** What an answer costs, whether the matter carries its own figures or is one of the older petitions. */
const priced = (w, c, o, ctx) => c.kind === 'petition' ? { ...o, ...(({ coins = 0, grain = 0, cost }) => ({ coins: coins || cost?.coins || 0, grain: grain || cost?.grain || 0 }))(ctx.choice(c.data.kind, o.id) ?? {}) } : o;
/** A question you have already answered is answered in the same way, unless something in it has changed. */
function byCustom(w, c, ctx) {
  const r = ruleFor(w, c), v = r && view(w, c); if (!r || c.data.changed || !maySettle(c, v, matter(c))) return false;
  const o = v.options.find(x => x.id === r.option && !x.present), full = o && priced(w, c, o, ctx), why = changed(w, c, r, full) ?? (collides(w, c) ? 'You have given your word to both sides.' : null) ?? (optionIssue(w, c, o.id, ctx) || (o.family ?? 0) > ctx.purse(w).wealth ? 'It cannot be paid for now.' : null);
  if (why) { c.data.changed = `You used to answer: “${r.label}”. ${why}`.slice(0, 260); return false; }
  settleCase(w, c, o.id, you(w), { ...ctx, delegated: true }); r.used++; ctx.report('politics', `As before: ${v.title}`, `${o.label}. You have settled this before, and nothing in it has changed.`); return true;
}
export const caseOfDecision = (w, id) => w.desk.cases.find(c => c.state !== 'settled' && c.data.decision === id) ?? null;
/** The petitions that wait for your answer: in a town with desks those that lie on yours, elsewhere all of them. */
export const petitionsToYou = w => w.constitution ? w.decisions.filter(d => caseOfDecision(w, d.id)?.owner === you(w)) : w.decisions;

// ── Choosing ──
const CROWD = Object.freeze({ landed: 1, old: 1, traders: 1, smallholders: 0, tenants: 0, labourers: 0, new: 0, freed: 0, veterans: 0, foreigners: 0, earlier: 0, soldiers: 0, women: 2 });
const petitionLean = (w, d, id, interest, ctx) => { const x = ctx.choice(d.kind, id), i = CROWD[interest] ?? 0; return (x?.support?.[i] ?? 0) * 2 - Math.trunc(((x?.coins ?? x?.cost?.coins ?? 0) * 12) / Math.max(200, w.treasury)) + Math.trunc((x?.influence ?? 0) / 2) + (x?.contingent || x?.men ? -1 : 0) + (x?.tribute ? -12 : 0) + (x?.defaulted ? -6 : 0); };
/** The lot of the day in a decision: from nothing to one less than this. */
const LOT = 9;
/** What an owner is likely to do: his interest, his character, what it costs, and what you said to him. */
function weigh(w, c, o, person, ctx, draw = roll(w, `lean-${c.id}-${c.step}`, o.id, LOT)) {
  const p = personOf(w, person), word = c.word?.option === o.id ? c.word.force : 0, body = !p, judges = body ? councillors(w).slice(0, 12) : [p]; let sum = 0;
  for (const j of judges) sum += c.kind === 'petition' ? petitionLean(w, petitionOf(w, c), o.id, j.interest, ctx) * 2 : (o.leans[j.interest] ?? 0) + (o.fair ?? 0) * (j.traits.includes('greedy') ? -8 : j.traits.includes('honest') ? 10 : 4);
  const price = o.weight ?? o.coins ?? 0, trust = body ? 8 : Math.trunc(tie(p, HOUSE) / 8);
  return rulesOf(w).civic_case_weight(sum, judges.length, price, w.treasury, word, trust, draw);
}
export function optionIssue(w, c, id, ctx) {
  if (c.kind === 'petition') { const d = petitionOf(w, c); return !d ? no('NOT_ASKED', 'That matter is closed.') : !d.choices.some(x => x.id === id) ? no('MALFORMED', 'Nobody proposed that.') : ctx.petition(w, d, id); }
  const o = optionsOf(w, c).find(x => x.id === id); if (!o) return no('MALFORMED', 'Nobody proposed that.');
  if (o.closed) return no('NO_OFFICE', o.text);
  if ((o.coins ?? 0) > w.treasury) return no('OVER_BUDGET', `The chest has not the ${tally(o.coins, 'coins')}.`);
  if ((o.grain ?? 0) > w.grain) return no('OVER_BUDGET', `The store has not the ${o.grain} grain.`);
  return null;
}
/** Demands of Rome that a town may plead its way out of: the answer that meets them, and the one that does not. */
const DEMANDS = Object.freeze({ contingent: { meet: 'supply', plead: 'defer', coins: w => contingent(w).coins }, levy: { meet: 'accept', plead: 'refuse', coins: () => 0 } });
/** What a chest must still hold afterwards: a season of running costs. */
const reserve = w => Math.max(150, monthlyUpkeep(w) * 3);
/** What is really wanting, in words, when Rome's demand cannot be met; null when it can. */
function wanting(w, c, ctx) {
  const d = c.kind === 'petition' && DEMANDS[c.data.kind]; if (!d) return null; const coins = d.coins(w);
  return w.treasury - coins < reserve(w) && coins ? `The chest holds ${tally(w.treasury, 'coins')}, and ${coins} are asked` : optionIssue(w, c, d.meet, ctx) ? 'There are not men enough of an age to go' : null;
}
/** The answers that whoever decides may give: none that needs somebody on the spot or is paid from your purse, and no plea without a reason. */
function within(w, c, ctx) {
  const plead = c.kind === 'petition' && !wanting(w, c, ctx) ? DEMANDS[c.data.kind]?.plead : null;
  return view(w, c).options.filter(o => o.id !== plead && !o.present && !o.yours && !((o.family ?? 0) > 0) && !optionIssue(w, c, o.id, ctx));
}
const choice = (w, c, ctx) => within(w, c, ctx).map(o => ({ o, v: weigh(w, c, o, c.owner, ctx) })).sort((a, b) => b.v - a.v || a.o.id.localeCompare(b.o.id))[0]?.o.id ?? null;
/** How likely whoever decides a matter is to give each answer that he may give, in hundredths, before any lot is drawn. */
export function inclination(w, c, ctx) {
  const list = within(w, c, ctx).map(o => ({ id: o.id, v: weigh(w, c, o, c.owner, ctx, 0) })), lots = [...Array(LOT).keys()];
  /** In how many of the other's lots an answer with this lot of its own still comes first. */
  const beats = (a, lot, b) => Math.max(0, Math.min(LOT, a.v + lot - b.v + (a.id.localeCompare(b.id) < 0))) / LOT;
  return new Map(list.map(a => [a.id, Math.round(lots.reduce((sum, lot) => sum + list.reduce((p, b) => a === b ? p : p * beats(a, lot, b), 1), 0) * 100 / LOT)]));
}
/** Who minds when a group gets something: whoever lives from the same land, the same bread or the same coin. */
const MINDS = Object.freeze({ landed: 'tenants', old: 'new', new: 'old', traders: 'smallholders', smallholders: 'traders', labourers: 'landed', tenants: 'landed', freed: 'veterans', veterans: 'freed', women: 'traders', foreigners: 'labourers', earlier: 'smallholders', soldiers: 'labourers' });
/** Nobody can please everybody: where an answer names only those who gain by it, those who pay for it are found here. */
function paysFor(leans) {
  const gains = Object.entries(leans).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); if (!gains.length || Object.values(leans).some(n => n < 0)) return leans;
  const who = gains.map(([k]) => MINDS[k]).find(k => k && !(k in leans)); return who ? { ...leans, [who]: -Math.ceil(gains[0][1] / 2) } : leans;
}
/** What somebody else settles earns you no thanks, and no blame either: your name and your friendships stay as they were. */
function unsung(w, run) {
  const me = personOf(w, you(w)), standing = me?.standing, ties = w.people.map(p => [p, p.ties[HOUSE]]); run();
  if (me) me.standing = standing; for (const [p, n] of ties) if (n === undefined) delete p.ties[HOUSE]; else p.ties[HOUSE] = n;
}
/** Settles a matter, or the step it has reached. `by` answers for it. What a steward does well in your name earns you less than what you do yourself; what he does badly costs you as much. */
export function settleCase(w, c, id, by, ctx) {
  const v = view(w, c), title = v?.title ?? '', option = v?.options.find(o => o.id === id) ?? { id, label: id }, plainly = option.label.split(' · ')[0];
  // Nobody arms the citizens on his own word where the council has a voice in it.
  const arms = c.data.kind === 'threat' && id === 'muster' && by === you(w) ? callToArms(w) : null, vote = arms && { for: arms.for, against: arms.against, voices: arms.voices };
  if (arms && !arms.passed) { c.data.refused = w.day; record(w, { title, did: 'The council will not call the men to arms', said: '', vote }); return; }
  const answer = v && hearing(w, c, { title, option, by, delegated: !!ctx.delegated, hand: ctx.hand, support: c.kind === 'petition' ? ctx.choice(c.data.kind, id)?.support ?? [0, 0, 0] : null });
  reckoned(w, ctx.account, () => because(w, () => by === you(w) ? ctx.delegated ? `“${title}” was settled for you: “${plainly}”` : `you answered “${title}” with “${plainly}”` : `“${title}” was settled: “${plainly}”`, () => settled(w, c, id, by, ctx), answer));
  if (vote) gov(w).answers.at(-1).vote = vote;
  if (by === you(w) && !ctx.delegated) deed(w, `“${title}”: you chose “${plainly}”. ${gov(w).answers.at(-1).heard}`, !/not kindly|People speak worse|loses/.test(gov(w).answers.at(-1).heard), 3 + Object.values(option.leans ?? {}).reduce((n, v) => Math.max(n, Math.abs(v)), 0) / 2 + (option.coins ?? 0) / 20);
}
/** “The council has decided”, “The decurions have decided”. */
const decided = (w, by) => { const who = nameIn(w, by); return `${upper(who)} ${many(who) ? 'have' : 'has'} decided`; };
function settled(w, c, id, by, ctx) {
  const v = view(w, c), o = v?.options.find(x => x.id === id), me = you(w), mine = by === me, credit = personOf(w, by)?.household, spoke = c.word?.option === id;
  const lack = !mine && DEMANDS[c.data.kind]?.plead === id ? wanting(w, c, ctx) : null;
  if (c.kind === 'petition') { const d = petitionOf(w, c), before = w.factions.map(f => f.support); if (d) { c.data.answer = o.label; ctx.resolvePetition(w, d, id); if (!ctx.delegated && (mine || !c.word)) ctx.report('politics', mine ? 'You have answered' : decided(w, by), `${settledAs(d.title, o.label)}.${lack ? ` ${lack}.` : ''}`); } const gain = w.factions.reduce((n, f, i) => n + f.support - before[i], 0), p = personOf(w, by); if (p) p.standing = fit(p.standing + Math.sign(gain) * Math.min(3, Math.abs(gain) >> 1), 0, 100); const felt = w.factions[0].support - before[0]; if (affairNow(w, c) !== 'house' && Math.abs(felt) > 1) judged(w, Math.sign(felt), c.seen); } // A grumble is no judgement.
  else {
    if (o.coins) w.treasury = Math.max(0, w.treasury - o.coins); if (o.grain) { const q = Math.min(w.grain, o.grain); w.grain -= q; w.stats.grainLedger.aid += q; }
    if (o.family) { if (mine) ctx.pay(w, o.family); }
    for (const p of w.people) if (o.leans[p.interest] && (roll(w, `heard-${c.id}`, p.id, 3) < (p.roles.includes('broker') ? 3 : 2))) {
      if (credit) changeTie(p, credit, Math.trunc(o.leans[p.interest] * (ctx.delegated ? 1 : mine ? 5 : 3) / 5)); if (!mine && spoke) changeTie(p, HOUSE, Math.trunc(o.leans[p.interest] * (c.seen ? 4 : 2) / 5));
    }
    const p = personOf(w, by); if (p && o.fair && !(ctx.delegated && o.fair > 0)) { p.standing = fit(p.standing + o.fair, 0, 100); if (mine) { const skill = { spend: 'law', works: 'building', lease: 'farming', market: 'trade', levy: 'war', alarm: 'war', justice: 'law', rites: 'rites', capital: 'speech' }[affairNow(w, c)]; if (skill) p.skills[skill] = fit(p.skills[skill] + (c.seen ? 2 : 1), 0, 100); } }
    if (o.fair && affairNow(w, c) !== 'house') judged(w, Math.sign(o.fair), c.seen);
    if (matter(c).tale && !mine) unsung(w, () => o.effect?.(w, c, ctx)); else o.effect?.(w, c, ctx);
  }
  if (mine && !ctx.delegated) { seenAt(w, affairNow(w, c), c.seen); c.data.custom = maySettle(c, v, matter(c)) && !o.present ? Math.max(0, priced(w, c, o, ctx).coins ?? 0) + 1 : 0; }
  c.outcome = { decidedBy: by, option: id, day: w.day }; c.log = [...(c.log ?? []), { by, option: id, day: w.day }].slice(-8);
  const m = matter(c);
  if (m?.steps && c.step + 1 < m.steps.length) { c.step++; c.seen = false; c.word = null; c.due = w.day + m.steps[c.step].days; place(w, c); announce(w, c, ctx); return; }
  c.state = 'settled'; answered(w, c.kind, id, c.data.man ?? c.petitioner); m?.close?.(w, c, ctx);
}
/** What keeps one of your people from anything else today: a standing charge, or an errand. Null when he is free. */
export const taken = (w, id) => w.desk.mandates.find(m => m.to === id)?.scope[0] ?? (w.agenda.some(a => a.person === id && a.day === w.day) ? 'errand' : null);
/** Whether one of your people looks after an affair. */
const mandateFor = (w, affair) => w.desk.mandates.find(m => m.scope.includes(affair) && personOf(w, m.to)) ?? null;
const presets = Object.freeze({ 'after': 'reports after', 'above-loss': 'asks you above the ceiling', ask: 'asks you first' });

export function deskDay(w, ctx) {
  const rules = rulesOf(w);
  // Appointments made for today.
  for (const a of w.agenda.filter(a => a.day === w.day && a.order && a.person === you(w))) { const order = a.order; a.order = null; if (inTown(w, you(w))) ctx.appointment(w, order); }
  w.agenda = w.agenda.filter(a => a.day >= w.day - 8);
  const learning = firstDaysStill(w);
  if (!learning) for (const [kind, m] of DAILY) if (m.opens(w) && (m.yearly || !stale(w, kind))) open(w, kind, {}, ctx);
  for (const d of w.decisions) if (!caseOfDecision(w, d.id)) openPetition(w, d, ctx);
  for (const c of openCases(w)) {
    if (c.kind === 'petition' && !petitionOf(w, c)) { c.state = 'settled'; c.outcome ??= { decidedBy: c.owner, option: '', day: w.day }; continue; }
    const affair = affairNow(w, c), grave = !!matter(c)?.grave;
    if (!isYours(w, c) && isPerson(c.owner) && !personOf(w, c.owner)) c.owner = ownerOf(w, affair);
    if (isYours(w, c)) {
      if (w.day > c.opened && inTown(w, you(w)) && byCustom(w, c, ctx)) continue;
      const m = collides(w, c) || matter(c)?.personal ? null : mandateFor(w, affair), delegate = m && personOf(w, m.to);
      if (delegate && inTown(w, delegate.id) && rules.civic_delegate(w.day, c.opened, c.due, grave, m.report === 'after', m.report === 'ask')) {
        const id = delegated(w, c, m, delegate, ctx); if (id) { settleCase(w, c, id, you(w), { ...ctx, delegated: true, hand: delegate.id }); m.log.push({ caseId: c.id, option: id, day: w.day }); if (m.log.length > 12) m.log.shift(); continue; }
      }
      if (!economy.case_lapses(w.day,c.due,w.day<c.due && inTown(w,you(w)))) continue;
      const title = petitionOf(w, c)?.title ?? stepOf(c).title(w, c); because(w, `“${title}” was left lying`, () => lapse(w, c, affair, ctx));
    } else if (w.day >= c.due) { const id = choice(w, c, ctx); if (id) { const by = c.owner; settleCase(w, c, id, by, ctx); if (c.word || w.day - c.opened > 0 && isYours(w, c)) told(w, c, by, id, ctx); } else drop(w, c); }
  }
  let busy=0;
  for(const c of w.desk.cases)if(c.state!=='settled' && isYours(w,c))busy++;
  if (learning) firstDays(w, (kind, scene) => open(w, kind, {}, ctx, scene));
  else {
    tell(w, TALES, (kind, scene) => open(w, kind, {}, ctx, scene), busy, DATED);
    privateDay(w, busy, (kind, data) => open(w, kind, data, ctx));
  }
  for (const m of w.desk.mandates) if (!personOf(w, m.to) && m.successor && personOf(w, m.successor)) { m.to = m.successor; m.successor = null; }
  w.desk.mandates = w.desk.mandates.filter(m => personOf(w, m.to));
  // Open decrees are carried out by whoever holds the office; yours wait for you, or for the one you named.
  for (const d of w.constitution.decrees) if (!d.closed) {
    const by = carrier(w, d), m = by === you(w) ? mandateFor(w, d.affair) : null; if (!by || by === you(w) && !m) continue;
    if (m && !economy.can_execute(left(d).coins,d.spent,d.budget,m.ceiling,m.report==='after')) continue;
    execute(w, d, by, m ? { ...ctx, act: (x, p, c) => ctx.act(x, p, c, m.to), may: (x, p, c) => ctx.may(x, p, c, m.to) } : ctx);
  }
  sales(w, ctx);
}
const drop = (w, c) => { c.state = 'settled'; c.outcome = { decidedBy: c.owner, option: '', day: w.day }; if (c.kind === 'petition') w.decisions = w.decisions.filter(d => d.id !== c.data.decision); };
/** A delegate keeps to his terms: he takes the sound course he can pay for. A greedy one takes the other. */
function delegated(w, c, m, delegate, ctx) {
  const plead = c.kind === 'petition' && !wanting(w, c, ctx) ? DEMANDS[c.data.kind]?.plead : null, list = view(w, c).options.filter(o => o.id !== plead && !o.present && !o.yours && economy.delegate_option(o.family??0,o.coins??0,m.ceiling,w.treasury) && !optionIssue(w, c, o.id, ctx)); if (!list.length) return null;
  let best=null, score;
  for(const o of list){
    const value=economy.delegate_score(weigh(w,c,o,delegate.id,ctx),o.fair??0,delegate.skills.law,delegate.skills.trade);
    if(best===null || value>score || (value===score && o.id.localeCompare(best)<0)){best=o.id;score=value;}
  }
  return best;
}
/** Whether you have left somebody without an answer in the last months already. */
const aloof = w => w.desk.cases.some(c => c.outcome?.option === '' && c.outcome.decidedBy === you(w) && w.day - c.outcome.day < 120);
/** Silence is an answer. The matter goes to a fellow holder, or takes its course; it costs you only what neglect costs. */
function lapse(w, c, affair, ctx) {
  const p = personOf(w, you(w)), other = affair === 'house' ? null : ownerOf(w, affair, you(w));
  if (other && other !== you(w)) { c.owner = other; const id = choice(w, c, ctx); if (id) { const { title } = view(w, c); settleCase(w, c, id, other, ctx); fades(p, 1); thanked(w, other, title); return; } }
  if (c.kind === 'charge') { settleCase(w, c, 'plead', you(w), ctx); return; }
  if (!matter(c)?.tale && affair !== 'house') suffers(w, affair, view(w, c).title, c.petitioner);
  // Nobody but the caller minds that a man had no time for him once. Whoever never has time is talked about.
  fades(p, economy.neglect(!!matter(c)?.tale,!!matter(c)?.tale && aloof(w),affair==='house'));
  const m = matter(c); if (m?.steps && c.step + 1 < m.steps.length) { c.step++; c.due = w.day + m.steps[c.step].days; c.seen = false; place(w, c); announce(w, c, ctx); return; }
  if (m?.close) { c.state = 'settled'; m.close(w, c, ctx); } else drop(w, c);
  if (c.petitioner) changeTie(personOf(w, c.petitioner), HOUSE, -4);
}
function told(w, c, by, id, ctx) { const v = view(w, c), o = v?.options.find(x => x.id === id); if (o) ctx.report('politics', decided(w, by), `${settledAs(v.title, o.label)}.${c.word ? c.word.option === id ? ' It is what you asked for.' : ' It is not what you asked for.' : ''}`); }
/** A storekeeper with a mandate sells on market days, as long as a decree allows it and the reserve is safe. */
function sales(w, ctx) {
  if (w.day % 8) return; const m = mandateFor(w, 'spend') ?? mandateFor(w, 'market'); if (!m) return;
  const d = openDecrees(w, 'spend', 'store')[0], poor = w.society.groups.filter(g => g.cohort < 2 && g.food < 80); if (!d || !poor.length) return;
  const q = economy.release_amount(left(d).grain,w.grain,m.reserve); if (q > 0 && ctx.act(w, you(w), { type: 'release', quantity: q }, m.to).ok) { m.log.push({ caseId: 'market', option: `${q} grain`, day: w.day }); if (m.log.length > 12) m.log.shift(); }
}

// ── Your own orders ──
const text = (s, n = 40) => typeof s === 'string' && s.length > 0 && s.length <= n, int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
const WAYS = Object.freeze({ go: 2, write: 1, send: 1, decide: 1 });
/** Household, kin and those who owe you something: people you can send. */
export const agents = w => w.people.filter(p => p.id !== you(w) && p.where === 'town' && (p.household === HOUSE && (p.roles.includes('household') || w.settlement.realm.house.members.some(m => `h${m.id}` === p.id && w.day - m.born >= 17 * 360)) || tie(p, HOUSE) >= 40 && !officesOf(w, p.id).length && !p.roles.includes('roman')));
export const REPORTS = presets;
export const SCOPES = Object.freeze([...['spend', 'works', 'lease', 'market', 'levy', 'alarm', 'justice', 'rites', 'census'], 'estate', 'house']);
export const orders = {
  'polity.case': {
    syntax: c => Object.keys(c).length === 5 && text(c.case) && Object.hasOwn(WAYS, c.way) && (c.option === '' || text(c.option)) && (c.person === '' || text(c.person)),
    parts: (w, c) => { const k = w.desk.cases.find(x => x.id === c.case); return c.way === 'write' && k?.seen || c.way === 'decide' && (k?.seen || light(w, k, c.option)) ? 0 : c.way === 'go' && k && atHome(k) ? 1 : WAYS[c.way]; },
    issue(w, c, ctx) {
      const k = openCases(w).find(x => x.id === c.case); if (!k) return no('NOT_ASKED', 'That matter is closed.');
      if (c.way === 'go') return !inTown(w, you(w)) ? no('NOT_PRESENT', 'You are away from the town.') : k.seen ? no('BLOCKED', 'You have been there.') : !worthGoing(w, k) ? no('BLOCKED', 'There is nothing there that you have not been told.') : null;
      if (c.way === 'send') return agents(w).some(p => p.id === c.person) ? taken(w, c.person) ? no('BLOCKED', `${nameOf(w, c.person)} has other work today.`) : k.facts.some(f => f.seenBy === c.person) ? no('BLOCKED', 'He has been there already.') : !c.option && !unseen(w, k).length ? no('BLOCKED', 'There is nothing more to find out.') : null : no('NOT_ASKED', 'You cannot send that person.');
      const o = view(w, k).options.find(x => x.id === c.option); if (!o) return no('MALFORMED', 'Nobody proposed that.');
      if (o.present && !k.seen) return no('NOT_PRESENT', 'That can only be done by somebody who is there. Go yourself.');
      if (c.way === 'decide') {
        if (!isYours(w, k)) return no('NOT_ASKED', `This is for ${ownerName(w, k.owner)}. Write, or go and speak.`);
        if (!inTown(w, you(w)) && affairNow(w, k) !== 'house') return no('NOT_PRESENT', 'You are away. Your fellow holder may act.');
        if (k.data.refused === w.day && c.option === 'muster') return no('BLOCKED', 'They have voted on that today.');
        if ((o.family ?? 0) > ctx.purse(w).wealth) return no('OVER_BUDGET', `The family has not the ${tally(o.family, 'coins')}.`); return optionIssue(w, k, c.option, ctx);
      }
      return isYours(w, k) ? no('BLOCKED', 'It is yours to decide.') : null;
    },
    run(w, c, ctx) {
      const k = openCases(w).find(x => x.id === c.case), witness = (list, by) => { for (const f of list) k.facts.push({ ...f, heardFrom: null, seenBy: by, day: w.day }); };
      if (c.way === 'go') {
        // What somebody has already reported to you, you have now seen with your own eyes.
        const news = unseen(w, k); k.seen = true; if (news.length) witness(news, you(w)); else for (const f of k.facts) if (f.seenBy && toSee(w, k).some(x => x.id === f.id)) Object.assign(f, { seenBy: you(w), day: w.day });
        const mine = seenByYou(w, k); ctx.report('politics', atHome(k) ? `You have him in: “${view(w, k).title}”`.replace('him in', k.data.man ? `${words(w, k.data.man).him} in` : 'them in') : `You go yourself: “${view(w, k).title}”`, `${k.place}. ${mine.map(f => f.claim).join(' ')}`); return;
      }
      if (c.way === 'send') { const p = personOf(w, c.person); book(w, p.id, w.day, DAY, 'polity.case', k.id); const able = Math.max(p.skills.law, p.skills.trade, p.skills.speech); if (able >= 45 || roll(w, 'agent', w.day, 3)) { const news = unseen(w, k), found = news.length > 1 ? news.slice(0, -1) : news; witness(found, p.id); sentTo(w, view(w, k).title, p, found.map(f => f.claim)); } else { sentTo(w, view(w, k).title, p, []); k.facts.push({ id: `${k.step}.s`, claim: `${p.name} asked, and was told what everybody is told.`, heardFrom: null, seenBy: p.id, day: w.day }); } if (c.option && !isYours(w, k)) k.word = { option: c.option, force: 8 + Math.trunc(able / 8), day: w.day }; return; }
      if (c.way === 'write') { k.word = { option: c.option, force: k.seen ? 26 : inTown(w, you(w)) ? 12 : 6, day: w.day }; const v = view(w, k); wordTaken(w, k, v.title, `${k.seen ? 'You speak for' : 'You write for'}: ${v.options.find(x => x.id === c.option).label.split(' · ')[0]}`); return; }
      settleCase(w, k, c.option, you(w), ctx);
    },
  },
  'polity.persuade': {
    syntax: c => Object.keys(c).length === 5 && int(c.motion, 0, 1e9) && text(c.person) && ['reason', 'promise', 'favour', 'gift'].includes(c.how) && typeof c.against === 'boolean', parts: () => 1,
    issue(w, c, ctx) {
      const m = gov(w).motions.find(x => x.id === c.motion), p = personOf(w, c.person); if (!m || !p || p.id === you(w)) return no('NOT_ASKED', 'There is nobody to persuade.');
      if (!inTown(w, you(w)) || p.where !== 'town') return no('NOT_PRESENT', 'You must both be in town.');
      if (m.pledges[p.id] !== undefined) return no('BLOCKED', 'You have spoken with him about it.');
      if (c.how === 'favour' && !w.obligations.some(o => o.settled === null && o.debtor === p.id && o.creditor === you(w))) return no('NOT_ASKED', `${p.name} owes you nothing.`);
      return c.how === 'gift' && ctx.purse(w).wealth < 40 ? no('OVER_BUDGET', 'A gift worth taking costs 40 coins.') : null;
    },
    run(w, c, ctx) {
      const m = gov(w).motions.find(x => x.id === c.motion), p = personOf(w, c.person), me = personOf(w, you(w)), sign = c.against ? -1 : 1, force = { reason: 8 + Math.trunc((me.skills.speech + tie(p, HOUSE)) / 6), promise: 24, favour: 40, gift: p.traits.includes('honest') ? -10 : 30 }[c.how], before = opinion(w, p, m) * sign;
      m.pledges[p.id] = sign * force; const after = opinion(w, p, m) * sign;
      // Whoever cannot do what you ask still owes you what he owed.
      if (c.how === 'favour' && after > 0) { const o = w.obligations.find(o => o.settled === null && o.debtor === p.id && o.creditor === you(w)); o.settled = w.day; }
      if (c.how === 'promise') owe(w, you(w), p.id, 'vote', { due: w.day + 300 });
      if (c.how === 'gift') { ctx.pay(w, 40); gov(w).gifts++; if (force < 0) changeTie(p, HOUSE, -15); }
      const a = record(w, { title: PURPOSES[m.terms.purpose].name, did: { reason: 'You reason with', promise: 'You promise a vote to', favour: 'You call in a favour from', gift: 'You bring a gift to' }[c.how] + ` ${p.name}`, who: p.id, ...persuaded(w, p, m, { how: c.how, against: c.against, before, after, returned: c.how === 'gift' && force < 0 }) });
      ctx.report('politics', `You speak with ${p.name}`, a.said);
    },
  },
  // “And always so”: the answer you gave becomes the rule for that kind of question. A negative number ends a rule.
  'polity.custom': {
    syntax: c => Object.keys(c).length === 3 && (c.case === '' || text(c.case)) && int(c.end, -1, 1e9), parts: () => 0,
    issue(w, c) {
      if (c.end >= 0) return w.desk.rules.some(r => r.id === c.end) ? null : no('NOT_ASKED', 'There is no such rule.');
      const k = w.desk.cases.find(x => x.id === c.case); return !k || k.state !== 'settled' || k.outcome?.decidedBy !== you(w) || !k.data.custom ? no('BLOCKED', 'This is not something to settle by habit.') : ruleFor(w, k)?.option === k.outcome.option ? no('BLOCKED', 'That is the rule already.') : null;
    },
    run(w, c, ctx) {
      if (c.end >= 0) { w.desk.rules = w.desk.rules.filter(r => r.id !== c.end); return; }
      const k = w.desk.cases.find(x => x.id === c.case), v = view(w, k), id = k.outcome.option, o = v?.options.find(x => x.id === id) ?? { id, label: k.data.answer ?? id }, title = v?.title ?? k.data.title ?? 'A petition';
      keep(w, k, { ...priced(w, k, o, ctx), coins: k.data.custom - 1 }, title); ctx.report('politics', 'A rule of yours', `When it comes again: ${o.label}. It will be brought to you if the cost, the price of bread or the government has changed.`);
    },
  },
  'polity.revoke': { syntax: c => Object.keys(c).length === 2 && int(c.id, 0, 1e9), parts: () => 0, issue: (w, c) => w.desk.mandates.some(m => m.id === c.id) ? null : no('NOT_ASKED', 'That mandate has ended.'), run(w, c) { w.desk.mandates = w.desk.mandates.filter(m => m.id !== c.id); } },
  'polity.mandate': {
    syntax: c => Object.keys(c).length === 6 && text(c.to) && SCOPES.includes(c.scope) && int(c.ceiling, 0, 10000) && int(c.reserve, 0, 100000) && Object.hasOwn(presets, c.report), parts: () => 1,
    issue: (w, c) => !agents(w).some(p => p.id === c.to) ? no('NOT_ASKED', 'You cannot leave anything to that person.') : !['estate', 'house'].includes(c.scope) && personOf(w, c.to).condition === 'enslaved' ? no('NOT_ASKED', `The town would not take orders from ${nameOf(w, c.to)}, who is not free. Choose somebody else for a public affair.`) : !['estate', 'house'].includes(c.scope) && !rights(w, you(w), c.scope).carry && !rights(w, you(w), c.scope).decides ? no('NO_OFFICE', 'That affair is not yours to leave to anybody.') : w.desk.mandates.some(m => m.to === c.to && !m.scope.includes(c.scope)) ? no('BLOCKED', `${nameOf(w, c.to)} has a charge already. End that one first.`) : w.desk.mandates.length >= 32 ? no('BLOCKED', 'Too many people are acting for you.') : null,
    run(w, c, ctx) {
      const p = personOf(w, c.to), old = w.desk.mandates.find(m => m.to === c.to); // New terms for whoever has it already: he goes on.
      w.desk.mandates = w.desk.mandates.filter(m => !m.scope.includes(c.scope));
      w.desk.mandates.push({ id: gov(w).nextMandate++, by: you(w), to: c.to, scope: [c.scope], fund: ['estate', 'house'].includes(c.scope) ? 'family' : 'public', ceiling: c.ceiling, reserve: c.reserve, except: [], report: c.report, review: old?.review ?? w.day + 90, successor: null, log: old?.log ?? [] });
      ctx.report('politics', `${p.name} will see to it`, sentence(w, w.desk.mandates.at(-1)));
    },
  },
};
export const DUTY = Object.freeze({ spend: 'pay out what has been decreed, and sell from the open store on market days', works: 'see the works through', lease: 'see to the public land', market: 'see to stalls, measures and purchases', levy: 'call the roll', alarm: 'keep the watch', justice: 'hear small suits', rites: 'see that the feasts are kept', census: 'keep the rolls', estate: 'run the land', house: 'answer the door' });
/** A mandate in one plain sentence. */
export const sentence = (w, m) => `Have ${nameOf(w, m.to)} ${m.scope.map(s => DUTY[s]).join(', and ')}. Spend up to ${tally(m.ceiling, 'coins')} at a time.${m.reserve ? ` Leave ${m.reserve} grain untouched.` : ''} ${{ after: 'Show me the account afterwards.', 'above-loss': 'Bring me anything grave, and anything dearer.', ask: 'Ask me first, while there is time.' }[m.report]}`;
/** What a delegate would most likely do next, for the page that shows his instructions. Null when nothing of his is open. */
export function likely(w, m, ctx) {
  const c = openCases(w).find(x => isYours(w, x) && m.scope.includes(affairNow(w, x))), p = personOf(w, m.to); if (!c || !p) return null; const v = view(w, c);
  if (collides(w, c)) return { title: v.title, answer: null, why: 'you have given your word to both sides' };
  if (v.grave && m.report !== 'after') return { title: v.title, answer: null, why: 'it is too grave for him' };
  const id = delegated(w, c, m, p, ctx); return { title: v.title, answer: id && v.options.find(o => o.id === id)?.label || null, why: 'it costs more than he may spend' };
}
export { memberOf, owe, affairNow };
