// The stars over the town, as they stood in the years of the campaigns. Presentation only.
//
// The catalogue holds the bright stars a countryman knew by name or by figure, at their places for the
// epoch J2000 (right ascension in hours, declination in degrees, visual magnitude), to about a tenth of a
// degree. They are carried back to the campaign's year by the precession of the equinoxes (the rotation of
// the IAU 1976 theory: Lieske and others 1977; J. Meeus, Astronomical Algorithms, chapter 21), and the few
// with large proper motions are moved along them first. Twenty-two centuries make a different sky: the pole
// stood in an empty field some twelve degrees from our Pole Star, with Kochab the nearest bright star to it;
// Spica lay just north of the equator, six degrees short of the autumn equinox, which is how Hipparchus found
// the precession about 129 BCE (Ptolemy, Almagest 3.1, 7.2); and the Southern Cross, now lost below the
// horizon, cleared it from Carthage and Sicily.
//
// North is -Z, east is +X, up is +Y, as in roman-day.js. Nothing here touches the simulation.
import { sunLongitude, equatorial } from './moon.js';

const RAD = Math.PI / 180, HOUR = 15 * RAD, ARCSEC = RAD / 3600;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// name, right ascension (h), declination (deg), magnitude[, proper motion in RA·cos(dec) and in dec, mas a year]
export const STARS = Object.freeze([
  ['Sirius', 6.7525, -16.716, -1.46, -546, -1223], ['Canopus', 6.3992, -52.696, -.74], ['Rigil Kentaurus', 14.66, -60.834, -.27, -3679, 474],
  ['Arcturus', 14.261, 19.182, -.05, -1093, -2000], ['Vega', 18.6156, 38.784, .03, 201, 286], ['Capella', 5.2782, 45.998, .08, 75, -427],
  ['Rigel', 5.2423, -8.202, .13], ['Procyon', 7.655, 5.225, .34, -715, -1037], ['Achernar', 1.6286, -57.237, .46], ['Betelgeuse', 5.9195, 7.407, .5],
  ['Hadar', 14.0637, -60.373, .61], ['Altair', 19.8464, 8.868, .77, 537, 386], ['Acrux', 12.4433, -63.099, .76], ['Aldebaran', 4.5987, 16.509, .85, 63, -189],
  ['Antares', 16.4901, -26.432, .96], ['Spica', 13.4199, -11.161, .97], ['Pollux', 7.7553, 28.026, 1.14, -627, -46], ['Fomalhaut', 22.9608, -29.622, 1.16, 329, -164],
  ['Deneb', 20.6905, 45.28, 1.25], ['Mimosa', 12.7953, -59.689, 1.25], ['Regulus', 10.1395, 11.967, 1.35, -249, 6], ['Adhara', 6.9771, -28.972, 1.5],
  ['Castor', 7.5767, 31.888, 1.58], ['Gacrux', 12.5194, -57.113, 1.63], ['Shaula', 17.5601, -37.104, 1.63], ['Bellatrix', 5.4189, 6.35, 1.64],
  ['Elnath', 5.4382, 28.608, 1.65], ['Alnilam', 5.6036, -1.202, 1.69], ['Alnair', 22.1372, -46.961, 1.74], ['Alnitak', 5.6793, -1.943, 1.77],
  ['Alioth', 12.9005, 55.96, 1.77], ['Dubhe', 11.0621, 61.751, 1.79], ['Mirfak', 3.4054, 49.861, 1.8], ['Wezen', 7.1399, -26.393, 1.84],
  ['Kaus Australis', 18.4029, -34.385, 1.85], ['Alkaid', 13.7923, 49.313, 1.86], ['Sargas', 17.622, -42.998, 1.87], ['Menkalinan', 5.9921, 44.947, 1.9],
  ['Alhena', 6.6285, 16.399, 1.93], ['Mirzam', 6.3783, -17.956, 1.98], ['Alphard', 9.4598, -8.659, 1.98], ['Polaris', 2.5303, 89.264, 1.98],
  ['Hamal', 2.1196, 23.462, 2], ['Algieba', 10.3329, 19.842, 2.08], ['Diphda', .7265, -17.987, 2.02], ['Nunki', 18.9211, -26.297, 2.05],
  ['Mizar', 13.3988, 54.925, 2.04], ['Menkent', 14.1114, -36.37, 2.06, -520, -518], ['Alpheratz', .1398, 29.09, 2.06], ['Mirach', 1.1622, 35.621, 2.05],
  ['Saiph', 5.7959, -9.67, 2.06], ['Kochab', 14.8451, 74.155, 2.08], ['Rasalhague', 17.5822, 12.56, 2.07], ['Algol', 3.1361, 40.956, 2.12],
  ['Almach', 2.065, 42.33, 2.17], ['Denebola', 11.8177, 14.572, 2.13, -499, -114], ['Sadr', 20.3705, 40.257, 2.2], ['Schedar', .6751, 56.537, 2.23],
  ['Caph', .153, 59.15, 2.27, 523, -180], ['Navi', .9451, 60.717, 2.47], ['Ruchbah', 1.4303, 60.235, 2.68], ['Segin', 1.9066, 63.67, 3.37],
  ['Mintaka', 5.5334, -.299, 2.23], ['Eltanin', 17.9434, 51.489, 2.23], ['Alphecca', 15.5781, 26.715, 2.23], ['Merak', 11.0307, 56.382, 2.37],
  ['Phecda', 11.8972, 53.695, 2.44], ['Megrez', 12.2571, 57.033, 3.31], ['Izar', 14.7498, 27.074, 2.37], ['Enif', 21.7364, 9.875, 2.39],
  ['Scheat', 23.0629, 28.083, 2.42], ['Markab', 23.0793, 15.205, 2.49], ['Algenib', .2206, 15.184, 2.83], ['Dschubba', 16.0056, -22.622, 2.32],
  ['Acrab', 16.0906, -19.805, 2.62], ['Sabik', 17.173, -15.725, 2.43], ['Zosma', 11.2351, 20.524, 2.56], ['Arneb', 5.5455, -17.822, 2.58],
  ['Albireo', 19.512, 27.96, 3.08], ['Aljanah', 20.7702, 33.97, 2.46], ['Fawaris', 19.7496, 45.131, 2.87], ['Tarazed', 19.771, 10.613, 2.72],
  ['Sheliak', 18.8347, 33.363, 3.5], ['Sulafat', 18.9824, 32.69, 3.24],
  // The Pleiades (Vergiliae) and the Hyades (Suculae), whose risings and settings ordered the farmer's year.
  ['Alcyone', 3.7914, 24.105, 2.87], ['Atlas', 3.8194, 24.053, 3.63], ['Electra', 3.7479, 24.113, 3.7], ['Maia', 3.7635, 24.368, 3.87],
  ['Merope', 3.7721, 23.948, 4.18], ['Taygeta', 3.7534, 24.467, 4.3], ['Pleione', 3.8198, 24.137, 5.09],
  ['Chamukuy', 4.4777, 15.871, 3.4], ['Prima Hyadum', 4.3299, 15.628, 3.65], ['Ain', 4.4769, 19.18, 3.53], ['Secunda Hyadum', 4.3824, 17.543, 3.76],
  ['Tianguan', 5.6274, 21.143, 3], ['Vindemiatrix', 13.0363, 10.959, 2.83, -274, 20], ['Porrima', 12.6943, -1.449, 2.74, -615, 61],
  ['Zubenelgenubi', 14.848, -16.042, 2.75], ['Zubeneschamali', 15.2835, -9.383, 2.61], ['Unukalhai', 15.7378, 6.426, 2.65],
  ['Kornephoros', 16.5037, 21.49, 2.77], ['Rasalgethi', 17.2441, 14.39, 3.1], ['Zeta Herculis', 16.6881, 31.603, 2.81, -462, 345],
  ['Thuban', 14.0732, 64.376, 3.65], ['Pherkad', 15.3455, 71.834, 3.05], ['Tejat', 6.3827, 22.514, 2.88], ['Mebsuta', 6.7322, 25.131, 2.98],
  ['Mahasim', 5.9954, 37.213, 2.62], ['Hassaleh', 4.9499, 33.166, 2.69], ['Meissa', 5.5856, 9.934, 3.4], ['Hatysa', 5.5905, -5.91, 2.77],
  ['Aludra', 7.4016, -29.303, 2.45], ['Naos', 8.0597, -40.003, 2.25], ['Regor', 8.1589, -47.337, 1.78], ['Alsephina', 8.7451, -54.709, 1.96],
  ['Avior', 8.3752, -59.51, 1.86], ['Suhail', 9.1333, -43.433, 2.21], ['Epsilon Centauri', 13.6648, -53.466, 2.3], ['Eta Centauri', 14.5918, -42.158, 2.31],
  ['Zeta Centauri', 13.9257, -47.288, 2.55], ['Muhlifain', 12.692, -48.96, 2.17], ['Delta Centauri', 12.1393, -50.722, 2.6], ['Iota Centauri', 13.3433, -36.712, 2.75, -341, -88],
  ['Alpha Lupi', 14.6988, -47.388, 2.3], ['Imai', 12.2524, -58.749, 2.8], ['Larawag', 16.8361, -34.293, 2.29, -615, -256], ['Girtab', 17.7081, -39.03, 2.41],
  ['Lesath', 17.5127, -37.296, 2.69], ['Fang', 15.9809, -26.114, 2.89], ['Paikauhale', 16.598, -28.216, 2.82], ['Alniyat', 16.3531, -25.593, 2.89],
  ['Xamidimura', 16.8645, -38.047, 3], ['Zeta Scorpii', 16.9097, -42.362, 3.6], ['Eta Scorpii', 17.2026, -43.239, 3.33], ['Iota Scorpii', 17.7931, -40.127, 3],
  ['Kaus Media', 18.3499, -29.828, 2.7], ['Kaus Borealis', 18.4662, -25.422, 2.81], ['Ascella', 19.0435, -29.88, 2.6], ['Phi Sagittarii', 18.7609, -26.991, 3.17],
  ['Tau Sagittarii', 19.1157, -27.67, 3.32], ['Alnasl', 18.0968, -30.424, 2.99], ['Sheratan', 1.9107, 20.808, 2.64], ['Atik', 3.9022, 31.884, 2.85],
  ['Epsilon Persei', 3.9642, 40.01, 2.89], ['Delta Persei', 3.7154, 47.788, 3.01], ['Gamma Persei', 3.0799, 53.506, 2.93], ['Menkar', 3.038, 4.09, 2.53],
  ['Cursa', 5.1308, -5.086, 2.79], ['Acamar', 2.971, -40.305, 2.9], ['Deneb Algedi', 21.784, -16.127, 2.87], ['Dabih', 20.3502, -14.781, 3.08],
  ['Sadalsuud', 21.526, -5.571, 2.91], ['Sadalmelik', 22.0964, -.32, 2.96], ['Gienah', 12.2634, -17.542, 2.59], ['Kraz', 12.5731, -23.397, 2.65],
  ['Algorab', 12.4977, -16.515, 2.95], ['Minkar', 12.1687, -22.62, 3], ['Epsilon Leonis', 9.7642, 23.774, 2.98], ['Eta Leonis', 10.1222, 16.763, 3.5],
  ['Chertan', 11.2373, 15.43, 3.34], ['Seginus', 14.5346, 38.308, 3.03], ['Nekkar', 15.0324, 40.391, 3.5], ['Muphrid', 13.9114, 18.398, 2.68, -61, -356],
  ['Talitha', 8.9868, 48.042, 3.14, -441, -215], ['Tania Australis', 10.3722, 41.5, 3.05], ['Psi Ursae Majoris', 11.1611, 44.499, 3.01], ['Muscida', 8.5044, 60.718, 3.36],
  ['Alderamin', 21.3097, 62.586, 2.45], ['Alfirk', 21.4777, 70.561, 3.23], ['Errai', 23.6558, 77.633, 3.21], ['Rastaban', 17.5072, 52.301, 2.79],
  ['Athebyne', 16.3999, 61.514, 2.74], ['Zeta Ophiuchi', 16.6193, -10.567, 2.56], ['Yed Prior', 16.2391, -3.694, 2.74], ['Cebalrai', 17.7246, 4.567, 2.77],
  ['Phact', 5.6608, -34.074, 2.64], ['Gomeisa', 7.4525, 8.289, 2.9]
]);

