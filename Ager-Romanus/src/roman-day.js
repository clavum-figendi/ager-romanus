// The Roman day. The sun's path follows the town's latitude and the date; the hours are the Roman
// horae temporales: daylight divided into twelve equal hours from sunrise to sunset, so that a summer
// hour at Rome lasted about 75 of our minutes and a winter hour about 45 (the lengths follow from the
// latitude; the system is described by Censorinus, De die natali 23, and Vitruvius 9.7 on sundials).
// The night was kept in four watches, vigiliae (Vegetius 3.8; Caesar, Gallic War 1.12, de tertia vigilia).
// Noon closed the sixth hour: meridies. Presentation only: nothing here touches the simulation.
import { upper } from './kernel.js';
import { moonSky } from './moon.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** The share of one turn of the light that is day; the night is shortened so the town is never long in the dark. */
export const DAY_SHARE = .8;
/** Seconds of animation for one turn of the light: a little over five minutes at the first speed. */
export const DAY_SECONDS = 320;
/** The classic fixed light of earlier releases: mid-afternoon, 35 degrees past the meridian. */
export const AFTERNOON = 35 * RAD;

const ORDINALS = ['prima', 'secunda', 'tertia', 'quarta', 'quinta', 'sexta', 'septima', 'octava', 'nona', 'decima', 'undecima', 'duodecima'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const ENGLISH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

/** Solar declination through the game's 360-day farming year, which begins in March (as scene-scale.js). */
export const declination = day => 23.44 * RAD * Math.sin(2 * Math.PI * ((Number(day) || 0) - 20) / 360);

/** The half-arc of the day in radians of hour angle: sunrise and sunset stand this far from the meridian. */
export function halfDay(latitude, day) {
  return Math.acos(clamp(-Math.tan(latitude * RAD) * Math.tan(declination(day)), -1, 1));
}
/** Hours of daylight, and the length of one Roman hour of the day and of the night in modern minutes. */
export function dayLength(latitude, day) {
  const hours = 2 * halfDay(latitude, day) / RAD / 15;
  return { hours, hourMinutes: hours * 5, nightHourMinutes: (24 - hours) * 5 };
}
/** A unit vector towards a body at the given declination and hour angle. North is -Z, east is +X, up is +Y. */
function skyDirection(latitude, dec, hourAngle) {
  const lat = latitude * RAD, meridian = Math.cos(dec) * Math.cos(hourAngle);
  return [-Math.cos(dec) * Math.sin(hourAngle), Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * meridian, Math.sin(lat) * meridian - Math.cos(lat) * Math.sin(dec)];
}
/** The phase of the turning light (0–1) at which the sun stands at a given hour angle of the day. */
export function phaseOfHourAngle(latitude, day, hourAngle) {
  const h0 = halfDay(latitude, day);
  return clamp((hourAngle + h0) / (2 * h0), 0, 1) * DAY_SHARE;
}

/**
 * The sky at a phase of the turning light. Phase 0 is sunrise, DAY_SHARE is sunset, and the rest is night.
 * By day the light is the sun. By night it is the moon: given the moon of the date (moon.js) it stands where
 * that moon stands and is as strong as its lit share, so a night at the dark of the moon is lit by the stars
 * alone; without one it is a moon set opposite the sun, as at the full, which is the night of earlier releases.
 */
export function skyAt(latitude, day, phase, moon = null) {
  const p = ((phase % 1) + 1) % 1, h0 = halfDay(latitude, day), dec = declination(day);
  const isDay = p < DAY_SHARE, t = isDay ? p / DAY_SHARE : (p - DAY_SHARE) / (1 - DAY_SHARE);
  // The sun's own hour angle: through the day's arc, then on below the horizon through the night.
  const hourAngle = isDay ? -h0 + 2 * h0 * t : h0 + (2 * Math.PI - 2 * h0) * t;
  const sun = skyDirection(latitude, dec, hourAngle), elevation = Math.asin(clamp(sun[1], -1, 1)) / RAD;
  const luna = moon ? moonSky(latitude, day, moon, hourAngle) : null, moonDirection = luna ? luna.direction : skyDirection(latitude, -dec, hourAngle + Math.PI);
  // Moonlight: the lit share of the disc, less as the moon nears the horizon, none once it has set.
  const moonlight = luna ? Math.pow(moon.illumination, 1.4) * smooth(-1, 14, luna.elevation) : 1;
  // Twilight: the sun still lights the sky from a little below the horizon.
  const night = 1 - smooth(-7, 1.5, elevation);
  // Keep the lamp of the scene a little above the horizon so shadows never run to infinity.
  const lift = v => { const y = Math.max(v[1], .1), k = Math.hypot(v[0], v[2]) || 1, s = Math.sqrt(1 - y * y) / k; return [v[0] * s, y, v[2] * s]; };
  // With no moon in the sky the faint light of the stars comes from overhead, a little to the south.
  const direction = lift(night > .5 ? (moonlight > .02 ? moonDirection : [0, .94, .34]) : sun);
  const low = 1 - smooth(3, 30, elevation), dawn = hourAngle < 0 || hourAngle > Math.PI;
  // Sunlight reddens and weakens towards the horizon; moonlight is weak and blue.
  const warm = dawn ? [1, .74, .58] : [1, .62, .36];
  const sunColor = night > .5 ? [.62, .74, 1] : mix3([1, 1, 1], warm, low * (1 - night));
  const sunPower = night > .5 ? mix(.3, .2, smooth(.5, 1, night)) * mix(.12, 1, moonlight) : mix(1, .5, low) * mix(1, .45, smooth(0, .5, night));
  const fill = mix(1, mix(.62, .8, moonlight), night) * mix(1, .86, low);
  const fillColor = mix3([1, 1, 1], [.5, .62, .95], night);
  // The grade applied to the finished picture: rose at dawn, gold at evening, blue at night.
  const tone = dawn ? [1.04, .97, .98] : [1.07, .98, .87];
  // A moonless night is deeper and bluer than a moonlit one, though never so dark that the town cannot be read.
  const grade = mix3(mix3([1, 1, 1], tone, low * (1 - night)), mix3([.62, .7, .92], [.7, .79, 1], moonlight), night);
  return { phase: p, isDay, hourAngle, elevation, direction, night, low: low * (1 - night), dawn, sunColor, sunPower, fill, fillColor, grade, lamps: smooth(.25, .85, night), clouds: 1 - night * .7, sun, moonlight, moon: luna ? { direction: luna.direction, elevation: luna.elevation, elongation: moon.elongation, illumination: moon.illumination } : null };
}

/**
 * How far the eye opens to a light, as a factor on the finished picture. `light` is what falls on open ground beside a fine
 * spring afternoon (1): an eye grows used to dawn, to rain and to night, though never wholly, so that a town can be read at
 * every hour and a night is still a night: less so in the street, where lamps burn. From `span` parcels up the country is a
 * map, and is shown lighter than it lies there.
 */
export const opening = (light, span = 0, street = false) => clamp(Math.max(light, 1e-3) ** (street ? -.45 : -.62), .9, 7) * mix(1, 1.5, smooth(40, 150, span));

/** The Roman reckoning of a phase of the light: an hour of the day or a watch of the night. */
export function romanHour(latitude, day, phase) {
  const p = ((phase % 1) + 1) % 1, { hours, hourMinutes, nightHourMinutes } = dayLength(latitude, day);
  if (p < DAY_SHARE) {
    const index = Math.min(11, Math.floor(p / DAY_SHARE * 12));
    return { night: false, index: index + 1, numeral: NUMERALS[index], latin: `hora ${ORDINALS[index]}`, english: `the ${ENGLISH[index]} hour`, minutes: Math.round(hourMinutes), daylightHours: hours, label: `Hora ${NUMERALS[index]}` };
  }
  const index = Math.min(3, Math.floor((p - DAY_SHARE) / (1 - DAY_SHARE) * 4));
  return { night: true, index: index + 1, numeral: NUMERALS[index], latin: `vigilia ${ORDINALS[index]}`, english: `the ${ENGLISH[index]} watch of the night`, minutes: Math.round(nightHourMinutes * 3), daylightHours: hours, label: `Vigilia ${NUMERALS[index]}` };
}
/** A sentence for the tooltip: the hour, what it meant, and how long it lasted at this place and season. */
export function hourNote(latitude, day, phase) {
  const h = romanHour(latitude, day, phase);
  if (h.night) return `${upper(h.latin)}, ${h.english}: the night is kept in four watches of about ${h.minutes} minutes each`;
  const part = h.index <= 6 ? (h.index === 6 ? 'towards midday (meridies)' : 'before midday') : h.index >= 11 ? 'towards sunset' : 'after midday';
  return `${upper(h.latin)}, ${h.english} ${part}: at this season an hour of daylight lasts about ${h.minutes} minutes`;
}
