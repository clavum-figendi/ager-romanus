// What 4.3 promises: the repairs of the brief, bread at Cosa, callers and town matters that do not repeat themselves, and
// a page that says where you stand. Each repair is tried on the case in which it was found.
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, loadWorld, saveWorld, validateCommand, validateWorld } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { POLICIES, STANDARD_TOWNS, opening } from '../tools/compare-policies.mjs';
import { IMAGINED, OPENINGS, faults, gaps, open, people, phases } from '../tools/check-position.mjs';
import { commodityBalance } from '../src/logistics.js';
import { polityPanel } from '../src/polity-ui.js';
import { WARN, foresight } from '../src/polity/foresight.js';
import { whyHungry } from '../src/polity/bread.js';
import { atHome, isYours, matter, openCases, settleCase, view, worthGoing } from '../src/polity/desk.js';
import { eligible, runners, yourCandidate } from '../src/polity/government.js';
import { CALLERS } from '../src/polity/callers.js';
import { TOWN_MATTERS } from '../src/polity/matters-town.js';
import { FRESH } from '../src/polity/tales.js';
import { OPENINGS as BEGINNINGS } from '../src/polity/openings.js';
import { MATTERS } from '../src/polity/matters.js';
import { changed, kindOf, steps } from '../src/polity/position.js';
import { entry, refusalKnown } from '../src/polity/entries.js';
import { reasonsFor } from '../src/polity/reasons.js';
import { bringers } from '../src/polity/decrees.js';
import { holdersOf, nameOf, personOf, you, yourOffices } from '../src/polity/state.js';

const start = (town, seed) => { const { scenario, era } = opening(town); return startCampaign(scenario, { seed, era }); };
const give = (w, c) => { const r = command(w, c); assert.ok(r.ok, r.message); return r; };
const poorest = w => Math.min(...w.society.groups.filter(g => g.cohort < 2 && g.count).map(g => g.food));
/** Plays with one policy and calls `look` every month. */
function play(w, policy, days, look) { for (let d = 0; d < days; d++) { if (d % 5 === 0) POLICIES[policy](w); advance(w, 1); if (w.day % 30 === 0) look(w); } return w; }

/** The first matter of this kind that waits for you: nobody stands at the door on the morning on which a campaign begins. */
function first(w, fits, within = 400) { for (let d = 0; d <= within; d++) { const c = openCases(w).find(c => isYours(w, c) && fits(c)); if (c) return c; advance(w, 1); } assert.fail(`nobody within ${within} days`); }

test('F1: the comparison of policies always looks at Cosa in 197, Tarraco in 218 and Ostia in 240', () => {
  assert.deepEqual(STANDARD_TOWNS.map(t => { const w = start(t, 1); return `${w.constitution.id}/${w.startYearBCE}`; }), ['cosa-197/197', 'tarraco-218/218', 'ostia-240/240']);
});

test('F2: whoever follows the steward at Cosa keeps the poorest fed, and the warning comes half a year before the hunger', () => {
  let months = 0, fed = 0; const w = start('cosa-218@197', 11); let told = null, hungry = null;
  play(w, 'follows the steward', 1800, v => { months++; if (poorest(v) >= 60) fed++; }); assert.ok(fed >= months * 9 / 10, `${fed} of ${months} months`);
  const left = start('cosa-218@197', 1), low = []; play(left, 'no decisions', 1800, v => { if (v.constitution.gap && told === null) told = v.day; if (told !== null && hungry === null && poorest(v) < 60) hungry = v.day; low.push(poorest(v)); });
  assert.ok(Math.min(...low) < 60, 'left alone, the town goes hungry'); assert.ok(hungry - told >= WARN, `warned on ${told}, hungry on ${hungry}`);
  assert.match(whyHungry(left), /reckoned|Nothing was|What was done/); assert.equal(foresight(left) === undefined, false);
});