/** The astronomical year of a campaign day: 240 BCE is -239. */
export const campaignYear = world => 1 - ((Number(world?.startYearBCE) || 240) - Math.floor((Number(world?.day) || 0) / 360));

/** The rotation that carries a direction of the J2000 equator and equinox to those of a year, row by row. */
export function precession(year) {
  const T = (year - 2000) / 100;
  const zeta = (2306.2181 * T + .30188 * T * T + .017998 * T * T * T) * ARCSEC, z = (2306.2181 * T + 1.09468 * T * T + .018203 * T * T * T) * ARCSEC, theta = (2004.3109 * T - .42665 * T * T - .041833 * T * T * T) * ARCSEC;
  const cz = Math.cos(zeta), sz = Math.sin(zeta), cZ = Math.cos(z), sZ = Math.sin(z), ct = Math.cos(theta), st = Math.sin(theta);
  return [
    cz * ct * cZ - sz * sZ, -sz * ct * cZ - cz * sZ, -st * cZ,
    cz * ct * sZ + sz * cZ, -sz * ct * sZ + cz * cZ, -st * sZ,
    cz * st, -sz * st, ct
  ];
}
const rotate = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const unit = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];

/** A star's unit vector on the J2000 equator, moved along its proper motion to a year. */
function j2000(star, year) {
  const [, ra, dec, , pmRa = 0, pmDec = 0] = star, years = year - 2000, d = dec * RAD + pmDec / 1000 * ARCSEC * years;
  return unit(ra * HOUR + pmRa / 1000 * ARCSEC * years / Math.cos(dec * RAD), d);
}
/** Right ascension and declination (radians) of a catalogue star for the equator and equinox of a year. */
export function starOfDate(name, year) {
  const star = STARS.find(s => s[0] === name); if (!star) return null;
  const v = rotate(precession(year), j2000(star, year));
  return { ra: (Math.atan2(v[1], v[0]) + 2 * Math.PI) % (2 * Math.PI), dec: Math.asin(clamp(v[2], -1, 1)), magnitude: star[3] };
}
/** How far a star stood from the celestial pole in a year, in degrees. */
export const poleDistance = (name, year) => 90 - starOfDate(name, year).dec / RAD;

