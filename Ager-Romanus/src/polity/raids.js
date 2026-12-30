// A raid as the people of a governed town live through it. It is seen, it comes, and it is over; each of the three is
// told, and in each of the first two there is something for you to do, whatever you are. Who decides and leads is in the
// record of the town; what a quaestor, an aedile, an officer or a man without an office does is invented and says so.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { HOUSE, affairs, actorFor, fit, inTown, isOffice, personOf, recordOf, you, yourOffices } from './state.js';
import { changeTie, localName } from './people.js';
import { o } from './kit.js';
import { because } from './reasons.js';
import { PURPOSES } from './purposes.js';
import { vote } from './decrees.js';
import { deed, fades } from './absence.js';
import { turn } from './tales.js';
import { THREAT_NAMES, foeOf, mannerOf } from '../settlement-world.js';

const gov = w => w.constitution, band = w => w.settlement.world.threats[0] ?? null;
/** What an empty stomach or a full one is worth in a line, and how many men somebody can bring of his own. */
const FED = 3, OWN = 8, CLERKS = 6, NAMED = 6;

// ── Whose part is whose ──
const carriers = w => affairs(w).alarm.carryOut.filter(id => isOffice(w, id));
/** `chief` arms the men and leads them; `officer` leads them by a commander’s orders; the rest have work of their own. */
export function partOf(w) {
  const mine = yourOffices(w); if (mine.some(id => carriers(w).includes(id))) return recordOf(w).status === 'command-post' ? 'officer' : 'chief';
  return mine.includes('quaestor') ? 'quaestor' : mine.includes('aedile') ? 'aedile' : 'notable';
}
/** Whether you may command when it comes to blows. */
export const mayLead = w => ['chief', 'officer'].includes(partOf(w)) && inTown(w, you(w));
/** Who answers for the defence today: a man, or the body that has it. */
export const leaderOf = w => { const id = actorFor(w, carriers(w)); return id ?? affairs(w).alarm.carryOut[0] ?? null; };
export const PART = Object.freeze({
  chief: { does: 'You arm the men, with the council’s yes, and you lead them.', label: 'inferred', source: 'At Urso a duovir led out the armed colonists when most of the decurions present had voted for it (lex Ursonensis 103). That is attested there; for any other town it is inferred.' },
  officer: { does: 'You carry out the commander’s orders, and you may speak before he gives them.', label: 'invented', source: 'Invented: no source tells how such a post was led from day to day.' },
  quaestor: { does: 'You do not command. You pay and feed the men within what was voted, you see to the chest, and you answer for both.', label: 'invented', source: 'Invented. That a quaestor answers for the chest is borrowed from Firmum and Rome.' },
  aedile: { does: 'You do not command. Water, bread and the market are yours while the gates are shut.', label: 'invented', source: 'Invented, from what aediles did in quiet years.' },
  notable: { does: 'You hold no command. You have people, a purse and a name, and it will be noticed what you do with them.', label: 'invented', source: 'Invented. That leading men armed their own people in an emergency is told of Rome (the Fabii: Livy 2.48–49).' },
});