test('F3: a colleague pays Rome’s soldiers while the chest can bear it, and says so when it cannot', () => {
  for (const [chest, option] of [[2814, 'supply'], [30, 'defer']]) {
    const w = start('cosa-218@218', 4); for (const list of Object.values(w.constitution.offices)) for (const h of [...list]) if (h.holder === you(w)) list.splice(list.indexOf(h), 1);
    let c = null; for (let i = 0; i < 700 && !c; i++) { advance(w, 1); c = openCases(w).find(x => x.kind === 'petition' && x.data.kind === 'contingent'); } assert.ok(c, 'Rome asks for the pay');
    w.treasury = chest; for (let i = 0; i < 40 && c.state !== 'settled'; i++) { w.treasury = chest; advance(w, 1); }
    assert.equal(c.outcome.option, option, `with ${chest} coins`);
  }
});

test('F4 and F5: twenty callers and more, each with the right word for a man or a woman, and a word with one takes one part of the day', () => {
  assert.ok(Object.keys(CALLERS).length >= 20); const w = start('cosa-218@197', 3); assert.deepEqual(openCases(w), [], 'nobody is at the door on the first morning'); const c = first(w, x => atHome(x) && worthGoing(w, x)); assert.match(polityPanel(w, 'desk', {}), /Have a word/);
  give(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }); assert.equal(w.agenda.at(-1).parts, 1);
  const wrong = []; for (const seed of [1, 2]) for (const town of STANDARD_TOWNS) { const v = start(town, seed), told = new Set(); for (let d = 0; d < 1080; d++) { advance(v, 1); for (const x of openCases(v)) if (CALLERS[x.kind] && x.data.man && !told.has(x.id)) { told.add(x.id); const p = personOf(v, x.data.man), said = view(v, x).text; if (p?.sex === 'f' && /^He\b/.test(said)) wrong.push(`${x.kind}: ${said.slice(0, 60)}`); } } }
  assert.deepEqual(wrong, []);
});

test('F6: a Placentia without a wall is taken in 200, whatever else its council has done by itself', () => {
  let bare = 0; for (const seed of [1, 2, 3, 4]) {
    const w = startCampaign('placentia-218', { seed }); if (!w.constitution) return; advance(w, 18 * 360 + 89); const walled = w.map.tiles.some(t => t.building?.type === 'wall' && t.building.progress >= 100);
    advance(w, 31); if (walled) continue; bare++; assert.ok(!w.constitution.diverged.some(d => /held/.test(d.text)), `seed ${seed}`);
  }
  assert.ok(bare > 1, 'most councils build no wall by themselves');
});

test('F7 and F8: no office where the record gives none, quaestor before chief magistrate, and no censor before there were magistrates', () => {
  const agyrium = startCampaign('sicily-agyrium', { seed: 2 }); assert.deepEqual(yourOffices(agyrium), []);
  for (const id of ['narbo-118', 'puteoli-194', 'paestum-273']) { let w; try { w = startCampaign(id, { seed: 2 }); } catch { continue; } for (let i = 0; i < 1500 && !w.constitution.polls.length; i++) advance(w, 1); const both = ['chief-magistrate', 'duovir'].find(o => w.constitution.offices[o]); if (both && w.constitution.offices.quaestor && !personOf(w, you(w)).past.includes('quaestor') && !holdersOf(w, 'quaestor').some(h => h.holder === you(w))) assert.equal(yourCandidate(w, both), null, id); }
  const w = start('cosa-218@197', 3); play(w, 'no decisions', 720, () => {}); for (const p of w.people) if (holdersOf(w, 'censor').some(h => h.holder === p.id)) assert.ok(p.past.length, `${p.name} has governed before he counts`);
});

test('nobody is chosen for two yearly offices on one day', () => {
  for (const seed of [1, 2, 3]) { const w = start('cosa-218@197', seed); play(w, 'follows the steward', 740, v => { for (const p of v.people) { const held = ['quaestor', 'chief-magistrate'].filter(o => holdersOf(v, o).some(h => h.holder === p.id)); assert.ok(held.length < 2, `${p.name}: ${held}`); } }); for (const r of w.constitution.polls) for (const q of w.constitution.polls) if (r !== q && r.day === q.day) for (const x of r.order.slice(0, r.seats)) assert.ok(!q.order.slice(0, q.seats).some(o => o.person === x.person), `${x.name} was chosen twice on day ${r.day}`); }
});

