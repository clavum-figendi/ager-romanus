import test from 'node:test';import assert from 'node:assert/strict';
import {artScaleFor} from '../src/scene-art.js';
test('public granary has a taller silhouette without enlarging the parcel footprint',()=>{const g=artScaleFor('granary'),h=artScaleFor('housing');assert.ok(g.y>h.y*1.25);assert.ok(.88*g.x<=.96);assert.equal(g.x,g.z);});
