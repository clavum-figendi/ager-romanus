import test from 'node:test';
import assert from 'node:assert/strict';
import {saveWorld} from '../src/sim.js';
import {createHash} from 'node:crypto';

function rehash(envelope) {
  envelope.checksum = createHash('sha256').update(JSON.stringify(envelope.state)).digest('hex');
  return JSON.stringify(envelope);
}

test('rehashed regional saves cannot forge topology, escrow, credentials or conservation', async () => {
  const {CampaignServer} = await moduleUnderTest();
  const {campaign:c,host:h,guest:g} = await pair();
  const offer = c.propose(h.token,{buyer:g.slot,quantity:100,unitPrice:100,transitDays:6,route:0});
  c.accept(g.token,{id:offer.contract.id});
  const saved = c.save(h.token).save, baseline = c.hash();
  const mutations = [
    s => s.protocol++,
    s => {s.contentHash='incompatible';},
    s => {s.unexpected=true;},
    s => {s.routes[0].owner=0;},
    s => {s.contracts[0].grainEscrow=0;},
    s => {s.contracts[0].coinEscrow=0;},
    s => {s.contracts[0].arrival++;},
    s => {s.administrations[1].tokenHash=s.administrations[0].tokenHash;},
    s => {s.administrations[1].city.day++;},
    s => {const w=s.administrations[0].city;w.grain++;w.stats.grainLedger.imports++;w.stats.imported++;},
    s => {s.contracts[0].quantity=-1;}
  ];
  for (const mutate of mutations) {
    const envelope = JSON.parse(saved); mutate(envelope.state);
    const forged = rehash(envelope);
    assert.throws(() => CampaignServer.fromSave(forged));
    assert.equal(c.load(h.token,{save:forged}).ok,false);
    assert.equal(c.hash(),baseline);
  }
});

test('regional saves refuse unsafe aggregate grain even when individual stores are safe integers', async () => {
  const {CampaignServer} = await moduleUnderTest();
  const {campaign:c,host:h} = await pair();
  const envelope = JSON.parse(c.save(h.token).save);
  for (const a of envelope.state.administrations) {
    a.city.estates[0].grain = Number.MAX_SAFE_INTEGER-62100;
    a.city.stats.initialGrain = Number.MAX_SAFE_INTEGER;
  }
  assert.throws(() => CampaignServer.fromSave(rehash(envelope)));
});

async function pair() {
  const {CampaignServer, NETWORK_COMPATIBILITY} = await moduleUnderTest();
  const campaign = new CampaignServer({seed:240, slots:2});
  const host = campaign.join({...NETWORK_COMPATIBILITY, name:'Seller'});
  const guest = campaign.join({...NETWORK_COMPATIBILITY, name:'Buyer'});
  return {campaign,host,guest};
}

test('finite grain and cash escrow move once across a capacity-limited shared route', async () => {
  const {campaign:c,host:h,guest:g} = await pair();
  const seller = c.view(h.token).own.city;
  const buyer = c.view(g.token).own.city;
  const offer = c.propose(h.token,{buyer:g.slot, quantity:700, unitPrice:125, transitDays:6, route:0});
  assert.equal(offer.ok,true);
  assert.equal(c.view(h.token).own.city.grain,seller.grain-700);
  assert.equal(c.view(g.token).own.city.grain,buyer.grain);
  assert.equal(c.accept(g.token,{id:offer.contract.id}).ok,true);
  assert.equal(c.view(g.token).own.city.treasury,buyer.treasury-875);
  assert.equal(c.view(h.token).own.city.treasury,seller.treasury);
  const extra = c.propose(h.token,{buyer:g.slot, quantity:400, unitPrice:100, transitDays:6, route:0});
  const before = c.hash();
  assert.equal(c.accept(g.token,{id:extra.contract.id}).code,'CAPACITY');
  assert.equal(c.hash(),before);
  assert.equal(c.cancel(h.token,{id:extra.contract.id}).ok,true);
  assert.equal(c.audit().balanced,true);
  for (const token of [h.token,g.token]) assert.doesNotThrow(() => saveWorld(c.view(token).own.city));
  c.advance(h.token,{days:5});
  assert.equal(c.view(g.token).own.city.grain,buyer.grain);
  c.advance(h.token,{days:1});
  assert.equal(c.view(g.token).own.city.grain,buyer.grain+700);
  assert.equal(c.view(h.token).own.city.treasury,seller.treasury+875);
  assert.equal(c.view(g.token).region.contracts[0].status,'delivered');
  assert.equal(c.accept(g.token,{id:offer.contract.id}).ok,false);
  c.advance(h.token,{days:1});
  assert.equal(c.view(g.token).own.city.grain,buyer.grain+700);
  assert.equal(c.audit().balanced,true);
  for (const token of [h.token,g.token]) assert.doesNotThrow(() => saveWorld(c.view(token).own.city));
});

