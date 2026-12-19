// The moon over the town. Presentation only: nothing here touches the simulation.
//
// The phase is the real one for the season and year of the campaign. The engine's farming year is a solar year
// of 360 days from 1 March (roman-day.js sets the equinox on day 20), so a campaign day is laid on the
// proleptic Julian calendar by stretching the 360 game days over the 365.25 of the year. The phase then
// follows from the mean elongation of the moon from the sun with its six largest periodic terms (J. Meeus,
// Astronomical Algorithms, 2nd ed., chapters 47 and 48), good to a fraction of a degree, with the slowing of
// the earth's rotation allowed for (Morrison and Stephenson's parabola, about three and a half hours in
// 200 BCE). The tests check it against the eclipse of the moon on the night before Pydna, 21 June 168 BCE
// (Livy 44.37), and the eclipses of the sun of 14 March 190 and 17 July 188 BCE (Livy 37.4.4, 38.36.4).
//
// The months of the Republic had once been lunar: the Kalends were the day the new crescent was called out,
// the Nones the first quarter and the Ides the full moon (Varro, De lingua Latina 6.27-28; Macrobius,
// Saturnalia 1.15.9-17). By the time of these campaigns the civil months had long run free of the moon, and
// the civil year itself often stood weeks or months from the seasons (civil-calendar.js follows that drift).
// The moon here is therefore reckoned from the sun's year, like the fields, and not from the date the
// pontiffs gave the day: on the Ides of a campaign the moon may be new.
const RAD = Math.PI / 180;
const turn = degrees => ((degrees % 360) + 360) % 360;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Mean length of the synodic month in days. */
export const SYNODIC_MONTH = 29.530588861;
/** The obliquity the game's sun uses (roman-day.js); the moon is placed in the same sky. */
const OBLIQUITY = 23.44 * RAD;

/** The Julian Day of a date of the proleptic Julian calendar. Years are astronomical: 1 BCE is 0, 240 BCE is -239. */
export function julianDay(year, month, day) {
  const y = month > 2 ? year : year - 1, m = month > 2 ? month : month + 12;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day - 1524.5;
}
/** The Julian Day of a campaign day at nightfall: 1 March of the game year plus the share of the solar year gone by. */
export function campaignJulianDay(world) {
  const day = Number(world?.day) || 0, years = Math.floor(day / 360), bce = (Number(world?.startYearBCE) || 240) - years;
  return julianDay(1 - bce, 3, 1) + (day - years * 360) * 365.25 / 360 + .75;
}
/** Terrestrial time less universal time, in days, for a year long before telescopes (Morrison and Stephenson 2004). */
const deltaT = jd => { const u = ((jd - 2451545) / 365.25 + 2000 - 1820) / 100; return (-20 + 32 * u * u) / 86400; };

/**
 * The moon at a Julian Day (universal time): its elongation east of the sun in degrees (0 new, 180 full),
 * its age in days, the lit share of its disc, and the argument of latitude for its place off the ecliptic.
 */
export function moonAt(jd) {
  const T = (jd + deltaT(jd) - 2451545) / 36525;
  const D = turn(297.8501921 + 445267.1114034 * T - .0018819 * T * T + T * T * T / 545868) * RAD;
  const M = turn(357.5291092 + 35999.0502909 * T - .0001536 * T * T) * RAD;
  const Mm = turn(134.9633964 + 477198.8675055 * T + .0087414 * T * T + T * T * T / 69699) * RAD;
  const F = turn(93.272095 + 483202.0175233 * T - .0036539 * T * T) * RAD;
  const elongation = turn(D / RAD + 6.289 * Math.sin(Mm) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * D - Mm) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * Mm) + .11 * Math.sin(D));
  return { jd, elongation, phase: elongation / 360, age: elongation / 360 * SYNODIC_MONTH, illumination: (1 - Math.cos(elongation * RAD)) / 2, waxing: elongation < 180, latitude: 5.128 * Math.sin(F + (6.289 * Math.sin(Mm)) * RAD) };
}

