// Trusted-LAN prototype only. Default listener is loopback, never public.
import {createServer} from 'node:http';
import {open} from 'node:fs/promises';
import {constants} from 'node:fs';
import {readContentPack} from './packs.js';
import {resolveContent} from './content.js';
import {bundledContent} from './bundled-content.js';
import {frontierContent} from './frontier-cities.js';
import {expandedContent} from './expansion.js';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {CampaignServer} from './network.js';

const fail = (code,message) => ({ok:false,code,message});
const statusFor = result => result.ok ? 200 : ({UNAUTHORIZED:401,HOST_ONLY:403,AUTHORITY:403,FULL:409,INCOMPATIBLE:409,SESSION_MISMATCH:409,STATUS:409,CAPACITY:409,STOCK:409,FUNDS:409,WAITING:409}[result.code] ?? 400);
function send(res,status,data,close=false) {
  if (res.writableEnded || res.destroyed) return;
  if (close) res.setHeader('Connection','close');
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  res.end(JSON.stringify(data));
}
function readBody(req,limit) {
  return new Promise((resolveBody,reject) => {
    const rejectWith = (status,code,message) => reject(Object.assign(new Error(message),{status,code}));
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) return rejectWith(415,'CONTENT_TYPE','Use application/json');
    if (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity') return rejectWith(415,'CONTENT_ENCODING','Compressed bodies are not accepted');
    if (req.headers['content-length'] && (!/^\d+$/.test(req.headers['content-length']) || Number(req.headers['content-length']) > limit)) return rejectWith(413,'TOO_LARGE','Request body exceeds its byte limit');
    let size=0, chunks=[], stopped=false;
    req.on('data',chunk => {
      if (stopped) return;
      size += chunk.length;
      if (size > limit) { stopped=true; chunks=[]; rejectWith(413,'TOO_LARGE','Request body exceeds its byte limit'); }
      else chunks.push(chunk);
    });
    req.on('end',() => {
      if (stopped) return;
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { rejectWith(400,'MALFORMED','Body is not valid JSON'); }
    });
    req.on('error',() => rejectWith(400,'READ_ERROR','Request body could not be read'));
    req.on('aborted',() => rejectWith(400,'READ_ERROR','Request was aborted'));
  });
}
function validOrigin(origin) {
  const url = new URL(origin);
  if (!['http:','https:'].includes(url.protocol) || url.origin !== origin || url.username || url.password) throw new Error('An allowed origin must be one exact http(s) origin, not a wildcard or path');
  return origin;
}

