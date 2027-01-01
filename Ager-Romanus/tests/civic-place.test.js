import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { getBuildings } from '../src/sim.js';
import { forumFront, squareOf, southStoa, templeCourt } from '../src/civic-place.js';
import { forumApron } from '../src/town-fabric.js';
import { exchangePlan } from '../src/scene-exchange.js';
import { forumCourt } from '../src/scene-civic.js';
import { stances } from '../src/town-circuit.js';
import { obstacles, walkGround } from '../src/walk-path.js';
import { playhouse, balneum } from '../src/scene-public.js';

const centre = w => w.map.tiles.find(t => t.building?.type === 'forum');
const capture = draw => {
  const pieces = [];
  draw((shape,material,...args) => {
    assert.ok(args.every(Number.isFinite));
    assert.ok(args.slice(3,6).every(n=>n>0));
    pieces.push({shape,material,args});
  });
  return pieces;
};

test('assembly space follows the street, including on the two narrow Greek grids', () => {
  for (const id of ['copia-193','paestum-273']) for (const era of [0,1]) {
    const w = startCampaign(id,{era}), f = centre(w), outside = forumApron(w.map,f);
    const stalls = exchangePlan(w,f);
    assert.equal(stalls.size,4);
    for (const i of stalls.keys()) {
      const t = w.map.tiles[i];
      assert.ok(!outside(t) && !t.road && !t.building && t.owner !== 'sacred',id);
    }
    const [dx,dz] = forumFront(w.map,f), {turn} = stances(w.map,w.geography.placeId)(f,'forum');
    assert.ok(Math.abs(Math.sin(turn)-dx)<1e-9 && Math.abs(Math.cos(turn)-dz)<1e-9);
  }
});

test('the South Stoa faces north, keeps its doors clear and yields bays to later construction', () => {
  const w=startCampaign('corinth-44'), {map}=w, f=centre(w), defs=getBuildings(w);
  assert.deepEqual(forumFront(map,f),[0,-1]);
  assert.deepEqual(southStoa(w,f),[-1,1]);
  const plan = () => capture(put => forumCourt(put,0,0,0,true,'corinth',false,squareOf(w),southStoa(w,f)));
  assert.equal(plan().filter(p=>p.shape==='doric').length,18);
  const ground = walkGround(map,defs,{place:'corinth',world:w});
  for (const side of [-1,1]) {
    assert.equal(ground.blocked(f.x+.5+side,f.y+.82),true);
    assert.equal(ground.blocked(f.x+.5+side,f.y+.18),false);
    assert.equal(exchangePlan(w,f).has(f.id+side),false);
  }
  const hill=map.tiles[43*map.width+48];
  assert.equal(stances(map,'corinth')(hill,'temple').turn,-Math.PI/2);
  assert.ok(templeCourt(map,'corinth',map.tiles[hill.id-1]).altar);
  assert.ok(obstacles(map,defs,{place:'corinth',world:w}).some(o=>o.tile===hill.id-1));
  map.tiles[f.id-1].building={type:'housing',progress:14};
  assert.deepEqual(southStoa(w,f),[1]);
  assert.equal(plan().filter(p=>p.shape==='doric').length,12);
});

test('the foundation, settlement and surviving assembly buildings are distinguished', () => {
  const plan=(scenario,era=0)=>squareOf(startCampaign(scenario,{era}));
  assert.equal(plan('tarraco-218'),'camp');
  assert.equal(plan('tarraco-218',1),'landing');
  assert.equal(plan('muranum-132'),'roadside');
  assert.equal(plan('lugdunum-43'),'timber');
  assert.equal(plan('cosa-218'),'comitium');
  for(const [s,era] of [['fregellae-209',0],['alba-fucens-303',2],['paestum-273',1]])
    assert.equal(plan(s,era),'tribunal','a second assembly ring at '+s);
  const buth = capture(put=>forumCourt(put,0,0,0,true,'buthrotum',false,plan('buthrotum-43')));
  assert.equal(buth.filter(p=>p.shape==='doric').length,5);
});

test('Greek and Italic seating rises outwards from the orchestra and the bathing ranges stay under tiles', () => {
  for (const place of ['agyrium','buthrotum','puteoli']) {
    const parts = capture(put=>playhouse(put,0,0,0,place));
    const rows = parts.filter(p=>p.shape==='box' && p.args[2]<0 && Math.abs(p.args[5]-.034)<.00001);
    assert.ok(rows.length>25);
    const front = rows.reduce((a,p)=>a.args[4]<p.args[4]?a:p), rear = rows.reduce((a,p)=>a.args[4]>p.args[4]?a:p);
    const radius = p => Math.hypot(p.args[0],p.args[2]-(place==='puteoli'?.113:.089));
    assert.ok(radius(rear)>2*radius(front));
    assert.ok(rear.args[1]>front.args[1]);
  }
  const parts = capture(put=>balneum(put,0,0,0));
  assert.equal(parts.filter(p=>p.material==='roof').length,4);
  assert.ok(!parts.some(p=>p.shape==='sphere'));
});