/** What the commander answers: known before it is asked, and told to nobody. */
const spares = w => roll(w, 'raid-commander', gov(w).raid.id, 100) < gov(w).service, hears = w => roll(w, 'raid-road', gov(w).raid.id, 100) < 35 + Math.trunc(personOf(w, you(w)).skills.war / 2);
// ── What each can do ── `run` changes the raid; its price stands on the answer itself.
const fed = n => (w, r) => { r.fed = fit(r.fed + n, -1, 2); }, men = n => (w, r) => { r.men += n; }, stands = (w, r) => { r.line = true; r.men += 1; };
const CHOICES = Object.freeze({
  quaestor: [
    [['feed', 'Pay the men and feed them well · 40 coins, 60 grain', 'All that was voted for it. Men who have eaten stand longer.', { coins: 40, grain: 60, leans: { labourers: 5, veterans: 4, landed: -2 }, run: fed(2) }],
      ['half', 'Give them half, and keep the rest for the winter · 15 coins, 25 grain', 'It is within what was voted. They will notice.', { coins: 15, grain: 25, leans: { landed: 4, labourers: -4, veterans: -4 }, run: fed(-1) }],
      ['purse', 'Feed them out of your own store · 45 from the family', 'The chest stays as it is, and your name is on the bread.', { family: 45, leans: { labourers: 6, veterans: 5, landed: -4 }, run: fed(2), name: 2 }]],
    [['chest', 'Carry the chest and the tablets into the temple', 'It takes eight men off the wall for an hour, and the chest is safe.', { run: (w, r) => { r.hidden = true; r.men -= OWN; } }],
      ['hire', 'Have porters carry it · 25 coins', 'Nobody leaves the wall. The porters know now how heavy it is.', { coins: 25, leans: { labourers: 3 }, run: (w, r) => { r.hidden = true; } }],
      ['line', 'Leave the chest, and take your clerks to the wall', 'Six more men, and you among them. The door of the treasury is an ordinary door.', { leans: { veterans: 5, soldiers: 4 }, run: (w, r) => { stands(w, r); r.men += CLERKS; } }]]],
  aedile: [
    [['water', 'Fill the cisterns and set buckets under the eaves · 20 coins', 'Half as much burns, if something burns.', { coins: 20, leans: { women: 4, labourers: 3 }, run: (w, r) => { r.water = true; } }],
      ['store', 'Bring the dealers’ grain inside, at a fixed price', 'There is bread while the gates are shut. The dealers will not thank you.', { leans: { labourers: 6, traders: -8 }, run: (w, r) => { r.stores = true; fed(1)(w, r); } }],
      ['open', 'Keep the market open as long as one can', 'The dealers earn, and what lies on the stalls lies there for everybody.', { leans: { traders: 7, labourers: -2 }, run: (w, r) => { r.stalls = true; } }]],
    [['shut', 'Shut the gates at noon', 'The town is ready early. Some of the country people will still be on the road.', { leans: { landed: 3, smallholders: -6, tenants: -5 }, run: (w, r) => { r.gate = 'shut'; } }],
      ['late', 'Keep one gate open until dark', 'Everybody gets in, and the bar goes on last of all.', { leans: { smallholders: 6, tenants: 5, landed: -3 }, run: (w, r) => { r.gate = 'late'; } }],
      ['line', 'Shut them, and stand on the wall yourself', 'One man more, whom everybody knows.', { leans: { veterans: 4 }, run: (w, r) => { r.gate = 'shut'; stands(w, r); } }]]],
  officer: [
    [['ask', 'Ask the commander for men from the ships', 'He gives them if he can spare them. He does not like to be asked twice.', { after: w => spares(w) ? '“Fourteen,” he says, “and I want them back.” They come up the hill the same evening, with their own oars, since nobody had told them what for.' : '“Everybody wants men,” he says. He has a map in front of him, and you are not on it.', run: (w, r) => { const yes = spares(w); r.men += yes ? 14 : 0; gov(w).service = fit(gov(w).service - (yes ? 2 : 4), 0, 100); r.told = yes ? 'given' : 'refused'; } }],
      ['speak', 'Say that they should be met on the road', 'You know the ground. He may hear you.', { after: w => hears(w) ? 'He lets you draw it for him in the sand. “There?” he asks. “Good. There.”' : 'He hears you out. “On the wall,” he says. “As I said.”', run: (w, r) => { const yes = hears(w); if (yes) r.men += 8; r.told = yes ? 'heard' : 'unheard'; } }],
      ['obey', 'Ask for your orders, and nothing else', 'He has an opinion of men who do that. It is a good one.', { run: (w, r) => { gov(w).service = fit(gov(w).service + 3, 0, 100); r.told = 'orders'; } }]],
    [['front', 'Stand in the first rank', 'The men see you, and so does the enemy.', { leans: { soldiers: 8, veterans: 5 }, run: (w, r) => { stands(w, r); fed(1)(w, r); } }],
      ['reserve', 'Keep twenty men back by the gate', 'You will be where the line gives way, and have nothing to tell afterwards.', { run: (w, r) => { r.men += 4; r.gate = 'shut'; } }]]],
  notable: [
    [['bring', 'Bring your people in from the farm · 10 from the family', 'They are safe, and so is what they can carry. The work stands still for a while.', { family: 10, leans: { tenants: 4 }, run: (w, r) => { r.home = true; } }],
      ['lend', 'Send eight of your people to the wall', 'The line is longer by eight. Your farm lies open.', { leans: { veterans: 5, soldiers: 4, labourers: 3 }, run: men(OWN), name: 1 }],
      ['money', 'Pay for the men’s bread · 30 from the family', 'It will be said whose bread it was.', { family: 30, leans: { labourers: 6, veterans: 3 }, run: fed(1), name: 1 }],
      ['away', 'Stay at home, and say nothing', 'It costs nothing, today.', { leans: { veterans: -5, landed: -2 }, run: (w, r) => { r.home = true; r.away = true; } }]],
    [['line', 'Take your grandfather’s shield, and stand in the line', 'You command nobody. You will see it from there.', { leans: { veterans: 6, soldiers: 5, labourers: 3 }, run: stands }],
      ['door', 'Bar your own door, with your people behind it', 'What is yours stays yours.', { leans: { labourers: -4 }, run: (w, r) => { r.home = true; } }],
      ['take', 'Take in whoever is standing in the street', 'It gets very crowded. Nobody will be carried off out of your house.', { leans: { women: 6, freed: 5, labourers: 4 }, run: (w, r) => { r.shelter = true; } }]]],
});
/** What the chief magistrate has besides the great question, which is put to him as a petition. */
const LEADING = Object.freeze([[['eat', 'Let them eat before they stand · 40 grain', 'An hour, and a hot meal.', { grain: 40, leans: { labourers: 4, veterans: 4 }, run: fed(1) }], ['drill', 'Have them drill until dark', 'They will know their places, and hate you a little.', { leans: { veterans: 4, labourers: -3 }, run: men(4) }]]]);
/** Where they are to be paid off instead, it is the quaestor who counts out the money. */
const COUNTING = Object.freeze([['count', 'Count it out to the last coin', 'They take it and go. Everybody will know that the town pays.', { leans: { landed: 2 }, run: () => {} }],
  ['light', 'Put the worn coins at the bottom of the bag', 'Sixty coins stay in the chest. If somebody bites on one of them, they will come after all.', { leans: { traders: 3 }, run: (w, r) => { w.treasury += 60; if (roll(w, 'raid-bag', r.id, 3) === 0) { band(w).prepared = 'none'; r.told = 'bitten'; } } }],
  ['hide', 'Pay, and carry the rest into the temple · 25 coins', 'They will have seen how much is left, otherwise.', { coins: 25, leans: { landed: 4 }, run: (w, r) => { r.hidden = true; } }]]);
