// What people say when you have done something: after every answer to a matter, every word before a vote, every vote on
// something you brought. The words for a matter are in said.js; here they get a speaker, and with him his mood, what you
// did before, who else has heard of it and what it did to your name. The record is read by the pages and by no rule.
import { lower, quoted, roll, upper } from '../kernel.js';
import { agree } from '../number-words.js';
import { HOUSE, YEAR, many, nameOf, officesOf, ownerName, personOf, recordOf, titleIn, you } from './state.js';
import { INTERESTS, tie } from './people.js';
import { PURPOSES } from './purposes.js';
import { pick } from './kit.js';
import { reasonsFor } from './reasons.js';
import { words } from './tales.js';
import { PLAIN, SAID, TOLD } from './said.js';
import { BROKEN_WORD, GIFT, GREET, ASKED, KEPT_WORD, HEARD, HIRED, PAIRED, PROMISE, REFUSED_WORD, VIEWS, WON, FAVOUR, WORD } from './voices.js';

const KEPT = 24, gov = w => w.constitution;
const fill = (text, by) => text.replace(/\{(\w+)\}/g, (all, k) => by[k] ?? (k === 'Kind' ? upper(by.kind) : all));
export const newAnswers = () => [];
/** Writes an answer down. `who` is the one whose face is shown; the page asks for `mine` to know what you have not seen yet. */
export function record(w, a) {
  const g = gov(w), who = personOf(w, a.who), x = { id: g.nextAnswer++, day: w.day, title: '', did: '', by: you(w), mine: true, teller: false, said: '', heard: '', price: '', vote: null, ...a, who: who?.id ?? null, name: who?.name ?? '' };
  for (const [k, n] of [['title', 160], ['did', 200], ['said', 700], ['heard', 500]]) x[k] = agree(String(x[k])).slice(0, n);
  g.answers.push(x); if (g.answers.length > KEPT) g.answers.splice(0, g.answers.length - KEPT); return x;
}
/** Answers of yours given since a mark, oldest first. */
export const answersSince = (w, id) => gov(w).answers.filter(a => a.mine && a.id >= id);

// ── The price ── what left the chest, the store and the purse while something ran.
const PRICES = [['The chest', w => w.treasury, 'coins'], ['The store', w => w.grain, 'grain'], ['Your family', (w, purse) => purse(w).wealth - purse(w).debt, 'coins'], ['Timber', w => w.timber, ''], ['Stone', w => w.stone, '']];
/** Runs something and writes what it cost beneath the answers that came of it. */
export function reckoned(w, purse, run) {
  const mark = gov(w).nextAnswer, before = PRICES.map(([, of]) => of(w, purse)), out = run(), last = gov(w).answers.at(-1);
  if (last?.id >= mark && !last.price) last.price = PRICES.map(([name, of, unit], i) => [name, of(w, purse) - before[i], unit]).filter(x => x[1]).map(([name, n, unit]) => `${name} ${n > 0 ? '+' : '−'}${Math.abs(n)}${unit ? ` ${unit}` : ''}`).join(' · ');
  return out;
}

