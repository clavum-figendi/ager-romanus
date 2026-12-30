import test from 'node:test';
import assert from 'node:assert/strict';
import { openingList, startCampaign } from '../tools/start-campaign.mjs';
import { openingPicture } from '../src/openings-ui.js';
import { CITY_MEDIA } from '../src/city-media.js';
import { sceneArtURL } from '../src/city-sprites.js';
import { CLIPS } from '../src/city-sounds.js';
import { realmPanel, setRealmTab } from '../src/realm-ui.js';
import { StageSound } from '../src/stage/stage-sound.js';

test('each historical opening and charter has its own wide painting', () => {
  const scenes = new Set(Object.keys(CITY_MEDIA).filter(k => k.startsWith('scene-')).map(k => CITY_MEDIA[k]));
  const owners = new Map();
  for (const row of openingList()) {
    const picture = openingPicture(row);
    assert.ok(scenes.has(picture), row.id);
    if (owners.has(picture)) assert.equal(owners.get(picture), row.id);
    owners.set(picture, row.id);
  }
});

test('civic scenes use their own pictures and sound cues', async () => {
  for (const key of ['levy','rent-tablet','orchard','armoury','annex','lesson-6','market-day','ostia-harbor','amphitheatre','baths','forum','emporium']) {
    assert.ok(sceneArtURL(key) && sceneArtURL(key) === CITY_MEDIA['scene-' + key], key);
  }
  const urls = new Set();
  for (const key of ['assembly-recorded','vote-crier','market','courtyard','foley-spectators','foley-cheer','foley-wheels','foley-hoof','foley-wreck','foley-shield','foley-counter']) {
    const url = await CLIPS[key]();
    assert.ok(url?.startsWith('data:audio/') && !urls.has(url), key);
    urls.add(url);
  }
});

test('leaving the stage during decoding cancels playback', async () => {
  const loaded = [];
  const sound = new StageSound({ stage: () => ({}), clip: async key => loaded.push(key) });
  const pending = sound.open(['counter']);
  sound.close();
  await pending;
  assert.equal(sound.nodes, null);
  assert.deepEqual(loaded, ['foley-spectators','foley-cheer','foley-counter']);
});

test('an envoy has the face of his people, not of the town he comes to', () => {
  setRealmTab('peoples');
  for (const [town, faces] of Object.entries({
    'luna-177': ['-ligurian', '-ligurian', '-italic'], 'turris-41': ['-sardinian', '-corsican'], 'aleria-81': ['-corsican', '-corsican', '-corsican'],
    'cosa-218': ['-italic'], 'tarraco-218': ['-iberian', '-iberian', '-iberian', '-hellenic', '-punic'], 'palma-123': ['-iberian', '-punic', '-iberian'], 'puteoli-194': ['-hellenic', '-italic'], 'copia-193': ['-italic', '-italic', '-hellenic'],
    'brundisium-244': ['-italic', '', '-italic'], 'aquileia-181': ['', '-gallic', '-italic', ''], 'equestris-45': ['-gallic', '-gallic', '-gallic', '-gallic', '']
  })) {
    const shown = [...realmPanel(startCampaign(town)).matchAll(/class="person-portrait" src="([^"]+)"/g)].map(m => m[1]);
    assert.ok(shown.length === faces.length && shown.every((src, i) => src === CITY_MEDIA['portrait-envoy' + faces[i]]), town);
  }
});
