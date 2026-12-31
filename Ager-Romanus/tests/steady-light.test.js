import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Renderer } from '../src/scene-renderer.js';
import { falling } from '../src/scene-air.js';
import { hourTint } from '../src/hour-tint.js';
import { opening } from '../src/roman-day.js';
import { wearSurface } from '../src/forge.js';
import { startCampaign } from '../src/new-campaign.js';

const NOON = .4, HOURS = Array.from({ length: 40 }, (_, i) => i / 40), brightness = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
/** What a sheet of white paper on open ground shows in the finished picture: `lit` by the lights of the scene, or painted. */
function shown(world, budget, sky, phase, { span = 20, lit = true } = {}) {
  const r = Object.assign(Object.create(Renderer.prototype), { budget, world, air: { sky }, livingLight: true, hourOverride: phase, sun: new THREE.DirectionalLight(), hemi: new THREE.HemisphereLight(), materials: {}, art: { materials: {} }, touch() {} });
  r.applyLight(); const { grade, share, strength } = r.hourLight, tint = hourTint.value.toArray(), falls = falling(r.lightNow(), budget === 'economy' && !lit), open = opening(strength, span);
  return falls.map((v, i) => (lit || budget === 'economy' ? v : tint[i]) * share[i] * grade[i] * open);
}

test('the eye opens to a weak light, but never makes it the equal of a strong one', () => {
  let before = 0; for (let light = .01; light < 1.6; light *= 1.1) { const seen = light * opening(light); assert.ok(seen > before, String(light)); before = seen; }
  assert.ok(Math.abs(opening(1) - 1) < 1e-9); assert.ok(opening(.35) > 1.6 && opening(.35) < 2.2); assert.ok(opening(.08) > opening(.08, 0, true), 'less in the street, where lamps burn');
  assert.equal(opening(1, 30), 1); assert.ok(opening(1, 150) > 1.4, 'the country from high up is a map'); assert.ok(opening(0) < 8);
});

test('the town can be read at every hour, in every season and weather, and is never lighter by night than by day', () => {
  for (const id of ['cosa-218', 'equestris-45', 'carthage-122']) for (let day = 0; day < 360; day += 45) {
    const world = { ...startCampaign(id, { seed: 240 }), day };
    for (const budget of ['high', 'economy']) for (const lit of [true, false]) {
      const noon = shown(world, budget, 'fair', NOON, { lit });
      for (const sky of ['fair', 'dry', 'rain', 'storm']) for (const phase of HOURS) {
        const now = shown(world, budget, sky, phase, { lit }), told = `${id} day ${day} ${budget} ${lit ? 'lit' : 'painted'} ${sky} at ${phase}: ${now.map(v => v.toFixed(2))} beside ${noon.map(v => v.toFixed(2))} at noon`, part = brightness(now) / brightness(noon);
        assert.ok(part > (phase < .78 ? .3 : .2), told); assert.ok(part < 1.35, told);
        if (phase > .84) { assert.ok(part < .75, told); [.7, .8, 1.9].forEach((most, i) => assert.ok(now[i] < noon[i] * most, told)); }
      }
    }
  }
});

test('what is painted has the light of what is lit, so that neither shines beside the other', () => {
  const world = startCampaign('cosa-218', { seed: 240 });
  for (const budget of ['high', 'economy']) for (const phase of HOURS) { const part = lit => { const [now, noon] = [phase, .58].map(p => brightness(shown(world, budget, 'fair', p, { lit }))); return now / noon; }, apart = part(true) / part(false); assert.ok(apart > .6 && apart < 1.6, `${budget} at ${phase}: ${apart.toFixed(2)}`); }
});

test('surfaces that differ in measure only share one program', () => {
  const forge = { value: null }, worn = (name, more) => { const m = wearSurface(new THREE.MeshStandardMaterial(), name, forge, more), shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <map_fragment>\n#include <normal_fragment_maps>' }; m.onBeforeCompile(shader); return { key: `${m.customProgramCacheKey()} ${JSON.stringify(m.defines)} ${shader.vertexShader} ${shader.fragmentShader}`, ...shader.uniforms }; };
  const plaster = worn('plaster'), same = ['marble', 'karst', 'thatch', 'basalt', 'tuff'].map(name => worn(name)); for (const s of same) assert.equal(s.key, plaster.key); assert.equal(worn('plaster', { unit: 1 }).key, plaster.key);
  assert.equal(new Set([plaster, ...same].map(s => s.forgeLayer.value)).size, 6); assert.equal(worn('plaster', { unit: 1 }).forgeUnit.value, .1); assert.notEqual(worn('wood').key, plaster.key);
});