async function moduleUnderTest() {
  try { return await import('../src/network.js'); }
  catch (error) { assert.fail(`Authoritative campaign module must exist: ${error.message}`); }
}

test('save restores escrow, one clock and reconnect authority without persisting raw bearer tokens', async () => {
  const {CampaignServer,NETWORK_COMPATIBILITY} = await moduleUnderTest();
  const {campaign:c,host:h,guest:g} = await pair();
  const offer = c.propose(h.token,{buyer:g.slot, quantity:200, unitPrice:110, transitDays:6, route:0});
  c.accept(g.token,{id:offer.contract.id});
  c.advance(h.token,{days:2});
  const saved = c.save(h.token);
  assert.equal(saved.ok,true);
  assert.equal(saved.save.includes(h.token),false);
  assert.equal(saved.save.includes(g.token),false);
  assert.equal(c.save(g.token).code,'HOST_ONLY');
  const restored = CampaignServer.fromSave(saved.save);
  assert.equal(restored.hash(),c.hash());
  assert.equal(restored.reconnect(g.token,NETWORK_COMPATIBILITY).own.slot,g.slot);
  assert.equal(restored.reconnect(g.token,{...NETWORK_COMPATIBILITY,protocol:99}).code,'INCOMPATIBLE');
  c.advance(h.token,{days:4}); restored.advance(h.token,{days:4});
  assert.equal(restored.hash(),c.hash());
  assert.equal(restored.audit().balanced,true);
  const baseline = restored.hash();
  const bad = JSON.parse(saved.save); bad.state.day++;
  assert.equal(restored.load(h.token,{save:JSON.stringify(bad)}).ok,false);
  assert.equal(restored.hash(),baseline);
  assert.equal(restored.load(g.token,{save:saved.save}).code,'HOST_ONLY');
  assert.equal(restored.load(h.token,{save:saved.save}).ok,true);
  assert.equal(restored.view(g.token).region.day,2);
  assert.equal(restored.clock(g.token,{paused:false,speed:2}).code,'HOST_ONLY');
  assert.equal(restored.tick().day,2);
  assert.equal(restored.clock(h.token,{paused:false,speed:2}).ok,true);
  assert.equal(restored.tick().day,4);
  restored.clock(h.token,{paused:true,speed:1});
  assert.equal(restored.tick().day,4);
});

test('hostile quantities, exhausted stock, insufficient funds and cross-slot requests never mutate authority', async () => {
  const {campaign:c,host:h,guest:g} = await pair();
  const args = {buyer:g.slot,quantity:100,unitPrice:100,transitDays:6,route:0};
  for (const quantity of [-1,0,1.5,NaN,Infinity,'100',Number.MAX_SAFE_INTEGER]) {
    const before = c.hash();
    assert.equal(c.propose(h.token,{...args,quantity}).ok,false);
    assert.equal(c.hash(),before);
  }
  for (const bad of [null, [], {type:'tax',rate:4,slot:h.slot}, JSON.parse('{"type":"tax","rate":4,"__proto__":{"x":1}}'), {type:'build',building:'constructor',tile:10}]) {
    const before = c.hash();
    assert.equal(c.command(g.token,bad).ok,false);
    assert.equal(c.hash(),before);
  }
  const expensive = c.propose(h.token,{...args,quantity:1000,unitPrice:10000});
  const before = c.hash();
  assert.equal(c.accept(g.token,{id:expensive.contract.id}).code,'FUNDS');
  assert.equal(c.accept(h.token,{id:expensive.contract.id}).code,'AUTHORITY');
  assert.equal(c.hash(),before);
  c.cancel(g.token,{id:expensive.contract.id});
  for (let i=0;i<4;i++) assert.equal(c.propose(h.token,{...args,quantity:1000}).ok,true);
  const exhausted = c.hash();
  assert.equal(c.propose(h.token,{...args,quantity:1000}).code,'STOCK');
  assert.equal(c.hash(),exhausted);
  assert.equal(c.command('0'.repeat(64),{type:'tax',rate:0}).code,'UNAUTHORIZED');
});

