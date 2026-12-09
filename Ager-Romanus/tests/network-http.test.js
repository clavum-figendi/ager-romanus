import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {request} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm,symlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {CampaignServer,NETWORK_COMPATIBILITY} from '../src/network.js';

test('operator local mod loading resolves safe ZIP definitions and advertises actual active content',async t=>{
 const m=await serverModule();assert.equal(typeof m.loadServerCampaign,'function');
 const config=m.parseServerArgs(['--mod','content/examples/clayworks.rmod','--scenario','clay-colony']);const c=await m.loadServerCampaign(config);assert.notEqual(c.compatibility().contentHash,NETWORK_COMPATIBILITY.contentHash);
 const server=m.createCampaignHttpServer({campaign:c});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const response=await fetch(`http://127.0.0.1:${server.address().port}/hello`);assert.equal((await response.json()).contentHash,c.compatibility().contentHash);
 await assert.rejects(m.loadServerCampaign(m.parseServerArgs(['--mod','content/examples/clayworks.json'])));
});

test('operator profiles resolve local mods and reject unknown options, URLs and final symlinks',async t=>{
 const {loadServerCampaign,parseServerArgs}=await serverModule();const dir=await mkdtemp(join(process.env.TMPDIR??tmpdir(),'ager-network-'));t.after(()=>rm(dir,{recursive:true,force:true}));const profile=join(dir,'profile.json');
 await writeFile(profile,JSON.stringify({mods:[resolve('content/examples/clayworks.rmod')],options:{scenario:'clay-colony'}}));const c=await loadServerCampaign(parseServerArgs(['--profile',profile]));assert.notEqual(c.compatibility().contentHash,NETWORK_COMPATIBILITY.contentHash);
 for(const value of [{mods:['https://example.invalid/mod.rmod'],options:{}},{mods:[],options:{execute:'code'}},{mods:[],options:{},unknown:true}]){await writeFile(profile,JSON.stringify(value));await assert.rejects(loadServerCampaign(parseServerArgs(['--profile',profile])));}
 const link=join(dir,'mod.rmod');await symlink(resolve('content/examples/clayworks.rmod'),link);await assert.rejects(loadServerCampaign(parseServerArgs(['--mod',link])));
});
test('CLI launches a real loopback listener and exposes the content handshake', async t => {
  const child = spawn(process.execPath,['src/server.js','--port','0'],{cwd:new URL('../',import.meta.url),stdio:['ignore','pipe','pipe']});
  t.after(() => {if (child.exitCode === null) child.kill('SIGTERM');});
  let output='';
  const port = await new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('CLI did not start')),5000);
    child.stdout.on('data',chunk => {
      output += chunk.toString();
      const match = /listening on 127\.0\.0\.1:(\d+)/.exec(output);
      if (match) {clearTimeout(timer); resolve(Number(match[1]));}
    });
    child.once('error',error => {clearTimeout(timer);reject(error);});
    child.once('exit',code => {clearTimeout(timer);reject(new Error(`CLI exited early: ${code}`));});
  });
  const response = await fetch(`http://127.0.0.1:${port}/hello`);
  assert.equal((await response.json()).contentHash,NETWORK_COMPATIBILITY.contentHash);
  assert.equal(/Bearer|tokenHash/.test(output),false);
  child.kill('SIGTERM');
  await new Promise(resolve => child.once('exit',resolve));
});

test('optional real-time timer honours shared pause and is removed on server close', async t => {
  const {createCampaignHttpServer} = await serverModule();
  const c = new CampaignServer();
  const h = c.join({...NETWORK_COMPATIBILITY,name:'Host'});
  c.join({...NETWORK_COMPATIBILITY,name:'Guest'});
  const server = createCampaignHttpServer({campaign:c,realtime:true,tickMilliseconds:25});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => {if (server.listening) server.close();});
  await delay(60);
  assert.equal(c.view(h.token).region.day,0);
  c.clock(h.token,{paused:false,speed:2});
  for (let i=0;i<100 && c.view(h.token).region.day === 0;i++) await delay(10);
  c.clock(h.token,{paused:true,speed:2});
  const day = c.view(h.token).region.day;
  assert.ok(day >= 2);
  await delay(60);
  assert.equal(c.view(h.token).region.day,day);
  await new Promise(resolve => server.close(resolve));
  c.clock(h.token,{paused:false,speed:2});
  await delay(60);
  assert.equal(c.view(h.token).region.day,day);
});

async function serverModule() {
  try { return await import('../src/server.js'); }
  catch (error) { assert.fail(`HTTP authority must exist: ${error.message}`); }
}