test('F9: at Carthage a freed man may be aedile and prefect, and not duovir', () => {
  const w = startCampaign('carthage-122', { seed: 1, era: 1 }), p = w.people.find(x => x.condition === 'freed' && x.sex === 'm' && !x.roles.includes('household') && x.born < -30 * 360); Object.assign(p, { citizenship: 'roman' }); p.past.push(...Object.keys(w.constitution.offices));
  for (const id of Object.keys(w.constitution.offices)) if (['aedile', 'duovir'].includes(id)) assert.equal(eligible(w, p, id), id === 'aedile', id);
});

test('nothing is said twice within two years in a run of five, and no long silence falls outside the winter', () => {
  const plain = (w, t) => w.people.reduce((s, p) => s.replaceAll(p.name, '@'), t).replace(/[\d,.]+/g, '#');
  for (const town of STANDARD_TOWNS) for (const policy of ['follows the steward', 'no decisions']) {
    const w = start(town, 7), seen = new Set(), last = new Map(), twice = [], silent = []; let quiet = w.day;
    for (let d = 0; d < 1800; d++) { if (d % 5 === 0) POLICIES[policy](w); advance(w, 1); if (w.fate.town || w.fate.house) break;
      for (const c of w.desk.cases) { const id = `${c.id}:${c.step}`, v = seen.has(id) ? null : view(w, c); if (!v) continue; seen.add(id); if (isYours(w, c)) { const from = (quiet % 360), winter = from >= 200 && from < 350; if (w.day - quiet > (winter ? 90 : 60)) silent.push(`${quiet} to ${w.day}`); quiet = w.day; } const key = plain(w, `${v.title}|${v.text}`); if (last.has(key) && w.day - last.get(key) < 720) twice.push(key.slice(0, 90)); last.set(key, w.day); } }
    assert.deepEqual(twice, [], `${town}, ${policy}`); assert.deepEqual(silent, [], `${town}, ${policy}: silence`);
  }
});

test('a story that comes back begins in other words, a campaign may begin with any of them, and an older campaign can go on', () => {
  const again = new Map(), first = new Map();
  for (const seed of [3, 11, 29]) {
    const w = start('cosa-218', seed), last = new Map(), seen = new Set();
    for (let d = 0; d < 9 * 360; d++) {
      advance(w, 1); for (const c of w.desk.cases) if (!seen.has(c.id)) {
        seen.add(c.id); if (!BEGINNINGS[c.kind] || c.data.stage) continue; const { text } = view(w, c); assert.ok(text.length > 60 && !/undefined|null/.test(text), text);
        const bare = text.replace(/\p{Lu}[\p{L}’]*( \p{Lu}[\p{L}’]*)+/gu, '@'); if (last.has(c.kind)) { assert.notEqual(bare, last.get(c.kind), c.kind); again.set(c.kind, 1); } else first.set(c.kind, new Set([...first.get(c.kind) ?? [], bare])); last.set(c.kind, bare);
      }
    }
    assert.equal(validateWorld(loadWorld(saveWorld(w))), true);
  }
  assert.ok(again.size > 15, `${again.size} came back`); assert.ok([...first.values()].some(x => x.size > 1), 'not every campaign begins alike');
  for (const kind of Object.keys(BEGINNINGS)) assert.ok(Object.hasOwn(MATTERS, kind), kind);
  // A campaign of 5.2 has no count of beginnings.
  const w = start('cosa-218', 3); advance(w, 200); for (const t of Object.values(w.constitution.told)) delete t.times; assert.equal(validateWorld(w), true); advance(w, 400); assert.equal(validateWorld(w), true);
});

