import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = scenario => sim.createWorld(11, { scenario, content, ...RULES });
const picture = (w, last) => militaryPicture(w, w.content.buildings, last);
const threat = (w, kind, from, left, prepared = 'none') => { w.settlement.world.threats = [{ id: 0, kind, from, strength: 40, arrives: w.day + left, prepared, target: kind === 'pirates' ? 'coast' : 'town', site: 0, sally: 0 }]; };
const inside = (w, p) => p.x >= 0 && p.z >= 0 && p.x <= w.map.width && p.z <= w.map.height;

import {cityEncounter, encounterFrame, contactStep} from '../src/encounter.js';
import {cityPicture} from '../src/military-picture.js';
import {nearTown,territoryTravellers} from '../src/travellers.js';
test('one scale per party, including short journeys and return legs',()=>{
 for(const n of [2,3,6,9,16])for(let day=0;day<n;day++){
 const w={day,queue:[{type:'errand',seq:7,day:n,data:{sent:0,command:{type:'society.negotiate',neighbor:0}}}],neighbors:[{name:'Test'}],shipments:[{id:1,from:0,status:'transit',quantity:1,depart:0,arrival:n}],routes:[]};
 const a=nearTown(w),b=territoryTravellers(w);assert.equal(a.length+b.length,2);assert.equal(new Set([...a,...b].map(t=>t.id)).size,2);
 if(!day)assert.deepEqual(a.map(t=>t.kind),['envoy']);if(day===Math.floor(n/2))assert.ok(b.some(t=>t.kind==='envoy'));
 }
});
test('no remote camps, rural attacks or rural aftermath inside city',()=>{
 const w=town('colony'); threat(w,'brigands',0,30);const t=w.settlement.world.threats[0];assert.equal(cityPicture(w,w.content.buildings).band,null);
 t.arrives=7;assert.ok(cityEncounter(t,w.day));t.target='estate';assert.equal(cityPicture(w,w.content.buildings).band,null);
 w.settlement.world.threats=[];w.events.unshift({title:'An estate is plundered',id:10,day:0});assert.equal(cityPicture(w,w.content.buildings).aftermath,null);
 assert.equal(contactStep({...t,target:'town',arrives:6},0,12),2);
});
test('opposed units exchange pressure in real time; final survivors conserve legacy damage',()=>{
 for(const [a,d] of [[40,39],[35,80],[33,33],[110,0],[20,10]]){
 let last=a;for(let i=0;i<=80;i++){const f=encounterFrame(a,d,i/80);assert.ok(f.foe<=last);last=f.foe;assert.equal(f.foe-f.town,a-d);assert.equal(f.units.filter(u=>u.side==='foe').reduce((n,u)=>n+u.power,0),f.foe);}
 assert.equal(last,Math.max(0,a-d));}
 assert.notDeepEqual(encounterFrame(41,32,.21).units,encounterFrame(41,32,.24).units);
});
import {createActivity} from '../src/scene-activity.js';
import {terrainHeights} from '../src/scene-model.js';
import * as THREE from 'three';
test('scene advances both lines on the civic clock, freezes, reloads and books the result once',()=>{
 const w=town('colony');threat(w,'brigands',0,4,'muster');w.settlement.world.nextThreat=1;
 const hash=sim.stateHash(w),defs=w.content.buildings,m=cityPicture(w,defs);
 const g=new THREE.BoxGeometry(),mat=new THREE.MeshBasicMaterial();
 const a=createActivity(w,defs,terrainHeights(w.map),new Proxy({},{get:()=>g}),new Proxy({},{get:()=>mat}),'low',m);
 try{
 const frame=f=>{a.dayFraction=f;a.update(1);return a.actors.filter(u=>u.kind==='fighter').map(u=>[u.side,u.power,...u.matrix.elements.slice(12,15)])};
 const first=frame(0),later=frame(.9);assert.deepEqual(frame(.9),later);
 for(const side of ['town','foe']){const part=v=>v.filter(u=>u[0]===side);assert.notDeepEqual(part(first),part(later));assert.ok(part(later).every(u=>u.slice(1).every(Number.isFinite)));}
 assert.equal(sim.stateHash(w),hash);
 }finally{a.dispose();g.dispose();mat.dispose()}
 sim.advance(w,2);const copy=sim.loadWorld(sim.saveWorld(w));sim.advance(w,3);sim.advance(copy,3);assert.equal(sim.stateHash(w),sim.stateHash(copy));
 assert.equal(w.settlement.world.threats.length,0);assert.equal(w.events.filter(e=>['Raiders driven off','Brigands raid the farms'].includes(e.title)).length,1);
});