test('CLI defaults to loopback and requires explicit valid server options', async () => {
  const {parseServerArgs} = await serverModule();
  assert.deepEqual(parseServerArgs([]),{host:'127.0.0.1',port:4174,slots:2,seed:240,load:null,origins:[],realtime:false,help:false});
  assert.equal(parseServerArgs(['--host','0.0.0.0','--slots','8','--realtime']).host,'0.0.0.0');
  for (const args of [['--slots','1'],['--port','no'],['--port','-1'],['--host'],['--unknown']]) assert.throws(() => parseServerArgs(args));
});

test('real HTTP two-client campaign trades, reconnects and rejects hostile requests', async t => {
  const {createCampaignHttpServer} = await serverModule();
  const campaign = new CampaignServer({slots:2});
  const server = createCampaignHttpServer({campaign, allowedOrigins:['http://127.0.0.1:4173']});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function api(path,body,token,headers={}) {
    const response = await fetch(base+path,{method:body === undefined ? 'GET' : 'POST',headers:{...(body === undefined ? {} : {'Content-Type':'application/json'}),...(token ? {Authorization:`Bearer ${token}`} : {}),...headers},...(body === undefined ? {} : {body:JSON.stringify(body)})});
    return {status:response.status, data:await response.json(), headers:response.headers};
  }
  assert.equal((await api('/hello')).data.contentHash,NETWORK_COMPATIBILITY.contentHash);
  const host = (await api('/join',{...NETWORK_COMPATIBILITY,name:'A'})).data;
  const guest = (await api('/join',{...NETWORK_COMPATIBILITY,name:'B'})).data;
  assert.equal(host.ok,true); assert.equal(guest.ok,true);
  assert.equal((await api('/state')).status,401);
  assert.equal((await api('/advance',{days:1},guest.token)).status,403);
  const offer = (await api('/trade/propose',{buyer:guest.slot,quantity:100,unitPrice:100,transitDays:6,route:0},host.token)).data;
  assert.equal(offer.ok,true);
  assert.equal((await api('/trade/accept',{id:offer.contract.id},guest.token)).data.ok,true);
  assert.equal((await api('/advance',{days:6},host.token)).data.day,6);
  const view = (await api('/state',undefined,guest.token)).data;
  assert.equal(view.own.city.grain,4900);
  assert.equal(view.region.contracts[0].status,'delivered');
  const saved = (await api('/save',undefined,host.token)).data;
  assert.equal(saved.ok,true);
  assert.equal((await api('/load',{save:saved.save},host.token)).data.ok,true);
  assert.equal((await api('/reconnect',NETWORK_COMPATIBILITY,guest.token)).data.own.slot,1);
  const baseline = campaign.hash();
  const pollution = await fetch(base+'/command',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${guest.token}`},body:'{"type":"tax","rate":4,"__proto__":{"polluted":true}}'});
  assert.equal(pollution.status,400); await pollution.text();
  assert.equal((await api('/command',{type:'release',quantity:-1},guest.token)).status,400);
  const oversized = await api('/command',{type:'tax',rate:2,padding:'x'.repeat(17000)},guest.token);
  assert.equal(oversized.status,413);
  const chunkedStatus = await new Promise((resolve,reject) => {
    const req = request(base+'/command',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${guest.token}`}},res => {
      res.resume(); res.on('end',() => resolve(res.statusCode));
    });
    req.on('error',reject);
    req.write(' '.repeat(9000)); req.write(' '.repeat(9000)); req.end();
  });
  assert.equal(chunkedStatus,413);
  const malformed = await fetch(base+'/command',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${guest.token}`},body:'{'});
  assert.equal(malformed.status,400); await malformed.text();
  assert.equal((await api('/command',{type:'tax',rate:2},guest.token,{'Content-Type':'text/plain'})).status,415);
  const preflight = await fetch(base+'/command',{method:'OPTIONS',headers:{Origin:'http://127.0.0.1:4173','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'Authorization, Content-Type'}});
  assert.equal(preflight.status,204);
  assert.match(preflight.headers.get('access-control-allow-headers'),/Authorization/);
  const forbidden = await api('/command',{type:'tax',rate:2},guest.token,{Origin:'https://evil.invalid'});
  assert.equal(forbidden.status,403);
  const allowed = await api('/state',undefined,guest.token,{Origin:'http://127.0.0.1:4173'});
  assert.equal(allowed.headers.get('access-control-allow-origin'),'http://127.0.0.1:4173');
  assert.equal(campaign.hash(),baseline);
  assert.equal({}.polluted,undefined);
  const snapshot = JSON.stringify(view);
  assert.equal(snapshot.includes(host.token),false);
  assert.equal(snapshot.includes(guest.token),false);
  assert.equal(snapshot.includes('tokenHash'),false);
});