/** Local sidereal time (radians) when the sun of a game day stands at an hour angle. */
export const siderealTime = (day, sunHourAngle) => equatorial(sunLongitude(day)).ra + sunHourAngle;

/** The rotation from the equator of date to the local horizon (north -Z, east +X, up +Y), row by row. */
export function horizonMatrix(latitude, sidereal) {
  const sp = Math.sin(latitude * RAD), cp = Math.cos(latitude * RAD), sl = Math.sin(sidereal), cl = Math.cos(sidereal);
  return [-sl, cl, 0, cp * cl, cp * sl, sp, sp * cl, sp * sl, -cp];
}
const multiply = (a, b) => { const out = new Array(9); for (let r = 0; r < 3; r++)for (let c = 0; c < 3; c++)out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return out; };
/** One rotation from the J2000 catalogue straight to the local sky of a year, latitude and sidereal time. */
export const skyMatrix = (year, latitude, sidereal) => multiply(horizonMatrix(latitude, sidereal), precession(year));

// The Milky Way lies along the galactic equator; its pole is at 12h 51.4m, +27.13 degrees (J2000).
const GALACTIC_POLE = unit(12.857 * HOUR, 27.13 * RAD);
export const galacticPole = () => [...GALACTIC_POLE];

/**
 * The stars to draw: unit vectors on the J2000 equator with a brightness (1 for Sirius, falling by the
 * magnitude scale) and a tint. The named stars stand where they stood. `faint` more are scattered between
 * them, thicker along the Milky Way, to give the depth of a sky with no lamp under it: those are invented.
 */