export function createCampaignHttpServer({campaign=new CampaignServer(), allowedOrigins=[], realtime=false, tickMilliseconds=1000}={}) {
  if (!(campaign instanceof CampaignServer)) throw new Error('Expected a CampaignServer');
  if (!Array.isArray(allowedOrigins)) throw new Error('Allowed origins must be an array');
  const origins = new Set(allowedOrigins.map(validOrigin));
  if (!Number.isSafeInteger(tickMilliseconds) || tickMilliseconds < 25 || tickMilliseconds > 60000) throw new Error('Tick interval must be 25..60000 ms');
  const server = createServer({requestTimeout:10000,headersTimeout:5000,keepAliveTimeout:1000,maxHeaderSize:8192},async (req,res) => {
    try {
      if (!req.url || req.url.length > 1024) return send(res,414,fail('URL','Request target is too long'),true);
      const origin = req.headers.origin;
      if (origin && !origins.has(origin)) return send(res,403,fail('ORIGIN','Browser origin is not allowed'),true);
      if (origin) {
        res.setHeader('Access-Control-Allow-Origin',origin);
        res.setHeader('Vary','Origin');
      }
      if (req.method === 'OPTIONS') {
        res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'}); res.end(); return;
      }
      const url = new URL(req.url,'http://127.0.0.1');
      if (url.search) return send(res,400,fail('URL','Query parameters, including query-string credentials, are not accepted'),true);
      const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '')?.[1];
      if (req.method === 'GET' && url.pathname === '/hello') return send(res,200,{ok:true,...campaign.compatibility(),minAdministrations:2,maxAdministrations:8,scope:'trusted-lan-regional'});
      if (req.method === 'GET' && url.pathname === '/state') {
        const result = campaign.view(token); return send(res,statusFor(result),result);
      }
      if (req.method === 'GET' && url.pathname === '/save') {
        const result = campaign.save(token); return send(res,statusFor(result),result);
      }
      if (req.method === 'GET' && url.pathname === '/replay') {
        const result = campaign.exportReplay(token); return send(res,statusFor(result),result);
      }
      const methods = new Map([['/join','join'],['/reconnect','reconnect'],['/heartbeat','heartbeat'],['/disconnect','disconnect'],['/routine','routine'],['/route-policy','routePolicy'],['/command','command'],['/trade/propose','propose'],['/trade/accept','accept'],['/trade/cancel','cancel'],['/advance','advance'],['/clock','clock'],['/load','load']]);
      if (req.method !== 'POST' || !methods.has(url.pathname)) return send(res,404,fail('NOT_FOUND','Unknown API route'),true);
      if (url.pathname !== '/join') {
        const auth = campaign.authorization(token);
        if (!auth.ok) return send(res,401,auth,true);
        if (['/advance','/clock','/load'].includes(url.pathname) && !auth.own.host) return send(res,403,fail('HOST_ONLY','Only the host may perform this operation'),true);
      }
      const body = await readBody(req,url.pathname === '/load' ? 20000000 : 16384);
      const method = methods.get(url.pathname);
      const result = method === 'join' ? campaign.join(body) : campaign[method](token,body);
      send(res,statusFor(result),result);
    } catch (error) {
      // Never include request headers, bearer tokens, stack traces or saves.
      send(res,error.status ?? 500,fail(error.code ?? 'INTERNAL',error.status ? error.message : 'Server rejected this request'),true);
      req.resume();
    }
  });
  server.maxHeadersCount = 32;
  const presenceTimer=setInterval(()=>campaign.expirePresence(),10000);presenceTimer.unref();server.on('close',()=>clearInterval(presenceTimer));
  if (realtime) {
    const timer = setInterval(() => campaign.tick(),tickMilliseconds);
    timer.unref();
    server.on('close',() => clearInterval(timer));
  }
  return server;
}

