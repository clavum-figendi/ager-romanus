// Characters, story arcs, everyday crises and a career (settlementRevision 'settlement-v3').
// Four named people want things from the town; dated arcs from each town's recorded history put
// choices before the council; ordinary troubles arrive as petitions; yearly goals and a career rank
// measure the magistrate. Every change goes through journaled petitions or the monthly step.
import { charterOf, sicilian } from './founding.js';
import { clamp, roll } from './kernel.js';
import {touchBuilt, touchHousing, builtTiles, functioning } from './built.js';
import { getBuildings } from './content.js';
import { consumeCommodity } from './logistics.js';
import { dignitas, resolveLivingDecision, livingDecisionIssue } from './living.js';
import { cargoPlan, buyCargo } from './settlement.js';
import { difficultyOf } from './settlement-world.js';
import { TOWNS, daysPlayed } from './towns.js';

const YEAR = 360;
const OSTIA = ['colony', 'harbor', 'wartime-218'];
const exported = w => Object.values(w.settlement.exported).reduce((a, b) => a + b, 0);
/** How many functioning buildings fill any of these roles. */
export const working = (w, roles) => { const defs = getBuildings(w); return builtTiles(w).filter(t => functioning(t) && roles.includes(defs[t.building.type]?.role)).length; };
/** Moves the factions' support by a triple of deltas. */
export const bump = (w, d) => { for (const [i, v] of d.entries()) if (v) w.factions[i].support = clamp(w.factions[i].support + v, 0, 100); };
const person = (w, role) => w.settlement.story.people.find(p => p.role === role);
const favour = (w, role, d) => { const p = person(w, role); p.favour = clamp(p.favour + d, 0, 100); };
const roads = (w, days) => { for (const r of w.routes) if (r.type === 'road') r.closedUntil = Math.max(r.closedUntil, w.day + days); };

// ── People ────────────────────────────────────────────────────────────────
// The rival and the priest are the town's own election candidates. A colony's patron in Rome was a man of the house that
// led it out: the founders where Livy names them (towns.js); where no founder is recorded, the house of the consul in
// whose year it was founded (Cosa: Fabius Dorso and Claudius Canina, Velleius 1.14.7; Fregellae: P. Plautius Proculus
// and P. Cornelius Scapula, Livy 8.22.1–2), and at Ostia the Marcii, who claimed its founder Ancus Marcius (Livy 1.33.9).
export const PATRONS = { colony: 'Quintus Marcius', harbor: 'Quintus Marcius', 'wartime-218': 'Quintus Marcius', 'cosa-218': 'Gaius Claudius Canina', 'fregellae-209': 'Publius Plautius Proculus', 'sicily-agyrium': 'Claudius Marcellus', 'generated-colony': 'Publius Aelius', ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.patron).map(([id, t]) => [id, t.patron])) };
// A patron dies and his house keeps the town: the patronage of a colony was inherited (Dion. Hal. 2.11; the Marcelli in
// Sicily, Cic. Verr. 2.4.89–90). Each line begins with the founder in the year of the foundation. Where the heir is known
// he is named here as [year BCE he takes it up, name, what happened]; a null name leaves the heir to be reckoned. Where
// nothing is recorded the house passes it on about once a generation, to a son of another praenomen (a composite).
const FOUNDED = { colony: 240, harbor: 240, 'wartime-218': 218, 'cosa-218': 273, 'fregellae-209': 328, 'generated-colony': 194 };
const MURDER = 'Caesar was murdered on the Ides of March. His heir, the young Caesar, takes up his colonies.', AUGUSTUS = [27, 'Imperator Caesar Augustus', 'The senate has voted the young Caesar the name Augustus. His colonies are his still.'];
/** Days from the first of March to the Ides, when the news is a day old. */
const IDES = 15;
/** Each heir may carry the day of his year on which he follows, where the sources give one. */
const HEIRS = {
  // Cn. Scipio fell in 211 (Livy 25.36); his nephew took the Spanish command in 210 (Livy 26.18–19) and died in 183 (Livy 39.52).
  'tarraco-218': [[210, 'Publius Cornelius Scipio', 'Gnaeus Cornelius Scipio has fallen in Spain with his army. His nephew Publius, sent out to command, takes up the patronage of the town.'], [183, null]],
  // Thermus was killed in Thrace in 188 (Livy 38.41.3). L. Crassus the orator died in 91 (Cic. De or. 3.1–6).
  'puteoli-194': [[188, null, 'Quintus Minucius Thermus has been killed fighting in Thrace.']],
  // Ti. Claudius Nero settled Caesar’s veterans at Narbo and Arelate (Suet. Tib. 4.1).
  'narbo-118': [[91, null, 'Lucius Licinius Crassus has died at Rome, a week after his last speech in the senate.'], [45, 'Tiberius Claudius Nero', 'Caesar has sent Tiberius Claudius Nero to settle the veterans of the Tenth. The colony looks to him now.']],
  // Balearicus’ son Nepos was consul in 98.
  'palma-123': [[100, 'Quintus Caecilius Metellus Nepos']],
  // Caesar ordered both colonies and was killed on the Ides of March 44; his heir took up his clients and colonies.
  // He was named Augustus in January 27 and outlived the Republic; the line is not carried past him.
  'corinth-44': [[44, 'Gaius Julius Caesar Octavianus', MURDER, IDES], AUGUSTUS],
  'turris-41': [AUGUSTUS],
  // L. Apustius fell before Patara in 190 (Livy 37.16.12). M. Lepidus, chief priest and six times first of the senate, died in 152 (Livy, Periochae 48).
  'copia-193': [[190, null, 'Lucius Apustius Fullo has fallen in Lycia, in a skirmish outside the gates of Patara.']],
  'luna-177': [[152, null, 'Marcus Aemilius Lepidus, the chief priest, has died at Rome. He asked for a plain funeral.']],
  // Plotius was proscribed at the end of 43 (Pliny 13.25).
  'buthrotum-43': [[43, null, 'Lucius Plotius Plancus was on the lists. He was found near Salernum and killed.', 290]],
  // Sulla died in 78 (Appian, Civil Wars 1.105; Plutarch, Sulla 37). Faustus, still a child then, was killed after Thapsus in 46 (Suetonius, Caesar 75).
  // New settlers came under Caesar, as the colony’s later title Iulia shows; that he took over its patronage is inferred.
  'aleria-81': [[78, 'Faustus Cornelius Sulla', 'Lucius Cornelius Sulla has died at his house by Cumae. His colonies pass to his son Faustus, who is still a boy.'], [46, 'Gaius Julius Caesar', 'Faustus Sulla fought on the losing side in Africa and has been killed. The colony looks to Caesar now, like everybody else.'], [44, 'Gaius Julius Caesar Octavianus', MURDER, IDES], AUGUSTUS],
  'equestris-45': [[44, 'Gaius Julius Caesar Octavianus', MURDER, IDES], AUGUSTUS],
  'carthage-122': [[44, 'Gaius Julius Caesar', 'Caesar has ordered Carthage founded again. The colony is his.'], [44, 'Gaius Julius Caesar Octavianus', MURDER, IDES], AUGUSTUS],
};
const PRAENOMINA = ['Gaius', 'Lucius', 'Marcus', 'Publius', 'Quintus', 'Gnaeus', 'Titus', 'Aulus'];
const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0; return h; };
/** Praenomina that a great house did not give its sons: the Claudii had given up Lucius (Suetonius, Tiberius 1), and no Titus or Aulus is known among them. */
const UNUSED = { Claudius: ['Lucius', 'Titus', 'Aulus', 'Gnaeus'] };
/** A son’s name: the father’s, with another praenomen that his house used. A name without a praenomen is a house, and does not die. */
function sonOf(name, salt, governed) {
  const cut = name.indexOf(' '), at = PRAENOMINA.indexOf(name.slice(0, cut)), not = governed && UNUSED[name.slice(cut + 1).split(' ')[0]] || [];
  if (at < 0) return null; let i = at + 1 + hash(name + salt) % (PRAENOMINA.length - 1);
  while (i % PRAENOMINA.length === at || not.includes(PRAENOMINA[i % PRAENOMINA.length])) i++;
  return `${PRAENOMINA[i % PRAENOMINA.length]}${name.slice(cut)}`;
}
function patronLine(id, founder, governed) {
  const line = [[FOUNDED[id] ?? Number(id.slice(id.lastIndexOf('-') + 1)), founder, '']], known = (HEIRS[id] ?? []).map(h => governed || !h[3] ? h : [h[0] - 1, h[1], h[2]]);
  if (!Number.isFinite(line[0][0])) return line;
  // Down to the end of the Republic and a lifetime beyond it.
  for (let [year, name] = line[0], n = 0; year > -60; n++) {
    const natural = year - 21 - hash(id + n) % 10, [at, heir, how, on = 0] = known[0] && known[0][0] > natural - 12 ? known.shift() : [natural, null, ''];
    const next = heir ?? sonOf(name, id + n, governed);
    if (!next) break;
    line.push([at, next, how || `${name} has died at Rome. ${next}, of his house, takes up the patronage of the town.`, on]);
    [year, name] = [at, next];
  }
  return line;
}
const lines = governed => Object.freeze(Object.fromEntries(Object.entries(PATRONS).map(([id, founder]) => [id, patronLine(id, founder, governed)])));
/**
 * Every town’s patrons in order: [year BCE from which he holds the patronage, name, how it came to him, day of that year].
 * Worlds of the older rules, and the Rust core with them, count from the new year and give a Claudius any praenomen.
 */
