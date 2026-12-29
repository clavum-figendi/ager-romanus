// The rounds live in the view. Nothing here makes an appointment or decides a matter.
// The commands on the resulting cards go through the desk's normal validation and journal.
import { inTown, you, ownerName, personOf, bodyDef, table, theTitle } from './polity/state.js';
import { atHome, isYours, mayspeak, openCases, seenByYou, view, worthGoing } from './polity/desk.js';
import { forecast, opinion } from './polity/decrees.js';
import { PURPOSES } from './polity/purposes.js';
import { VIEWS } from './polity/voices.js';
import { suggested } from './polity/position.js';
import { meetingPlace, people, company } from './visit-ui.js';
import { hearingView } from './polity/hearing.js';
import { doorsOf, happenings, lotAt, meetAt, venueTile } from './happenings.js';
import { ownHouse } from './interior-plan.js';
import { figureStyle } from './interior-figures.js';
import { guiseOf } from './guise.js';
import { mannersOf } from './local-life.js';
import { shown } from './settlement-world-ui.js';
import { leansTo } from './outcome-ui.js';

const places = {
  gate: 'The road out', forum: 'The square', home: 'The houses', own: 'Your door', field: 'The fields',
  temple: 'The sanctuary', market: 'The stalls', workshop: 'The workshops', granary: 'The store',
  country: 'Beyond the town', quay: 'The landing', bank: 'The bank'
};
const venues = {
  plots: 'field', rents: 'field', seed: 'granary', store: 'granary', stock: 'granary',
  purchase: 'market', measures: 'market', trade: 'market', dealers: 'market',
  walls: 'gate', contingent: 'gate', watch: 'gate', streets: 'gate', settlers: 'gate',
  temple: 'temple', feast: 'temple', yards: 'workshop'
};
const props = { market: 'measure', granary: 'table', forum: 'table', field: 'groma' };
const choice = (command, label, hint = '') => ({ command, label, hint });
const matterOrder = (c, way, option = '') => ({ type: 'polity.case', case: c.id, person: '', way, option });

/** A visit discovers its evidence only once. Even after leaving the site it is still on the record. */
function hearing(w, c) {
  const v = view(w, c), mine = isYours(w, c);
  if (!v || !mine && (!mayspeak(w, c) || c.word)) return [];
  const look = worthGoing(w, c), notes = seenByYou(w, c).map(f => f.claim);
  const choices = look ? [choice(matterOrder(c, 'go'), atHome(c) ? 'Hear them out' : 'Look into it yourself',
    atHome(c) ? 'One part of the day, including your answer' : 'Two parts of the day, including your answer')] :
    v.options.map(o => choice(matterOrder(c, mine ? 'decide' : 'write', o.id), o.label,
      [o.present && 'Only in person', o.text, !c.seen && 'One part of the day'].filter(Boolean).join(' · ')));
  return [{
    id: c.id, step: c.step, title: v.title, where: atHome(c) ? 'own' : meetingPlace(c, v), place: c.kind === 'petition' ? null : v.place ?? c.place,
    kind: mine ? 'A hearing' : 'A word in favour', due: c.due, named: people(w, c),
    text: v.text, source: v.source, sure: v.sure, notes, choices, fallback: mine && v.fallback, warning: !mine &&
      `${ownerName(w, c.owner)} will decide. ${leansTo(w, c, v.options)} ${look ? 'A word in person carries more weight.' : c.seen ? 'Speak for a course.' : 'Send word for a course.'}`
  }];
}

// This stop calls the same hearing scene as the desk, with the same parties.
function privateHearing(w) {
  const page = hearingView(w);
  if (!page || ['wait', 'end'].includes(page.stage)) return [];
  const named = (page.parties ?? []).map(p => personOf(w, p.id)).filter(p => p?.where === 'town');
  return [{
    id: 'private-hearing', step: page.kind, where: page.venue ?? 'own', place: page.venueLabel ?? page.place,
    kind: 'A private hearing', title: page.title, named, private: true, choices: page.choices
  }];
}

/** Put a need before a competent local office or ask a real intermediary to speak. */
function proposal(w, offer) {
  const { purpose, person } = offer.command, p = PURPOSES[purpose], contact = personOf(w, person);
  return {
    id: 'bring-' + purpose, title: p.name, where: venues[purpose] ?? 'forum', kind: 'A proposal',
    named: contact ? [contact] : [], text: p.text, voices: VIEWS[purpose].slice(0, 2), choices: [offer]
  };
}

