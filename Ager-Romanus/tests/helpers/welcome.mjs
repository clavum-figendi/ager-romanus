// Pick a campaign the way a player does on the title screen: the town on
// the map, then the start year. Mod campaigns sit under "Other campaigns".
export async function pickCampaign(page, id) {
  // The open sheet of options lies over the towns: it is folded up first.
  if (await page.locator('.welcome-options[open]').count()) await page.locator('.welcome-options > summary').click();
  await page.locator('#show-map').click();
  const pin = page.locator(`.title-map [data-scenarios~="${id}"] circle`);
  if (!(await pin.count())) return page.locator(`#other-towns [data-scenario="${id}"]`).click();
  await pin.first().click();
  if (await page.locator('.office-picker').count()) {
    await page.locator('.office-picker summary').click();
    await page.locator(`#place-card [data-scenario="${id}"]`).click();
  }
}
// Every campaign the title screen offers, in content order.
export const campaignIds = page => page.locator('#scenario option').evaluateAll(es => es.map(e => e.value));
// Compatibility controls (seed, contracts, calendar) live in a folded section of Options.
export async function openCompat(page) {
  await page.evaluate(() => { for (const d of document.querySelectorAll('.welcome-options, .welcome-options details.compat')) d.open = true; });
  return page;
}
/** From the opening page into the town. */
export async function enter(page) {
  await page.getByRole('button', { name: /^Enter / }).first().click();
  await page.locator('dialog.arrival').waitFor({ state: 'detached' });
}
/**
 * Lets days pass on the page of the desk, giving whoever else comes the last answer that is open, until somebody with a matter of this
 * kind has come, or with any at all; with `way`, one about whom you can do this (“go”: there is something to see), and not in a fold. He is left waiting on
 * that page; what is told is the day.
 */
export async function waitFor(page, kind = null, days = 120, way = null) {
  await page.evaluate(() => __AGER__.open('desk'));
  for (let i = 0; i < days * 4; i++) {
    const at = await page.evaluate(({ kind, way }) => {
      const w = __AGER__.snapshot(), here = w.desk.cases.find(c => (!kind || c.kind === kind) && c.state !== 'settled'), card = document.querySelector('#answer-card .cta'); if (card) { card.click(); return null; }
      for (const d of document.querySelectorAll('dialog[open]')) d.close();
      if (document.querySelector('#modal')?.dataset.panel !== 'desk' || !document.querySelector('#modal-body .pl')) { __AGER__.open('desk'); return null; }
      if (here && (!way || [...document.querySelectorAll(`#modal-body [data-order*='"way":"${way}"']:not([aria-disabled])`)].some(b => b.checkVisibility()))) return w.day;
      const answer = [...document.querySelectorAll('#modal-body [data-order]:not([aria-disabled])')].filter(b => JSON.parse(b.dataset.order).way === 'decide').at(-1);
      (answer ?? document.querySelector('#modal [data-clock=next]')).click(); return null;
    }, { kind, way });
    if (at !== null) return at; await page.waitForTimeout(40);
  }
  throw new Error(`nobody came with ${kind ?? 'anything'} within ${days} days`);
}
/** The first who has business with you has come, and the page is shut: a campaign begins with a few days in which nobody does. */
export async function firstCaller(page) { const day = await waitFor(page); await page.keyboard.press('Escape'); await page.locator('#modal-backdrop').waitFor({ state: 'hidden' }); return day; }
/** The answer of this name to a matter of the desk. */
export const answerTo = (page, option) => page.locator(`#modal-body [data-order*='"way":"decide"'][data-order*='"option":"${option}"']`).first();
