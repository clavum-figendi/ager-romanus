// One count of days beneath every calendar: a day of a campaign becomes a Julian Day, and that a date of whichever calendar
// is asked for. Pure arithmetic, shared by the moon (moon.js) and the dates (civil-calendar.js, archons.js).

/** The Julian Day of a date of the proleptic Julian calendar. Years are astronomical: 1 BCE is 0, 240 BCE is -239. */
export function julianDay(year, month, day) {
  const y = month > 2 ? year : year - 1, m = month > 2 ? month : month + 12;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day - 1524.5;
}
/** The Julian Day of a campaign day at nightfall: 1 March of the game year plus the share of the solar year gone by. */
export function campaignDay(day, startYearBCE) {
  const years = Math.floor(day / 360);
  return julianDay(1 - startYearBCE + years, 3, 1) + (day - years * 360) * 365.25 / 360 + .75;
}
/** A Julian Day in the Gregorian calendar, carried back before 1582 as historians and astronomers do: `[year, month, day]`, the year astronomical (E. G. Richards' algorithm). */
export function gregorian(jd) {
  const j = Math.floor(jd + .5), f = j + 1363 + Math.floor(Math.floor((4 * j + 274277) / 146097) * 3 / 4), e = 4 * f + 3, h = 5 * Math.floor((e % 1461) / 4) + 2;
  const month = (Math.floor(h / 153) + 2) % 12 + 1;
  return [Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12), month, Math.floor((h % 153) / 5) + 1];
}
/** The June solstice of an astronomical year (J. Meeus, Astronomical Algorithms, 2nd ed., table 27.a, good for these centuries to a few minutes). */
export function midsummer(year) {
  const y = year / 1000;
  return 1721233.25401 + y * (365241.72562 + y * (-.05323 + y * (.00907 + y * .00025)));
}
