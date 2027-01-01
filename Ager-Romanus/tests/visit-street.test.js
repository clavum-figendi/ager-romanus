import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { languages } from '../src/languages.js';
import { translator } from '../src/translator.js';
import { startCampaign } from '../src/new-campaign.js';
import { advance, command, getBuildings, loadWorld, saveWorld, stateHash, exportReplay, playReplay } from '../src/sim.js';
import { villageGround, walkGround } from '../src/walk-path.js';
import { visitDestination, destinationWorld } from '../src/visit-destination.js';
import { landmarks, visitStops } from '../src/visit-street.js';
import { villageOrders } from '../src/realm-ui.js';
import { placesToGo } from '../src/visit.js';
import { placeId } from '../src/places.js';

test('a walker outside the north and west boundaries can go round a house, but cannot cross it or the shore', () => {
  const seat = { x:-17, y:-21, active:true, radius:4.4, ground:(_,z)=>z<-18?1:0,
    blocked:(x,z,r)=>Math.abs(x+17)<.62+r && Math.abs(z+21)<.49+r };
  const g = villageGround(seat), from=[-19,-21], to=[-15,-21];
  assert.equal(g.clear(from,to),false);
  assert.ok(g.step(...from,4,0)[0] < -17.6);
  const route = g.route(from,to);
  assert.ok(route.length>=3);
  for (let i=1;i<route.length;i++) assert.ok(g.clear(route[i-1],route[i]));
  assert.ok(g.step(...from,0,7)[1]<-18);
  assert.ok(g.blocked(-24,-20));
  seat.active=false;
  assert.ok(g.blocked(...from));
});

test('street business retains command checks, records a single deed and survives saves and replay', () => {
  const w=startCampaign('muranum-132',{seed:240}), group=1;
  const trade = () => villageOrders(w, group).find(a=>a.a==='trade');
  assert.ok(trade().v.ok);
  assert.ok(command(w,trade().c).ok);
  assert.ok(w.settlement.realm.peoples[group].trade);
  assert.ok(!trade()?.v.ok);
  assert.ok(!w.queue.some(item=>item.type==='errand'));
  assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
  const other=startCampaign('muranum-132',{seed:240});
  assert.ok(command(other,{type:'errand',command:{type:'realm.people',people:group,act:'trade'}}).ok);
  assert.match(villageOrders(other,group).find(a=>a.a==='trade').v.message,/envoy/);
});