export const PATRON_LINES = lines(false), GOVERNED_LINES = lines(true);
const lineOf = w => (w.constitution || Object.hasOwn(w.options, 'constitutionRevision') ? GOVERNED_LINES : PATRON_LINES)[w.options.scenario];
/** The patron’s place in his town’s line on a day (the founder is 0). */
export function patronIndex(w, day = w.day) {
  const line = lineOf(w), year = w.startYearBCE - Math.floor(day / YEAR);
  let at = 0;
  if (line) while (at + 1 < line.length && (line[at + 1][0] > year || line[at + 1][0] === year && day % YEAR >= (line[at + 1][3] ?? 0))) at++;
  return at;
}
export const ROLES = Object.freeze({
  patron: { title: 'Patron in Rome', start: 55, agendas: ['loyalty', 'works', 'concord', 'revenue'] },
  rival: { title: 'Rival', start: 30, actor: 'fabia', agendas: ['lowtax', 'feast', 'order'] },
  priest: { title: 'Leading priest', start: 50, actor: 'valeria', agendas: ['temple', 'feast', 'burial'] },
  trader: { title: 'Merchant', start: 50, agendas: ['exports', 'roads', 'warehouse'] },
});
const ROLE_IDS = Object.keys(ROLES);
export const AGENDAS = Object.freeze({
  loyalty: 'wants the town to answer Rome’s next call for grain or men',
  works: 'wants a new temple, baths, theatre or monument finished',
  concord: 'wants every faction’s support at 55 or more',
  revenue: 'wants 3,000 coins in the treasury',
  lowtax: 'wants the tax rate at 4 or lower',
  feast: 'wants a civic feast',
  order: 'wants the town’s health at 65 or better',
  temple: 'wants a working temple',
  burial: 'wants a burial ground outside the walls',
  exports: 'wants goods leaving town with the merchants',
  roads: 'wants a road repaired jointly with a neighbour',
  warehouse: 'wants a working warehouse',
});
/** Display name of a story character. */
export function nameOf(w, role) {
  const actor = ROLES[role].actor && w.society.actors.find(a => a.id === ROLES[role].actor);
  if (actor) return actor.name;
  return role === 'patron' ? lineOf(w)?.[patronIndex(w)][1] ?? 'Publius Aelius' : sicilian(w) ? 'Heraclius of Syracuse (composite)' : 'Lucius Ofellius (composite)';
}
function markOf(w, agenda) {
  if (agenda === 'loyalty') return (w.living?.served ?? 0) + w.stats.levied;
  if (agenda === 'works') return working(w, ['temple', 'baths', 'theatre', 'monument']);
  return agenda === 'exports' ? exported(w) : 0;
}
function agendaMet(w, p) {
  switch (p.agenda) {
    case 'loyalty': case 'works': case 'exports': return markOf(w, p.agenda) > p.mark;
    case 'concord': return w.factions.every(f => f.support >= 55);
    case 'revenue': return w.treasury >= 3000;
    case 'lowtax': return w.taxRate <= 4;
    case 'feast': return w.lastFestival > 0 && w.lastFestival >= p.since;
    case 'order': return w.health >= 65;
    case 'temple': return working(w, ['temple']) > 0;
    case 'burial': return working(w, ['necropolis']) > 0;
    case 'roads': return w.neighbors.some(n => n.memories.some(m => m.action === 'road' && m.day >= p.since));
    case 'warehouse': return working(w, ['warehouse']) > 0;
    default: return false;
  }
}
const setAgenda = (w, p, agenda) => Object.assign(p, { agenda, since: w.day, mark: markOf(w, agenda) });