// ── Who has heard ──
const listed = names => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
/** What moved in people’s minds, said in words: `moved` holds the changes by person, with `name`, `rome` and the like beside them. */
export function heard(w, moved, who) {
  const by = words(w, who), own = moved.get(who) ?? 0, others = [...moved].filter(([id, n]) => id !== who && Math.abs(n) >= 3 && personOf(w, id)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0].localeCompare(b[0])), named = sign => others.filter(([, n]) => Math.sign(n) === sign).slice(0, 2).map(([id]) => nameOf(w, id));
  const glad = named(1), cross = named(-1), name = moved.get('name') ?? 0, rome = (moved.get('rome') ?? 0) + (moved.get('patron') ?? 0) + (moved.get('service') ?? 0);
  return [Math.abs(own) >= 4 && (own > 0 ? `${by.He} thinks better of you for it.` : `${by.He} will not forget it.`),
    glad.length && `${listed(glad)} ${glad.length > 1 ? 'have' : 'has'} heard of it and ${glad.length > 1 ? 'are' : 'is'} pleased.`, cross.length && `${listed(cross)} ${cross.length > 1 ? 'have' : 'has'} heard of it${glad.length ? ' too' : ''}, and ${cross.length > 1 ? 'are' : 'is'} not.`.replace(glad.length ? /$^/ : / and (is|are) not\./, ' and $1 displeased.'),
    name && (Math.abs(name) < 3 ? `Your name ${name > 0 ? 'gains' : 'loses'} a little by it.` : Math.abs(name) < 6 ? name > 0 ? 'People speak better of you for it.' : 'People speak worse of you for it.' : name > 0 ? 'The whole town speaks well of you for it.' : 'The whole town talks about it, and not kindly.'),
    Math.abs(rome) >= 2 && `${recordOf(w).status === 'command-post' ? 'The commander' : 'Rome'} ${rome > 0 ? 'likes it' : 'does not like it'}.`].filter(Boolean).join(' ');
}
const LEANS = 3, FACTIONS = ['ordinary people', 'the owners of land', 'the priests'];
/** How the groups of the town take something somebody else has settled. */
function taken(leans, support) {
  const list = support ? support.map((n, i) => [FACTIONS[i], n]) : Object.entries(leans ?? {}).map(([k, n]) => [INTERESTS[k], n]), side = s => list.filter(([, n]) => n * s >= LEANS).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([name]) => name), glad = side(1), cross = side(-1);
  return `${glad.length ? `${upper(listed(glad))} speak well of it.` : ''} ${cross.length ? `${upper(listed(cross))} do not${glad.length ? '' : ' like it'}.` : ''}`.trim() || 'Nobody in the street has much to say about it.';
}