const bought = w => band(w)?.prepared === 'tribute';
const listFor = (role, stage) => role === 'chief' ? LEADING[stage] ?? [] : CHOICES[role][stage];
const stageOf = c => c.kind === 'raid' ? 0 : 1;
const optionsFor = (w, c) => { const r = gov(w).raid; return !r ? [] : (c.data.pay ? COUNTING : listFor(c.data.role, stageOf(c))).map(([id, label, text, { run, name = 0, after = null, ...more }]) => o(id, label, text, { ...more, ...(after ? { after: after(w) } : {}), fair: name, effect: w => { const x = gov(w).raid; run(w, x); x.did.push(id); } })); };
const days = (w, day) => day - w.day <= 1 ? 'tomorrow' : `in ${tally(day - w.day, 'days')}`;
const whither = (w, r) => r.target === 'coast' ? 'the harbour' : r.target === 'estate' ? w.estates[r.site]?.name.replace(/ \(schematic\)$/, '') ?? 'a farm' : 'the town';
const settled = Object.freeze({ none: 'Nobody has given an order yet.', muster: 'The men have been called to arms.', shelter: 'The country people are being brought inside.', allies: 'A neighbour has been asked for men.', tribute: 'They are to be bought off.' });
export const ordered = w => settled[band(w)?.prepared ?? 'none'];
/** Who saw them first, and how they are seen from the wall: another way each time. */
const SEEN = Object.freeze({
  pirates: [['Sails behind the headland', 'A fisherman has left his nets out there.'], ['A boat that shows no light', 'The watch on the hill counted oars, and then counted again.'], ['Nobody sells fish today', 'All the boats came home before noon.']],
  brigands: [['Fires in the hills', 'A shepherd saw them, and did not wait to be seen.'], ['The road is empty', 'A carter is two days late, and his mule has come without him.'], ['Dogs, and then no dogs', 'It began at the farthest farm.']],
  foragers: [['Horsemen on the road', 'They asked a boy where the barns are. He pointed the wrong way.'], ['Wagons without a load', 'They are empty, and they are coming here.'], ['Dust beyond the fields', 'Those who were out there have come in with the tools in their hands.']],
  soldiers: [['Tents beyond the river', 'There is a ditch round them, dug very straight.'], ['A letter from their officer', 'It is polite, and it knows how many barns we have.'], ['Men who march in step', 'A carter noticed that first, and then the swords.']],
  raiders: [['A spear in the boundary stone', 'Nobody has pulled it out.'], ['Smoke on the far side', 'Their women and cattle have been sent up the valley.'], ['The market people have not come', 'They know something, and nobody told us.']],
});
const ARRIVED = Object.freeze([['They are here', ''], ['Before the walls', 'One can hear them.'], ['Tomorrow', 'Few will sleep.']]);
/** The two moments in which everybody has a part. They are matters like any other, on nobody’s desk but yours. */
export const RAID_MATTERS = {
  raid: { affair: 'house', opens: () => false, days: 20, grave: true, place: 'The gate', source: PART.quaestor.source, title: (w, c) => turn(w, 'raid', SEEN[c.data.foe])[0],
    text: (w, c) => { const r = gov(w).raid; return r ? `${turn(w, 'raid', SEEN[c.data.foe])[1]} About ${r.strength} ${foeOf(w, r)}, making for ${whither(w, r)}, and here ${days(w, r.arrives)}. ${ordered(w)} ${PART[c.data.role].does}` : 'It is over.'; }, fallback: 'You were asked, and had no answer.', options: optionsFor },
  'raid-gate': { affair: 'house', opens: () => false, days: 1, grave: true, place: 'The gate', source: PART.quaestor.source, title: w => turn(w, 'raid-gate', ARRIVED)[0], text: (w, c) => { const r = gov(w).raid, [, how] = turn(w, 'raid-gate', ARRIVED); return r ? `${how && `${how} `}${r.strength} ${foeOf(w, r)}, by tomorrow morning. ${ordered(w)} ${c.data.pay ? 'The bag is on your table.' : PART[c.data.role].does}` : 'It is over.'; }, fallback: 'You are seen where you always are at this hour.', options: optionsFor },
};
/** Under what evidence somebody’s part in a raid stands. */
export const partSource = c => ['raid', 'raid-gate'].includes(c.kind) ? PART[c.data.role].source : null;