export function parseServerArgs(args) {
  const config = {host:'127.0.0.1',port:4174,slots:2,seed:240,load:null,origins:[],realtime:false,help:false};
  for (let i=0;i<args.length;i++) {
    const flag = args[i];
    if (flag === '--evidence-profile') throw new Error('Network evidence profiles are unsupported; omit --evidence-profile');
    if (flag === '--help') { config.help=true; continue; }
    if (flag === '--realtime') { config.realtime=true; continue; }
    if (flag === '--immersive') { config.immersive=true; continue; }
    if (flag === '--expanded') { config.expanded=true; continue; }
    if (!['--host','--port','--slots','--seed','--load','--origin','--mod','--profile','--scenario','--rules'].includes(flag)) throw new Error(`Unknown option ${flag}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    if (value.length>4096) throw new Error('Option value is too long');
    if (flag === '--mod') (config.mods??=[]).push(value);
    else if (flag === '--origin') config.origins.push(validOrigin(value));
    else if (['--port','--slots','--seed'].includes(flag)) {
      if (!/^\d+$/.test(value)) throw new Error(`Expected a whole number for ${flag}`);
      config[flag.slice(2)] = Number(value);
    } else config[flag.slice(2)] = value;
  }
  for (const [key,min,max] of [['port',0,65535],['slots',2,8],['seed',0,4294967295]]) if (!Number.isSafeInteger(config[key]) || config[key] < min || config[key] > max) throw new Error(`${key} must be ${min}..${max}`);
  if(config.rules!==undefined&&!['classic','living'].includes(config.rules))throw new Error('rules must be classic or living');
  return config;
}

async function localBytes(path,limit){
 if(typeof path!=='string'||!path||path.length>4096||/^[a-z]+:\/\//i.test(path))throw new Error('Expected an explicit local file');
 const file=await open(resolve(path),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const stat=await file.stat();if(!stat.isFile()||stat.size>limit)throw new Error('Local input is not a bounded regular file');const bytes=Buffer.alloc(limit+1);let size=0;while(size<=limit){const {bytesRead}=await file.read(bytes,size,bytes.length-size,null);if(!bytesRead)break;size+=bytesRead;}if(size>limit)throw new Error('Local input exceeded its byte limit');return bytes.subarray(0,size);}finally{await file.close();}
}
export async function loadServerCampaign(config){
 if(Object.hasOwn(config,'contractRevision'))throw new Error('Network contract revisions are unsupported');
 if(config.evidenceProfile!==undefined)throw new Error('Network evidence profiles are unsupported');
 if(config.load){if(config.profile||config.mods?.length||config.scenario||config.immersive||config.expanded||config.rules!==undefined)throw new Error('--load uses embedded definitions; do not combine it with content overrides');return CampaignServer.fromSave((await localBytes(config.load,16000000)).toString('utf8'));}
 let mods=[...(config.mods??[])],options={};
 if(config.profile){
  const profile=JSON.parse((await localBytes(config.profile,65536)).toString('utf8'));
  if(profile?.options&&Object.hasOwn(profile.options,'contractRevision'))throw new Error('Network contract revisions are unsupported');
  if(profile?.options&&Object.hasOwn(profile.options,'evidenceProfile'))throw new Error('Network evidence profiles are unsupported');
  if(!profile||Array.isArray(profile)||Object.keys(profile).sort().join(' ')!=='mods options'||!Array.isArray(profile.mods)||profile.mods.length>32||!profile.options||Array.isArray(profile.options)||Object.keys(profile.options).some(k=>!['scenario','historyMode','climate','rules'].includes(k)))throw new Error('Profile must contain only mods and core scenario options');
  if(profile.mods.some(p=>typeof p!=='string'||!p||p.length>4096||/^[a-z]+:/i.test(p)))throw new Error('Profile mods must be local paths');
  mods=[...profile.mods.map(p=>resolve(dirname(resolve(config.profile)),p)),...mods];options=profile.options;
 }
 if(mods.length>32)throw new Error('At most 32 local packs');const packs=[];
 for(const path of mods)packs.push(readContentPack(new Uint8Array(await localBytes(path,8*1024*1024))));
 if(config.scenario)options={...options,scenario:config.scenario};
 const rules=config.rules??options.rules;
 if(rules!==undefined&&!['classic','living'].includes(rules))throw new Error('rules must be classic or living');
 options={...options};delete options.rules;if(rules==='living')options.rules=rules;
 const content=resolveContent(packs);
 return new CampaignServer({slots:config.slots,seed:config.seed,options:{...options,content:config.expanded?expandedContent(frontierContent(bundledContent(content))):config.immersive?bundledContent(content):content}});
}
async function main() {
  const config = parseServerArgs(process.argv.slice(2));
  if (config.help) {
    console.log('Usage: node src/server.js [--host 127.0.0.1] [--port 4174] [--slots 2..8] [--seed 240] [--load region.json] [--mod pack.rmod] [--profile profile.json] [--scenario colony] [--rules classic|living] [--immersive|--expanded] [--origin http://127.0.0.1:4173] [--realtime]\nUse --immersive for the 1.8 catalogue (Ostia, Sicily), --expanded for the current catalogue (large frontier maps and waterfront works), and --rules living for Living mechanics (default: classic). Mixed rules and explicit evidenceProfile/contractRevision campaigns are unsupported in network mode. Keep the listener on a trusted LAN.');
    return;
  }
  const campaign = await loadServerCampaign(config);
  const server = createCampaignHttpServer({campaign,allowedOrigins:config.origins,realtime:config.realtime});
  server.on('error',error => { console.error(`Server error: ${error.code ?? 'STARTUP'}`); process.exitCode=1; });
  server.listen(config.port,config.host,() => console.log(`Ager Romanus trusted-LAN prototype listening on ${config.host}:${server.address().port}; clock ${config.realtime ? 'timer enabled (initially paused for new campaigns)' : 'manual'}.`));
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,() => server.close());
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch(error => { console.error(`Server startup failed: ${error.message}`); process.exitCode=1; });
