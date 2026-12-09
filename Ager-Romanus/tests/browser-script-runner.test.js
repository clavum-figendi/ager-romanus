import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runBrowserScript} from '../tools/browser-script-runner.mjs';
import {bounded} from './browser-multiplayer-fixture.mjs';

test('browser request waits reject by deadline and resolved waits clear their timer',async()=>{
 await assert.rejects(bounded(new Promise(()=>{}),'missing /join',20),/missing \/join timed out/);
 assert.equal(await bounded(Promise.resolve(42),'ready',20),42);
});
test('browser script runner reports success, failure and kills a TERM-resistant process tree',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'ager-browser-runner-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,'script.mjs'),pidFile=join(dir,'child.pid');
 await writeFile(file,'process.exit(0)');await runBrowserScript(file,{timeoutMs:3000});
 await writeFile(file,'process.exit(7)');await assert.rejects(runBrowserScript(file,{timeoutMs:3000}),/exited 7/);
 if(process.platform==='win32')return;
 await writeFile(file,`import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs';process.on('SIGTERM',()=>{});const p=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"]);writeFileSync(${JSON.stringify(pidFile)},String(p.pid));setInterval(()=>{},1000);`);
 await assert.rejects(runBrowserScript(file,{timeoutMs:1000,killGraceMs:50}),/timed out after 1000ms/);
 const pid=Number(await readFile(pidFile,'utf8'));
 // Linux can briefly retain a killed descendant as a zombie before PID 1 reaps it.
 const until=Date.now()+2000;
 while(true){
  try {const stat=await readFile(`/proc/${pid}/stat`,'utf8');if(stat.split(' ')[2]==='Z')break;}
  catch(error){if(error.code==='ENOENT')break;throw error;}
  assert.ok(Date.now()<until,'browser descendant survived the timeout');
  await new Promise(r=>setTimeout(r,20));
 }
});

test('optional browser receipts require real child execution and capture its output',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'ager-browser-receipt-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const previous=process.env.BROWSER_RECEIPT_DIR;process.env.BROWSER_RECEIPT_DIR=join(dir,'receipts');
 t.after(()=>{if(previous===undefined)delete process.env.BROWSER_RECEIPT_DIR;else process.env.BROWSER_RECEIPT_DIR=previous;});
 const file=join(dir,'receipt-probe.mjs'),marker=join(dir,'executed');
 await writeFile(file,`import {writeFileSync} from 'node:fs';writeFileSync(${JSON.stringify(marker)},'executed');console.log('actual child receipt probe');`);
 await runBrowserScript(file,{timeoutMs:3000});
 assert.equal(await readFile(marker,'utf8'),'executed');
 const receipt=JSON.parse((await readFile(join(dir,'receipts','checks.jsonl'),'utf8')).trim());
 assert.equal(receipt.status,'PASS');assert.equal(receipt.exitCode,0);assert.equal(receipt.file,file);assert.match(receipt.fixtureSHA256,/^[a-f0-9]{64}$/);
 assert.match(await readFile(join(dir,'receipts','receipt-probe.mjs.log'),'utf8'),/actual child receipt probe/);
});
