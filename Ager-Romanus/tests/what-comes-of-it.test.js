// What a page tells before you press: an answer does what its card says, asking about it changes nothing, every name and word
// opens a card, and what you have done is found again where it was done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, getBuildings, stateHash, validateCommand } from '../src/sim.js';
import { figures, moves, outcome } from '../src/outcome.js';
import { changedHTML, leansTo, outcomeCard, saying, sidesOf, termsHTML, termsOf } from '../src/outcome-ui.js';
import { chance, loudest, road } from '../src/prospect.js';
import { about, agreement, groupsOf } from '../src/about.js';
import { AIMS, GROUPS, KIND, PURPOSE_SIGNS, SERVES, SIGNS, SKILLS, weight } from '../src/signs.js';
import { ico } from '../src/icons.js';
import { hinterlandModel } from '../src/hinterland-model.js';
import { traces } from '../src/traces.js';
import { findings, rulings } from '../src/grain-case.js';
import { inquestView } from '../src/polity/inquest.js';
import { traceSpot, tracesHTML } from '../src/traces-ui.js';
import { basis, disc, suretyOf } from '../src/surety.js';
import { personMark } from '../src/recorded.js';
import { breadHTML } from '../src/bread-ui.js';
import { hunger } from '../src/polity-ui.js';
import { foresight } from '../src/polity/foresight.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { personOf, purse, you } from '../src/polity/state.js';
import { leaning } from '../src/polity/index.js';
import { keepers } from '../src/polity/estate.js';
import { SHOPS, chance as opening } from '../src/polity/shops.js';
import { pages } from './helpers/pages.mjs';

