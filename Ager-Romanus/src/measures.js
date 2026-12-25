// One table of money and measures for the whole game. A coin of the game is ten sesterces: the denarius of 211 BCE was ten
// asses and the sestertius two and a half, so a coin is twenty-five asses; after about 141 the sestertius was four.
export const COIN = Object.freeze({ sesterces: 10, asses: 25, assesAfter141: 40 });
/** People in a household, for reckoning a person’s share of a family’s property. */
export const HOUSEHOLD = 4;
/** One measure of grain is about five modii: what a grown person ate in a month and a week (Cato, Agriculture 56, gives a field hand four to four and a half). */
export const MEASURE_MODII = 5;
export const assesPerCoin = yearBCE => yearBCE > 141 ? COIN.asses : COIN.assesAfter141;
export const inSesterces = coins => coins * COIN.sesterces;
export const inCoins = asses => Math.floor(asses / COIN.asses);