// ── Petitions ─────────────────────────────────────────────────────────────
// Each choice: cost {coins, grain, timber, stone} (grain booked to `ledger`), faction support
// [commons, landed, priests], favour by role, career points, and an optional special effect.
const c = (id, label, description, o = {}) => ({ id, label, description, ...o });
/** Restores the most worn finished public building (first in tile order on ties) to full condition. */
function restoreWorst(w) {
  let worst = null;
  for (const t of w.map.tiles) { const b = t.building; if (b && b.progress === 100 && !b.private && b.type !== 'annex' && (b.condition ?? 100) < (worst?.condition ?? 100)) worst = b; }
  if (worst) { worst.condition = 100; touchHousing(w); }
}
const LIRIS = 'Frusino';
const lirisRoute = w => { const i = w.neighbors.findIndex(n => n.name === LIRIS); return w.routes[i < 0 ? 0 : i]; };
/** The water between two ends of a road that stop opposite each other on the banks: where a bridge has been. */
function brokenSpan({ tiles, width }) {
  for (const t of tiles) if (t.road && t.terrain !== 'water') for (const step of [1, width]) {
    const span = []; let o = tiles[t.id + step];
    while (o?.terrain === 'water' && !o.road && !o.building && span.length < 3) { span.push(o); o = tiles[o.id + step]; }
    if (span.length && o?.road && o.terrain !== 'water' && (step > 1 || o.y === t.y)) return span;
  }
  return [];
}
export const PETITIONS = Object.freeze({
  // Fregellae
  'liris-bridge': { title: () => 'The Liris bridge lies broken', text: () => 'In 211 BCE the Fregellans cut their bridge to delay Hannibal’s march on Rome (Livy 26.9). Carts still cross by ferry; the road to Frusino is slow and carries half its load.', choices: [
    c('rebuild', 'Rebuild in stone · 300 coins, 20 timber, 30 stone', 'The road to Frusino carries full loads again and is two days shorter. Rome notices.', { cost: { coins: 300, timber: 20, stone: 30 }, support: [2, 3, 0], favour: { patron: 10, trader: 10 }, points: 2, effect: w => { const r = lirisRoute(w); r.capacity = r.capacity * 2 + 100; r.travelDays = Math.max(2, r.travelDays - 2); for (const t of brokenSpan(w.map)) t.road = true; touchBuilt(w); } }),
    c('ferry', 'Keep the ferry', 'No cost. The merchants grumble.', { favour: { trader: -5 } })] },
  'hasdrubal': { title: () => 'Hasdrubal crosses the Alps', text: () => 'A second Carthaginian army is coming over the Alps. Rome asks the loyal colonies to guard the roads and feed the troops passing south (Livy 27.38–43).', choices: [
    c('guard', 'Guard the roads · 150 coins, 200 grain', 'Men and grain for the passing army. Rome and the landed families approve.', { cost: { coins: 150, grain: 200 }, support: [-1, 3, 0], favour: { patron: 10 }, points: 1 }),
    c('excuse', 'Plead exhaustion', 'Keep the grain. Rome remembers which colonies held back.', { favour: { patron: -12 } })] },
  'latin-revolt': { title: () => 'Fregellae weighs revolt', text: () => 'Rome has again refused the Latins citizenship. Leading men talk of arms; one of them, Q. Numitorius Pullus, may betray any plot (Cicero, De finibus 5.62; Livy, Periochae 60).', choices: [
    c('loyal', 'Stay loyal to Rome', 'The town is spared (unlike history). Common households are bitter; Rome is grateful.', { support: [-8, 5, 0], favour: { patron: 15 }, points: 2 }),
    c('revolt', 'Rise against Rome', 'As in 125 BCE: the praetor Opimius takes and razes the town.', { effect: (w, ctx) => {
      touchHousing(w);
      for (const t of w.map.tiles) if (t.building && t.building.type !== 'annex') t.building.condition = Math.max(0, (t.building.condition ?? 100) - 60);
      w.treasury = 0; for (const f of w.factions) f.support = Math.min(f.support, 20); person(w, 'patron').favour = 0; w.settlement.story.career.points -= 10;
      ctx.report?.('politics', 'Fregellae is razed', 'Betrayed from within, the town falls to Opimius. Walls and houses are pulled down; Rome founds Fabrateria Nova nearby the next year.', 'urgent');
    } })] },
  // Agyrium
  'verres-silver': { title: () => 'The praetor’s men admire our silver', text: () => 'Verres’ agents tour Sicilian towns asking for plate and statues “on loan” (Cicero, Verrines 2.4). They have seen the silver in our temples.', choices: [
    c('yield', 'Hand it over · 200 coins', 'The temples lose their treasures; the governor’s men leave satisfied.', { cost: { coins: 200 }, support: [0, 1, -4] }),
    c('refuse', 'Refuse politely', 'Our patron approves. The governor will remember at tithe time.', { support: [2, 0, 2], favour: { patron: 5 } })] },
  'apronius': { title: () => 'Apronius demands a supplement', text: () => 'The tithe collector wants far more than the legal tenth, in grain and coin (Cicero, Verrines 2.3.67–74).', choices: [
    c('pay', 'Pay to be left alone · 300 coins, 200 grain', 'Landholders and farmers bear the cost. More if we refused the governor’s men their silver.', { cost: { coins: 300, grain: 200 }, support: [-2, -3, 0], effect: w => { if (picked(w, 'verres', 'refuse')) w.treasury -= Math.min(w.treasury, 150); } }),
    c('resist', 'Resist the demand', 'Common households cheer. The collector’s men harass the roads for two months.', { support: [4, -4, 0], effect: w => roads(w, 60) })] },
  'cicero': { title: () => 'Cicero seeks witnesses', text: w => `Cicero is gathering evidence against Verres across Sicily. ${nameOf(w, 'patron')}’s family, the island’s old patrons, once gave Halaesa the rules for its senate that Verres has sold to boys of sixteen (Cicero, Verrines 2.2.122). Cicero asks the towns to testify.`, choices: [
    c('testify', 'Go to Rome as witness · 250 coins', 'You travel to Rome yourself, as Apollodorus Pyragrus did. Restitution may follow.', { cost: { coins: 250 }, favour: { patron: 10 }, points: 1 }),
    c('silent', 'Stay silent', 'Safer, perhaps. The patron is disappointed and the farmers feel abandoned.', { support: [-3, 0, 0], favour: { patron: -10 } })] },
  'henna': { title: () => 'Landowners fear another Henna', text: () => 'With Spartacus loose in Italy, owners remember 135 BCE, when the enslaved rose at Henna under Eunus (Diodorus 34/35.2). They want guards on the estates.', choices: [
    c('guard', 'Hire guards · 150 coins', 'The landed families sleep easier. Harsh treatment breeds runaways.', { cost: { coins: 150 }, support: [-2, 4, 0] }),
    c('rations', 'Feed the estate workers better · 150 grain', 'Fewer reasons to run. Owners call it softness.', { cost: { grain: 150, ledger: 'rations' }, support: [3, -3, 0] })] },
  // Cosa
  'cosa-envoys': { title: () => 'Envoys to ask for colonists', text: () => 'Cosa is short of men after the war. The council could send envoys to Rome to ask for new settlers (Livy 32.2).', choices: [
    c('send', 'Send envoys · 150 coins', 'Rome may refuse at first. A patron’s goodwill would help when the senate decides.', { cost: { coins: 150 }, favour: { patron: 5 } }),
    c('wait', 'Wait for better times', 'No cost.')] },
  // Ostia
  'ostia-oath': { title: () => 'The dilectus and the maritime colonies', text: () => 'The coastal colonies ask to be spared the dilectus. Ostia may be excused if its young men swear to stay within the walls (Livy 27.38).', choices: [
    c('swear', 'Swear the oath', 'The young men stay home to guard the coast. The landed families are relieved.', { support: [0, 3, 0], favour: { patron: 4 } }),
    c('serve', 'Send volunteers anyway · 150 grain', 'Grain and men go with the army. Rome is impressed; households miss their sons.', { cost: { grain: 150 }, support: [-3, 0, 0], favour: { patron: 10 }, points: 1 })] },
  'great-mother': { title: () => 'The Great Mother comes to Ostia', text: () => 'The sacred stone of Cybele is arriving from Asia. The best man in Rome, P. Scipio Nasica, will receive it at Ostia (Livy 29.14).', choices: [
    c('receive', 'Receive her with honour · 150 coins, 100 grain', 'Garlands, incense and a feast at the river mouth.', { cost: { coins: 150, grain: 100, ledger: 'festivals' }, support: [2, 0, 8], favour: { patron: 8, priest: 10 }, points: 1 }),
    c('modest', 'A modest welcome', 'The priests are mortified.', { support: [0, 0, -4], favour: { priest: -6 } })] },
  'quaestor': { title: () => 'The quaestor at Ostia needs crews', text: () => 'Rome’s quaestor at Ostia must move the harvest grain up the Tiber (Cicero, Pro Murena 18). He asks the town for barge crews.', choices: [
    c('crews', 'Pay the crews · 80 coins', 'The grain reaches Rome on time.', { cost: { coins: 80 }, support: [0, 2, 0], favour: { patron: 6 } }),
    c('decline', 'Decline', 'The quaestor writes to Rome.', { favour: { patron: -4 } })] },
  // A new foundation
  'survey': { title: () => 'Boundary stones for the colony', text: () => 'Surveyors offer to set out the allotments with stones and bronze maps, so that neighbours cannot quarrel over boundaries.', choices: [
    c('survey', 'Pay the surveyors · 120 coins', 'Clear boundaries; the landholders are pleased.', { cost: { coins: 120 }, support: [0, 5, 0], points: 1 }),
    c('later', 'Later', 'The landholders grumble.', { support: [0, -2, 0] })] },
  // Everyday troubles
  'crop-damage': { title: () => 'Hail flattens the fields', text: () => 'A storm has damaged crops on the tenants’ farms. They have lost a tenth of what they had.', choices: [
    c('relief', 'Help the tenants · 150 coins', 'Coins go to the farming households.', { cost: { coins: 150 }, support: [3, 0, 0], effect: w => { w.cohorts[1].wealth += 150; } }),
    c('endure', 'They must manage', 'Common households resent it.', { support: [-3, 0, 0] })] },
  'labour-unrest': { title: () => 'Labourers down tools', text: () => 'Day labourers say food is dear and wages are too low. They gather in the forum.', choices: [
    c('wages', 'Raise wages on public works · 120 coins', 'The money goes to labouring households.', { cost: { coins: 120 }, support: [5, -2, 0], effect: w => { w.cohorts[0].wealth += 120; } }),
    c('firm', 'Stand firm', 'The landed council approves; the labourers do not forget.', { support: [-6, 2, 0] })] },
  'credit-squeeze': { title: () => 'Moneylenders call in their loans', text: () => 'Lenders want their money back at once. Poor households face losing what little they own.', choices: [
    c('mediate', 'Settle part of the debts · 100 coins', 'Up to 100 of the poorest households’ debt is paid to their creditors.', { cost: { coins: 100 }, support: [3, -1, 0], effect: w => { const p = Math.min(100, w.cohorts[0].debt); w.cohorts[0].debt -= p; w.cohorts[3].wealth += p; w.cohorts[0].wealth += 100 - p; } }),
    c('stand', 'Contracts are contracts', 'Common households lose support.', { support: [-4, 1, 0] })] },
  'ritual-dispute': { title: () => 'Feast day or nundinae?', text: w => `${nameOf(w, 'priest')} wants the coming nundinae kept as a holy day. ${nameOf(w, 'trader')} says the merchants cannot lose it.`, choices: [
    c('priests', 'Keep the holy day', 'The priests are pleased; the merchants are not.', { support: [0, 0, 5], favour: { priest: 6, trader: -8 } }),
    c('market', 'Hold the market', 'Trade goes on; the priests are offended.', { support: [0, 0, -5], favour: { priest: -6, trader: 8 } })] },
  'sanctuary': { title: () => 'A country shrine needs a roof', text: () => 'Farmers ask the council to repair a rural sanctuary whose roof has fallen in.', choices: [
    c('fund', 'Repair it · 80 coins, 10 timber', 'The shrine is roofed again.', { cost: { coins: 80, timber: 10 }, support: [1, 0, 4], favour: { priest: 6 } }),
    c('decline', 'Not this year', 'The priests are disappointed.', { support: [0, 0, -2] })] },
  'store-damage': { title: () => 'Damp and rats in the stores', text: () => 'The storekeepers report a leaking roof and rats in the public granary.', choices: [
    c('repair', 'Repair the roof · 60 coins, 8 timber', 'The grain stays dry.', { cost: { coins: 60, timber: 8 } }),
    c('accept', 'Make do', 'A twentieth of the grain is lost.', { effect: w => { const lost = Math.ceil(w.grain / 20); w.grain -= lost; w.stats.losses += lost; w.stats.grainLedger.losses += lost; } })] },
  'merchant-offer': { title: w => `${nameOf(w, 'trader')} offers a cargo`, text: w => { const o = w.settlement.story.offer; return `${o.quantity} ${o.good} at ${o.price} coins, carted in from the nearest open road.`; }, choices: [
    c('buy', 'Buy the cargo', 'The goods arrive by road. The merchant is pleased.', { favour: { trader: 5 }, effect: w => buyCargo(w, w.settlement.story.offer) }),
    c('pass', 'Pass', 'No cost.')] },
  'rival-bid': { title: w => `${nameOf(w, 'rival')} canvasses against you`, text: w => `${nameOf(w, 'rival')} tells the forum the town is badly run and promises banquets.`, choices: [
    c('canvass', 'Answer with your own banquets · 150 coins', 'Common households enjoy it; the rival loses ground.', { cost: { coins: 150 }, support: [4, 0, 0], favour: { rival: 8 } }),
    c('ignore', 'Ignore it', 'Some believe the rival.', { support: [-3, -2, 0] })] },
  // Euergetism: leading men paid for public works and games in return for an inscription or a statue
  // (e.g. the duoviri who built Pompeii's amphitheatre "de sua pequnia", CIL X 852).
  'benefaction': { title: () => 'A leading man offers a gift', text: () => 'One of the landed families offers to pay for public works from his own purse, as leading men did in every Italian town. He expects his name cut in stone over the door.', choices: [
    c('repair', 'Let him restore a public building', 'The most worn public building is restored at his expense, his name on the lintel. The landed families gain standing.', { support: [0, 3, 0], effect: restoreWorst }),
    c('coins', 'Take the gift for the treasury · +300 coins', 'The money goes to the town chest. The landed families gain standing; some say the town is in his debt.', { cost: { coins: -300 }, support: [-1, 3, 0] }),
    c('decline', 'Decline with thanks', 'The town keeps its independence. The family is offended.', { support: [1, -4, 0] })] },
  // Every fifth year the chief magistrates sat as quinquennales: they took the census and revised the roll of decurions.
  // In 204 Rome made the twelve colonies that had refused men in 209 take their census on the Roman censors' list, sworn by
  // the colonies' own censors (Livy 29.15.9–10): Latin colonies kept censors of their own.
  'census': { title: () => 'The census of the quinquennales', text: () => 'This fifth year the magistrates sit as quinquennales. They count the citizens and their property on the Roman formula and revise the roll of the council of decurions, which then stands for five years.', choices: [
    c('strict', 'Strike off the indebted and the absent', 'The roll is purged by the property rule and the census dues come in: +150 coins. The landed families approve; the commons resent it.', { cost: { coins: -150 }, support: [-3, 4, 0], points: 1 }),
    c('lenient', 'Keep the old roll', 'No one is struck off. Quiet all round, and nothing gained.', { support: [1, 0, 1] }),
    c('clients', 'Enrol men of your own following', 'Your clients join the council and your hold on it grows. The other houses and the priests take note.', { support: [0, -3, -2], favour: { rival: -8 }, points: 2 })] },
  'patron-favour': { title: w => `${nameOf(w, 'patron')} asks a favour`, text: w => `${nameOf(w, 'patron')} writes from Rome: a client of his needs a public contract in the town.`, choices: [
    c('grant', 'Give the client a contract · 120 coins', 'The patron is obliged; local builders feel passed over.', { cost: { coins: 120 }, support: [-2, 0, 0], favour: { patron: 12 } }),
    c('refuse', 'Refuse politely', 'The patron is cooler.', { favour: { patron: -8 } })] },
});
/** Petition kinds and their choice ids, for the core's petition schema. */
export const STORY_PETITIONS = Object.freeze(Object.fromEntries(Object.entries(PETITIONS).map(([k, p]) => [k, p.choices.map(x => x.id)])));

