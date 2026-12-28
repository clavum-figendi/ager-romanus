// The dark page on which something for the stage is planned: games, plays, a board and who sits at it.
/** An empty dialog that clears itself away when it is closed. */
export function stagePlan(name) {
  const d = document.createElement('dialog');
  d.className = 'stage-plan ' + name; document.body.append(d);
  d.addEventListener('close', () => d.remove());
  return d;
}
