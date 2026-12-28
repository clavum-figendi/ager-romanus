import {scheduleChecks} from './browser-schedule.mjs';
import {spawn} from 'node:child_process';
import {runBrowserScript} from './browser-script-runner.mjs';
import {buildGame} from './build.mjs';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
// Offline journeys exercise this exact source snapshot, never a stale dist.
await buildGame();
process.env.JOURNEY_OUTPUT ||= resolve('artifacts/contracts-keyboard');
await mkdir(process.env.JOURNEY_OUTPUT,{recursive:true});
let server;
if(process.argv.includes('--reuse')){const r=await fetch('http://127.0.0.1:4173/index.html',{signal:AbortSignal.timeout(10000)});if(!r.ok||!(await r.text()).includes('Ager Romanus'))throw new Error('The reused port is not the game server');}
else{server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:'4173'},stdio:['ignore','pipe','inherit']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{server.kill();reject(new Error('Static server startup timed out'));},10000);server.stdout.on('data',data=>{if(data.toString().includes('Ager Romanus at')){clearTimeout(timer);resolve();}});server.on('error',error=>{clearTimeout(timer);reject(error);});server.on('exit',code=>{clearTimeout(timer);reject(new Error('Static server exited '+code));});});}
const scripts=['browser.mjs','decisions.browser.mjs','content.browser.mjs','content-security.browser.mjs','society.browser.mjs','logistics.browser.mjs','animals.browser.mjs','editor.browser.mjs','extensions.browser.mjs','extension-import-race.browser.mjs','renderer.browser.mjs','typography.browser.mjs','ui-smoke.browser.mjs','join-diagnosis.browser.mjs','keyboard-and-legend.browser.mjs','client-flows.browser.mjs','multiplayer.browser.mjs','multiplayer-expanded.browser.mjs','multiplayer-content.browser.mjs','offline.browser.mjs','immersion-city.browser.mjs','immersion-atlas.browser.mjs','immersion-detail.browser.mjs','immersion-editor.browser.mjs','soundscape-immersion.browser.mjs','scene-renderer.browser.mjs','scene-performance.browser.mjs','scene-previews.browser.mjs'];
scripts.push('lives.browser.mjs','embassies.browser.mjs','title-effects.browser.mjs','quiet-town.browser.mjs','magistrate.browser.mjs','street-news.browser.mjs','distribution.browser.mjs');
scripts.push('client-journey.browser.mjs','client-journey-gaps.browser.mjs','presentation-regressions.browser.mjs','presentation-details.browser.mjs');
scripts.push('localization.browser.mjs','every-opening.browser.mjs','every-answer.browser.mjs','kept-town.browser.mjs','scene-fallback-motion.browser.mjs','guided-year.browser.mjs','stage.browser.mjs','board-games.browser.mjs','coram.browser.mjs','journeys.browser.mjs');
scripts.push('audio-pack.browser.mjs','situation-sounds.browser.mjs','situation-scenes.browser.mjs','encounter.browser.mjs','civic-year.browser.mjs','country-clock.browser.mjs','mobile-hud.browser.mjs');
scripts.push('works-impact.browser.mjs','build-planner.browser.mjs','input-preservation.browser.mjs','shared-ui.browser.mjs','route-confirm.browser.mjs','imported-art.browser.mjs','imported-art.offline.mjs');
scripts.push('scene-static-batches.browser.mjs','walk.browser.mjs','interior.browser.mjs','inquest.browser.mjs','convoy.browser.mjs','lookout.browser.mjs','weather-fields.browser.mjs','signals.browser.mjs','water-service.browser.mjs','market-day.browser.mjs','night-watch.browser.mjs','field-office.browser.mjs');
scripts.push('territory-targets.browser.mjs','office-navigation.browser.mjs','campaign-close.browser.mjs','walk-stick.browser.mjs','civic-costs.browser.mjs');
scripts.push('city-picture.browser.mjs','hinterland-browser.mjs','territory-integration-browser.mjs','regional.browser.mjs','territory-region-integration.browser.mjs');
scripts.push('living-offline.browser.mjs','layout.browser.mjs','one-country.browser.mjs','street-rounds.browser.mjs','first-light.browser.mjs','business-clock.browser.mjs','live-opening.browser.mjs');
scripts.push('sicily-browser.mjs','evidence-ui.browser.mjs');
scripts.push('contracts-keyboard.browser.mjs','public-projects.browser.mjs','forced-recovery.browser.mjs','all-campaigns-offline.browser.mjs');
scripts.push('civic-intro.browser.mjs','hinterland-rich-browser.mjs','frontiers-integrated.browser.mjs');
scripts.push('rust-core.browser.mjs','towns-trades.browser.mjs','geography.browser.mjs','story.browser.mjs','world.browser.mjs','map-ui.browser.mjs','lessons.browser.mjs','first-year.browser.mjs','flows-undo.browser.mjs','markets.browser.mjs','house-calendar.browser.mjs');
// With --keep-going a failing check does not end the run: every check is tried and the failures are listed at the
// end, so one stale test cannot hide the state of the ninety behind it. Without it the first failure stops the run.
const keepGoing=process.argv.includes('--keep-going'),failed=[];
try{await scheduleChecks(scripts, async file => {console.log('\nBROWSER CHECK '+file);try{await runBrowserScript('tests/'+file,{timeoutMs:file==='client-flows.browser.mjs'?900000:600000});}catch(error){if(!keepGoing)throw error;failed.push(file);console.error('FAILED '+file+': '+String(error?.message??error).split('\n')[0]);}}, Number(process.env.AGER_BROWSER_JOBS ?? 1));
 if(failed.length){console.error('\n'+failed.length+' of '+scripts.length+' browser checks failed:\n  '+failed.join('\n  '));process.exitCode=1;}else console.log('\nAll '+scripts.length+' browser checks passed.');}
finally{if(server&&server.exitCode===null&&server.signalCode===null)await new Promise(resolve=>{server.once('exit',resolve);server.kill();});}
