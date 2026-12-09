import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ANCIENT_EXCERPTS, quotesFor, excerptById, excerptCredit } from '../src/ancient-excerpts.js';
import { SOURCE_RECORDS } from '../src/knowledge.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
test('18 short direct excerpts have passage, actual translator, rights and source linkage',()=>{
 assert.equal(ANCIENT_EXCERPTS.length,18);assert.equal(new Set(ANCIENT_EXCERPTS.map(q=>q.id)).size,18);
 for(const q of ANCIENT_EXCERPTS){assert.ok(q.quote&&q.author&&q.work&&q.passage&&q.translator);assert.ok(q.topics.length);assert.ok(q.quote.split(/\s+/).length<50);assert.equal(q.rights.status,'Public domain translation');assert.ok(q.rights.basis.includes('translation'));assert.equal(sha(q.quote),q.quoteSha256);assert.equal(q.sourceUrl,SOURCE_RECORDS[q.sourceId].url);assert.ok(q.sourceInfo.context&&q.sourceInfo.composition&&q.sourceInfo.method);assert.ok(excerptCredit(q).includes(q.passage));assert.equal(excerptById(q.id),q);}
});
test('all requested subjects and existing Civilopedia topics resolve on demand',()=>{
 for(const topic of ['agriculture','road','well','granary','property','market','temple','transport','pasture','office','neighbors','levy','farm','water','quarry'])assert.ok(quotesFor(topic).length,topic);
 assert.deepEqual(quotesFor('unknown-topic'),[]);assert.equal(excerptById('missing'),null);
 for(const q of ANCIENT_EXCERPTS)assert.equal(/Cato says|attested/i.test(q.quote),false);
});
test('excerpt budget stays short and translator attributions are not inferred from ancient authors',()=>{
 const budget={};for(const q of ANCIENT_EXCERPTS)budget[q.author]=(budget[q.author]||0)+q.quote.split(/\s+/).length;
 assert.deepEqual(budget,{'Marcus Porcius Cato':213,'Marcus Terentius Varro':78,'Polybius':58});
 assert.ok(ANCIENT_EXCERPTS.filter(q=>q.author==='Polybius').every(q=>q.translator==='William Roger Paton'&&q.rights.editionYear===1923));
});
const context=new URL('./fixtures/quotation-context.json',import.meta.url);
test('every quotation stands word for word in the passage it was taken from',()=>{
 const evidence=JSON.parse(readFileSync(context,'utf8'));
 assert.equal(evidence.length,ANCIENT_EXCERPTS.length);
 for(const q of ANCIENT_EXCERPTS){const e=evidence.find(e=>e.id===q.id);assert.ok(e);assert.equal(e.quote,q.quote);assert.ok(e.context.includes(q.quote));}
});