// ── The days ──
/** Sees a raid come, puts your part to you, and lets go of a raid that has turned aside. */
export function raidsDay(w, ctx) {
  const g = gov(w), t = band(w), r = g.raid; if (r?.owed) { ctx.pay(w, r.owed); r.owed = 0; }
  if (r && !r.over && r.id !== t?.id) { r.over = { day: w.day, how: 'gone', won: true, foe: 0, town: 0, fallen: [], lost: { coins: 0, chest: 0, grain: 0, cattle: 0, captives: 0, burnt: 0, gates: 0, farm: 0 }, said: [] }; closeParts(w); }
  if (!t) return;
  if (g.raid?.id !== t.id) {
    g.raid = { id: t.id, kind: t.kind, from: t.from, strength: t.strength, target: t.target, site: t.site, sighted: w.day, arrives: t.arrives, role: partOf(w), fed: 0, men: 0, hidden: false, water: false, stores: false, stalls: false, gate: null, line: false, home: false, away: false, shelter: false, told: null, did: [], owed: 0, over: null };
    if (inTown(w, you(w))) put(w, 'raid', Math.max(w.day + 2, t.arrives - 2), ctx);
  } else if (g.raid.arrives - w.day === 1 && inTown(w, you(w))) { closeParts(w); g.raid.role = partOf(w); put(w, 'raid-gate', g.raid.arrives, ctx); }
}
function put(w, kind, due, ctx) { const r = gov(w).raid, role = r.role, pay = kind === 'raid-gate' && bought(w); if (pay && role !== 'quaestor' || !listFor(role, kind === 'raid' ? 0 : 1).length) return; const c = ctx.open(kind, { role, foe: mannerOf(w, r), man: leaderMan(w), pay }); if (c) c.due = due; }
const leaderMan = w => { const id = leaderOf(w); return id && id !== you(w) && personOf(w, id) ? id : null; };
/** What was not answered in time is over with the raid: that you did not answer is said on the page of the raid. */
function closeParts(w) { for (const c of w.desk.cases) if (['raid', 'raid-gate'].includes(c.kind) && c.state !== 'settled') { c.state = 'settled'; c.outcome = { decidedBy: c.owner, option: 'absent', day: w.day }; } }

