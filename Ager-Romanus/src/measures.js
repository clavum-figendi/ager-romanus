// One table of money and measures for the whole game. A coin of the game is ten sesterces: the denarius of 211 BCE was ten
// asses and the sestertius two and a half, so a coin is twenty-five asses.
export const COIN = Object.freeze({ sesterces: 10, asses: 25 });
/** People in a household, for reckoning a person’s share of a family’s property. */
export const HOUSEHOLD = 4;
export const inCoins = asses => Math.floor(asses / COIN.asses);