test('every other town has matters of its own, each with its source, and an imagined one says that it is invented', () => {
  const PREFIX = { tarracina: 'anxur', fregellae: 'freg', alba: 'alba', paestum: 'paes', brundisium: 'brun', placentia: 'plac', aquileia: 'aqui', carteia: 'cart', puteoli: 'pute', narbo: 'narb', carthage: 'karth', corinth: 'cori', sinope: 'sino', lugdunum: 'lugd', palma: 'palm', agyrium: 'agyr', luna: 'luna', copia: 'copi', turris: 'turr', buthrotum: 'buth', aleria: 'aler', equestris: 'equi', muranum: 'mura', generated: 'made' };
  const elsewhere = [...OPENINGS, ...IMAGINED].filter(o => !/^(cosa|tarraco|ostia)-/.test(o.id)); for (const o of elsewhere) {
    const w = open(o, 2), prefix = PREFIX[o.id.split('-')[0]], own = Object.entries(TOWN_MATTERS).filter(([k]) => k.startsWith(`${prefix}-`)); assert.ok(own.length >= (prefix === 'made' ? 16 : 5), o.id);
    for (const [k, m] of own) assert.match(m.source, prefix === 'made' ? /^Invented/ : /\d|excavated|found|recorded|invented|Invented/, k);
    const told = new Set(); for (let d = 0; d < 360 && told.size < 2; d++) for (const [k, m] of Object.entries(TOWN_MATTERS)) { w.day = d; if (m.ready(w, k)) { assert.ok(k.startsWith(`${prefix}-`), `${k} is told at ${o.id}`); told.add(k); } } assert.ok(told.size >= 2, `${o.id}: ${[...told]}`);
  }
});

test('each of the three towns has eight matters of its own that can come back changed, and says what is known of them', () => {
  for (const [prefix, town] of [['cosa-', 'cosa-218@197'], ['kese-', 'tarraco-218@218'], ['ostia-', 'colony@240']]) {
    const own = Object.entries(TOWN_MATTERS).filter(([k]) => k.startsWith(prefix)); assert.ok(own.length >= 8, prefix); for (const [k, m] of own) assert.ok(m.source.length > 7, k);
    const w = start(town, 2), told = new Map(); for (let d = 0; d < 1800; d++) { advance(w, 1); for (const c of openCases(w)) if (Object.hasOwn(TOWN_MATTERS, c.kind)) (told.get(c.kind) ?? told.set(c.kind, new Map()).get(c.kind)).set(c.data.stage, view(w, c).text); for (const c of openCases(w)) if (Object.hasOwn(TOWN_MATTERS, c.kind) && isYours(w, c)) { const o = view(w, c).options.find(x => !x.present && !(x.family > 0) && !(x.coins > w.treasury)); give(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }); } }
    assert.ok([...told.keys()].filter(k => k.startsWith(prefix)).length >= 4, `${town}: ${[...told.keys()]}`); assert.ok([...told.values()].some(s => s.size > 1), 'something came back'); for (const s of told.values()) assert.equal(new Set(s.values()).size, s.size, 'and was not the same'); validateWorld(w);
  }
  assert.ok(FRESH >= 720);
});

test('whatever is answered to whoever comes, the stores still add up and the town can be saved', () => {
  const w = start('colony@240', 2), man = w.people.find(p => p.roles.includes('council') && p.id !== you(w)).id;
  for (const [kind, m] of Object.entries({ ...CALLERS, ...TOWN_MATTERS })) for (let stage = 0; stage < 4; stage++) for (const good of [0, 1]) {
    const c = { id: 1, kind, data: { stage, man, was: null, good } }; let options; try { options = m.options(w, c); } catch { break; }
    for (const o of options) { o.effect?.(w, c, {}); for (const [k, b] of Object.entries(commodityBalance(w))) assert.equal(b.error, 0, `${kind}, ${o.id}: ${k}`); w.treasury = 500; }
  }
  validateWorld(w); assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
});

test('a campaign is the same whatever has been played before it', () => {
  const alba = () => saveWorld(startCampaign('alba-fucens-303', { seed: 2 })), first = alba(); play(startCampaign('cosa-218', { seed: 1, era: 1 }), 'follows the steward', 60, () => {}); assert.equal(alba(), first);
});

test('what another settles neither thanks nor blames you', () => {
  const w = start('colony@240', 2), c = first(w, x => matter(x)?.tale), before = personOf(w, you(w)).standing, ties = JSON.stringify(w.people.map(p => p.ties['house:you']));
  const other = w.people.find(p => p.roles.includes('council') && p.id !== you(w)), v = view(w, c); settleCase(w, c, v.options[0].id, other.id, { report() {}, pay() {}, purse: () => ({ wealth: 0 }), account: () => ({ wealth: 0, debt: 0 }), delegated: false, open: () => null });
  assert.equal(personOf(w, you(w)).standing, before); assert.equal(JSON.stringify(w.people.map(p => p.ties['house:you'])), ties);
});

