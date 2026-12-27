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
