// Face to face. A matter on your desk becomes a scene: where it is played, who stands before you, who listens, and how what is
// known of it is told, sentence by sentence. Read from the world and never written to it; an answer goes through the same
// order as from the page. The words are the matter's own.
import { HOUSE, inCouncil, notables, officesOf, ownerName, personOf, titleIn, you } from './polity/state.js';
import { ageOf, feeling, tie } from './polity/people.js';
import { atHome, isYours, openCases, seenByYou, view, worthGoing } from './polity/desk.js';
import { jobOf } from './polity/familia.js';
import { guiseOf } from './guise.js';
import { lotAt } from './happenings.js';
import { leansTo, saying } from './outcome-ui.js';

/** Where on the stage a place lies that a matter names. The first line that fits counts. */
const PLACES = [
  [/^Your |^A door|room under|guarded house|quaestor’s house/i, 'atrium'],
  [/temple(?! hill)|altar|shrine|sanctuary|precinct|god’s/i, 'temple'],
  [/council|senate|archive|record office|treasury|mint|table|customs|assembly|meeting place/i, 'curia'],
  [/landing|quay|harbour|beach|lagoon|sea\b|salt|fish|port\b|ferry|river|bank|\bPo\b|Liris|Natiso|channel|stream|island|peninsula|cliff|bar$|Isthmus|warehouse|store$|lake/i, 'shore'],
  [/gate|\bwall|rampart|tower|palisade|\bfort|camp|tent|ditch|guard post|\bpass\b|barracks/i, 'gate'],
  [/forum|market|street|crossroads|theatre|fountain|\bsite\b|damage|lower town|empty (plots|base)|senate|Rome/i, 'forum']
];
/** The petitions of the older books are brought to the council house; some are plainly about somewhere else. */
const PETITIONS = Object.freeze({ harvest: 'field', woodland: 'field', 'foreign-ship': 'shore', washout: 'field', wolves: 'field', 'grain-fleet': 'shore', wreck: 'shore', omen: 'temple', portent: 'temple', players: 'forum', earthquake: 'forum', flood: 'shore', tempest: 'shore', locusts: 'field', threat: 'gate', murrain: 'field', 'peer-refugees': 'gate', 'army-winter': 'gate', 'army-march': 'gate', 'crop-damage': 'field', sanctuary: 'field', colonists: 'gate', captives: 'forum', festival: 'temple', 'caravan-arrives': 'forum', 'grain-dealers': 'forum' });
/** Where those are heard who wait for you at a place of their own and not at your house. */
const VENUES = Object.freeze({ field: 'field', market: 'forum', workshop: 'forum', granary: 'forum', gate: 'gate', quay: 'shore', temple: 'temple' });
export const SETS = Object.freeze(['atrium', 'curia', 'forum', 'temple', 'shore', 'gate', 'field']);
export const setFor = place => PLACES.find(([re]) => re.test(place))?.[1] ?? 'field';
/**
 * Where a matter is heard. Whoever has not gone to see it hears of it at home: people came to a magistrate's house at dawn
 * (Horace, Epistles 2.1.103-105; the custom is older). Once you have gone, it is where it is.
 */
export function placeOf(w, c) {
  const v = view(w, c), place = v?.place ?? c.place ?? ''; if (v?.where) return VENUES[v.where] ?? (lotAt(v.where) === null ? 'atrium' : 'forum');
  if (c.kind === 'petition') { const hall = inCouncil(w) ? 'curia' : 'forum'; return c.seen ? PETITIONS[c.data.kind] ?? hall : hall; }
  return c.seen ? setFor(place) : ['curia', 'temple'].includes(setFor(place)) ? setFor(place) : 'atrium';
}