export function starField(year, faint = 900, seed = 7) {
  const out = [];
  const warm = new Set(['Arcturus', 'Aldebaran', 'Antares', 'Betelgeuse', 'Pollux', 'Gacrux', 'Kochab', 'Hamal', 'Mirach', 'Almach', 'Alphard', 'Enif', 'Scheat', 'Dubhe', 'Eltanin', 'Menkar', 'Rasalgethi', 'Izar', 'Tejat', 'Suhail', 'Schedar', 'Unukalhai']);
  for (const star of STARS) out.push({ name: star[0], direction: j2000(star, year), brightness: Math.pow(10, -.4 * (star[3] + 1.46) * .62), tint: warm.has(star[0]) ? [1, .8, .62] : star[3] < 1.7 ? [.86, .92, 1] : [1, .98, .94] });
  let state = (seed >>> 0) || 1;
  const random = () => { state = Math.imul(state ^ (state >>> 15), 2246822507) + 0x9e3779b9 | 0; state ^= state >>> 13; return (state >>> 0) / 4294967296; };
  for (let made = 0, tries = 0; made < faint && tries < faint * 40; tries++) {
    const z = random() * 2 - 1, a = random() * 2 * Math.PI, r = Math.sqrt(1 - z * z), v = [r * Math.cos(a), r * Math.sin(a), z];
    const b = Math.asin(clamp(v[0] * GALACTIC_POLE[0] + v[1] * GALACTIC_POLE[1] + v[2] * GALACTIC_POLE[2], -1, 1)) / RAD;
    if (random() > .18 + .82 * Math.exp(-Math.abs(b) / 12)) continue;
    const magnitude = 3.7 + 2 * Math.sqrt(random());
    out.push({ name: null, direction: v, brightness: Math.pow(10, -.4 * (magnitude + 1.46) * .62), tint: [.95, .96, 1] }); made++;
  }
  return out;
}