// ── Arcs ──────────────────────────────────────────────────────────────────
// Dated stages: a petition, or an outcome step that settles earlier choices.
export const ARCS = Object.freeze([
  { id: 'liris', title: 'The Liris crossing', places: ['fregellae-209'], stages: [{ kind: 'liris-bridge', yearBCE: 209, at: 40 }, { kind: 'hasdrubal', yearBCE: 207, at: 100 }] },
  { id: 'fregellae-125', title: 'Latin grievances', places: ['fregellae-209'], stages: [{ kind: 'latin-revolt', yearBCE: 125, at: 60 }] },
  { id: 'verres', title: 'Verres in Sicily', places: ['sicily-agyrium'], stages: [{ kind: 'verres-silver', yearBCE: 73, at: 90 }, { kind: 'apronius', yearBCE: 72, at: 130 }, { kind: 'cicero', yearBCE: 70, at: 100 }, { outcome: 'verdict', yearBCE: 70, at: 215 }] },
  { id: 'henna', title: 'The shadow of Henna', places: ['sicily-agyrium'], stages: [{ kind: 'henna', yearBCE: 73, at: 140 }, { outcome: 'estates', yearBCE: 72, at: 60 }] },
  { id: 'cosa', title: 'New settlers for Cosa', places: ['cosa-218'], stages: [{ kind: 'cosa-envoys', yearBCE: 199, at: 100 }, { outcome: 'settlers', yearBCE: 197, at: 130 }] },
  { id: 'ostia', title: 'Ostia in the Hannibalic war', places: OSTIA, stages: [{ kind: 'ostia-oath', yearBCE: 207, at: 70 }, { kind: 'great-mother', yearBCE: 204, at: 25 }] },
  { id: 'foundation', title: 'Founding the colony', places: ['generated-colony'], stages: [{ kind: 'survey', day: 30 }] },
]);
/** What the matters of a governed town tell in their own way (polity/matters.js, polity/fates.js) is not told twice. */
const TOLD_THERE = new Set(['apronius', 'cicero', 'verdict', 'latin-revolt', 'ostia-oath']);
const dueDay = (w, s) => s.day ?? (w.startYearBCE - s.yearBCE) * YEAR + s.at;
const arcsFor = w => ARCS.filter(a => a.places.includes(w.options.scenario) && (a.id !== 'foundation' || charterOf(w.options)?.founds !== false));
const arcDef = id => ARCS.find(a => a.id === id);
function picked(w, id, choice) { return w.settlement.story.arcs.find(a => a.id === id)?.picks.includes(choice) ?? false; }
const OUTCOMES = {
  verdict(w, ctx) {
    if (picked(w, 'verres', 'testify')) { w.treasury += 500; bump(w, [3, 3, 3]); w.settlement.story.career.points += 3; ctx.report?.('politics', 'Verres condemned', 'Verres flees into exile. Agyrium’s testimony earns it 500 coins in restitution and the thanks of the island.', 'significant'); }
    else ctx.report?.('politics', 'Verres goes into exile', 'The governor is ruined, but Agyrium gave no evidence and recovers nothing.', 'info');
  },
  estates(w, ctx) {
    if (picked(w, 'henna', 'guard')) { bump(w, [0, -2, 0]); ctx.report?.('agriculture', 'Runaways from the estates', 'Harshly guarded workers slip away in the night. The owners count their losses.', 'info'); }
    else { bump(w, [0, 2, 0]); ctx.report?.('agriculture', 'The estates stay quiet', 'Better-fed workers stay at their tasks. The owners concede the point.', 'info'); }
  },
  settlers(w, ctx) {
    if (!picked(w, 'cosa', 'send') || person(w, 'patron').favour < 60) { ctx.report?.('politics', 'No extra settlers', 'Rome enrols colonists for Cosa without any special help from its patrons.', 'info'); return; }
    if (livingDecisionIssue(w, { kind: 'colonists' }, 'welcome')) { ctx.report?.('politics', 'Settlers turned away', 'Your envoys won forty extra settlers, but there is no housing for them.', 'significant'); return; }
    resolveLivingDecision(w, { kind: 'colonists' }, 'welcome', ctx);
    ctx.report?.('population', 'Your envoys’ settlers arrive', 'Thanks to your patron, forty more families join the thousand Rome enrolled.', 'significant');
  },
};

