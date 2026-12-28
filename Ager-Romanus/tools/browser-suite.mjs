import {scheduleChecks} from './browser-schedule.mjs';
import {spawn} from 'node:child_process';
import {runBrowserScript} from './browser-script-runner.mjs';
import {buildGame} from './build.mjs';
import {mkdir,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
// Offline journeys exercise this exact source snapshot, never a stale dist.
await buildGame();
process.env.JOURNEY_OUTPUT ||= resolve('artifacts/contracts-keyboard');
await mkdir(process.env.JOURNEY_OUTPUT,{recursive:true});
let server;
if(process.argv.includes('--reuse')){const r=await fetch('http://127.0.0.1:4173/index.html',{signal:AbortSignal.timeout(10000)});if(!r.ok||!(await r.text()).includes('Ager Romanus'))throw new Error('The reused port is not the game server');}
else{server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:'4173'},stdio:['ignore','pipe','inherit']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{server.kill();reject(new Error('Static server startup timed out'));},10000);server.stdout.on('data',data=>{if(data.toString().includes('Ager Romanus at')){clearTimeout(timer);resolve();}});server.on('error',error=>{clearTimeout(timer);reject(error);});server.on('exit',code=>{clearTimeout(timer);reject(new Error('Static server exited '+code));});});}
// Every check in tests/. The long ones come last.
const LONG=['every-opening.browser.mjs','all-campaigns-offline.browser.mjs','client-flows.browser.mjs'];
const scripts=[...(await readdir('tests')).filter(f=>/(browser|offline)\.mjs$/.test(f)&&!LONG.includes(f)).sort(),...LONG];
// With --keep-going a failing check does not end the run: every check is tried and the failures are listed at the
// end, so one stale test cannot hide the state of the ninety behind it. Without it the first failure stops the run.
const keepGoing=process.argv.includes('--keep-going'),failed=[];
try{await scheduleChecks(scripts, async file => {console.log('\nBROWSER CHECK '+file);try{await runBrowserScript('tests/'+file,{timeoutMs:file==='client-flows.browser.mjs'?900000:600000});}catch(error){if(!keepGoing)throw error;failed.push(file);console.error('FAILED '+file+': '+String(error?.message??error).split('\n')[0]);}}, Number(process.env.AGER_BROWSER_JOBS ?? 1));
 if(failed.length){console.error('\n'+failed.length+' of '+scripts.length+' browser checks failed:\n  '+failed.join('\n  '));process.exitCode=1;}else console.log('\nAll '+scripts.length+' browser checks passed.');}
finally{if(server&&server.exitCode===null&&server.signalCode===null)await new Promise(resolve=>{server.once('exit',resolve);server.kill();});}
