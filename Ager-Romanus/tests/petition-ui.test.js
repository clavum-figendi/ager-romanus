import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,stateHash,command} from '../src/sim.js';
import {petitionChoices,answerEffects} from '../src/petition-ui.js';
import { startCampaign as freeTown } from './helpers/free-town.mjs';

test('the levy preview shows the local cost, support, trust and road closure without spending', () => {
  const town = createWorld(73,{contractRevision:'contracts-v1'});
  advance(town,540);
  const levy = town.decisions.find(d => d.kind === 'levy');
  const hash = stateHash(town);
  const html = petitionChoices(town,levy);
  assert.match(html,/Town store −200/);
  assert.match(html,/Landed council −12/);
  assert.match(html,/Trust per neighbour −5/);
  assert.match(html,/closed for 120 days/);
  assert.equal(stateHash(town),hash);
  const cmd = {type:'decide',id:levy.id,choice:'refuse'};
  const changes = answerEffects(town,cmd), before = town.treasury;
  assert.ok(command(town,cmd).ok);
  assert.ok(changes.includes('Town chest −'+(before-town.treasury)));
});

test('strict information keeps regional trust out of the preview', () => {
  const town = createWorld(73,{contractRevision:'contracts-v1'});
  advance(town,540);
  town.options.information = 'strict';
  const levy = town.decisions.find(d => d.kind === 'levy');
  assert.doesNotMatch(petitionChoices(town,levy),/Trust per neighbour/);
});

test('whoever thinks better or worse of you for an answer is named', () => {
  const town = freeTown('fregellae-209', { seed: 240 });
  while (!town.decisions.some(d => d.kind === 'liris-bridge')) advance(town, 1);
  const { id } = town.decisions.find(d => d.kind === 'liris-bridge'), favours = ['stone', 'timber', 'ferry'].flatMap(choice => answerEffects(town, { type: 'decide', id, choice })).filter(c => / favour /.test(c));
  assert.ok(favours.length); for (const c of favours) assert.match(c, /^\p{Lu}\p{Ll}+ .* favour [+−]\d+$/u);
});