// ── Arms ── a chief magistrate asks the council before he arms anybody.
/** The council’s vote on calling the men to arms: null where one man may do it alone. */
export function callToArms(w) {
  const body = affairs(w).alarm.decide.find(id => !isOffice(w, id)); if (!body || !PURPOSES.watch) return null;
  const m = { id: gov(w).nextMotion++, affair: 'alarm', proposer: you(w), terms: { purpose: 'watch', place: null, limit: 0, used: 0 }, fund: 'public', budget: 0, days: 1, at: 0, day: w.day, caseId: null, pledges: {} }, result = vote(w, m, body);
  return { ...result, voices: m.voices };
}

// ── The fight ── what your part and the others’ change in it. Read by battle.js; nothing of it exists where no constitution does.
/** Men, quality and gates as they stand after what was done: added to what the town would have had. */
export const raidArms = (w, t) => { const r = gov(w)?.raid; return r && t && r.id === t.id && !r.over ? { men: Math.max(0, r.men), fewer: Math.max(0, -r.men), arms: r.fed * FED, barred: r.gate === 'shut' ? true : r.gate === 'late' ? false : null } : { men: 0, fewer: 0, arms: 0, barred: null }; };
/** What they carry off, less what was put out of their reach. */
export function raidSpares(w, t, r, field) {
  const x = gov(w)?.raid; if (!x || x.id !== t.id || x.over) return r;
  const share = (n, k) => Math.floor(n * k / 100), q = r.taken, people = x.gate === 'late' || x.shelter ? 40 : x.gate === 'shut' ? 120 : 100, grain = x.stores ? 40 : 100, coins = x.stalls ? 150 : 100;
  return { ...r, burnt: x.water ? r.burnt.slice(0, Math.ceil(r.burnt.length / 2)) : r.burnt, taken: { ...q, captives: field ? q.captives : share(q.captives, people), grain: field ? q.grain : share(q.grain, grain), coins: share(q.coins, coins) } };
}
/** Once they are inside, an unlocked treasury is worth more to them than any market stall. On the shore they find only the box with the harbour money. */
export const chestLoss = (w, t, r, field) => { const x = gov(w)?.raid; return !x || x.id !== t.id || x.over || field || r.won || x.hidden || !r.taken.coins ? 0 : Math.floor(Math.min(240, Math.floor(w.treasury / 10)) / (t.target === 'coast' ? 3 : 1)); };