// ── Everyday troubles ─────────────────────────────────────────────────────
const OFFER_GOODS = ['salt', 'oil', 'wine', 'cloth', 'tiles'];
const EVENTS = Object.freeze([
  ['crop-damage', w => w.day % YEAR >= 60 && w.day % YEAR <= 210 && w.cohorts[1].wealth > 0, w => { w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth / 10); }],
  ['labour-unrest', w => w.cohorts[0].food < 75 || w.taxRate >= 8],
  ['credit-squeeze', w => w.cohorts[0].debt > 60],
  ['ritual-dispute', w => working(w, ['temple']) > 0],
  ['sanctuary', w => daysPlayed(w) >= 180],
  ['store-damage', w => w.grain > 500 && working(w, ['granary', 'warehouse']) > 0],
  ['merchant-offer', w => person(w, 'trader').favour > 25, w => {
    const good = OFFER_GOODS[roll(w, 'story-offer', w.day, OFFER_GOODS.length)], unit = w.logistics.market.prices[good];
    w.settlement.story.offer = { good, quantity: 60, price: Math.max(1, Math.floor(60 * unit * (person(w, 'trader').favour >= 60 ? 75 : 90) / 100)) };
  }],
  ['quaestor', w => OSTIA.includes(w.options.scenario) && w.day % YEAR >= 150 && w.day % YEAR <= 210],
  ['rival-bid', w => daysPlayed(w) >= YEAR && person(w, 'rival').favour <= 30],
  ['benefaction', w => daysPlayed(w) >= YEAR && w.factions[1].support >= 55],
  ['patron-favour', w => daysPlayed(w) >= YEAR && w.day % YEAR >= 60 && w.day % YEAR <= 150],
]);

