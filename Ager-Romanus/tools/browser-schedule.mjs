// These checks use private contexts with no shared output files or timing budgets.
// Keep benchmark, build, server and artifact-producing scripts exclusive.
const independent = new Set([
  'animals','campaign-close','content-security','content','decisions','editor',
  'extension-import-race','flows-undo','geography','immersion-detail','lessons',
  'logistics','map-ui','markets','office-navigation','quiet-town','rust-core',
  'society','street-news','towns-trades','typography','walk-stick'
].map(name => name + '.browser.mjs'));

export async function scheduleChecks(scripts, run, jobs = 1) {
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > 4) {
    throw Error('AGER_BROWSER_JOBS must be an integer from 1 to 4');
  }
  if (jobs === 1) {
    for (const file of scripts) await run(file);
    return;
  }
  const queue = scripts.filter(file => independent.has(file));
  let failure;
  async function worker() {
    while (!failure && queue.length) {
      try { await run(queue.shift()); }
      catch (error) { failure ??= error; }
    }
  }
  // Drain active children before closing the shared static server on failure.
  await Promise.all(Array.from({length:jobs},worker));
  if (failure) throw failure;
  for (const file of scripts) if (!independent.has(file)) await run(file);
}