/** Where a named star stands in the local sky: unit vector and elevation in degrees. */
export function starSky(name, year, latitude, sidereal) {
  const star = STARS.find(s => s[0] === name); if (!star) return null;
  const direction = rotate(skyMatrix(year, latitude, sidereal), j2000(star, year));
  return { direction, elevation: Math.asin(clamp(direction[1], -1, 1)) / RAD };
}

// The risings that ordered the farmer's year. A star's first morning rising is the first dawn on which it
// clears the horizon before the sun drowns it: the sun must still be some way below the horizon, the fainter
// the star the deeper (the arcus visionis; about 11 degrees for Sirius, 16 for the Pleiades). Dates are
// computed for the town's latitude and year, on the game's solar calendar, and so differ by some days from
// the round dates of the Roman farm calendars, which were taken from Greek and Egyptian observers.
const SIGNS = [
  ['Alcyone', 'morning-rising', 16, 'Vergiliae exoriuntur', 'The Pleiades rise before dawn: summer begins, and the harvest is near (Varro, Res rusticae 1.28; Hesiod, Works and Days 383).'],
  ['Sirius', 'morning-rising', 11, 'Canicula exoritur', 'The Dog Star rises before the sun: the dog days, when fevers come and the vines are left alone (Pliny, Natural History 2.123).'],
  ['Arcturus', 'morning-rising', 12, 'Arcturus exoritur', 'Arcturus rises at dawn: the vintage is at hand (Hesiod, Works and Days 609-611; Columella 11.2, under September).'],
  ['Alcyone', 'morning-setting', 16, 'Vergiliae occidunt', 'The Pleiades set at dawn: winter begins; sow the wheat and haul the ships ashore (Varro, Res rusticae 1.28; Hesiod, Works and Days 615-622).']
];
/** The elevation in degrees of a body of given declination at an hour angle. */
const altitude = (latitude, dec, hourAngle) => Math.asin(clamp(Math.sin(latitude * RAD) * Math.sin(dec) + Math.cos(latitude * RAD) * Math.cos(dec) * Math.cos(hourAngle), -1, 1)) / RAD;
/** The hour angle at which a body of given declination stands at an elevation (radians, positive), or null if it never does. */
function hourAngleAt(latitude, dec, elevation) {
  const c = (Math.sin(elevation * RAD) - Math.sin(latitude * RAD) * Math.sin(dec)) / (Math.cos(latitude * RAD) * Math.cos(dec));
  return Math.abs(c) > 1 ? null : Math.acos(c);
}
/**
 * The farmer's star signs of a year at a latitude: for each, the day of the game year (0 is 1 March) on which
 * it first happens, its Latin name and what it meant. Sorted by day.
 */
export function starSigns(year, latitude) {
  const out = [];
  for (const [name, kind, depth, latin, meaning] of SIGNS) {
    const star = starOfDate(name, year), h = hourAngleAt(latitude, star.dec, kind === 'morning-rising' ? 1.5 : 3);
    if (h === null) continue;
    // The sun at the moment the star rises (or sets): its hour angle, which must be a morning one, and its elevation.
    // Day by day the star rises and sets some four minutes earlier, so the sun at that moment sinks; the sign falls
    // on the first day it is deep enough below the horizon for the star to be seen.
    const sunAt = day => {
      const sun = equatorial(sunLongitude(day)), angle = (kind === 'morning-rising' ? -h : h) + star.ra - sun.ra, hourAngle = Math.atan2(Math.sin(angle), Math.cos(angle));
      return { morning: hourAngle < 0, elevation: altitude(latitude, sun.dec, hourAngle) };
    };
    let found = null;
    for (let day = 0; day < 360 && found === null; day++) {
      const before = sunAt(day - 1), now = sunAt(day);
      if (now.morning && before.morning && before.elevation > -depth && now.elevation <= -depth) found = day;
    }
    if (found !== null) out.push({ star: name, kind, day: found, latin, meaning });
  }
  return out.sort((a, b) => a.day - b.day);
}