// ── Goals and career ──────────────────────────────────────────────────────
export const GOALS = Object.freeze({
  grow: { text: t => `Reach ${t.toLocaleString('en-US')} residents`, value: w => w.population, target: w => w.population + Math.max(20, Math.floor(w.population / 20)) },
  chest: { text: t => `Hold ${t.toLocaleString('en-US')} coins in the treasury`, value: w => w.treasury, target: w => w.treasury + 500 },
  comfort: { text: t => `Raise a house to comfort step ${t.toLocaleString('en-US')}`, value: w => w.settlement.best, target: w => Math.min(4, w.settlement.best + 1) },
  concord: { text: t => `Every faction’s support at ${t.toLocaleString('en-US')}`, value: w => Math.min(...w.factions.map(f => f.support)), target: () => 55 },
  reserve: { text: t => `Store ${t.toLocaleString('en-US')} grain`, value: w => w.grain, target: w => Math.max(w.grain, 1000) + 500 },
  patron: { text: t => `Your patron’s favour at ${t.toLocaleString('en-US')}`, value: w => person(w, 'patron').favour, target: () => 65 },
  trade: { text: t => `Export ${t.toLocaleString('en-US')} units of goods in all`, value: exported, target: w => exported(w) + 200 },
  health: { text: t => `Town health at ${t.toLocaleString('en-US')}`, value: w => w.health, target: () => 70 },
});
export const RANKS = Object.freeze([[0, 'Newly in office'], [8, 'Respected magistrate'], [18, 'First citizen'], [32, 'Patron of the town'], [50, 'Known in Rome']]);
export const careerScore = w => w.settlement.story.career.points + dignitas(w);
const rankOf = score => RANKS.reduce((r, [min], i) => (score >= min ? i : r), 0);
function newGoals(w) {
  const open = Object.keys(GOALS).filter(id => GOALS[id].value(w) < GOALS[id].target(w)), list = [];
  for (let i = 0; i < 3 && open.length; i++) { const id = open.splice(roll(w, 'story-goal', w.day * 4 + i, open.length), 1)[0]; list.push({ id, base: GOALS[id].value(w), target: GOALS[id].target(w), done: false }); }
  return list;
}
/** Progress toward a goal, 0–100. */
export const goalProgress = (w, g) => g.done ? 100 : clamp(Math.floor((GOALS[g.id].value(w) - g.base) * 100 / Math.max(1, g.target - g.base)), 0, 99);

