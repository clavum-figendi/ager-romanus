// Ways for a browser check of an older part of the game to start without a government over it. The marks they set are
// read once, when Begin is pressed; nothing a player can press sets them.
/** The river town that older checks were written for, with every power in one hand. */
export const oldTown = (page, scenario = 'colony') => page.evaluate(id => { const s = document.querySelector('#scenario'); if (id && s.value !== id) { s.value = id; s.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#civic-year').dataset.free = '1'; }, scenario);
/** The same for whatever town the check has chosen itself. */
export const ungoverned = page => oldTown(page, null);
/** Leaves out the civic year altogether, as a player may under the advanced rules. */
export const withoutCivicYear = page => page.evaluate(() => { document.querySelector('#civic-year').checked = false; });
