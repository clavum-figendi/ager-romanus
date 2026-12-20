import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduleChecks} from '../tools/browser-schedule.mjs';

const list = ['content.browser.mjs','scene-performance.browser.mjs','lessons.browser.mjs','markets.browser.mjs'];
test('serial order by default, bounded workers with an exclusive performance check', async () => {
  const order = [];
  await scheduleChecks(list, async f => order.push(f));
  assert.deepEqual(order,list);
  let live = 0, peak = 0;
  const seen = [];
  await scheduleChecks(list, async f => {
    if (f === list[1]) assert.equal(live,0);
    peak = Math.max(peak,++live);
    await new Promise(resolve => setImmediate(resolve));
    seen.push(f);
    live--;
  },2);
  assert.equal(peak,2);
  assert.deepEqual(seen.sort(),[...list].sort());
  await assert.rejects(scheduleChecks(list,()=>{},0),/AGER_BROWSER_JOBS/);
});
test('failure stops dispatch and waits for active children', async () => {
  const done = [];
  await assert.rejects(scheduleChecks(list, async f => {
    if (f === list[0]) throw Error('broken');
    await new Promise(resolve => setImmediate(resolve));
    done.push(f);
  },2), /broken/);
  assert.deepEqual(done,[list[2]]);
});
