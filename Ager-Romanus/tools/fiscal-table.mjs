// Feed the JSON lines from one or more first-year-audit.mjs --term runs
// into this script. Keep the same columns as docs/fiscal-comparison.csv.
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
const rows = new Map(), revisions = new Set();
const policy = w => w.answersOnly ? 'answers' : w.managed ? 'manage' : 'idle';
for await (const line of createInterface({input:process.stdin})) {
  if (!line.trim()) continue;
  const w = JSON.parse(line);
  const a = w.annual;
  assert.deepEqual(a.map(y=>y.day),[360,720,1080,1440,1800],'Use --term for each run');
  revisions.add(w.revision);
  const key = [w.scenario,w.difficulty,w.seed,policy(w)];
  assert.match(w.scenario,/^[a-z0-9-]+$/);
  assert.match(w.difficulty,/^(easy|normal|hard)$/);
  assert.ok(!rows.has(key.join()),'Duplicate campaign '+key);
  const last = a.at(-1);
  const numbers = [w.opening.treasury,...a.map(y=>y.treasury),w.lowCash,last.emergency??0,
    last.upkeep,w.leastFed,w.population,Number(w.office)];
  assert.ok([w.seed,...numbers].every(Number.isSafeInteger));
  rows.set(key.join(),[...key,...numbers].join());
}
assert.equal(revisions.size,1,'Supply exactly one fiscal revision per table');
console.log('scenario,difficulty,seed,policy,opening_coins,year1,year2,year3,year4,year5,lowest_monthly_coins,emergency_paid,upkeep_paid,lowest_monthly_food_pct,final_population,final_spending_authority');
for (const row of rows.values()) console.log(row);
