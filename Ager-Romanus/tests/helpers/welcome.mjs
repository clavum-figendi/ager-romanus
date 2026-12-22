// Pick a campaign the way a player does on the title screen: the town on
// the map, then the start year. Mod campaigns sit under "Other campaigns".
export async function pickCampaign(page, id) {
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