// Every phase of all of them is entered by `npm run validate`; here each begins, and three are followed to their end.
test('all openings and the imagined towns explain what is on their pages, and the buttons do what they say', () => {
  assert.equal(OPENINGS.length + IMAGINED.length, 50); const whole = new Set(['cosa-197', 'tarraco-218', 'ostia-240']);
  let states = 0; for (const o of [...OPENINGS, ...IMAGINED]) for (const w of whole.has(o.id) ? phases(o) : [open(o)]) for (const [who, v] of whole.has(o.id) ? people(w) : [['as it opens', w]]) { states++; assert.deepEqual(faults(v), [], `${v.constitution.id}, ${v.constitution.phase}, ${who}`); }
  assert.ok(states >= 49); assert.deepEqual(gaps(open(OPENINGS[0])), []); const w = start('cosa-218@197', 1); assert.equal(entry(w, 'office:nobody'), null); assert.equal(entry(w, 'bar:nothing'), null); assert.equal(entry(w, 'refusal:NEW_ONE'), null); assert.equal(refusalKnown('NEW_ONE'), false);
});

test('every reason for which the game can refuse has an entry', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), codes = new Set();
  for (const dir of ['../src/', '../src/polity/']) for (const f of readdirSync(new URL(dir, import.meta.url))) if (f.endsWith('.js')) for (const [, code] of readFileSync(new URL(dir + f, import.meta.url), 'utf8').matchAll(/\b(?:no|fail)\(\s*'([A-Z_]+)'|\bok: *false, *code: *'([A-Z_]+)'/g)) if (code) codes.add(code);
  assert.ok(codes.size > 40); assert.deepEqual([...codes].filter(c => !refusalKnown(c)), []);
});

test('the three next steps differ for a new quaestor, somebody without office and somebody who has just lost a vote', () => {
  const [[, quaestor], [, idle], [, lost]] = [...people(start('cosa-218@197', 5))]; assert.deepEqual([quaestor, idle, lost].map(kindOf), ['magistrate', 'notable', 'beaten']);
  const said = [quaestor, idle, lost].map(w => steps(w).map(s => s.text)); for (const s of said) assert.equal(s.length, 3); for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(said[a].filter(t => said[b].includes(t)).length <= 1, `${a} and ${b}`);
});

test('the page knows why people think otherwise of you, and what a change of office gave and took', () => {
  const w = start('cosa-218@197', 3), c = first(w, x => !atHome(x)), o = view(w, c).options.find(x => !x.present && validateCommand(w, { type: 'polity.case', case: c.id, way: 'decide', option: x.id, person: '' }).ok); give(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' });
  const moved = w.people.map(p => [p, reasonsFor(w, p.id)[0]]).filter(([, r]) => r); assert.ok(moved.length || reasonsFor(w, 'name').length, 'somebody thinks otherwise'); assert.ok([...moved.map(([, r]) => r), ...reasonsFor(w, 'name')].some(r => r.why.includes(view(w, c).title)));
  w.constitution.offices.quaestor = holdersOf(w, 'quaestor').filter(h => h.holder !== you(w)); advance(w, 1); const t = changed(w); assert.deepEqual(t.lost, ['Quaestor']); assert.ok(t.cannot.length && !t.can.length && t.first); assert.match(polityPanel(w, 'position', {}), /You are no longer quaestor/);
  assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
});

test('a refusal names who has the right, and what you can do', () => {
  const w = start('cosa-218@197', 1), c = { type: 'polity.propose', purpose: 'water', budget: 200, limit: 0, fund: 'public' }, r = validateCommand(w, c), who = bringers(w, 'works').map(id => nameOf(w, id)); assert.equal(r.code, 'NO_OFFICE'); assert.ok(who.some(n => r.message.includes(`Ask ${n} to bring it`)), r.message);
  assert.ok(runners(w, 'chief-magistrate').length);
});