// ── Lifecycle ─────────────────────────────────────────────────────────────
export function initializeStory(w) {
  const arcs = [];
  for (const a of arcsFor(w)) {
    const stage = a.stages.findIndex(s => dueDay(w, s) >= w.day);
    if (stage >= 0) arcs.push({ id: a.id, stage, pending: false, picks: [] });
  }
  w.settlement.story = {
    people: ROLE_IDS.map((role, i) => { const pool = ROLES[role].agendas, agenda = pool[roll(w, 'story-agenda', i, pool.length)]; return { role, favour: ROLES[role].start, agenda, since: w.day, mark: markOf(w, agenda) }; }),
    arcs, goals: [], career: { rank: 0, points: 0 }, offer: null,
  };
  w.settlement.story.goals = newGoals(w);
  // Until it is rebuilt, the cut Liris bridge halves the road to Frusino and adds two days.
  if (arcs.some(a => a.id === 'liris' && a.stage === 0)) { const r = lirisRoute(w); r.capacity = Math.floor(r.capacity / 2); r.travelDays += 2; }
}

function payable(w, cost = {}) {
  if (cost.coins > 0 && (!w.authority.spend || w.treasury < cost.coins)) return `This needs ${cost.coins} coins and spending authority.`;
  if (cost.grain && w.grain < cost.grain) return `This needs ${cost.grain} grain in the public reserve.`;
  if (cost.timber && w.timber < cost.timber) return `This needs ${cost.timber} timber.`;
  return cost.stone && w.stone < cost.stone ? `This needs ${cost.stone} stone.` : null;
}
/** Validation of a story petition choice; null when allowed. */
export function storyDecisionIssue(w, d, choice) {
  const x = PETITIONS[d.kind].choices.find(o => o.id === choice), issue = payable(w, x.cost);
  if (issue) return { ok: false, code: 'RESOURCES', message: issue };
  if (d.kind === 'merchant-offer' && choice === 'buy' && !cargoPlan(w, w.settlement.story.offer)) return { ok: false, code: 'ROUTE', message: 'No open road can bring the cargo, or the treasury cannot pay for it and the freight.' };
  return null;
}
function apply(w, kind, choice, ctx) {
  const x = PETITIONS[kind].choices.find(o => o.id === choice), cost = x.cost ?? {};
  if (cost.coins) w.treasury -= cost.coins;
  if (cost.grain) { const key = cost.ledger ?? 'aid'; w.grain -= cost.grain; w.stats.grainLedger[key] += cost.grain; if (key === 'aid') w.stats.grainExported += cost.grain; }
  if (cost.timber) { w.timber -= cost.timber; consumeCommodity(w, 'timber', cost.timber); }
  if (cost.stone) { w.stone -= cost.stone; consumeCommodity(w, 'stone', cost.stone); }
  if (x.support) bump(w, x.support);
  for (const [role, d] of Object.entries(x.favour ?? {})) favour(w, role, d);
  if (x.points) w.settlement.story.career.points += x.points;
  x.effect?.(w, ctx);
  const arc = w.settlement.story.arcs.find(a => a.pending && arcDef(a.id).stages[a.stage].kind === kind);
  if (arc) { arc.picks.push(choice); arc.pending = false; arc.stage++; }
  if (kind === 'merchant-offer') w.settlement.story.offer = null;
}
/** Applies a council answer to a story petition. ctx: {report, refresh}. */
export const resolveStoryDecision = (w, d, choice, ctx) => apply(w, d.kind, choice, ctx);

