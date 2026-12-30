// The round of the forum before a vote. A candidate walked down from his house in a whitened toga with his friends about him,
// took people by the hand and called them by their names; a slave whose work it was, the nomenclator, had the names by heart
// and whispered them (Cicero, For Murena 77; Handbook on Electioneering 41-42; Plutarch, Cato the Younger 8). Those who
// come up are drawn from the people of the town for the day; what you say to them is weighed here, and only here.
import { HOUSE, inTown, personOf, titleIn, officeDef, phaseOf, you } from './state.js';
import { changeTie, tie } from './people.js';
import { nextPoll } from './government.js';
import { listed } from '../kernel.js';
import { ruled } from './hearing.js';
import { bargained } from './seal.js';
import { found } from './inquest.js';

/** What lies on the mind of each part of the town: how you would ask after it, and what he says when it was the right thing. */
export const CONCERNS = Object.freeze({
  landed: ['how the boundary case stands', 'You have heard about the stones, then. They were moved. Twice.'],
  smallholders: ['whether the seed corn lasted', 'It lasted. We ate barley for a month so that it should.'],
  tenants: ['whether the lease was renewed', 'For two years, not for five. You are the first who asked.'],
  labourers: ['whether there is work this month', 'Three days in ten. Put that on your whitened board.'],
  traders: ['what the quay is charging now', 'More than Ostia, and at Ostia they at least have a crane.'],
  freed: ['how the shop is going', 'It has my name over the door. Mine. Yes, it goes.'],
  foreigners: ['whether they let them make their offering', 'They let us have the corner behind the wall. It is a good corner.'],
  earlier: ['after the old fields', 'My father ploughed where your forum stands. He would have liked to be asked.'],
  veterans: ['about the old wound', 'It tells me the weather. That is more than the general ever did.'],
  women: ['after the wool, and the wedding', 'In the spring, if his uncle comes round. You will be asked to it.'],
  soldiers: ['when they were last paid', 'In the consulship of somebody else.'],
  new: ['whether the roof is on yet', 'Half of it. We sleep under that half.'],
  old: ['how the first winter was', 'There were wolves, and no wall. You would not have liked it.']
});
/** What you have had to do with each other goes before all that: a quarrel that you settled, a bargain, a sale that you looked into. The answer goes by how it ended. */
export const SHARED = Object.freeze({
  quarrel: ['how it goes with the other household', { accord: 'They bring us eggs. We bring the basket back.', won: 'They greet us. One can see what it costs them.', lost: 'They take one side of the street, and we take the other. It goes.', split: 'Each of us has half. Now and then we count it.' }],
  bargain: ['what became of the bargain', { gain: 'There is still some of it left. At home they know how much.', loss: 'Nothing. But you have asked, and the seller never did.', missed: 'Somebody else has it. He tells everybody.', spared: 'Nothing good. You did well to keep your hands in your sleeves.', help: 'I could go home that evening. That is what became of it.' }],
  sale: ['whether the count is right now', { seller: 'Sixteen to the modius. I fill it myself.', buyer: 'I count the sacks aloud now. The whole street knows what I have.', clerk: 'I write everything down once. Then I look at it for a long time.' }]
});
const OTHER = ['after the family', 'We are well. You have the wrong man, I think, but we are well.'], MOST = 6, LATELY = 360;
/** Of each person what you last had to do with each other, within a year: which of the three, and how it ended. Whoever was wronged by you is not asked after it. */
function dealings(w) {
  const all = [
    ...ruled(w).flatMap(r => [r.verdict >= 0 && [r.day, r.right, 'quarrel', r.accord ? 'accord' : r.verdict ? 'won' : 'split'], [r.day, r.wrong, 'quarrel', r.accord ? 'accord' : r.verdict > 0 ? 'lost' : r.verdict ? 'won' : 'split']]),
    ...bargained(w).map(r => [r.day, r.man, 'bargain', r.act === 'help' ? 'help' : r.act === 'pass' ? r.bad ? 'spared' : 'missed' : r.net > 0 ? 'gain' : 'loss']),
    ...found(w, LATELY).filter(r => r.holds).flatMap(r => ['seller', 'buyer', 'clerk'].map(part => [r.day, r[part], 'sale', part]))
  ];
  return new Map(all.filter(x => x && w.day - x[0] <= LATELY).sort((a, b) => a[0] - b[0]).map(([, id, kind, how]) => [id, { kind, how }]));
}
const interestOf = p => Object.hasOwn(CONCERNS, p.interest) ? p.interest : 'landed';
/** What lies on somebody’s mind today: `key` for the order, how you would ask after it, and what is said when it was the right thing. */
export function mindOf(w, p) {
  const own = dealings(w).get(p.id); if (own) { const [ask, said] = SHARED[own.kind]; return { key: own.kind, ask, said: said[own.how] }; }
  const [ask, said] = CONCERNS[p.interest] ?? OTHER; return { key: interestOf(p), ask, said };
}
/** Chance that is the same for everybody who asks on the same day. */
const draw = (w, ...keys) => { let h = Math.imul((w.seed | 0) ^ 0x51ed27, 16777619) ^ w.day; for (const k of keys) for (const c of String(k)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const abroad = (w, p) => p.household !== HOUSE && p.where === 'town' && p.id !== you(w) && !p.roles.includes('roman') && p.condition !== 'enslaved';

/** Who comes up to you today: those who bring many men first, then whoever is about. */
export function passersBy(w) {
  return w.people.filter(p => abroad(w, p)).map(p => [p, draw(w, 'who', p.id) + (p.roles.includes('broker') ? .55 : 0) + (p.sex === 'm' ? .25 : 0) - (w.constitution.agreements[p.id] ? .5 : 0)]).sort((a, b) => b[1] - a[1] || a[0].id.localeCompare(b[0].id)).slice(0, MOST).map(([p]) => p);
}
/** What you may say to one of them: four names, of which one is his, and three things to ask after. The order is the day's. */
export function choicesFor(w, p) {
  const shuffled = (list, key) => list.map(x => [x, draw(w, key, p.id, typeof x === 'string' ? x : x.id)]).sort((a, b) => a[1] - b[1]).map(([x]) => x);
  const others = [...new Map(shuffled(w.people.filter(o => o.id !== you(w) && o.id !== p.id && o.sex === p.sex && o.name !== p.name), 'name').sort((a, b) => (a.household === HOUSE) - (b.household === HOUSE)).map(o => [o.name, o])).values()].slice(0, 3), own = interestOf(p);
  return { names: shuffled([p, ...others], 'place'), words: shuffled([mindOf(w, p).key, ...shuffled(Object.keys(CONCERNS).filter(k => k !== own), 'word').slice(0, 2)], 'order') };
}
/** How one meeting goes: `named` is the id you called him by, `word` what you asked after, `whispered` that others saw your slave lean over. */
export function meeting(w, p, { named, word, whispered = false }) {
  const right = named === p.id, minded = [interestOf(p), mindOf(w, p).key].includes(word), tact = Math.trunc((personOf(w, you(w))?.skills.speech ?? 0) / 25);
  const gain = right ? (whispered ? 2 : 5) + (minded ? 4 + tact : 0) : -6 + (minded ? 2 : 0);
  return { right, minded, gain, wins: right && minded && !w.constitution.agreements[p.id] && tie(p, HOUSE) + gain >= 40 };
}
const candidate = (w, office) => w.constitution.standing[office] && w.constitution.standing[office] !== 'nobody' ? w.constitution.standing[office] : you(w);
/** The order: one part of a day, and at most once a day. `met` holds what you said to each who came up. */
export const WALKABOUT = {
  syntax: (c, keys, text) => keys(c, 3) && text(c.office) && Array.isArray(c.met) && c.met.length >= 1 && c.met.length <= MOST && c.met.every(m => m && keys(m, 4) && text(m.person) && text(m.named) && text(m.word) && typeof m.whispered === 'boolean') && new Set(c.met.map(m => m.person)).size === c.met.length,
  parts: () => 1,
  issue(w, c, no) {
    const poll = nextPoll(w), comers = new Set(passersBy(w).map(p => p.id));
    return !['election', 'meeting'].includes(officeDef(w, c.office)?.filledBy) || !phaseOf(w).offices.includes(c.office) ? no('NO_OFFICE', 'There is no vote for that here.') : !poll || poll.day - w.day > 150 ? no('BLOCKED', 'It is too early. People would ask what you want.') : !inTown(w, you(w)) ? no('NOT_PRESENT', 'You must be in the forum.') : w.constitution.walked > w.day ? no('BLOCKED', 'You have been round today.') : !c.met.every(m => comers.has(m.person)) ? no('NOT_ASKED', 'He is not in the forum today.') : null;
  },
  run(w, c, ctx) {
    const man = candidate(w, c.office), out = c.met.map(m => { const p = personOf(w, m.person); return { p, ...meeting(w, p, m) }; }), good = out.filter(o => o.right), wrong = out.filter(o => !o.right), won = out.filter(o => o.wins);
    // Nothing is stored but the day: the round is told once, in the town's own words.
    w.constitution.walked = w.day + 1; for (const { p, gain, wins } of out) { changeTie(p, HOUSE, gain); if (wins) w.constitution.agreements[p.id] = man; }
    const me = personOf(w, you(w)); me.skills.speech = Math.min(100, me.skills.speech + 1); if (good.length >= 5) me.standing = Math.min(100, me.standing + 1);
    const names = list => listed(list.map(o => o.p.name)), told = [good.length === 1 ? `${names(good)} went away having been called by the right name.` : good.length ? `${good.length} people went away having been called by their right names.` : 'Nobody was called by the right name.'];
    if (won.length) told.push(`${names(won)} will speak for ${man === you(w) ? 'you' : personOf(w, man)?.name ?? 'your man'}.`);
    if (wrong.length) told.push(`${names(wrong)} ${wrong.length === 1 ? 'was' : 'were'} called something else, and it is being told in the baths.`);
    ctx.report('politics', `A round of the forum before the vote for ${titleIn(w, c.office)}`, told.join(' '), won.length ? 'significant' : undefined);
  }
};