// ── Matters ──
/** The words for an answer: an own line for each, found by the matter, its step or scene, and what was answered. */
export function wordsFor(kind, step, option, { petition = null, site = null, side = null, text = '' } = {}) {
  if (petition) return SAID[`petition/${petition}/${option}`] ?? null;
  if (site) return SAID[`street/${site}/${step}/${side}`] ?? null;
  return TOLD[`${kind}/${step}/${option}`] ?? SAID[`${kind}/${step}/${option}`] ?? SAID[`${kind}/${option}`] ?? (text || null);
}
/** Whoever a matter is about, still alive and not of your own house; otherwise somebody who was there and tells you. */
function speaker(w, c, leans) {
  const fits = id => { const p = personOf(w, id); return p && p.household !== HOUSE && p.id !== you(w); }, man = [c.data.man, c.petitioner, ...c.witnesses].find(fits); if (man) return { who: man, teller: false };
  if (c.affair === 'house' || c.affair === 'social') return { who: (w.people.find(p => p.household === HOUSE && p.roles.includes('steward')) ?? w.people.find(p => p.household === HOUSE && p.id !== you(w)))?.id ?? null, teller: true };
  const most = Object.entries(leans ?? {}).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0].localeCompare(b[0]))[0]?.[0], here = p => p.where === 'town' && !officesOf(w, p.id).length;
  return { who: pick(w, `heard-${c.id}-${c.step}`, p => here(p) && (!most || p.interest === most)) ?? pick(w, `heard-${c.id}-${c.step}`, here), teller: true };
}
/** What he has not forgotten: the last thing of weight that you did to him, before today. */
function remembers(w, id) {
  const r = reasonsFor(w, id, w.day - 2 * YEAR).find(r => Math.abs(r.n) >= 8 && r.day < w.day && !/^“?(The month|A month)/.test(r.why)); if (!r) return '';
  const by = words(w, id); const bare = /^“/.test(r.why); return ` ${by.He} ${r.n > 0 ? 'has not forgotten' : 'is still sore'}${bare ? r.n > 0 ? '' : ' about' : ' that'} ${r.why}.`;
}
/** Takes the matter as it stands before it is settled, and returns what writes the answer down afterwards. */
export function hearing(w, c, { title, option, by, delegated, hand = null, support }) {
  const mine = by === you(w), petition = c.kind === 'petition' ? c.data.kind : null, street = c.kind === 'street', { who, teller } = speaker(w, c, option.leans), p = words(w, who);
  const bid = c.kind === 'letting' && gov(w).contracts.find(x => x.id === c.data.contract)?.bids?.[+option.id.slice(4)];
  if (bid) { const man = personOf(w, bid.person); if (man) return moved => record(w, { title, did: option.label.split(' · ')[0], by, mine: mine && !delegated, who: man.id, said: fresh(w, man, HIRED, null, words(w, man.id)), heard: mine && !delegated ? heard(w, moved, man.id) : taken(option.leans, support) }); }
  const step = c.data.stage ?? c.step ?? 0, text = wordsFor(c.kind, step, option.id, { petition, site: street ? c.data.site : null, side: street ? option.id === 'first' ? 'people' : 'council' : null, text: option.after ?? '' }), did = option.label.split(' · ')[0];
  // What came of it is told first, then what was said.
  const told = option.narrated && option.after && text !== option.after ? `${option.after} ` : '', said = told + (text ?? PLAIN[roll(w, 'plain-answer', c.opened + step, PLAIN.length)]), judge = ownerName(w, by), crowd = taken(option.leans, support), own = mine && !delegated;
  const past = own && who && !teller ? remembers(w, who) : '';
  return moved => record(w, own ? { title, did, who, teller, said: fill(said, { ...p, answer: lower(did).replace(/^./, x => upper(x)) }) + past, heard: heard(w, moved, who) }
    : { title, did, by, mine: false, who: hand ?? (mine ? who : personOf(w, by)?.id ?? who), said: `${mine ? 'It was settled for you' : `${upper(judge)} ${many(judge) ? 'have' : 'has'} settled it`}: ${quoted(did)}.${text && !/\byou(r|rs|rself)?\b/i.test(text) ? ` ${fill(text, p)}` : ''}`, heard: crowd });
}