/** Speech between the quotation marks of any of the seven languages: “ ”, « », „ “. */
const LONGEST = 210, quoted = /„[^“]*“|“[^”]*”|«[^»]*»/g, ENDS = /[.!?…]\s*[”»“]?$/, SAID = /[.,!?…]\s*[”»“]$/;
/** Sentence by sentence. A short form such as “av. J.-C.” ends none. */
function sentences(text) {
  const out = []; let whole = true;
  for (const s of text.match(/[^.!?…]+(?:[.!?…]+(?:[”’“)]+|\s»)?|$)\s*/g) ?? []) { if (whole) out.push(s); else out[out.length - 1] += s; whole = /\s$/.test(s) && !/(?:^|[\s(])\p{L}{1,2}\.\s+$/u.test(s); }
  return out.map(s => s.trim()).filter(Boolean);
}
/** A stretch of prose as beats of a length that can be read at a glance. */
function chunks(text) {
  const out = []; for (const s of sentences(text)) if (out.length && out.at(-1).length + s.length < LONGEST) out[out.length - 1] += ` ${s}`; else out.push(s);
  return out;
}
/** Prose and speech apart: `voice` marks what somebody says aloud. A short tag between two speeches stays with them. */
export function beatsOf(text) {
  const parts = []; let at = 0; const push = (s, voice) => { s = s.trim(); if (s) parts.push({ text: s, voice }); };
  for (const m of text.matchAll(quoted)) { push(text.slice(at, m.index), false); push(m[0], true); at = m.index + m[0].length; }
  push(text.slice(at), false);
  // A word in quotation marks inside a sentence is not a speech.
  const said = parts.filter(p => p.voice).reduce((n, p) => n + p.text.length, 0), spoken = parts.some((p, i) => p.voice && (SAID.test(p.text) || parts[i + 1]?.text.startsWith(',')));
  if (!spoken || said < 12) return chunks(text).map(t => ({ text: t, voice: false }));
  const out = []; for (const p of parts) { const last = out.at(-1); if (last && (!p.voice || !last.voice) && last.text.length + p.text.length < LONGEST && (/^[\p{Ll},]/u.test(p.text) || last.open)) { last.text += p.text.startsWith(',') ? p.text : ` ${p.text}`; last.voice ||= p.voice; last.open = !ENDS.test(p.text); } else out.push({ ...p, open: !ENDS.test(p.text) }); }
  return out.flatMap(p => p.voice ? [{ text: p.text, voice: true }] : chunks(p.text).map(t => ({ text: t, voice: false })));
}

