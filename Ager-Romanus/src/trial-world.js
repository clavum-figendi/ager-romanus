// Commands offered on screen are tried on disposable towns. A saved town is a
// JSON tree of arrays, plain records and scalars. Copy that tree directly:
// structuredClone's graph bookkeeping is costly for thousands of small
// parcels, stores and deposits on every pointer movement or choice.
function copyTree(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(copyTree);
  const out = { ...value };
  for (const key in out) {
    const child = out[key];
    if (child && typeof child === 'object' && Object.hasOwn(out, key)) out[key] = copyTree(child);
  }
  return out;
}

/** For previews only. Live towns share a deep-frozen content catalogue.
 * Imported or detached towns may still have a mutable one, so copy it too. */
export function trialWorld(world) {
  if (!world.content || !Object.isFrozen(world.content)) return copyTree(world);
  const trial = copyTree({ ...world, content: null });
  trial.content = world.content;
  return trial;
}

/** A map for lighter copies to borrow, with parcels of its own: one serves them all, as long as nothing that is tried changes any of it. */
export const mapToLend = ({ map }) => ({ ...map, tiles: map.tiles.map(t => t.building ? { ...t, building: { ...t.building } } : { ...t }) });
const alike = (a, b) => { for (const k in a) if (a[k] !== b[k]) return false; for (const k in b) if (!(k in a)) return false; return true; };
/** Whether every parcel of a map that was lent is still as it is in the town. */
export function untouched({ map: { tiles } }, lent) {
  for (let i = 0; i < tiles.length; i++) {
    const a = tiles[i], b = lent.tiles[i];
    if (a.owner !== b.owner || a.road !== b.road || a.terrain !== b.terrain || a.estateId !== b.estateId || a.fertility !== b.fertility || a.elevation !== b.elevation || a.ground !== b.ground || !a.building !== !b.building || a.building && !alike(a.building, b.building)) return false;
  }
  return true;
}
/**
 * A lighter copy for an order that touches no parcel, such as an answer, a word or a proposal: it borrows the catalogue, the lines of
 * the journal, and a map that is not that of the town itself. A third of the work of `trialWorld`. */
export function trialTown(world, map) {
  const { content, journal, events } = world, trial = copyTree({ ...world, map: null, content: null, journal: null, events: null });
  return Object.assign(trial, { map, content, journal: journal.slice(), events: events.slice() });
}
