import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runCampaign} from '../tools/headless.mjs';
import {CONTENT_HASH} from '../src/content.js';
const baseline=JSON.parse(readFileSync(new URL('./fixtures/calibration-v3.json',import.meta.url),'utf8'));
assert.equal(baseline.count,1000);assert.equal(baseline.campaigns.length,1000);assert.equal(new Set(baseline.campaigns.map(c=>c.seed)).size,1000);assert.equal(baseline.contentHash,CONTENT_HASH);
const minimum=key=>baseline.campaigns.reduce((a,b)=>a[key]<=b[key]?a:b).seed;
const maximum=key=>baseline.campaigns.reduce((a,b)=>a[key]>=b[key]?a:b).seed;
const seeds=[...new Set([0,1,24,240,499,720,999,minimum('population'),minimum('treasury'),maximum('stressMonths')])].sort((a,b)=>a-b);
for(const seed of seeds)test(`QUALITY cycle 1 baseline seed ${seed} retains exact calibrated ten-year hash and every outcome`,()=>{
 const expected=baseline.campaigns.find(c=>c.seed===seed),actual=runCampaign(seed,expected.years,expected.policy);assert.deepEqual(actual,expected);
 console.log(JSON.stringify({probe:'calibration-baseline',seed,days:actual.days,expectedHash:expected.hash,actualHash:actual.hash,allOutcomesMatch:true}));
});
