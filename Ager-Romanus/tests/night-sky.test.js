import test from 'node:test';
import assert from 'node:assert/strict';
import {STARS,precession,starOfDate,poleDistance,campaignYear,siderealTime,skyMatrix,starField,starSigns,galacticPole} from '../src/night-sky.js';

const DEG = 180 / Math.PI;
test('the catalogue is sound', () => {
  assert.equal(new Set(STARS.map(s => s[0])).size, STARS.length);
  for (const [name, ra, dec, mag] of STARS) assert.ok(typeof name === 'string' && ra >= 0 && ra < 24 && dec >= -90 && dec <= 90 && mag > -1.5 && mag < 5.5, name);
  assert.ok(STARS.length > 150);
  assert.equal(campaignYear({ startYearBCE: 240, day: 0 }), -239);
  assert.equal(campaignYear({ startYearBCE: 240, day: 720 }), -237);
});
test('precession is a rotation, and nothing at J2000', () => {
  const now = precession(2000); for (let i = 0; i < 9; i++) assert.ok(Math.abs(now[i] - (i % 4 === 0 ? 1 : 0)) < 1e-12);
  const m = precession(-200);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { let dot = 0; for (let k = 0; k < 3; k++) dot += m[r * 3 + k] * m[c * 3 + k]; assert.ok(Math.abs(dot - (r === c ? 1 : 0)) < 1e-12); }
});
test('the pole of the Republic stood far from our Pole Star', () => {
  assert.ok(poleDistance('Polaris', 2000) < 1);
  // About twelve degrees in Hipparchus's day, with Kochab the nearest bright star to the pole.
  assert.ok(poleDistance('Polaris', -129) > 11.8 && poleDistance('Polaris', -129) < 13);
  assert.ok(poleDistance('Kochab', -200) > 6.5 && poleDistance('Kochab', -200) < 9);
  assert.ok(poleDistance('Kochab', -200) < poleDistance('Polaris', -200));
  // Thuban had been the pole star of the pyramid builders.
  assert.ok(poleDistance('Thuban', -2700) < 1);
});
test('Spica stands where Hipparchus measured it', () => {
  // Six degrees short of the autumn equinox about 129 BCE (Ptolemy, Almagest 3.1), and so just north of the equator.
  const spica = starOfDate('Spica', -128);
  assert.ok(Math.abs(spica.ra * DEG - 174) < .6, `right ascension ${spica.ra * DEG}`);
  assert.ok(spica.dec * DEG > .2 && spica.dec * DEG < .9, `declination ${spica.dec * DEG}`);
});
test('the Southern Cross cleared the horizon of Carthage', () => {
  const acrux = starOfDate('Acrux', -200).dec * DEG;
  assert.ok(acrux > -(90 - 36.85), 'Acrux rose at Carthage');
  assert.ok(acrux < -(90 - 41.9), 'but not at Rome');
  assert.ok(starOfDate('Acrux', 2000).dec * DEG < -(90 - 36.85), 'and it no longer rises there');
});
test('a star culminates on the meridian at its right ascension', () => {
  const year = -200, sirius = starOfDate('Sirius', year), fixed = starField(year).find(s => s.name === 'Sirius').direction;
  const seen = sidereal => { const m = skyMatrix(year, 41.9, sidereal), direction = [0, 3, 6].map(i => m[i] * fixed[0] + m[i + 1] * fixed[1] + m[i + 2] * fixed[2]); return { direction, elevation: Math.asin(direction[1]) * DEG }; }, high = seen(sirius.ra);
  assert.ok(Math.abs(high.direction[0]) < 1e-6 && high.direction[2] > 0, 'due south');
  assert.ok(Math.abs(high.elevation - (90 - 41.9 + sirius.dec * DEG)) < 1e-6);
  const rising = seen(sirius.ra - Math.PI / 3);
  assert.ok(rising.direction[0] > 0, 'it comes up from the east');
  // The sidereal clock: at the spring equinox the equinoctial point is on the meridian at noon.
  assert.ok(Math.abs(siderealTime(20, 0)) < 1e-9);
  const m = skyMatrix(year, 41.9, 1.2); let dot = 0; for (let k = 0; k < 3; k++) dot += m[k] * m[k]; assert.ok(Math.abs(dot - 1) < 1e-12);
});
test('the farmer’s star signs fall in their seasons', () => {
  const day = (signs, latin) => signs.find(s => s.latin === latin)?.day;
  for (const [latitude, year] of [[41.9, -200], [36.85, -45], [45.77, -168], [42.07, -302]]) {
    const signs = starSigns(year, latitude);
    assert.equal(signs.length, 4);
    assert.deepEqual(signs.map(s => s.day), signs.map(s => s.day).sort((a, b) => a - b));
    // Day 0 is 1 March; months of thirty days.
    const pleiades = day(signs, 'Vergiliae exoriuntur'), dog = day(signs, 'Canicula exoritur'), arcturus = day(signs, 'Arcturus exoritur'), setting = day(signs, 'Vergiliae occidunt');
    assert.ok(pleiades >= 66 && pleiades <= 100, `Pleiades rise in May or early June (${pleiades})`);
    assert.ok(dog >= 132 && dog <= 162, `the Dog Star rises in the second half of July or the first days of August (${dog})`);
    assert.ok(arcturus >= 186 && arcturus <= 212, `Arcturus rises in September (${arcturus})`);
    assert.ok(setting >= 236 && setting <= 258, `the Pleiades set at dawn in early November (${setting})`);
  }
  // The Dog Star rises later the farther north one stands.
  assert.ok(day(starSigns(-200, 31.2), 'Canicula exoritur') < day(starSigns(-200, 41.9), 'Canicula exoritur'));
});
test('the field of stars is deterministic and thickest along the Milky Way', () => {
  const a = starField(-200, 600), b = starField(-200, 600);
  assert.deepEqual(a, b);
  assert.equal(a.length, STARS.length + 600);
  const pole = galacticPole(), faint = a.filter(s => !s.name);
  for (const s of a) assert.ok(Math.abs(Math.hypot(...s.direction) - 1) < 1e-9 && s.brightness > 0 && s.brightness <= 1);
  const near = faint.filter(s => Math.abs(s.direction[0] * pole[0] + s.direction[1] * pole[1] + s.direction[2] * pole[2]) < Math.sin(15 * Math.PI / 180)).length;
  assert.ok(near / faint.length > .4, 'more than the quarter an even scatter would put within 15 degrees of the galactic equator');
  assert.equal(a[0].name, 'Sirius'); assert.equal(a[0].brightness, 1);
});

// A pass against a published catalogue (1.66): every star of STARS was compared with the Hipparcos positions
// carried by d3-celestial 0.7.35 (stars.6.json, equinox J2000). All 178 lie within four thousandths of a degree of a
// catalogue star of their brightness. These twelve, read from that file, keep the agreement pinned.
test('the catalogue agrees with Hipparcos at J2000', () => {
  const hipparcos = { Sirius: [6.7525, -16.716], Canopus: [6.3992, -52.696], Arcturus: [14.261, 19.182], Vega: [18.6156, 38.784], Capella: [5.2782, 45.998], Rigel: [5.2423, -8.202], Spica: [13.4199, -11.161], Antares: [16.4901, -26.432], Regulus: [10.1395, 11.967], Polaris: [2.5303, 89.264], Kochab: [14.8451, 74.156], Acrux: [12.4433, -63.099] };
  for (const [name, [ra, dec]] of Object.entries(hipparcos)) {
    const star = STARS.find(s => s[0] === name); assert.ok(star, name);
    const sep = Math.hypot((star[1] - ra) * 15 * Math.cos(dec * Math.PI / 180), star[2] - dec);
    assert.ok(sep < .02, `${name} lies ${sep.toFixed(3)} degrees from its catalogue place`);
  }
});
