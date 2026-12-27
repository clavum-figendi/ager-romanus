import { tally } from '../number-words.js';
// What the constitution records mean, and the rules a JSON Schema cannot express. Pure: the engine, the build and
// tools/check-constitutions.mjs all read them here, so there is one reading of a record.
export const AFFAIRS = Object.freeze(['spend', 'works', 'lease', 'market', 'tax', 'coin', 'levy', 'alarm', 'foreign', 'justice', 'capital', 'elections', 'census', 'admission', 'rites']);
const STEPS = ['propose', 'decide', 'carryOut', 'block'];
const REFORM = 90, SISTER_YEARS = 50;
/** Words with which a note admits that something is not in the sources. */
const GUESS = /\b(?:guess|assum|invent)/i;

/** Walks every evidence record of a constitution once. */
export function* evidence(node, path = '') {
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node)) if (key === 'evidence') yield [path, value]; else yield* evidence(value, `${path}/${key}`);
}
/** The affairs in force in a phase: the town's own, replaced where the phase says so. */
export const affairsIn = (c, phase) => ({ ...c.affairs, ...c.phases[phase].affairs });
/** Phases that can be reached from the first, in the order they are met. */
export function reachable(c) {
  const reached = new Set([c.firstPhase]);
  for (const at of reached) for (const t of c.transitions) if (t.from === at) reached.add(t.to);
  return reached;
}

/** Every fault that makes a record unusable. */
export function check({ sources, constitutions }) {
  const faults = [], used = new Set(), seen = new Set(), starts = new Map();
  for (const c of constitutions) {
    const fault = (rule, text) => faults.push(`${c.id}: ${rule}: ${text}`);
    if (seen.has(c.id)) fault('unique-id', 'declared twice'); seen.add(c.id);
    const start = `${c.scenario}/${c.startBCE}`;
    if (starts.has(start)) fault('unique-start', `${starts.get(start)} already describes ${c.scenario} in ${c.startBCE}`); else starts.set(start, c.id);
    const known = new Set([...Object.keys(c.offices), ...Object.keys(c.bodies)]);
    if (known.size !== Object.keys(c.offices).length + Object.keys(c.bodies).length) fault('unique-id', 'an office and a body share an id');

    for (const [path, e] of evidence(c)) {
      for (const s of e.sources ?? []) { used.add(s); if (!sources[s]) fault('source-exists', `${path} cites ${s}`); }
      if (e.label === 'attested' && !e.attests && GUESS.test(e.note ?? '')) fault('guess-attested', `${path} is attested, but its note admits a guess: say in “attests” what the sources do say`);
      const f = e.from; if (!f || f.basis !== 'sister') continue;
      const own = path.startsWith('/phases/municipium') || path === '/offices/board-of-four' ? 'municipium' : c.status, years = Math.abs(f.yearBCE - c.startBCE);
      if (f.status !== own) fault('sister-status', `${path} borrows from ${f.town}, a ${f.status}`);
      if (years > SISTER_YEARS) fault('sister-date', `${path}: ${f.town} is ${tally(years, 'years')} away`);
      if ((f.yearBCE > REFORM) !== (c.startBCE > REFORM)) fault('reform', `${path} borrows across ${REFORM} BCE`);
    }
    for (const [id, o] of Object.entries(c.offices)) {
      for (const r of [...o.requires, ...o.chosenBy]) if (!known.has(r)) fault('reference', `office ${id} names ${r}`);
      if (o.requires.includes(id)) fault('ladder', `${id} requires itself`);
    }
    if (!c.phases[c.firstPhase]) { fault('reference', `first phase ${c.firstPhase}`); continue; }
    // A null office is a private person, as at Ostia in 240.
    if (c.player.office !== null && (!c.phases[c.firstPhase].offices.includes(c.player.office) || !c.offices[c.player.office]?.playable)) fault('player', 'start office is absent or not playable in the first phase');

    for (const [name, p] of Object.entries(c.phases)) {
      const present = new Set([...p.offices, ...p.bodies]), affairs = affairsIn(c, name);
      for (const x of present) if (!known.has(x)) fault('reference', `phase ${name} names ${x}`);
      for (const a of AFFAIRS) {
        const affair = affairs[a];
        if (!affair) { fault('all-affairs', `${name} leaves ${a} undecided`); continue; }
        for (const step of STEPS) for (const x of affair[step]) if (!present.has(x)) fault('absent-holder', `${name}/${a}/${step} names ${x}`);
        if (!affair.decide.length && affair.carryOut.length) fault('no-decider', `${name}/${a} is carried out but never decided`);
        for (const x of affair.decide) if (c.offices[x] && !c.offices[x].decides) fault('attendant-decides', `${name}/${a}: ${x}`);
      }
      for (const id of p.offices) {
        const o = c.offices[id]; if (!o) continue;
        if (!o.chosenBy.some(x => present.has(x))) fault('unfillable', `${name}: nobody can choose ${id}`);
        if (o.filledBy === 'election' && !o.chosenBy.some(x => present.has(x) && c.bodies[x]?.kind === 'assembly')) fault('election-needs-assembly', `${name}: ${id}`);
        // The first holders of an office that is new in a phase are exempt from what it requires.
        const before = c.transitions.filter(t => t.to === name).map(t => c.phases[t.from]), old = before.some(q => q?.offices.includes(id));
        if (old) for (const r of o.requires) if (!p.offices.includes(r) && !before.some(q => q?.offices.includes(r))) fault('ladder', `${name}: nobody can have held ${r}, which ${id} requires`);
      }
    }
    const reached = reachable(c);
    for (const t of c.transitions) {
      if (!c.phases[t.from] || !c.phases[t.to]) { fault('reference', `transition ${t.from} to ${t.to}`); continue; }
      for (const w of t.when) {
        if (w.kind === 'grant' && !c.phases[t.from].bodies.includes(w.from)) fault('grant', `${t.from} to ${t.to}: ${w.from} is not there to ask`);
        if (w.kind === 'year' && w.yearBCE > c.startBCE) fault('date', `${t.from} to ${t.to} is dated before the start`);
      }
    }
    for (const name of Object.keys(c.phases)) if (!reached.has(name)) fault('unreachable', name);
    for (const d of c.duties) {
      if (!known.has(d.owedTo)) fault('reference', `duty ${d.name}`);
      else if (!phasesWith(c, d.owedTo).length) fault('duty-creditor', `${d.name} is owed to ${d.owedTo}, who is never there`);
    }
  }
  for (const s of Object.keys(sources)) if (!used.has(s)) faults.push(`sources: unused: ${s}`);
  return faults;
}
const phasesWith = (c, id) => Object.keys(c.phases).filter(p => c.phases[p].offices.includes(id) || c.phases[p].bodies.includes(id));

/** Duties that sleep in some phase because the creditor is not there: lawful, and worth knowing. */
export const sleeping = ({ constitutions }) => constitutions.flatMap(c => c.duties.flatMap(d => {
  const away = Object.keys(c.phases).filter(p => !phasesWith(c, d.owedTo).includes(p));
  return away.length && away.length < Object.keys(c.phases).length ? [`${c.id}: ${d.name} sleeps in ${away.join(', ')}: ${d.owedTo} is not there`] : [];
}));

/** Borrowings with no source yet, once each: the reading list. */
export function unsourced({ constitutions }) {
  const list = new Set();
  for (const c of constitutions) for (const [, e] of evidence(c)) if (e.label === 'inferred' && !e.sources?.length) list.add(`${c.id}: ${e.from.town}: ${e.from.why ?? e.note}`);
  return [...list];
}