const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const RANKS = [['candidate', 'candidate'], ['priest', 'priest'], ['priestess', 'priestess'], ['boatman', 'boatman'], ['broker', 'known to everybody'], ['steward', 'steward']];
/** Who he is, in the fewest words: his office, or his place, or his trade; and how he stands with you. */
export function plate(w, p) {
  const office = officesOf(w, p.id)[0], house = p.household === HOUSE;
  const role = house ? jobOf(p) || 'of your house' : office ? titleIn(w, office) : p.roles.includes('council') ? notables(w)[0] : RANKS.find(([r]) => p.roles.includes(r))?.[1] ?? { landed: 'landowner', old: 'old settler', smallholders: 'smallholder', tenants: 'tenant', labourers: 'day labourer', traders: 'trader', freed: 'freed', new: 'new settler', veterans: 'veteran', soldiers: 'soldier', foreigners: 'foreigner', women: 'of the town', earlier: 'of the older people' }[p.interest] ?? 'of the town';
  return { name: p.name, role, age: ageOf(w, p), feeling: house ? '' : feeling(tie(p, HOUSE)), tie: house ? 0 : tie(p, HOUSE) };
}
const standsBy = (w, p) => p && p.where === 'town' && p.id !== you(w);
/** Whoever a matter is about and can stand before you; otherwise somebody who brings you word of it. */
function speaker(w, c) {
  const own = [c.data.man, c.petitioner, ...c.witnesses].map(id => id && personOf(w, id)).find(p => standsBy(w, p)); if (own) return { p: own, teller: false };
  const mine = w.people.filter(p => p.household === HOUSE && standsBy(w, p) && ageOf(w, p) >= 14), home = c.affair === 'house' || c.affair === 'social';
  const steward = mine.find(p => p.roles.includes('steward')) ?? mine[0], others = w.people.filter(p => p.household !== HOUSE && standsBy(w, p) && !p.roles.includes('roman') && ageOf(w, p) >= 18);
  const p = home ? steward ?? others[0] : others.length ? others[hash(`${w.seed}/${c.id}`) % others.length] : steward; return p ? { p, teller: true } : null;
}
/** The scene of a matter as it stands, or null when there is nothing to play. `say` puts a text into the player’s language before it is cut into beats. */
export function sceneOf(w, c, say = text => text) {
  const v = c && c.state !== 'settled' ? view(w, c) : null, who = v && speaker(w, c); if (!who) return null;
  const mine = isYours(w, c), saw = seenByYou(w, c).map(f => f.claim), look = worthGoing(w, c), set = placeOf(w, c);
  const others = [...new Set([c.petitioner, ...c.witnesses])].filter(id => id && id !== who.p.id).map(id => personOf(w, id)).filter(p => standsBy(w, p)).slice(0, 2);
  const told = c.facts.filter(f => !f.seenBy && f.id.startsWith(`${c.step}.`)).map(f => f.claim);
  return {
    id: c.id, step: c.step, set, place: v.place ?? c.place, title: v.title, grave: !!v.grave, mine, due: c.due, source: v.source ?? '', sure: v.sure, fallback: v.fallback ?? '', decides: mine ? '' : `${ownerName(w, c.owner)} will decide. ${leansTo(w, c, v.options)}`, teller: who.teller,
    speaker: guiseOf(w, who.p), plate: plate(w, who.p), others: others.map(p => guiseOf(w, p)),
    beats: [...beatsOf(say(v.text)), ...told.map(t => ({ text: say(t), voice: false })), ...saw.map(t => ({ text: say(t), voice: false, seen: true }))],
    // Going there is an act of its own: it takes part of the day and shows what nobody tells.
    look: look ? { label: atHome(c) ? 'Have a word with him alone'.replace('him', who.p.sex === 'f' ? 'her' : 'him') : 'Go and see for yourself', parts: atHome(c) ? 1 : 2 } : null,
    options: v.options.map(o => ({ id: o.id, label: saying(o, mine), hint: o.text ?? '', here: !!o.present, closed: !!o.closed }))
  };
}
/** Those who wait for your answer, the most pressing first. */
export const waiting = w => openCases(w).filter(c => isYours(w, c)).sort((a, b) => (view(w, b)?.grave ? 1 : 0) - (view(w, a)?.grave ? 1 : 0) || a.due - b.due || a.id.localeCompare(b.id));
/** Those who wait in your atrium when you are within doors there, each with the matter he comes about. */
export const atDoor = (w, n = 4) => waiting(w).flatMap(c => { const who = placeOf(w, c) === 'atrium' && speaker(w, c); return who ? [{ ...guiseOf(w, who.p), matter: c.id, text: view(w, c).title }] : []; }).slice(0, n);
/** The rest of the morning's callers, who sit on the bench by the door until they are called: at most `n` faces. */
export const bench = (w, but, n = 4) => waiting(w).filter(c => c.id !== but).map(c => speaker(w, c)?.p).filter((p, i, all) => p && all.indexOf(p) === i).slice(0, n).map(p => guiseOf(w, p));
/** Townspeople who happen to stand about a public place. Chosen by the matter, so that they are the same when it is opened again. */
export function bystanders(w, c, n = 7, role = null) {
  const list = w.people.filter(p => p.household !== HOUSE && standsBy(w, p) && !p.roles.includes('roman') && (!role || p.roles.includes(role))), start = hash(c.id + w.seed);
  return Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(start + i * 7) % list.length]).filter((p, i, all) => all.indexOf(p) === i).map(p => guiseOf(w, p));
}
/** How somebody takes an answer: what his tie to your house moved by, and his face for it. */
export const moodOf = change => change >= 12 ? 'moved' : change >= 3 ? 'glad' : change <= -12 ? 'bitter' : change <= -3 ? 'sour' : 'calm';
