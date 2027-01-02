import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { startCampaign } from '../src/new-campaign.js';
import { planOf } from '../src/battle.js';
import { createFight, groundOf, near, outcome, resolve, step } from '../src/combat.js';
import { battleGround, between } from '../src/battle-ground.js';
import { createBattlefield } from '../src/scene-battle.js';
import { walkGround } from '../src/walk-path.js';
import { getBuildings } from '../src/sim.js';
import { defencesOf, gateStatus, wallWalk } from '../src/fortifications.js';
import { wallPieces } from '../src/town-circuit.js';

const ground = (x,z) => .003*x+.007*z;
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6,`${a} should be ${b}`);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('each saved entrance keeps its own approach, blows and camera on the fitted doorway',()=>{
  for (const [place,era,doors] of [['cosa-218',1,3],['alba-fucens-303',3,4],['placentia-218',1,4],['aquileia-181',0,5],['narbo-118',0,4]]) {
    const w=startCampaign(place,{era}), policy=defencesOf(w);
    const g=groundOf(w.map,policy.place,t=>t.building.type);
    const layout=battleGround(w,ground);
    assert.equal(layout.gates.length,doors);
    assert.deepEqual(layout.gates.flatMap(g=>g.ids).sort((a,b)=>a-b),g.gates.map((_,i)=>i));
    assert.ok(layout.gates.every(p=>p.ids.length));
    const before=g.kind.slice();
    for (const [id,old] of g.gates.entries()) {
      const door=layout.byId[id], actor={...old,goal:id,id:0,state:'hack'};
      const f={ground:g,men:[actor]};
      const p=layout.actor(actor,f);
      assert.ok(Math.hypot(p.x-door.x,p.z-door.z)<.12);
      close(p.y,ground(p.x,p.z));
      close(Math.sin(p.turn),-door.nx);
      close(Math.cos(p.turn),-door.nz);
      const cell=g.gateAt.indexOf(id);
      assert.strictEqual(layout.focus(f,cell),door);
      old.open=true;
      const through=layout.actor({...actor,state:'go'},f);
      assert.ok(Math.abs((through.x-door.x)*door.nz-(through.z-door.z)*door.nx)<.17);
    }
    assert.deepEqual(g.kind,before);
  }
});

test('the visible leaves and walking obstacles respond to a breach before the day ends',()=>{
  const w=startCampaign('alba-fucens-303',{era:3}), layout=battleGround(w,ground);
  const f={ground:groundOf(w.map,defencesOf(w).place,t=>t.building.type),breaches:[]};
  const defs=getBuildings(w), door=layout.byId[3], before=JSON.stringify(w.battles);
  const closed=()=>{
    const floor=walkGround(w.map,defs,{world:w,fight:f});
    return layout.gates.filter(g=>floor.blocked(g.x,g.z));
  };
  assert.equal(closed().length,4);
  f.ground.gates[3].open=true;
  assert.equal(gateStatus(w,f,door.ids),'open');
  assert.deepEqual(closed(),layout.gates.filter(g=>g!==door));
  f.breaches.push(3);
  assert.equal(gateStatus(w,f,door.ids),'broken');
  assert.equal(closed().length,3);
  assert.equal(JSON.stringify(w.battles),before);
  w.battles.gates.push({gate:1,day:w.day});
  assert.equal(gateStatus(w,f,layout.byId[1].ids),'broken','a previously broken leaf stays off its hinges');
  assert.equal(closed().length,2);
});

test('the final approach to a displaced entrance stays outside the drawn curtain',()=>{
  const w=startCampaign('narbo-118');
  const layout=battleGround(w,ground);
  const f={ground:groundOf(w.map,defencesOf(w).place,t=>t.building.type)};
  // Last steps taken by the first rank in the forced forum assault.
  const gate=layout.byId[5],normal=p=>(p.x-gate.x)*gate.nx+(p.z-gate.z)*gate.nz;
  for(const [x,y] of [[4132,4160],[4132,4174],[4132,4188],[4134,4200]]){
    const p=layout.actor({state:'go',x,y},f);
    assert.ok(normal(p)>0,'approach from outside');
    assert.ok(Math.hypot(p.x-gate.x,p.z-gate.z)<1.3,'approach at the visible doorway');
  }
});

test('Stand here records an ordinary free destination near the visible door',()=>{
  const w=startCampaign('narbo-118'), layout=battleGround(w,ground);
  const g=groundOf(w.map,defencesOf(w).place,t=>t.building.type), f={ground:g};
  const door=layout.byId[5];
  for (const sign of [-1,1]) {
    const x=door.x+sign*.3*door.nx, z=door.z+sign*.3*door.nz;
    const saved=layout.stand(f,Math.round(x*100),Math.round(z*100));
    const [a,b]=near(g,...saved), p=layout.actor({x:a,y:b},f);
    assert.equal(g.kind[Math.floor(b/50)*g.W+Math.floor(a/50)],0);
    assert.ok(Math.hypot(p.x-x,p.z-z)<.1);
  }
});