// ── Before a vote ──
const temper = p => p.traits[0] in WON ? p.traits[0] : 'careful', TEMPERS = Object.keys(WON);
/** His own way of saying it, unless he has said just that to you lately: then he finds another. */
function fresh(w, p, table, i, by) {
  const at = TEMPERS.indexOf(temper(p)), lately = gov(w).answers.filter(a => a.who === p.id).map(a => a.said), say = t => fill(i === null ? table[t] : table[t][i], by);
  return say([...TEMPERS.slice(at), ...TEMPERS.slice(0, at)].find(t => !lately.some(said => said.startsWith(say(t)))) ?? temper(p));
}
/** What somebody would rather have: the thing his kind of people want most that the town needs and nobody has brought. */
export function wish(w, p, but = null) {
  const put = new Set(gov(w).motions.map(m => m.terms.purpose)), list = Object.entries(PURPOSES).filter(([id, x]) => id !== but && !put.has(id) && (x.wanted[p.interest] ?? 0) > 3 && Object.hasOwn(VIEWS, id)).map(([id, x]) => [id, x.wanted[p.interest] + x.need(w)]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return list[0]?.[0] ?? null;
}
const instead = (w, p, but) => { const id = wish(w, p, but); return id ? ` What ${p.sex === 'f' ? 'she' : 'he'} wants is ${VIEWS[id][2]}.` : ''; };
/** Why somebody stays where he is, in his own words: the money, his kind of people, the man who brings it, or his nature. */
function ground(w, p, m, against) {
  const x = PURPOSES[m.terms.purpose], proposer = personOf(w, m.proposer);
  if (against) return (x.wanted[p.interest] ?? 0) > 5 ? 'gain' : 'needed';
  return m.fund !== 'family' && m.budget > w.treasury ? 'money' : (x.wanted[p.interest] ?? 0) < 0 ? 'loss' : proposer && tie(p, proposer.household) < -10 ? 'man' : m.fund !== 'family' && m.budget * 3 > w.treasury ? 'dear' : p.traits.includes('stubborn') ? 'stubborn' : 'other';
}
/** The answer to a word before a vote. `before` and `after` are what he made of it, seen from your side: above zero he is with you. */
export function persuaded(w, p, m, { how, against, before, after, returned }) {
  const by = words(w, p.id), g = { ...by, chest: String(w.treasury), sum: String(m.budget), proposer: m.proposer === you(w) ? 'you' : nameOf(w, m.proposer), kind: INTERESTS[p.interest] }, with_ = after > 0;
  const said = returned ? fresh(w, p, GIFT, 2, g) : how === 'gift' ? fresh(w, p, GIFT, with_ ? 0 : 1, g) : how === 'promise' ? fresh(w, p, PROMISE, with_ ? 0 : 1, g) : how === 'favour' ? fill(FAVOUR[with_ ? 0 : 1], g) : with_ ? fresh(w, p, WON, before > 0 ? 1 : 0, g) : fill(REFUSED_WORD[ground(w, p, m, against)], g);
  const verdict = with_ ? before > 0 ? how === 'reason' && !against ? ` ${by.He} wants ${VIEWS[m.terms.purpose][2]} as much as you do.` : '' : ` ${by.He} is with you now.` : after === before ? '' : ` ${by.He} is not with you.`, past = with_ ? '' : instead(w, p, m.terms.purpose);
  return { said: `${said}${verdict}${past}` };
}
/** The answer to a round among the voters. `won` says whether he has given his word. */
export function canvassed(w, p, { how, won, returned, office, man }) {
  const by = { ...words(w, p.id), office: titleIn(w, office), man: man === you(w) ? 'you' : nameOf(w, man) }, t = tie(p, HOUSE), said = how === 'greet' ? fresh(w, p, GREET, t < -14 ? 0 : t < 25 ? 1 : 2, by) : how === 'gift' ? fresh(w, p, GIFT, returned ? 2 : 0, by) : how === 'promise' ? fresh(w, p, PROMISE, won ? 0 : 1, by) : fill(FAVOUR[0], by);
  return { said: `${said}${won ? ` ${by.He} will bring men for ${by.man}. Whether they all come is another matter.` : how === 'greet' && t < 25 ? instead(w, p) : ''}` };
}
/** Whether a man will bring something for you, and his reason. */
export function asked(w, p, purpose, budget, yes) {
  const x = PURPOSES[purpose], by = words(w, p.id), t = tie(p, HOUSE), wants = x.wanted[p.interest] ?? 0, key = yes ? wants >= 8 ? 'own' : t >= 25 ? 'friend' : 'need' : t < -10 ? 'cold' : wants < 0 ? 'loss' : budget > w.treasury / 2 ? 'money' : 'later';
  return { said: `${fill(ASKED[key], { ...by, chest: String(w.treasury), kind: INTERESTS[p.interest] })}${yes ? ' You owe him a good turn.'.replace('him', by.him) : instead(w, p, purpose)}` };
}
/** What the man says to whom you had promised to stand by him, when it came to it. */
export const wordTold = (w, p, how) => ({ said: fresh(w, p, how === 'kept' ? KEPT_WORD : BROKEN_WORD, null, words(w, p.id)) });
export const paired = (w, p) => ({ said: fresh(w, p, PAIRED, null, words(w, p.id)) });

/** What somebody makes of your word in a matter that is his to settle. */
export function wordTaken(w, c, title, did) {
  const p = personOf(w, c.owner), t = p ? tie(p, HOUSE) : 0;
  return record(w, { title, did, who: p?.id ?? null, said: p ? fill(WORD[c.seen ? 'there' : 'letter'][t >= 25 ? 0 : t > -15 ? 1 : 2], words(w, p.id)) : WORD.body[0] });
}
/** What somebody whom you sent has to tell. */
export const sentTo = (w, title, p, found) => record(w, { title, did: `You send ${p.name}`, who: p.id, said: found.length ? `${words(w, p.id).He} is back. ${found.join(' ')}` : `${words(w, p.id).He} asked, and was told what everybody is told.` });

// ── Votes ──
/** One voice for a thing and one against it: those who felt it most, in the words of what it was about. */
export function voicesOn(w, m, opinions) {
  const spoke = opinions.filter(o => o.person !== m.proposer && o.person !== you(w) && personOf(w, o.person)), views = VIEWS[m.terms.purpose], best = sign => spoke.filter(o => o.weight * sign > 0).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight) || a.person.localeCompare(b.person))[0];
  return [1, -1].flatMap(side => { const o = best(side); if (!o) return []; const p = personOf(w, o.person), text = side < 0 && m.fund !== 'family' && m.budget > w.treasury ? REFUSED_WORD.money : views[side > 0 ? 0 : 1]; return [{ person: p.id, name: p.name, side, said: fill(text, { ...words(w, p.id), chest: String(w.treasury), sum: String(m.budget), kind: INTERESTS[p.interest] }).slice(0, 300) }]; });
}
/** What became of something you brought, or had somebody bring. */
export function voted(w, m, { passed, result, judge, voices }) {
  const p = PURPOSES[m.terms.purpose], who = personOf(w, judge), lead = voices.find(v => v.side === (passed ? 1 : -1)) ?? voices[0], name = ownerName(w, judge);
  return record(w, { title: p.name, did: passed ? 'It is decreed' : 'It is refused', who: result ? lead?.person ?? null : who?.id ?? lead?.person ?? null, said: result ? '' : who && who.id !== you(w) ? `${upper(name)} has read it to the end. ${passed ? '“So be it,” he says.' : '“No,” he says, and gives it back.'}` : passed ? 'It is in force.' : `${upper(name)} will not have it.`, vote: { for: result?.for ?? 0, against: result?.against ?? 0, voices } });
}
/** A word from a friend on the benches, as soon as something is before the council. */
export function putForward(w, m, forecast) {
  const friend = w.people.filter(p => p.household !== HOUSE && p.where === 'town' && p.roles.includes('council') && p.id !== m.proposer && !p.roles.includes('roman')).sort((a, b) => tie(b, HOUSE) - tie(a, HOUSE) || a.id.localeCompare(b.id))[0]; if (!friend) return null;
  return record(w, { title: PURPOSES[m.terms.purpose].name, did: 'You bring it forward', who: friend.id, said: `${fill(HEARD[roll(w, 'benches', m.id, HEARD.length)], words(w, friend.id))} “${forecast}”` });
}

export function validateAnswers(w, must, record_, int) {
  const { answers, nextAnswer } = gov(w), text = (s, n) => typeof s === 'string' && s.length <= n; must(Array.isArray(answers) && answers.length <= KEPT && int(nextAnswer, 0, 1e9), 'answers');
  for (const a of answers) {
    record_(a, 'id day title did by mine teller said heard price vote who name');
    must(int(a.id, 0, nextAnswer - 1) && int(a.day, 0, w.day) && text(a.title, 160) && text(a.did, 200) && text(a.said, 700) && text(a.heard, 500) && text(a.price, 300) && text(a.name, 60) && typeof a.mine === 'boolean' && typeof a.teller === 'boolean' && typeof a.by === 'string' && (a.who === null || typeof a.who === 'string'), 'answer');
    if (a.vote) { record_(a.vote, 'for against voices'); must(int(a.vote.for, 0, 1000) && int(a.vote.against, 0, 1000) && Array.isArray(a.vote.voices) && a.vote.voices.length <= 2, 'vote'); for (const v of a.vote.voices) { record_(v, 'person name side said'); must([1, -1].includes(v.side) && text(v.said, 300) && text(v.name, 60), 'voice'); } }
  }
}
