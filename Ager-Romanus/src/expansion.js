// The expanded campaign catalogue: large authored maps for Cosa, Fregellae
// and Agyrium, and waterfront and military works for every new campaign. An
// additive content layer: released content, saves and replays are untouched.
import { validateContent, deepFreeze } from './content.js';
import { canonicalHash } from './kernel.js';
import { TOWNS } from './towns.js';
import { addTowns } from './frontier-cities.js';

const work = (name, role, cost, timber, stone, days, description, history, extra = {}) =>
  ({ name, cost, timber, stone, days, description, history, placeable: true, role, visual: role, ...extra });

export const WORKS = Object.freeze({
  harbor: work('Stone quay', 'harbor', 260, 60, 70, 30,
    'Works as a landing, carries 30% more by water (two quays: 60%) and keeps river traffic moving in storms.',
    'Quays of concrete and stone lined Roman ports; Cosa’s harbour moles used hydraulic concrete.', { adjacentTerrain: 'water' }),
  shipyard: work('Shipyard', 'shipyard', 220, 80, 30, 28,
    'Each month spends 6 timber to restore every water route by 10 condition.',
    'Ship-sheds (navalia) built and repaired hulls on slipways.', { adjacentTerrain: 'water' }),
  fishery: work('Fish-salting works', 'fishery', 150, 25, 40, 20,
    'Salted fish and fish sauce earn the treasury 24 coins a month.',
    'Salting vats for fish and garum stood beside Cosa’s port lagoon.', { adjacentTerrain: 'water' }),
  tower: work('Watchtower', 'tower', 140, 20, 45, 22,
    'Each tower makes roads and coasts 6% safer (up to three) and shortens wartime road closures by a quarter (up to half).',
    'Towers punctuated colonial walls such as Cosa’s and watched the roads.'),
  barracks: work('Drill ground', 'barracks', 230, 40, 50, 30,
    'Trained men: each drill ground cuts the labour a dilectus takes by a fifth (up to two).',
    'Colonies supplied soldiers to Rome; drilled citizens served more efficiently.'),
});

const MAPS = { 'sicily-agyrium': 'agyrium-height', ...Object.fromEntries(Object.entries(TOWNS).map(([id, t]) => [id, t.atlas])) };
const cache = new WeakMap();

export function expandedContent(base) {
  if (cache.has(base)) return cache.get(base);
  const db = structuredClone(base);
  for (const [id, d] of Object.entries(WORKS)) if (!Object.hasOwn(db.buildings, id)) db.buildings[id] = structuredClone(d);
  addTowns(db, t => t.map);
  for (const [id, atlasId] of Object.entries(MAPS)) {
    const s = db.scenarios[id];
    if (!s || s.initial.mapSize === 64) continue;
    s.initial = { ...s.initial, mapSize: 64, atlasId };
    delete s.initial.parcels;
  }
  // Scenario coverage inventories list every implemented building: record the works.
  for (const c of Object.values(db.scenarioContracts ?? {})) if (!c.coverage.some(r => r.id === 'expansion-works')) c.coverage.push({
    id: 'expansion-works', targets: Object.keys(WORKS).map(id => ({ table: 'buildings', id, origin: 'expansion' })), history: [], classification: 'abstraction',
    bias: 'Port, shipyard, fish-salting, tower and drill-ground works are generic Roman forms of the period.',
    abstraction: 'Each work applies a fixed capacity, security, labour or income effect.', gap: 'No site-specific evidence for these works in this district.',
  });
  delete db.hash; db.hash = canonicalHash(db); validateContent(db);
  const result = deepFreeze(db); cache.set(base, result); cache.set(result, result); return result;
}