function addPetition(w, kind, ctx) {
  const p = PETITIONS[kind];
  ctx.addDecision(kind, p.title(w), p.text(w), p.choices.map(({ id, label, description }) => ({ id, label, description })), 60);
  return w.decisions.some(d => d.kind === kind);
}
/** Monthly step. ctx: {report, refresh, addDecision}. */
/** A patron dies: his heir inherits the town, but not all of the regard its magistrate had earned. `since` is how many days ago this was last asked: a month, and in a governed town a day. */
export function patronDies(w, ctx, since) {
  const heir = patronIndex(w); if (w.day < since || heir === patronIndex(w, w.day - since)) return;
  const p = person(w, 'patron'), line = lineOf(w), [, name, how] = line[heir], old = line[heir - 1][1];
  p.favour = Math.round((p.favour + ROLES.patron.start) / 2);
  setAgenda(w, p, ROLES.patron.agendas[0]);
  const friend = w.settlement.realm?.rome.friends.find(f => f.name === old);
  if (friend) Object.assign(friend, { name, favour: Math.round(friend.favour / 2) });
  ctx.report?.('politics', `${name} is the town’s patron`, how, 'significant');
}
export function monthlyStory(w, ctx) {
  const st = w.settlement.story;
  // An unanswered arc petition counts as its second answer; a lapsed offer is withdrawn.
  for (const a of st.arcs) if (a.pending) { const kind = arcDef(a.id).stages[a.stage].kind; if (!w.decisions.some(d => d.kind === kind)) apply(w, kind, PETITIONS[kind].choices[1].id, ctx); }
  if (st.offer && !w.decisions.some(d => d.kind === 'merchant-offer')) st.offer = null;
  for (const a of st.arcs) {
    const stages = arcDef(a.id).stages;
    while (!a.pending && a.stage < stages.length && w.day >= dueDay(w, stages[a.stage])) {
      const s = stages[a.stage];
      if (w.constitution && TOLD_THERE.has(s.kind ?? s.outcome)) a.stage++;
      else if (s.outcome) { OUTCOMES[s.outcome](w, ctx); a.stage++; }
      else if (addPetition(w, s.kind, ctx)) a.pending = true;
      else break;
    }
  }
  if (!w.constitution) patronDies(w, ctx, 30);
  // Under a constitution people have lives and wishes of their own, troubles reach the desk by its own rules and nobody
  // hands out goals or ranks: of all this only the recorded history of the town and its line of patrons goes on.
  if (w.constitution) return;
  // People: a satisfied wish earns favour and gives way to a new one; a year's neglect costs favour.
  for (const p of st.people) {
    const name = nameOf(w, p.role), pool = ROLES[p.role].agendas;
    if (agendaMet(w, p)) {
      p.favour = clamp(p.favour + 10, 0, 100);
      ctx.report?.('politics', `${name} is pleased`, `${name} ${AGENDAS[p.agenda]}, and has it.`, 'info');
      setAgenda(w, p, pool[(pool.indexOf(p.agenda) + 1 + roll(w, 'story-agenda', w.day * 4 + ROLE_IDS.indexOf(p.role), pool.length - 1)) % pool.length]);
    } else if (w.day - p.since >= YEAR) {
      p.favour = clamp(p.favour - 5, 0, 100);
      ctx.report?.('politics', `${name} grows impatient`, `${name} ${AGENDAS[p.agenda]}, and has waited a year.`, 'info');
      setAgenda(w, p, p.agenda);
    }
    // Memories fade: every season favour drifts one point back toward indifference.
    if (w.day % 90 === 0 && p.favour !== 50) p.favour += p.favour < 50 ? 1 : -1;
  }
  const priest = person(w, 'priest').favour, priests = w.factions[2];
  if (priest >= 70 && priests.support < 80) priests.support++;
  else if (priest <= 30 && priests.support > 35) priests.support--;
  if (person(w, 'rival').favour <= 30 && roll(w, 'story-rival', w.day, 6) === 0) {
    bump(w, [-2, 0, 0]);
    ctx.report?.('politics', `${nameOf(w, 'rival')} stirs the forum`, 'Your rival blames the council for every hardship. Common households listen.', 'info');
  }
  if (w.day % YEAR === 180) {
    const p = person(w, 'patron'), name = nameOf(w, 'patron');
    if (p.favour >= 70) { w.treasury += 250; st.career.points++; ctx.report?.('politics', `A letter from ${name}`, 'Your patron sends 250 coins for public works and speaks well of you in Rome.', 'significant'); }
    else if (p.favour <= 30) { bump(w, [0, -3, 0]); st.career.points--; ctx.report?.('politics', `${name} is cold`, 'Your patron no longer answers your letters. The landed council notices.', 'significant'); }
  }
  if (w.day % (5 * YEAR) === 4 * YEAR + 240) addPetition(w, 'census', ctx);
  // At most one everyday trouble a month: about one month in five, or as the difficulty sets (v4).
  const open = EVENTS.filter(([kind, when]) => when(w) && !w.decisions.some(d => d.kind === kind));
  if (open.length && roll(w, 'story-event', w.day, w.settlement.world ? difficultyOf(w).troubles : 5) === 0) {
    const [kind, , onOffer] = open[roll(w, 'story-event-kind', w.day, open.length)];
    // The merchant's terms are set first, because the petition quotes them.
    if (kind === 'merchant-offer') { onOffer(w); if (!addPetition(w, kind, ctx)) st.offer = null; }
    else if (addPetition(w, kind, ctx)) onOffer?.(w);
  }
  // Goals: met at any time in the year; the review at the new year scores them.
  for (const g of st.goals) if (!g.done && GOALS[g.id].value(w) >= g.target) { g.done = true; ctx.report?.('administration', 'Goal met', `${GOALS[g.id].text(g.target)}.`, 'info'); }
  if (w.day % YEAR === 0 && w.day > 0) {
    const met = st.goals.filter(g => g.done).length;
    st.career.points += 2 * met;
    ctx.report?.('administration', 'The year in review', `${met} of ${st.goals.length} goals met: ${2 * met} career points. New goals are set for the year ahead.`, 'significant');
    st.goals = newGoals(w);
  }
  // A name once made is not lost for a point or two: a rank is given up only when the score falls three below its mark.
  const score = careerScore(w), rank = Math.max(rankOf(score), Math.min(st.career.rank, rankOf(score + 3)));
  if (rank !== st.career.rank) {
    ctx.report?.('administration', rank > st.career.rank ? `Career: ${RANKS[rank][1]}` : `Career: back to ${RANKS[rank][1].toLowerCase()}`, rank > st.career.rank ? 'Your standing in the town and in Rome has grown.' : 'Your standing has slipped.', 'significant');
    st.career.rank = rank;
  }
}

export function validateStory(w, requireState, int) {
  const st = w.settlement.story, keys = o => Object.keys(o ?? {}).sort().join();
  requireState(keys(st) === 'arcs,career,goals,offer,people', 'story record');
  requireState(Array.isArray(st.people) && st.people.length === ROLE_IDS.length && st.people.every((p, i) => keys(p) === 'agenda,favour,mark,role,since' && p.role === ROLE_IDS[i] && ROLES[p.role].agendas.includes(p.agenda) && int(p.favour, 0, 100) && int(p.since, 0, w.day) && int(p.mark)), 'story people');
  const allowed = arcsFor(w).map(a => a.id);
  requireState(Array.isArray(st.arcs) && new Set(st.arcs.map(a => a.id)).size === st.arcs.length, 'story arcs');
  for (const a of st.arcs) {
    const def = arcDef(a.id);
    requireState(keys(a) === 'id,pending,picks,stage' && allowed.includes(a.id) && int(a.stage, 0, def.stages.length) && typeof a.pending === 'boolean' && (!a.pending || (a.stage < def.stages.length && !!def.stages[a.stage].kind)), 'story arc');
    requireState(Array.isArray(a.picks) && a.picks.length <= a.stage && a.picks.every(p => typeof p === 'string'), 'story arc choices');
  }
  requireState(Array.isArray(st.goals) && st.goals.length <= 3 && new Set(st.goals.map(g => g.id)).size === st.goals.length && st.goals.every(g => keys(g) === 'base,done,id,target' && Object.hasOwn(GOALS, g.id) && Number.isSafeInteger(g.base) && Number.isSafeInteger(g.target) && typeof g.done === 'boolean'), 'story goals');
  requireState(keys(st.career) === 'points,rank' && int(st.career.rank, 0, RANKS.length - 1) && Number.isSafeInteger(st.career.points), 'story career');
  requireState(st.offer === null || (keys(st.offer) === 'good,price,quantity' && OFFER_GOODS.includes(st.offer.good) && int(st.offer.quantity, 1, 200) && int(st.offer.price, 1)), 'story offer');
  requireState(!w.decisions.some(d => d.kind === 'merchant-offer') || st.offer !== null, 'merchant offer without terms');
}