// ── Afterwards ──
const PAID = 'paid', FOUGHT = 'fought';
/** What is said of somebody after a raid, said to him: “was brave” as “You were brave”, “held them, and has slept” as “You held them, and have slept”. */
export const toYou = why => `You ${why.replace(/^was |(?<=, and )was /g, 'were ').replace(', and has ', ', and have ').replace(/^answers /, 'answer ').replace(' of his own ', ' of your own ')}`;
/** Writes down how it ended, who is praised for it and who is blamed. Called once by the fight, with what was really lost. */
export function raidOver(w, t, { r = null, lost, how = FOUGHT }) {
  const x = gov(w)?.raid; if (!x || x.id !== t.id || x.over) return; const me = you(w), lead = leaderOf(w), mine = lead === me, won = how === PAID ? true : r.won, dead = r?.dead ?? 0;
  const farm = how === FOUGHT && !won && x.from !== 'sea' && !x.home ? 20 + roll(w, 'raid-farm', x.id, 25) : 0; x.owed = farm;
  const said = [], say = (who, good, why, n) => { said.push({ who, good, why }); const p = personOf(w, who); if (p && n > 0) p.standing = fit(p.standing + n, 0, 100); else if (p && n) fades(p, -n); };
  because(w, won ? 'the raid was beaten off' : 'the raid', () => {
    if (how === PAID) say(lead ?? 'council', false, 'paid them to go by. It was cheap, and it will not be the last time.', -2);
    else {
      say(lead ?? 'council', won, won ? dead > 8 ? 'held them, and has been to every house in which somebody is missing.' : ['held them, and did not shout once.', 'held them. The boys are playing it already, and quarrel about who is to be who.', 'held them, and has slept since then for a night and a day.'][roll(w, 'raid-praise', x.id, 3)] : byName(w, t, x), won ? 6 : -6);
      if (x.fed > 0 && !mine) say(me, true, x.role === 'quaestor' ? 'had the bread on the wall before anybody asked for it.' : x.role === 'notable' ? 'paid for bread that others ate.' : 'saw to it that they had eaten.', 2);
      if (x.fed < 0) say(me, false, 'counted out half. The men have told it everywhere: half.', -3);
      if (x.role === 'quaestor' && lost.chest) say(me, false, `answers for the chest, and the chest stood open. ${tally(lost.chest, 'coins')}.`, -4); if (x.role === 'quaestor' && x.hidden) say(me, true, 'gave back the chest with the seal on it.', won ? 1 : 3);
      if (x.water && r.burnt.length) say(me, true, 'had set the buckets out before anybody smelt smoke.', 2); if (x.gate === 'late') say(me, true, 'held the gate open until the last cart was through.', 2); if (x.gate === 'shut' && lost.captives) say(me, false, 'shut the gate at noon. Some were still on the road.', -3);
      if (x.line) say(me, true, won ? ['stood in the line like everybody else, and was as frightened.', 'stood in the line, and lost a sandal, and did not notice it until noon.', 'stood where the gap was. Somebody had to.'][roll(w, 'raid-line', x.id, 3)] : 'stood in the line, and was among the last to leave it.', 4); else if (x.men >= OWN && !mine) say(me, true, 'sent men of his own to the wall.', 2);
      if (x.shelter) say(me, true, 'had forty people sleeping in the hall.', 2); if (x.away && !x.line) say(me, false, 'was not seen.', -4); else if (!x.did.length && x.role !== 'chief' && inTown(w, me)) say(me, false, 'was asked twice what was to be done, and had no answer.', -3);
    }
  });
  for (const s of said) if (s.who === me) deed(w, `The raid of the ${foeOf(w, x)}. ${toYou(s.why)}`, s.good, 8);
  if (x.line) for (const p of w.people) if (['veterans', 'soldiers'].includes(p.interest)) changeTie(p, HOUSE, 4);
  x.over = { day: w.day, how, won, foe: r?.foeDead ?? 0, town: dead, fallen: Array.from({ length: Math.min(dead, NAMED) }, (_, i) => localName(w, recordOf(w).status === 'provincial-city' ? 'greek' : 'latin', `fallen-${x.id}-${i}`)), lost: { ...lost, farm }, said: said.slice(0, 8) }; closeParts(w);
}
const byName = (w, t, x) => t.prepared === 'none' && x.did.length < 2 ? 'had been told in time, and called nobody.' : 'was brave, and had them in the wrong place.';
/** In which of its three moments the raid is: what the clock stops for. */
export const raidStage = w => { const r = gov(w)?.raid; return !r ? '' : `${r.id}:${r.over ? 'over' : r.arrives - w.day <= 1 ? 'here' : 'seen'}`; };

export function validateRaid(w, must, record, int) {
  const r = gov(w).raid; if (r === null) return; const flag = v => typeof v === 'boolean'; record(r, 'id kind from strength target site sighted arrives role fed men hidden water stores stalls gate line home away shelter told did owed over');
  must(int(r.id, 0, 1e9) && Object.hasOwn(THREAT_NAMES, r.kind) && int(r.strength, 0, 500) && int(r.sighted, 0, w.day) && int(r.arrives, 0, 1e9) && Object.hasOwn(PART, r.role) && int(r.fed, -1, 2) && int(r.men, -60, 120) && [r.hidden, r.water, r.stores, r.stalls, r.line, r.home, r.away, r.shelter].every(flag) && [null, 'shut', 'late'].includes(r.gate) && (r.told === null || typeof r.told === 'string') && Array.isArray(r.did) && r.did.length <= 8 && int(r.owed, 0, 1000), 'raid');
  if (r.over) { const v = r.over; record(v, 'day how won foe town fallen lost said'); record(v.lost, 'coins chest grain cattle captives burnt gates farm'); must(int(v.day, 0, w.day) && ['fought', 'paid', 'gone'].includes(v.how) && flag(v.won) && int(v.foe, 0, 500) && int(v.town, 0, 1000) && v.fallen.length <= NAMED && Object.values(v.lost).every(n => int(n, 0, 1e6)) && v.said.length <= 8, 'end of a raid'); for (const s of v.said) { record(s, 'who good why'); must(typeof s.who === 'string' && flag(s.good) && typeof s.why === 'string' && s.why.length <= 200, 'word on a raid'); } }
}
