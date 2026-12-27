// Check every named waypoint pair, including tie ordering, against an
// independent checkout without exposing graph internals in the public API.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as current from '../src/sea-lanes.js';

const previous=await import(pathToFileURL(resolve(process.argv[2],'src/sea-lanes.js')));
const source=readFileSync(new URL('../src/sea-lanes.js',import.meta.url),'utf8');
const ports=Array.from(source.matchAll(/(\w+): \[(-?[\d.]+), (-?[\d.]+)\]/g),
 ([,name,x,y])=>({at:[Number(x),Number(y)],via:[name]}));
assert.ok(ports.length>=32);
for(const a of ports)for(const b of ports){
 assert.equal(current.sailingDays(a,b),previous.sailingDays(a,b));
 assert.deepEqual(current.seaCourse(a,b),previous.seaCourse(a,b));
 assert.deepEqual(current.seaRoute(a,b),previous.seaRoute(a,b));
}
console.log(ports.length**2,'voyages matched');
