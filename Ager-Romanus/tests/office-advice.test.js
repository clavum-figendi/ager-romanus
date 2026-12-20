import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,saveWorld} from '../src/sim.js';
import {expandedContent} from '../src/expansion.js';
import {frontierContent} from '../src/frontier-cities.js';
import {bundledContent} from '../src/bundled-content.js';
import {officeAdvice} from '../src/office-advice.js';
import {flowReport,flowSnapshot} from '../src/flows.js';

const town = () => createWorld(240, {
  scenario:'colony', rules:'living', contractRevision:'contracts-v1',
  evidenceProfile:'mediterranean-v1', populationRevision:'legal-populations-v1',
  governanceRevision:'republican-governance-v1', settlementRevision:'settlement-v6',
  content:expandedContent(frontierContent(bundledContent()))
});

test('advice links to available responses without changing a save', () => {
  const w = town();
  const before = saveWorld(w);
  officeAdvice(w);
  assert.equal(saveWorld(w),before);
  w.weather = 'dry';
  w.fires = [{tile:1}];
  w.settlement.world.threats = [{id:1}];
  const panels = officeAdvice(w).map(t => t.action.panel);
  for (const panel of ['quarter','signals','water']) assert.ok(panels.includes(panel),panel);
  w.options.information = 'strict';
  assert.deepEqual(officeAdvice(w),[]);
  assert.deepEqual(officeAdvice(createWorld(240)),[]);
});

test('timber reports count only hunts since the start of the period', () => {
  const w = town(), base = flowSnapshot(w);
  advance(w,90);
  const report = flowReport(w,base,'timber');
  assert.equal(report.rows.find(([name]) => name === 'Public hunting')?.[1],-20);
  assert.equal(report.rows.reduce((total,[,n]) => total+n,0),report.net);
  assert.deepEqual(flowReport(w,flowSnapshot(w),'timber').rows,[]);
});