test('proposals expire with accounted refunds; years of local catchments and regional shipping conserve grain', async () => {
  const {CampaignServer} = await moduleUnderTest();
  const {campaign:c,host:h,guest:g} = await pair();
  const pending = c.propose(h.token,{buyer:g.slot,quantity:200,unitPrice:120,transitDays:6,route:0});
  c.advance(h.token,{days:30});
  assert.equal(c.view(g.token).region.contracts[0].status,'expired');
  assert.equal(c.audit().grainEscrow,0);
  assert.equal(c.accept(g.token,{id:pending.contract.id}).ok,false);
  for (let year=0;year<5;year++) {
    const offer = c.propose(g.token,{buyer:h.slot,quantity:100,unitPrice:90,transitDays:6,route:0});
    if (offer.ok) assert.equal(c.accept(h.token,{id:offer.contract.id}).ok,true);
    else assert.equal(offer.code,'AUTHORITY','A lost elected office cannot commit new public contracts');
    c.advance(h.token,{days:360});
    assert.equal(c.audit().balanced,true);
    for (const token of [h.token,g.token]) assert.doesNotThrow(() => saveWorld(c.view(token).own.city));
    const saved = c.save(h.token);
    assert.equal(CampaignServer.fromSave(saved.save).hash(),c.hash());
  }
});

test('join guards, eight-slot ownership and shared bidirectional capacity', async () => {
  const {CampaignServer,NETWORK_COMPATIBILITY} = await moduleUnderTest();
  for (const slots of [0,1,9,2.5,'2']) assert.throws(() => new CampaignServer({slots}));
  const c = new CampaignServer({slots:8});
  const badHash = c.hash();
  assert.equal(c.join({...NETWORK_COMPATIBILITY,contentHash:'other',name:'Bad'}).code,'INCOMPATIBLE');
  assert.equal(c.hash(),badHash);
  const clients = Array.from({length:8},(_,id) => c.join({...NETWORK_COMPATIBILITY,name:`Player ${id}`}));
  assert.ok(clients.every(client => client.ok));
  assert.equal(c.join({...NETWORK_COMPATIBILITY,name:'Extra'}).code,'FULL');
  assert.equal(c.view(clients[0].token).region.routes.length,28);
  const a = c.propose(clients[0].token,{buyer:1,quantity:700,unitPrice:100,transitDays:6,route:0});
  assert.equal(c.accept(clients[2].token,{id:a.contract.id}).code,'AUTHORITY');
  assert.equal(c.cancel(clients[2].token,{id:a.contract.id}).code,'AUTHORITY');
  assert.equal(c.accept(clients[1].token,{id:a.contract.id}).ok,true);
  const b = c.propose(clients[1].token,{buyer:0,quantity:400,unitPrice:100,transitDays:6,route:0});
  assert.equal(c.accept(clients[0].token,{id:b.contract.id}).code,'CAPACITY');
  assert.equal(c.propose(clients[2].token,{buyer:3,quantity:100,unitPrice:100,transitDays:6,route:0}).code,'ROUTE');
  assert.equal(c.audit().balanced,true);
});

test('accepted local command history is bounded rather than growing without limit', async () => {
  const {campaign:c,host:h} = await pair();
  for (let i=0;i<10000;i++) assert.equal(c.command(h.token,{type:'tax',rate:5}).ok,true);
  const before = c.hash();
  assert.equal(c.command(h.token,{type:'tax',rate:6}).code,'LIMIT');
  assert.equal(c.hash(),before);
  assert.equal(c.save(h.token).ok,true);
});

test('two administrations own different cities in one regional clock; views hide other treasuries', async () => {
  const {CampaignServer, NETWORK_COMPATIBILITY} = await moduleUnderTest();
  const campaign = new CampaignServer({seed:240, slots:2});
  const host = campaign.join({...NETWORK_COMPATIBILITY, name:'Host'});
  const guest = campaign.join({...NETWORK_COMPATIBILITY, name:'Guest'});
  assert.equal(host.ok, true); assert.equal(guest.ok, true);
  assert.notEqual(host.token, guest.token);
  assert.equal(host.slot, 0); assert.equal(guest.slot, 1);
  const before = campaign.view(guest.token);
  assert.equal(before.own.city.day, 0);
  assert.equal(before.region.administrations.length, 2);
  assert.ok(before.region.routes.every(r => r.owner === 'region'));
  assert.ok(before.region.administrations.every(a => !Object.hasOwn(a, 'treasury') && !Object.hasOwn(a, 'city')));
  assert.equal(campaign.command(host.token, {type:'tax', rate:9}).ok, true);
  assert.equal(campaign.view(guest.token).own.city.taxRate, 5);
  assert.equal(campaign.command(guest.token, {type:'tax', rate:0, slot:0}).ok, false);
  assert.equal(campaign.advance(guest.token, {days:1}).code, 'HOST_ONLY');
  assert.equal(campaign.advance(host.token, {days:10}).ok, true);
  assert.equal(campaign.view(host.token).own.city.day, 10);
  assert.equal(campaign.view(guest.token).own.city.day, 10);
  assert.equal(campaign.view(guest.token).region.day, 10);
  before.own.city.treasury = 0;
  assert.notEqual(campaign.view(guest.token).own.city.treasury, 0);
});