/** Pick a member of the body that will actually vote, by closeness of their vote.
 * A distant official cannot be lobbied in a street here. */
function lobby(w, m) {
  const id = table(w, m.affair, m.fund)[m.at], body = bodyDef(w, id), me = you(w);
  if (!['council', 'assembly', 'meeting'].includes(body?.kind)) return [];
  const council = body.kind === 'council' && body.filledBy !== 'own-custom';
  const list = w.people.filter(p => p.where === 'town' && p.id !== me && p.id !== m.proposer && m.pledges[p.id] === undefined &&
    (p.roles.includes('council') || !council && p.roles.includes('broker')) &&
    (council || (body.filledBy === 'own-custom' ? p.interest === 'earlier' : p.citizenship !== 'none')));
  const candidate = list.map(p => ({ p, weight: opinion(w, p, m) })).sort((a, b) => Math.abs(a.weight) - Math.abs(b.weight))[0];
  if (!candidate) return [];
  const { p, weight } = candidate, purpose = m.terms.purpose;
  const methods = [['reason', 'Reason together', 'Your speech and your standing with this person count.'], ['promise', 'Promise a vote', 'Your voice when it is asked for.'], ['favour', 'Call in a favour', 'Spend a debt if the appeal succeeds.'], ['gift', 'Bring a gift', '40 coins from your family. An honest person may take offence.']];
  return [{
    id: `vote-${m.id}-${p.id}`, title: PURPOSES[purpose].name, kind: 'Before the vote', due: m.day,
    where: 'forum', named: [p], text: `${theTitle(w, id).replace(/^./, c => c.toUpperCase())} must vote. ${forecast(w, m)} ${p.name} ${weight ? weight > 0 ? 'leans towards it.' : 'leans against it.' : 'has yet to decide.'}`,
    voices: weight ? [VIEWS[purpose][weight > 0 ? 0 : 1]] : [], debate: true,
    choices: methods.map(([how, label, hint]) => choice({ type: 'polity.persuade', motion: m.id, person: p.id, how, against: false }, label, hint))
  }];
}

/** Older campaigns have petitions and a public store, with their own rules. */
function legacy(w) {
  return [
    ...w.decisions.map(d => ({
      id: 'plea-' + d.id, kind: 'A petition', title: d.title, due: d.expires,
      where: meetingPlace({ kind: 'petition', data: d }), text: d.text, named: [],
      choices: d.choices.map(o => choice({ type: 'decide', id: d.id, choice: o.id }, o.label, o.description))
    })),
    { id: 'ration', kind: 'Public grain', where: 'granary', title: 'Rations', named: [],
      text: `The public store holds ${shown(w, w.grain, 100)} measures. Rations come from the store each month. ${w.ration ? 'The grain is being shared out.' : 'The bins are shut.'}`,
      choices: [choice({ type: 'ration', enabled: !w.ration }, w.ration ? 'Suspend rations' : 'Open the bins')] }
  ];
}

function sameBusiness(a, b) {
  if (a.type === 'polity.case') return a.case === b.case;
  if (a.type === 'polity.persuade') return a.motion === b.motion && a.person === b.person;
  return a.purpose && a.purpose === b.purpose;
}

function governed(w) {
  if (!inTown(w, you(w)) || w.fate.over || w.fate.town || w.fate.house) return [];
  const cases = openCases(w).sort((a, b) => a.due - b.due).flatMap(c => hearing(w, c));
  const votes = w.constitution.motions.flatMap(m => lobby(w, m));
  const proposals = suggested(w).map(offer => proposal(w, offer));
  const booked = w.agenda.filter(a => a.person === you(w) && a.day > w.day && a.order);
  return [...cases, ...privateHearing(w), ...votes, ...proposals].filter(s => s.choices.length && !booked.some(a => sameBusiness(a.order, s.choices[0].command)));
}

export function roundStops(w) {
  return (w.constitution ? governed(w) : legacy(w)).map(s => ({ ...s, place: s.place ?? places[s.where] ?? 'The square' }));
}

/** Entering the right building is as good as reaching the party outside it.
 * The next private matter can have a different venue despite sharing a UI. */
