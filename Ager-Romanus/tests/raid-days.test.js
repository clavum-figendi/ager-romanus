// Between the day a band is known to be near and the day it can be seen from the wall there is nobody to draw. The top of
// the screen has something true to say on every one of those days, in every opening, and a campaign saved then opens again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { TOWNS } from '../src/towns.js';
import { advance, loadWorld, saveWorld, getBuildings } from '../src/sim.js';
import { alarmText, cityPicture } from '../src/military-picture.js';
import { cityEncounter } from '../src/encounter.js';

test('every day of every raid has something to say, in all openings and for three years', () => {
  let days = 0, between = 0;
  for (const scenario of scenarios) for (let era = 0; era <= (TOWNS[scenario]?.eras?.length ?? 0); era++) {
    const w = startCampaign(scenario, { era }), defs = getBuildings(w); let picture = null;
    for (let d = 0; d < 1080 && !w.fate?.town && !w.fate?.house; d++) {
      const threat = w.settlement?.world?.threats[0]; if (threat || picture?.aftermath) {
        picture = cityPicture(w, defs, picture); const text = alarmText(w, picture); if (threat) { days++; if (!picture.band && !picture.aftermath && cityEncounter(threat, w.day)) between++; }
        assert.ok(!threat || typeof text === 'string' && text.length > 8 && !/undefined|NaN|null/.test(text), `${scenario}/${era}, day ${w.day}: ${text}`);
      }
      advance(w, 1);
    }
  }
  assert.ok(days > 1000 && between > 50, `${days} days of raids, ${between} of them with nobody to draw`);
});

test('nothing is said when nothing threatens', () => { const w = startCampaign('cosa-218', { era: 1 }); assert.equal(alarmText(w, cityPicture(w, getBuildings(w))), null); assert.equal(alarmText({}, null), null); });

test('a campaign that 4.3.0 saved on the day of the freeze opens and goes on', () => {
  const w = loadWorld(gunzipSync(readFileSync(new URL('./fixtures/cosa-197-day-113-v4.3.0.rsave.gz', import.meta.url))).toString());
  assert.equal(w.day, 113); assert.match(alarmText(w, cityPicture(w, getBuildings(w))), /^Pirates offshore · 7 d/); advance(w, 30); assert.equal(loadWorld(saveWorld(w)).day, 143);
});