const TOWNS = [['cosa-218', 1], ['tarraco-218', 0], ['corinth-44', 0]], start = ([id, era]) => startCampaign(id, { seed: 240, era });
const answers = w => openCases(w).flatMap(c => (view(w, c)?.options ?? []).map(o => ({ type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' })));

test('what the day itself costs or brings your house is not laid at the door of an answer', () => {
  const w = start(TOWNS[0]); let settled = 0;
  for (let day = 1; day <= 64; day++) {
    advance(w, 1); if (figures(w).get('purse') !== purse(w).wealth - purse(w).debt) settled++;
    assert.ok(!outcome(w, { type: 'polity.inspect', district: w.country[0].id }).moves.some(m => m.key === 'purse'), `day ${day}: a ride costs no money`);
  }
  assert.ok(settled > 0, 'the purse is shown as it stands once the month is paid');
});

test('an answer moves what its card says, and asking about it changes nothing', () => {
  let certain = 0, witnesses = 0, chance = 0;
  for (const town of TOWNS) {
    const w = start(town);
    for (const days of [24, 30, 30, 30, 30]) {
      advance(w, days); const before = stateHash(w);
      for (const c of answers(w)) {
        const o = outcome(w, c); assert.equal(outcome(w, c), o, 'told once for one state of the town');
        if (o.locked) { witnesses++; assert.equal(o.ok, false); assert.ok(o.why); assert.match(outcomeCard(w, c, 'x'), /<li>/, 'what a witness could do is told all the same'); }
        if (!o.ok) continue;
        assert.ok(o.moves.every(m => m.lo <= m.n && m.n <= m.hi && m.odds > 0 && m.odds <= 100));
        const done = structuredClone(w); assert.ok(command(done, c).ok); const real = new Map(moves(figures(w), figures(done)));
        for (const m of o.moves) if (m.odds === 100 && m.lo === m.hi) { certain++; if (m.key.startsWith('p:') && real.get(m.key) === undefined) chance++; else assert.equal(real.get(m.key), m.n, `${town[0]} day ${w.day} ${c.option}: ${m.key}`); }
      }
      assert.equal(stateHash(w), before, 'asking is free');
    }
  }
  // Who hears of an answer is drawn by lot, and five tries can agree by chance.
  assert.ok(certain > 60 && chance * 50 <= certain, `${certain} certain changes tried, ${chance} did not come`); assert.ok(witnesses, 'some answers are for those who have gone to see');
});

test('under an answer stands its price in words, on its card everything else, and nothing that cannot be known', () => {
  const w = start(TOWNS[0]); advance(w, 60); const [c] = answers(w).filter(c => outcome(w, c).ok && outcome(w, c).moves.some(m => ['chest', 'store', 'purse'].includes(m.key) && m.n < 0)); assert.ok(c, 'some answer costs something');
  assert.match(termsOf(w, c).join(' · '), /^\d[\d,]* (?:coins?|grain) from (?:the chest|the store|your purse) · /); assert.match(termsHTML(w, c), /class="pl-tell" data-about="outcome"/); assert.doesNotMatch(termsHTML(w, c).replace(/<button.*$/, ''), /<svg|<img/, 'words, no signs');
  for (const c of answers(w)) { const o = outcome(w, c), card = outcomeCard(w, c, 'x'); if (o.ok) for (const m of o.moves.filter(m => ['chest', 'store', 'purse'].includes(m.key))) assert.ok(card.includes(`<b class="${m.n > 0 ? 'up' : 'down'}">`), m.key); }
  const purpose = Object.keys(PURPOSES).find(id => sidesOf(w, id).length === 2), [glad, cross] = sidesOf(w, purpose); assert.match(glad, /speak well of it\.$/); assert.match(cross, /do not like it\.$/);
  assert.equal(changedHTML(w, { moves: [], events: [] }), '', 'nothing moved, nothing said');
  // Two towns that differ only in what nobody can see are told the same.
  const hidden = structuredClone(w); for (const x of hidden.constitution.contracts) x.flaw = !x.flaw;
  for (const c of answers(w)) assert.deepEqual(outcome(hidden, c).moves, outcome(w, c).moves);
});

test('the price of an answer is told: beneath your own, and in the words of what you ask of somebody else', () => {
  const figures = s => s.replace(/<[^>]+>/g, ' ').match(/\d[\d,]*/g)?.map(n => +n.replaceAll(',', '')) ?? [], told = { true: 0, false: 0 };
  for (const town of TOWNS) {
    const w = start(town);
    for (let day = 0; day < 240; day += 12) {
      for (const c of openCases(w)) for (const o of view(w, c).options) {
        const mine = isYours(w, c), order = { type: 'polity.case', case: c.id, way: mine ? 'decide' : 'write', option: o.id, person: '' }, r = validateCommand(w, order), said = `${saying(o, mine)} ${termsHTML(w, order)} ${r.message ?? ''}`, price = [...figures(o.label), ...[o.coins, o.grain, o.family].filter(Boolean).map(Math.abs)];
        for (const n of price) { told[mine]++; assert.ok(figures(said).includes(n), `${c.kind}/${o.id} ${mine}: ${n} in “${said}”`); }
      }
      advance(w, 12);
    }
  }
  assert.ok(told.true > 5 && told.false > 5, JSON.stringify(told)); assert.equal(saying({ label: 'Ask Rome to arbitrate · a favour used up at Rome' }, true), 'Ask Rome to arbitrate · a favour used up at Rome');
});

test('of a matter that somebody else decides one reads how he leans, what a word to him does, and what comes of it then', () => {
  let asked = 0, shut = 0, moved = 0, sure = 0;
  for (const id of ['cosa-218', 'aleria-81', 'puteoli-194']) {
    const w = start([id, 0]), said = new Map();
    for (let day = 0; day < 300; day++) {
      const before = stateHash(w);
      for (const c of openCases(w).filter(c => !isYours(w, c))) {
        const odds = leaning(w, c.id), { options } = view(w, c); said.set(`${c.id}/${c.step}`, odds); if (c.opened !== w.day) continue;
        assert.ok([...odds.values()].every(q => q >= 0 && q <= 100)); if (odds.size) assert.ok(Math.abs([...odds.values()].reduce((a, b) => a + b, 0) - 100) <= odds.size, 'somebody gives one answer');
        assert.match(leansTo(w, c, options), Math.max(0, ...odds.values()) >= 60 ? /^(?:He leans|She leans|They lean) towards “[^·]+”\.$/ : /^(?:He has|She has|They have) not made up (?:his mind|her mind|their minds)\.$/);
        for (const o of options) {
          const order = { type: 'polity.case', case: c.id, way: 'write', option: o.id, person: '' }, x = outcome(w, order); if (!x.ok) { assert.ok(o.present); continue; }
          const card = outcomeCard(w, order, o.label); assert.equal(x.plea.who, c.owner); assert.equal(x.plea.free, odds.get(o.id) ?? 0); assert.equal(x.moves.length, 0, 'a word by itself moves nothing');
          if (x.plea.why) { shut++; assert.ok(!odds.has(o.id)); assert.doesNotMatch(card, /With your word/); continue; }
          asked++; if (x.plea.moves.length) moved++; assert.ok(x.plea.odds >= x.plea.free, 'a word never makes it less likely'); assert.match(card, /With your word[\s\S]+Without it[\s\S]+If it is done as you ask/);
        }
      }
      assert.equal(stateHash(w), before, 'asking is free'); advance(w, 1);
      for (const c of w.desk.cases) for (const [step, l] of (c.log ?? []).entries()) { const odds = l.day === w.day && l.by !== you(w) && said.get(`${c.id}/${step}`); if (!odds) continue; const q = odds.get(l.option); assert.ok(q > 0, `${id} ${c.kind}: he does nothing that was ruled out`); if (q === 100) sure++; }
    }
  }
  assert.ok(asked > 60 && shut && moved > asked / 2 && sure > 3, `${asked} asked, ${shut} cannot be, ${moved} move something, ${sure} sure`);
});

test('a shop on your money: the card says that it opens, looking at it raises nothing, and it is found again in its place', () => {
  const w = start(['corinth-44', 0]); while (w.day < 300) advance(w, 30); const [man] = keepers(w), x = Object.keys(SHOPS).map(k => opening(w, k)).find(Boolean), order = { type: 'polity.estate', act: 'shop', what: `plot:${x.type}`, person: man.id }, before = stateHash(w);
  const o = outcome(w, order); assert.equal(stateHash(w), before); assert.deepEqual(o.events.filter(y => y.shop).map(y => y.shop), [x.type]); assert.match(outcomeCard(w, order, ''), / opens<\/span>/); assert.equal(o.moves.find(m => m.key === 'purse').n, -x.coins);
  assert.ok(command(w, order).ok); const t = traces(w).find(t => t.kind === 'shop'); assert.deepEqual(t.at, { tile: x.tile }); assert.deepEqual(t.people, [man.id]); assert.match(about(w, `trace:${t.id}`), /Set up with your money/);
});

test('a proposal shows who has to agree, who is for it and who against it', () => {
  for (const town of TOWNS) {
    const w = start(town); advance(w, 20);
    for (const [purpose, p] of Object.entries(PURPOSES)) for (const step of road(w, { purpose, budget: p.budget ?? 0, limit: p.grain ?? 0 })) {
      assert.ok(['own', 'one', 'body', 'far'].includes(step.kind)); if (step.odds !== null) assert.ok(step.odds >= 0 && step.odds <= 100);
      if (step.kind === 'body') for (const side of [1, -1]) for (const v of loudest(step, side)) { assert.ok(v.n * side > 0); assert.ok(personOf(w, v.id)); }
    }
  }
  assert.deepEqual([100, 70, 50, 20, 3].map(chance), ['Almost certain', 'Likely', 'Even', 'Unlikely', 'Hardly a chance']);
});

test('the groups of a town: every one has a sign, and two of them agree with each other alike', () => {
  const ids = Object.keys(GROUPS); for (const a of ids) for (const b of ids) { assert.equal(agreement(a, b), agreement(b, a)); assert.ok(Math.abs(agreement(a, b)) <= 100); }
  for (const town of TOWNS) { const w = start(town), here = new Set(w.people.map(p => p.interest)); for (const g of groupsOf(w)) assert.ok(here.has(g.id) && GROUPS[g.id], g.id); }
  for (const s of [...Object.values(SIGNS), ...Object.values(KIND), ...Object.values(GROUPS), ...Object.values(SERVES), ...Object.values(AIMS)]) assert.match(ico(s.icon), /<svg/);
  for (const [icon, serves] of Object.values(PURPOSE_SIGNS)) { assert.match(ico(icon), /<svg/); for (const k of serves) assert.ok(SERVES[k], k); } for (const [icon] of Object.values(SKILLS)) assert.match(ico(icon), /<svg/);
  assert.deepEqual(Object.keys(PURPOSE_SIGNS).sort(), Object.keys(PURPOSES).sort(), 'every purpose has its sign');
  assert.equal(weight(SIGNS.price, 30), -2); assert.equal(weight(SIGNS.name, 1), 1);
});

test('every name, word and figure on every page opens a card, and so does every one in a card', () => {
  for (const town of TOWNS) {
    const w = start(town); advance(w, 60); const seen = new Set(), next = []; const read = html => { for (const [, ref, rest] of html.matchAll(/data-about="([^"]+)"([\s\S]{0,400})/g)) if (ref === 'here') assert.match(rest, /<template>\s*<header>/, 'its card lies ready'); else if (!seen.has(ref)) { seen.add(ref); next.push(ref); } };
    for (const [name, html] of pages(w)) if (name !== 'news') read(html); assert.ok(seen.size > 30, `${seen.size} things to ask about`);
    while (next.length) { const ref = next.pop().replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"'), card = about(w, ref); assert.ok(card?.length > 20, `${town[0]}: ${ref}`); assert.doesNotMatch(card, /undefined|NaN|\[object/, ref); read(card); }
  }
});

test('what you have done stands in one list, the newest first, each at its place', () => {
  const w = start(TOWNS[0]); assert.deepEqual(traces(w), []); assert.match(tracesHTML(w), /Nothing yet/);
  const give = c => { assert.ok(validateCommand(w, c).ok, JSON.stringify(validateCommand(w, c))); assert.ok(command(w, c).ok); };
  let c; while (!(c = answers(w).find(c => outcome(w, c).ok))) advance(w, 1); give(c); assert.equal(traces(w)[0].kind, 'matter'); assert.equal(traces(w)[0].id, c.case);
  advance(w, 1); give({ type: 'polity.inspect', district: w.country[0].id }); advance(w, 2); const list = traces(w), ride = list.find(t => t.kind === 'ride'); assert.equal(ride.at.district, w.country[0].id);
  assert.deepEqual(list.map(t => t.day), list.map(t => t.day).toSorted((a, b) => b - a)); assert.equal(new Set(list.map(t => t.id)).size, list.length);
  for (const t of list) { const at = traceSpot(w, getBuildings(w), t); assert.ok(at === null || typeof at === 'object'); assert.match(about(w, `trace:${t.id}`), /<header>/); assert.ok(tracesHTML(w).includes(`trace:${t.id}`)); }
  assert.deepEqual(traces(JSON.parse(JSON.stringify(w))), list, 'a kept town remembers it');
});

test('a ruling is remembered with what became of the finding, and the rule of the laurels stands on a card in any town', () => {
  for (const right of [true, false]) {
    const w = start(TOWNS[0]), give = c => { const r = command(w, { type: 'polity.inquest', file: 0, ...c }); assert.ok(r.ok, r.message); }; give({ act: 'read', index: 0 });
    const { file } = inquestView(w), index = right ? file.cause : (file.cause + 1) % 4, [ruling, [label]] = Object.entries(rulings[index])[0]; give({ act: 'judge', index, amount: file.size * 16, ruling });
    const t = traces(w).find(t => t.kind === 'sale'); assert.equal(t.title, findings[index][1]); assert.equal(t.text, right ? label : 'Your finding is overturned');
  }
  assert.match(about(null, 'case:laurels'), /right quantity[\s\S]*two pieces of evidence/); assert.match(about(null, 'unit:modius'), /<header>/);
});

test('how firmly a thing is known: one disc, with the source behind it', () => {
  for (const [note, kind] of [['Livy 33.24 gives the number of settlers.', 'attested'], ['The office is attested (Livy 27.10); the man is invented.', 'partly'], ['Worked out from the charter of Urso.', 'inferred'], ['Invented for the game.', 'invented'], ['No source says how many.', 'invented'], ['Livy 21.25; Polybius 3.40.', 'partly']]) assert.equal(suretyOf(note), kind, note);
  assert.match(basis('Livy 33.24 & others.'), /class="sure attested"[\s\S]*<template><p>Livy 33\.24 &amp; others\.<\/p><\/template>/); assert.equal(basis(''), ''); assert.doesNotMatch(disc('invented'), /<template>/); assert.match(disc('inferred', '', true), /disputed/);
});

test('no petition is given out as attested: a passage tells part of it, or only of something like it elsewhere', () => {
  const met = new Map(); for (const town of [['alba-fucens-303', 0], ['fregellae-209', 0], ...TOWNS]) { const w = start(town); for (let d = 0; d < 720; d += 10) { for (const c of openCases(w)) if (c.kind === 'petition') { const v = view(w, c); if (v.source) met.set(`${w.decisions.find(d => d.id === c.data.decision).kind}/${v.sure}`, v.source); } advance(w, 10); } }
  assert.ok(met.has('open-alba/partly'), [...met.keys()].join()); assert.ok([...met.keys()].some(k => k.endsWith('/inferred'))); assert.ok([...met.keys()].every(k => /\/(partly|inferred)$/.test(k)));
});

test('people of a family that is on record in the town are marked so, and all others are invented', () => {
  const w = start(TOWNS[0]), marks = w.people.map(p => [p.name, personMark(w, p).match(/class="sure (\w+)/)[1]]);
  assert.ok(marks.some(([n, m]) => / Sestius/.test(n) && m === 'partly')); assert.ok(marks.every(([n, m]) => m === (/ Sestius/.test(n) ? 'partly' : 'invented')), JSON.stringify(marks.filter(([, m]) => m !== 'invented')));
  const greek = start(['sicily-agyrium', 0]); assert.match(personMark(greek, personOf(greek, you(greek))), /sure attested/, 'whom Cicero names');
  const [roman] = w.people.filter(p => p.roles.includes('roman')), namesake = { ...roman, name: 'Lucius Manlius' }; assert.match(personMark(w, namesake), /sure attested/, 'whom the chronicle names'); assert.match(personMark(w, { ...namesake, roles: [] }), /sure invented/, 'a townsman of the same name');
});

test('bread at a glance adds up to what lies in the stores', () => {
  for (const town of TOWNS) { const w = start(town); advance(w, 30); const html = breadHTML(w, hunger(w)), { held } = foresight(w); assert.doesNotMatch(html, /undefined|NaN/); for (const [k, q] of Object.entries(held)) if (q) assert.match(html, new RegExp(`class="${k}" style="flex-grow:${q}"`)); assert.equal(html.match(/<li class="(?:has|lacks)/g).length, 13); }
  const w = start(TOWNS[0]), g = w.society.groups.find(g => g.count); Object.assign(g, { food: 40, wealth: g.count * 3, debt: 12 }); assert.match(breadHTML(w, hunger(w)), /3 coins a head[\s\S]*12 owed/, 'whether the hungry lack money');
});

test('a district of the books is a hamlet of the map by the same name, and a ride there is found again on both', () => {
  for (const town of TOWNS) {
    const w = start(town), { hamlets } = hinterlandModel(w); assert.ok(hamlets.length >= 3);
    for (const h of hamlets) assert.equal(h.name, w.country[h.district].name, town[0]); assert.equal(new Set(hamlets.map(h => h.district)).size, hamlets.length);
    const [{ district }] = hamlets; assert.ok(command(w, { type: 'polity.inspect', district }).ok); advance(w, 1);
    const t = traces(w).find(t => t.at.district === district); assert.ok(t, 'also on the very first day'); const at = traceSpot(w, getBuildings(w), t); assert.ok(at.x > 0 && at.z > 0 && at.x < w.map.width && at.z < w.map.height);
    assert.equal(traceSpot(w, getBuildings(w), { at: { district: w.country.length - 1 } }), null, 'the far allotments lie beyond the map');
  }
});