test('ladders, climbers, sentries, bodies and missiles use the same raised ground on sloping terrain',()=>{
  for(const [id,era] of [['cosa-218',1],['tarraco-218',0],['tarraco-218',1],['alba-fucens-303',3]]) {
    const w=startCampaign(id,{era}),policy=defencesOf(w);
    const g=groundOf(w.map,policy.place,t=>t.building.type), layout=battleGround(w,ground);
    const walls=wallPieces(w.map,policy).filter(p=>p.kind==='wall');
    const cell=g.kind.indexOf(2), x=(cell%g.W)*50+25, y=Math.floor(cell/g.W)*50+25;
    const l={cell,x,y,fx:x-50,fy:y,up:true,man:1};
    const climber={id:1,state:'ladder',goal:cell,wait:8,x:l.fx,y:l.fy};
    const f={ground:g,ladders:[l],men:[climber]};
    const ramp=layout.ladder(l), at=layout.actor(climber,f);
    assert.ok(at.climbing);
    close(distance(at,between(ramp.foot,ramp.top,.5)),0);
    close(ramp.foot.y,ground(ramp.foot.x,ramp.foot.z));
    assert.ok(ramp.top.y>ramp.contact.y);
    const sentry=layout.actor({x,y,up:true},f), p=sentry.span;
    assert.ok(walls.some(wall=>wall.x===p.x&&wall.y===p.z));
    close(sentry.y,ground(p.x,p.z)+wallWalk(policy.style)*.1);
    close(distance(sentry,ramp.spot),0);
    const face=(ramp.contact.x-p.x)*p.nx+(ramp.contact.z-p.z)*p.nz;
    close(face,p.face+.004);
    close(distance(sentry,layout.actor({x,y,state:'dead'})),0);
    const throwTo=layout.projectile(ramp.foot,sentry);
    close(throwTo.start.y,ramp.foot.y+.15);
    close(throwTo.end.y,sentry.y+.018);
    const from=layout.projectile(sentry,ramp.foot);
    close(from.start.y,sentry.y+.15);
    assert.ok(ramp.top.y>sentry.y);
    l.up=false;
    const dropped=layout.ladder(l);
    close(dropped.b.y,ground(dropped.b.x,dropped.b.z));
    close(distance(dropped.a,ramp.a),0);
  }
});

test('an open site does not suspend men, ladders or doors over an invisible circuit',()=>{
  const w=startCampaign('sicily-agyrium'), layout=battleGround(w,ground);
  assert.equal(layout.gates.length,0);
  const p=layout.actor({x:4200,y:4300,up:true});
  assert.deepEqual(p,{x:42,z:43,y:ground(42,43)});
  assert.equal(layout.ladder({x:4200,y:4300}),null);
});

test('stepping the real assault with rendered contacts gives the same outcome as resolving it unseen',()=>{
  const w=startCampaign('placentia-218',{era:1});
  // Put the objective beyond the walls and exercise the ladder-capable
  // rules used by older games, even when the opening now favours farms.
  const t={id:0,kind:'raiders',from:0,strength:28,arrives:w.day+1,prepared:'muster',target:'town',site:0,sally:0};
  const plan=planOf(w,t), [x,y]=plan.forum;
  plan.sites=[{x,y,tile:Math.floor(x/100)+w.map.width*Math.floor(y/100),kind:'coins',worth:20}];
  plan.town={garrison:3,militia:3,ally:0,sally:0,arms:0,barred:true,walls:1,reserve:false};
  plan.foe.ladders=true;
  const expected=resolve(createFight(plan)), f=createFight(plan), events=new Set();
  const view=createBattlefield({scene:new THREE.Scene(),ground,budget:'economy'});
  const session={fight:f,between:1,hear:ev=>events.add(ev.kind)};
  const eye={x:63,y:.2,z:40};
  try {
    view.setWorld(w);
    view.play(session);
    const pose = a => view.focus(f,a);
    let contacts=0;
    while(!f.over) {
      step(f);
      const newEvent=f.events.some(e=>!events.has(e.kind));
      if(!newEvent && f.tick%20 && !f.over) continue;
      const before=f.men.map(a=>[a.x,a.y,a.up,a.state]);
      view.update(.05,eye,8);
      assert.deepEqual(f.men.map(a=>[a.x,a.y,a.up,a.state]),before);
      for(const a of f.men)if(a.state==='hack'||a.up||a.state==='ladder'){
        const p=pose(a);
        assert.ok([p.x,p.y,p.z].every(Number.isFinite));
        contacts++;
      }
    }
    assert.ok(contacts>0);
    for(const kind of ['throw','ladder','top','hack','gate']) assert.ok(events.has(kind),kind);
    for(const m of view.group.children)if(m.instanceMatrix) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    assert.deepEqual(outcome(f),expected);
  } finally { view.dispose(); }
});

test('street portraits share battle poses and retire overhead without changing the headcount',()=>{
  const w=startCampaign('placentia-218',{era:1});
  const f=createFight(planOf(w,{id:0,kind:'raiders',from:0,strength:28,arrives:w.day+1,prepared:'muster',target:'town',site:0,sally:0}));
  const view=createBattlefield({scene:new THREE.Scene(),ground,budget:'economy'});
  const batches=()=>view.group.children.filter(m=>m.isInstancedMesh && m.visible && m.material.map);
  const count=f.men.filter(m=>m.state!=='gone').length;
  try{
    view.setWorld(w);
    view.play({fight:f,between:1});
    const eye=view.focus(f,f.men[0]);
    view.update(.05,eye);
    const close=batches().reduce((sum,mesh)=>sum+mesh.count,0);
    assert.ok(close>0 && close<=10);
    assert.equal(view.counts.drawn,count);
    view.update(.05,eye,8);
    assert.equal(batches().length,0);
    assert.equal(view.counts.drawn,count);
  } finally { view.dispose(); }
});