test('the named journey projects Copia without changing the home town, even after visiting its stores', () => {
  const w=startCampaign('muranum-132',{seed:240});
  assert.ok(command(w,{type:'visit.go',to:placeId(w,1)}).ok);
  advance(w,w.peers.visit.arrive-w.day);
  const before=stateHash(w),target=visitDestination(w),view=destinationWorld(w,target);
  assert.equal(view.options.scenario,'copia-193');
  const ground=walkGround(view.map,getBuildings(view),{world:view});
  const points=visitStops(view,ground,['temple','granary','curia']);
  assert.equal(points.size,4);
  for (const {x,z,heading} of points.values()) assert.ok(!ground.blocked(x,z)&&Number.isFinite(heading));
  assert.equal(stateHash(w),before);
  assert.ok(command(w,{type:'visit.act',act:'stores'}).ok);
  assert.ok(!command(w,{type:'visit.act',act:'stores'}).ok);
  assert.ok(command(w,{type:'visit.home'}).ok);
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('the new foundation at Carthage does not sell passages to itself', () => {
  const w=startCampaign('carthage-122',{seed:240,era:1});
  assert.ok(placesToGo(w).some(p=>p.kind==='port'));
  assert.ok(!placesToGo(w).some(p=>p.name==='Carthage'));
});

test('the walked road reaches the countryside on both maps and opens only the lane',async()=>{
  const {countryLane,joinLane,visitRoad}=await import('../src/visit-road.js');
  const {shapeLand}=await import('../src/landform.js'),{outerRoads}=await import('../src/country-land.js');
  const home=startCampaign('muranum-132',{seed:240}), target=visitDestination(home,1);
  for(const inbound of [false,true]) {
    const w=inbound?destinationWorld(home,target):home, land=shapeLand(w);
    const urban=visitRoad(w,target,{inbound}),lane=countryLane(urban,outerRoads(w,land),land,inbound);
    assert.ok(lane?.length>3);
    const g=walkGround(w.map,getBuildings(w),{world:w,lane}),joined=joinLane(urban,lane,g,inbound);
    assert.ok(joined.points.length>urban.points.length);
    const outside=inbound?joined.spawn:joined.end;
    assert.ok(inbound?outside.x<0:outside.x>w.map.width);
    assert.ok(g.blocked(outside.x,outside.z+3));
    for(let i=1;i<joined.points.length;i++){
      const [x,z]=joined.points[i-1],[u,v]=joined.points[i];
      const [a,b]=g.step(x,z,u-x,v-z);
      assert.ok(Math.hypot(a-u,b-v)<1e-6);
    }
  }
});

test('a press in a host town between draws counts once, with bounded collision steps', async () => {
  const { visitStride } = await import('../src/abroad.js');
  const held = new Set();
  let forward = 0, rotation = 0;
  const at = visitStride(held, (dt, ahead, turn) => {
    assert.ok(dt > 0 && dt <= .05);
    forward += dt * ahead;
    rotation += dt * turn;
  }, 0);
  at(2000); held.add('up');
  at(2190); held.delete('up');
  at(2250);
  assert.ok(Math.abs(forward - .19) < 1e-8);
  held.add('left'); at(2300); held.add('down');
  at(2200); // a delayed event cannot roll the clock back
  at(8200); held.clear();
  at(8900);
  assert.ok(Math.abs(forward + .11) < 1e-8);
  assert.ok(Math.abs(rotation + .35) < 1e-8);
});

test('a walked visit has words in the six languages: its labels, its hints and what a village shows', async () => {
  const files = ['visit-street', 'gate-ui', 'realm-ui', 'main', 'scene-walk'];
  const source = (await Promise.all(files.map(name => readFile(new URL(`../src/${name}.js`, import.meta.url), 'utf8')))).join('\n');
  // Whole messages, as they stand in the sources: a label glued from pieces has no translation.
  const labels = ['Border camp', 'Border village', 'Arrival', 'Departure', 'landing', 'river landing', 'road', 'Cancel', 'Set out for home', 'Back to the town', 'To your lodging',
    'Continue journey', 'Meeting place', 'Explore', 'Follow road', 'Restart road', 'Stop walking', 'To the square', 'To the outskirts', 'To the landing', 'To the river landing',
    'Meet the people', 'Business here', 'Local business', 'Look out', 'Street level', 'Close', 'Walk', 'Turn left', 'Turn right', 'Walk forward', 'Walk back',
    'Walk to the council', 'Walk to the sanctuary', 'Walk to the landing', 'Walk to the square', 'Walk to the market', 'Walk to the storehouse', 'Go straight there',
    'Arrow keys or WASD to walk', 'Drag to look', 'Tap the ground to move', 'Finding the approach…', 'Speak here in person. Orders take effect now.',
    'Visit the place where each matter is heard.', 'No clear path. Choose “Go straight there”.', 'The path is blocked. Choose “Go straight there”.', 'Play a game with your host',
    'Visit camp', 'Visit village', 'Return from your journey first.', 'An envoy is already on the way with this request.', 'Follow the approach', 'Street view',
    'There is no settlement here today.', 'The approach is unavailable. Your campaign is still open.', 'The street view could not open.', 'On the country road'];
  assert.deepEqual(labels.filter(text => !source.includes(text)), [], 'no longer shown');
  const messages = [...labels, ...Object.values(landmarks).flat()];
  for (const [code, [, load]] of Object.entries(languages)) {
    if (code === 'en') continue;
    const say = translator(code, (await load()).default);
    assert.deepEqual(messages.filter(text => say(text) === text), [], code);
  }
});
