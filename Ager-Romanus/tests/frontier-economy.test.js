import test from 'node:test';
import assert from 'node:assert/strict';
import {ECONOMY_REVISION,initializeEconomy,validateEconomyOptions,validateEconomy,validateEconomyCommand,executeEconomyCommand,advanceEconomy,economyNavigationProfile} from '../src/frontier-economy.js';
import {economyPanel,economyCommandFromFields} from '../src/frontier-economy-ui.js';
const fresh=(profile='fluvial')=>{const w={day:0,treasury:3200,options:{scenario:profile==='coastal'?'cosa-218':profile==='inland'?'fregellae-209':'colony',economyRevision:ECONOMY_REVISION},weather:'fair',map:{tiles:[{building:{type:'landing',progress:100,condition:100}}]},routes:[{id:7,type:profile==='coastal'?'sea':'river',open:true,condition:100,closedUntil:0}],authority:{spend:true,trade:true},...(profile==='fluvial'?{geography:{atlasId:'ostia-castrum'}}:{})};initializeEconomy(w);validateEconomy(w);return w;};
const act=(w,type,data={})=>{const r=executeEconomyCommand(w,{type:'economy.'+type,...data});assert.equal(r.ok,true,r.message);validateEconomy(w);};
const days=(w,n)=>{for(let i=0;i<n;i++){w.day++;advanceEconomy(w);validateEconomy(w);}};
test('absence is a no-op, invalid revisions rejected, and one-time new campaign allocation is explicit',()=>{
 const w={day:0,treasury:3200,options:{}};initializeEconomy(w);assert.equal(w.treasury,3200);assert.equal(validateEconomy(w),true);assert.equal(Object.hasOwn(w,'economy'),false);
 assert.throws(()=>validateEconomyOptions({economyRevision:'latest'}));const f=fresh();assert.equal(f.treasury,2600);assert.equal(f.economy.cash.home,600);assert.throws(()=>initializeEconomy(f));
});
test('finite seed to tended harvest to thresh/dehusk to mill to bread to daily consumption',()=>{
 const w=fresh();days(w,211);act(w,'sow',{plot:0});assert.equal(w.economy.stores.home.emmer,10);act(w,'tend',{plot:0});assert.equal(w.economy.stores.home.manure,7);
 assert.equal(validateEconomyCommand(w,{type:'economy.harvest',plot:0}).ok,false);days(w,269);act(w,'harvest',{plot:0});assert.equal(w.economy.stores.home.emmer,32);
 act(w,'process',{recipe:'thresh',batches:2});assert.equal(w.economy.stores.home.cleanedEmmer,0);days(w,2);assert.equal(w.economy.stores.home.cleanedEmmer,6);
 act(w,'process',{recipe:'mill',batches:2});days(w,1);act(w,'process',{recipe:'bake',batches:2});assert.equal(w.economy.stores.home.bread,0);days(w,1);assert.equal(w.economy.stores.home.bread,8);
 act(w,'ration',{commodity:'bread',quantity:3});days(w,4);assert.equal(w.economy.stores.home.bread,0);assert.equal(w.economy.eaten.bread,8);assert.equal(w.economy.meals,8);
 assert.equal(validateEconomyCommand(w,{type:'economy.sow',plot:0}).ok,false);
});
test('all crop harvests have planting, calendar and downstream physical transformations',()=>{
 const w=fresh();act(w,'sow',{plot:3});act(w,'sow',{plot:4});days(w,241);for(let i=0;i<3;i++)act(w,'sow',{plot:i});days(w,239);for(let i=0;i<5;i++)act(w,'harvest',{plot:i});
 assert.ok(w.economy.stores.home.beans>12);act(w,'eat',{commodity:'beans',quantity:3});
 for(const recipe of ['press','ferment','millBarley'])act(w,'process',{recipe,batches:1});assert.equal(w.economy.stores.home.oil,0);days(w,10);assert.equal(w.economy.stores.home.oil,2);assert.equal(w.economy.stores.home.wine,3);
 act(w,'eat',{commodity:'oil',quantity:2});act(w,'eat',{commodity:'wine',quantity:3});
});
test('hay/barley feeding pays real inputs before milk/manure, milk+salt becomes cheese; no feed means no production',()=>{
 const w=fresh(),e=w.economy;act(w,'husbandry');assert.equal(e.stores.home.hay,73);assert.equal(e.stores.home.barley,21);assert.equal(e.stores.home.milk,0);
 days(w,10);assert.equal(e.stores.home.milk,10);act(w,'process',{recipe:'cheese',batches:2});assert.equal(e.stores.home.milk,2);assert.equal(e.stores.home.salt,10);days(w,2);assert.equal(e.stores.home.cheese,6);act(w,'eat',{commodity:'cheese',quantity:6});
 for(let i=0;i<7;i++){act(w,'husbandry');days(w,10);}assert.equal(validateEconomyCommand(w,{type:'economy.husbandry'}).ok,false);const milk=e.stores.home.milk;days(w,30);assert.equal(e.stores.home.milk,milk);
});
test('slaughter removes surviving animals permanently, spring wool once per year',()=>{
 const w=fresh();act(w,'slaughter',{species:'pigs',quantity:3});assert.equal(w.economy.animals.pigs,0);assert.equal(w.economy.stores.home.meat,24);assert.equal(validateEconomyCommand(w,{type:'economy.slaughter',species:'pigs',quantity:1}).ok,false);
 days(w,120);act(w,'shear');assert.equal(w.economy.stores.home.wool,8);assert.equal(validateEconomyCommand(w,{type:'economy.shear'}).ok,false);act(w,'eat',{commodity:'meat',quantity:10});
});
test('river catch reserves finite ecology then lands, preservation waits, no repeat boat reservation',()=>{
 const w=fresh();act(w,'fish',{boat:'riverboat',quantity:12});assert.equal(w.economy.fishRemaining,168);assert.equal(w.economy.stores.home.fish,0);assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'riverboat',quantity:4}).ok,false);days(w,1);assert.equal(w.economy.stores.home.fish,0);days(w,1);assert.equal(w.economy.stores.home.fish,12);
 act(w,'process',{recipe:'saltFish',batches:4});days(w,2);act(w,'eat',{commodity:'saltedFish',quantity:12});
 for(let i=0;i<4;i++){act(w,'fish',{boat:'riverboat',quantity:40});days(w,2);}act(w,'fish',{boat:'riverboat',quantity:8});days(w,2);assert.equal(w.economy.fishRemaining,0);assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'riverboat',quantity:1}).ok,false);
});
test('river directional trade reserves cash and cargo; downstream arrival precedes upstream and boat return',()=>{
 const w=fresh(),e=w.economy,home=e.stores.home.barley;
 act(w,'sail',{boat:'riverboat',direction:'buy',commodity:'barley',quantity:10});assert.equal(e.stores.river.barley,70);assert.equal(e.stores.home.barley,home);assert.equal(e.cash.home,575);
 days(w,3);assert.equal(e.stores.home.barley,home);days(w,1);assert.equal(e.stores.home.barley,home+10);assert.equal(e.cash.river,920);assert.notEqual(e.boats[0].mission,null);days(w,8);assert.equal(e.boats[0].mission,null);
 const cash=e.cash.home;act(w,'sail',{boat:'riverboat',direction:'sell',commodity:'barley',quantity:10});assert.equal(e.cash.home,cash-5);days(w,7);assert.equal(e.cash.home,cash-5);days(w,1);assert.equal(e.cash.home,cash+15);assert.equal(e.stores.river.barley,80);days(w,4);assert.equal(e.boats[0].mission,null);
});
test('Cosa cabotage has staged calls, held subsequent legs, single arrival and vessel return; Fregellae cannot sail',()=>{
 const w=fresh('coastal');assert.equal(economyNavigationProfile(w),'coastal');assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'coaster',quantity:3}).ok,false);days(w,30);
 act(w,'sail',{boat:'coaster',direction:'buy',commodity:'salt',quantity:20});days(w,3);assert.equal(w.economy.voyages[0].node,'roadstead');w.weather='storm';days(w,8);assert.equal(w.economy.voyages[0].status,'held');assert.equal(w.economy.stores.home.salt,12);w.weather='fair';days(w,1);assert.equal(w.economy.voyages[0].node,'coastal-call');days(w,3);assert.equal(w.economy.stores.home.salt,32);days(w,9);assert.equal(w.economy.voyages.length,0);assert.equal(w.economy.stores.home.salt,32);
 const inland=fresh('inland');for(const boat of ['riverboat','coaster'])assert.equal(validateEconomyCommand(inland,{type:'economy.fish',boat,quantity:1}).ok,false);
});
test('closed schemas, authority, stock/cash conservation and cross-reference tampering rejected',()=>{
 const w=fresh();assert.equal(validateEconomyCommand(w,{type:'economy.sow',plot:0,surprise:true}).ok,false);w.authority.spend=false;assert.equal(validateEconomyCommand(w,{type:'economy.sow',plot:0}).ok,false);w.authority.spend=true;
 const mutate=fn=>{const x=structuredClone(w);fn(x.economy);assert.throws(()=>validateEconomy(x));};mutate(e=>e.stores.home.salt++);mutate(e=>e.cash.home++);mutate(e=>e.fishRemaining++);mutate(e=>e.animals.goats++);mutate(e=>e.plots[0].due=10);mutate(e=>e.boats[0].mission=3);mutate(e=>e.stores.home.extra=1);
 act(w,'sail',{boat:'riverboat',direction:'buy',commodity:'barley',quantity:10});const x=structuredClone(w);x.economy.voyages[0].node='teleport';assert.throws(()=>validateEconomy(x));
});
test('pending crop/processing/freight survives JSON persistence; command/day replay is deterministic',()=>{
 const w=fresh(),tape=[];const command=(a,d={})=>{act(w,a,d);tape.push(['command',a,d]);};const tick=n=>{days(w,n);tape.push(['days',n]);};
 tick(211);command('sow',{plot:0});command('husbandry');command('sail',{boat:'riverboat',direction:'buy',commodity:'barley',quantity:10});tick(1);
 const restored=JSON.parse(JSON.stringify(w));validateEconomy(restored);tick(268);days(restored,268);assert.deepEqual(restored,w);command('harvest',{plot:0});command('process',{recipe:'thresh',batches:2});tick(1);
 const pending=JSON.parse(JSON.stringify(w));days(pending,5);days(w,5);assert.deepEqual(pending,w);tape.push(['days',5]);
 const replay=fresh();for(const [kind,a,d]of tape)kind==='days'?days(replay,a):act(replay,a,d);assert.deepEqual(replay,w);
});
test('real landing completion and matching open route gate departure and revalidate cargo in transit',()=>{
 const w=fresh();w.map.tiles[0].building.progress=90;
 assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'riverboat',quantity:4}).ok,false);
 w.map.tiles[0].building.progress=100;w.routes[0].open=false;
 assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'riverboat',quantity:4}).ok,false);
 w.routes[0].open=true;act(w,'fish',{boat:'riverboat',quantity:4});w.routes[0].closedUntil=5;days(w,4);
 assert.equal(w.economy.stores.home.fish,0);assert.equal(w.economy.voyages[0].status,'held');days(w,1);assert.equal(w.economy.stores.home.fish,4);
 w.routes[0].type='sea';assert.equal(validateEconomyCommand(w,{type:'economy.fish',boat:'riverboat',quantity:4}).ok,false);
});
test('UI has real command fields, evidence and profile limits; parser retains string vessel IDs',()=>{
 const w=fresh(),before=JSON.stringify(w);const html=economyPanel(w);assert.equal(JSON.stringify(w),before,'panel is read-only');for(const text of ['data-economy-command="sow"','data-economy-command="process"','data-economy-command="fish"','data-economy-command="sail"','data-economy-command="eat"','Cato','Varro','class="crop-year"','emmer','River navigation'])assert.ok(html.includes(text),text);
 assert.deepEqual(economyCommandFromFields('fish',{boat:'riverboat',quantity:'4'}),{type:'economy.fish',boat:'riverboat',quantity:4});assert.throws(()=>economyCommandFromFields('fish',{boat:'riverboat',quantity:'NaN'}));assert.ok(!economyPanel(fresh('inland')).includes('data-economy-command="sail"'));
});