export function atVenue(w, defs, id, at, last) {
  if (!at || at.raised || !id) return false;
  const inside = at.indoors;
  const current = id === 'private-hearing' ? hearingView(w) : null;
  if (id === 'private-hearing' && (!current || ['wait', 'end'].includes(current.stage))) return false;
  if (inside) {
    const c = !current && w.desk?.cases.find(c => c.id === id && c.state !== 'settled');
    const room = current?.venue ?? (c && (atHome(c) ? 'own' : meetingPlace(c, view(w, c))));
    if (room === 'own') return inside.tile === ownHouse(w, defs);
    return !!inside.type && ({ temple: 'templum', granary: 'horreum' })[room] === inside.type &&
      inside.tile === venueTile(w, defs, room);
  }
  if (last?.id !== id) return false;
  if (current && (current.kind !== last.step || current.venue !== last.where)) return false;
  if (w.desk?.cases.some(c => c.id === id && (c.step !== last.step || c.state === 'settled'))) return false;
  return Math.hypot(last.target.x - at.x, last.target.z - at.z) <= .45;
}

/** A meeting on foot has to be in this town. Where the destination is missing,
 * meet its people in the square. A caller waits at our own door. */
export function gathering(w, definitions, stop) {
  const home = stop.where === 'own' ? ownHouse(w, definitions) : lotAt(stop.where);
  const where = home !== null ? 'home' : stop.where === 'own' ? 'forum' : stop.where;
  const people = company(w, stop.named), manner = mannersOf(w);
  const guests = stop.named.map(p => figureStyle(w.seed, manner, guiseOf(w, p)));
  if (w.desk?.cases.some(c => c.id === stop.id && c.kind === 'caller-boy' && !c.data.stage)) {
    people[1] = 'child';
    guests[1] = figureStyle(w.seed, manner, { id: stop.id, role: 'child', age: 12, dress: 'work' });
  }
  return { id: `rounds/${stop.id}/${stop.step ?? 0}`, where, tile: home, title: stop.title, people, guests, prop: props[where] };
}

/** In the local frame guests look along +Z and those before a door stand 6.9 m out. */
export function approach(h) {
  const out = h.where === 'home' ? .69 : 0, x = Math.sin(h.turn), z = Math.cos(h.turn);
  return { x: h.x + x * (out + .24), z: h.z + z * (out + .24), faceX: h.x + x * out, faceZ: h.z + z * out };
}

/** Keep a front door at the correct address even in a dense block.
 * The side or rear yard sometimes has more room than the street. */
const sides = [0, 1, -1, 2, .5, -.5, 1.5, -1.5];
export function parcelApproach(w, defs, tile, g, start) {
  const lot = w.map.tiles[tile]; if (!lot) return null;
  const half = defs[lot.building?.type]?.footprint === 2 ? 1 : .5;
  const faceX = lot.x + half, faceZ = lot.y + half;
  const side = lot.building ? doorsOf(w, defs)(lot).turn : Math.atan2(start.x - faceX, start.z - faceZ);
  for (const distance of [half + .32, half + .11, half + .53]) for (const turn of sides) {
    const angle = side + turn * Math.PI / 2;
    const x = faceX + Math.sin(angle) * distance, z = faceZ + Math.cos(angle) * distance;
    if (!g.blocked(x, z, .065) && g.route([start.x, start.z], [x, z])) return { x, z, faceX, faceZ };
  }
  return null;
}

/** When the gate is obstructed, there is no quay or field, or no way leads there
 * from `start`, receive the delegation on open ground in the square. Mark the
 * actual rendezvous. Pin it while the walker is en route so a new day cannot
 * move the party. */
export function arrangeMeeting(w, defs, stop, ground, start) {
  const scene = gathering(w, defs, stop);
  const square = { ...scene, where: 'forum', tile: null };
  const missing = scene.where === 'quay' && venueTile(w, defs, 'quay') === null;
  for (const setting of missing ? [square] : [scene, square]) {
    meetAt(setting);
    const h = happenings(w, defs).find(a => a.scene === 'meeting');
    if (!h) continue;
    for (const side of h.where === 'home' ? sides : [0]) {
      const fixed = { x: h.x, z: h.z, turn: h.turn + side * Math.PI / 2, tile: h.tile };
      const target = approach({ ...fixed, where: h.where }), { x, z, faceX, faceZ } = target;
      if (ground.blocked(x, z) || ground.blocked(faceX, faceZ, .13) || !ground.clear([x, z], [faceX, faceZ]) ||
          start && !ground.route([start.x, start.z], [x, z])) continue;
      meetAt({ ...setting, fixed });
      if (stop.where !== 'forum' && (h.where === 'forum' ||
          ['market', 'workshop', 'temple', 'granary'].includes(h.where) && h.tile === venueTile(w, defs, 'forum')))
        target.place = 'Delegation at the square';
      return target;
    }
  }
  meetAt(null);
  return null;
}