// What a farmer called the moon. Luna silens and the intermestris (the dark between two moons) and luna
// dimidiata are Cato's words (De agri cultura 29, 37, 40); crescens, plena and decrescens are in Varro
// (Res rusticae 1.37) and Columella (2.10, 11.2).
const NAMES = [
  ['silens', 'Luna silens', 'the silent moon: the dark between two moons'],
  ['crescens', 'Luna crescens', 'the waxing crescent'],
  ['dimidiata', 'Luna dimidiata', 'the half moon, waxing'],
  ['gibba', 'Luna crescens', 'the waxing moon, nearly full'],
  ['plena', 'Luna plena', 'the full moon'],
  ['senescens', 'Luna decrescens', 'the waning moon, past full'],
  ['dimidiata-senescens', 'Luna dimidiata', 'the half moon, waning'],
  ['decrescens', 'Luna decrescens', 'the waning crescent']
];
/** The name of a phase by elongation: the four turning points keep a day or so each side, as the eye sees them. */
export function moonName(elongation) {
  const e = turn(elongation), index = e < 14 || e >= 346 ? 0 : e < 76 ? 1 : e < 104 ? 2 : e < 166 ? 3 : e < 194 ? 4 : e < 256 ? 5 : e < 284 ? 6 : 7;
  const [key, latin, english] = NAMES[index];
  return { key, latin, english };
}
// Work kept for a waxing or a waning moon. Cato has timber felled and dung carried in the wane or the dark
// (De agri cultura 29, 37); Varro's Agrasius has sheep shorn and his own hair cut while the moon grows, "for
// fear of going bald" (Res rusticae 1.37); Columella plucks beans before daylight in the dark of the moon (2.10.12).
const LORE = {
  silens: 'Cato fells timber and Columella pulls beans in the dark of the moon.',
  crescens: 'Sow and graft while the moon grows; Varro’s farmers shear sheep now.',
  dimidiata: 'The half moon: Cato allows timber to be touched only now or at the dark.',
  gibba: 'A growing moon: plant, graft and shear, but leave timber standing.',
  plena: 'The night of the Ides in the old reckoning: light enough to travel by.',
  senescens: 'A waning moon: carry dung to the fields and fell timber, says Cato.',
  'dimidiata-senescens': 'The half moon: Cato allows timber to be touched only now or at the dark.',
  decrescens: 'The moon is old: cut wood for building, store what must keep.'
};

/** The moon of a campaign day, with its name, the farmer's rule for it and a sentence for a tooltip. */
export function moonOf(world) {
  const moon = moonAt(campaignJulianDay(world)), name = moonName(moon.elongation), days = Math.round(moon.age);
  const old = name.key === 'silens' ? 'no moon tonight' : `${days} ${days === 1 ? 'day' : 'days'} old, ${Math.round(moon.illumination * 100)}% lit`;
  return { ...moon, ...name, lore: LORE[name.key], note: `${name.latin}, ${name.english}: ${old}. ${LORE[name.key]}` };
}

/** The sun's ecliptic longitude on a day of the game year (radians), as roman-day.js places its equinox. */
export const sunLongitude = day => 2 * Math.PI * ((Number(day) || 0) - 20) / 360;
/** Right ascension and declination (radians) of a point of the ecliptic sky. */
export function equatorial(longitude, latitude = 0) {
  const sl = Math.sin(longitude), cl = Math.cos(longitude), sb = Math.sin(latitude), cb = Math.cos(latitude), se = Math.sin(OBLIQUITY), ce = Math.cos(OBLIQUITY);
  return { ra: Math.atan2(sl * cb * ce - sb * se, cl * cb), dec: Math.asin(clamp(sb * ce + cb * se * sl, -1, 1)) };
}
/**
 * Where the moon stands when the sun is at a given hour angle: a unit vector (north -Z, east +X, up +Y),
 * its elevation in degrees and its own hour angle. A young moon follows the sun down in the west at dusk,
 * the full moon rises as the sun sets, and an old moon rises before dawn.
 */
export function moonSky(latitude, day, moon, sunHourAngle) {
  const sun = sunLongitude(day), a = equatorial(sun), b = equatorial(sun + moon.elongation * RAD, (moon.latitude || 0) * RAD);
  const hourAngle = sunHourAngle + a.ra - b.ra, lat = latitude * RAD, meridian = Math.cos(b.dec) * Math.cos(hourAngle);
  const direction = [-Math.cos(b.dec) * Math.sin(hourAngle), Math.sin(lat) * Math.sin(b.dec) + Math.cos(lat) * meridian, Math.sin(lat) * meridian - Math.cos(lat) * Math.sin(b.dec)];
  return { direction, elevation: Math.asin(clamp(direction[1], -1, 1)) / RAD, hourAngle, ra: b.ra, dec: b.dec };
}

/**
 * The lit part of the moon's disc as an SVG path in a box of `size`, drawn as seen from the northern
 * hemisphere: a waxing moon is lit on the right. Returns '' at the dark of the moon.
 */
export function moonPath(elongation, size = 24) {
  const e = turn(elongation), r = size / 2 - 1, c = size / 2, k = Math.cos(e * RAD), waxing = e < 180;
  if (e < 4 || e > 356) return '';
  // The limb is half a circle; the terminator is half an ellipse whose width follows the cosine of the elongation.
  const rx = Math.abs(k) * r, limb = waxing ? 1 : 0, bulge = (k < 0) === waxing ? 1 : 0;
  return `M${c} ${c - r}A${r} ${r} 0 0 ${limb} ${c} ${c + r}A${rx.toFixed(2)} ${r} 0 0 ${bulge} ${c} ${c - r}Z`;
}
/** A small picture of the moon for the header and the almanac. */
export function moonIcon(elongation, size = 24) {
  const r = size / 2 - 1, c = size / 2, lit = moonPath(elongation, size);
  return `<svg class="moon-icon" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="#2a3246" stroke="#8f9bb8" stroke-width=".8"/>${lit ? `<path d="${lit}" fill="#f1ead2"/>` : ''}</svg>`;
}
