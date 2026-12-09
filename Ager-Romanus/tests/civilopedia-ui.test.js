import test from 'node:test';
import assert from 'node:assert/strict';
import {civilopediaPanel,quoteTooltip} from '../src/civilopedia-ui.js';

test('Compendium presents actual quotations without evidence badges in the primary reading surface',()=>{
 const html=civilopediaPanel('agriculture');assert.ok(html.includes('<blockquote>'));assert.ok(html.includes('It should have a good climate'));
 assert.ok(html.includes('<details'));assert.match(html,/<cite>Marcus Porcius Cato · Second century BCE · <a href=/);
 assert.ok(!html.includes('Cato says'));assert.ok(!html.includes('Valle del Sole'));
});
test('quote tooltips are small, safe and usable without source jargon',()=>{
 const text=quoteTooltip('road');assert.ok(text.includes('flourishing town'));assert.ok(!text.includes('Attested'));
 assert.ok(!quoteTooltip('<img src=x onerror=alert(1)>').includes('<img'));
 const index=civilopediaPanel();assert.ok(index.includes('data-history="agriculture"'));assert.ok(index.includes('ancient writers'));
});
test('every quotation keeps its passage reference, translator and rights credit',()=>{
 const html=civilopediaPanel('agriculture');assert.match(html,/<em>On Agriculture<\/em> 1\.2 · tr\. William Davis Hooper/);assert.ok(html.includes('LacusCurtius'));assert.doesNotMatch(html.split('ancient-passage')[1],/<details/);
 assert.match(quoteTooltip('road'),/<cite>[^<]+ · [^<]+ \d/);
});
