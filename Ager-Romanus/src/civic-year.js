// New campaigns only. Local accountability is a reconstruction, not an
// attested scorecard. No draws on the election stream, no imported ballots.
import {formations} from './encounter.js';
import {cases} from './local-cases.js';
import {promiseDeadline,pledgeStatus} from './public-promise.js';
import {foodSummary} from './food-summary.js';
import {beginRoll,validateRoll,anniversaries,rememberHearing,recallPlea,settleNote} from './residents.js';
import {hasGames,gamesDay,gamesDuty,gamesPurse,warnGames,fineGames} from './games.js';
import {contioDay} from './contio.js';
/** The rule sets that hold everything since the games came in. */
export const CIVIC_REVISION='civic-v7';
export const latest=v=>v===CIVIC_REVISION;
const civicVersion=latest;
export const appointed=w=>civicVersion(w?.options?.civicRevision)&&!w.constitution&&w.options.scenario==='tarraco-218'&&w.society?.primaryOffice==='tarraco-prefecture';
export function beginCivic(w,options){
 if(!Object.hasOwn(options,'civicRevision'))return;
 if(!civicVersion(options.civicRevision)||options.settlementRevision!=='settlement-v6')throw new Error('Unknown or incompatible civic revision');
 w.options.civicRevision=options.civicRevision;
 w.civic={marks:0,review:null,answers:[null,null],legacy:null,watch:{formation:'line',morale:60,last:null,day:null}};
 beginRoll(w);
}
export function appraisalScore(w,rules){
 if(!rules)return appraisal(w).score;
 const trust=w.neighbors.reduce((sum,n)=>sum+n.trust,0)/w.neighbors.length;
 return rules.civic_appraisal(w.grain,foodSummary(w),trust,w.treasury,!!w.settlement.world.arrears);
}
export function appraisal(w){
 const trust=w.neighbors.reduce((sum,n)=>sum+n.trust,0)/w.neighbors.length;
 const rows=[['Depot',Math.min(30,Math.floor(w.grain/80)),30,'2,400 grain'],
  ['Households',Math.floor(foodSummary(w)/5),20,'100% fed'],
  ['Local relations',Math.floor(trust/5),20,'neighbour trust'],
  ['Accounts',Math.min(20,Math.floor(w.treasury/75)),20,'1,500 coins'],
  ['Obligations',w.settlement.world.arrears?0:10,10,'no arrears']];
 const score=rows.reduce((n,r)=>n+Math.max(0,r[1]),0),days=w.day-w.society.offices[0].termStart;
 return {rows,score,average:days?Math.floor(w.civic.marks/days):score};
}
export function review(w,office,ctx){
 const score=appraisal(w).average,renewed=score>=60,returning=office.holder!==w.society.player;
 w.civic.review={day:w.day,score};w.civic.marks=0;
 office.holder=renewed?w.society.player:'fabia';
 const title=renewed?(returning?'Commission restored':'Commission renewed'):(returning?'Recall upheld':'Prefect recalled');
 ctx.report?.('politics',title,`The commander rates the depot ${score}/100 over the year. `+(renewed?'Your house has charge of Tarraco.':'A replacement takes charge until the next review.'),renewed?'significant':'urgent');
}
export function validateCivic(w,requireState,int,record,baseline){
 if(!Object.hasOwn(w.options,'civicRevision'))return requireState(!Object.hasOwn(w,'civic'),'unexpected civic state');
 requireState(civicVersion(w.options.civicRevision)&&w.options.settlementRevision==='settlement-v6','civic revision');
 record(w.civic,'marks review answers legacy watch'+' roll');
 validateRoll(w,requireState,int,record);
 const g=w.civic.watch;record(g,'formation morale last day');
 const order=w.journal.findLast(e=>e.command.type==='civic.watch');

  requireState(typeof g.formation==='string'&&Object.hasOwn(formations,g.formation)&&(baseline||g.formation===(order?.command.formation??w.origin?.state?.civic?.watch?.formation??'line'))&&int(g.morale,0,100),'watch record');
  requireState(g.last===null?g.day===null&&g.morale===60:['held','retreat','withdraw'].includes(g.last)&&int(g.day,1,w.day),'watch result');
 validateHearing(w,requireState,int,record,baseline);
 const {review:r,marks}=w.civic;
 if(!appointed(w))return requireState(r===null&&marks===0,'unappointed review');
 const o=w.society.offices[0];
 requireState(w.society.elections.length===0&&int(marks,0,(w.day-o.termStart)*100)&&o.nextElection>w.day,'commission service');
 if(r===null)return requireState(!o.termStart&&o.holder===w.society.player,'missing review');
 record(r,'day score');requireState(r.day===o.termStart&&int(r.day,1,w.day)&&int(r.score,0,100)&&o.holder===(r.score>=60?w.society.player:'fabia'),'commission record');
}
const dates=[[20,50],[80,110]];
const localCase=w=>w.constitution?null:Object.hasOwn(cases,w.options.scenario)?cases[w.options.scenario]:null;
export function hearing(w){
 const entry=localCase(w);if(!w.civic||!entry)return null;
 const [first,second]=w.civic.answers;
 const stage=first===null?1:2,[open,due]=dates[stage-1];
 if(w.day<open||w.day>=due||second!==null)return null;
 const [title,contract,relief,backers,workers,fee]=entry;
 const choice=(name,coins,aid,food,people,council)=>({name,coins,aid,food,people,council});
 // The first hearing creates a constituency. Changing sides now costs it goodwill.
 const choices=stage===1?[choice(contract,Math.max(0,-fee),Math.max(0,fee),0,-3,6),choice(relief,0,0,160,6,-3)]:
  [choice(first===1?'Pay for public oversight':first===2?'Fund a public hearing':'Reopen the records',first===1?150:230,0,0,first===1?6:4,first===1?-2:2),
   choice('Leave the settlement to the landowners',0,0,0,first===2?-8:-4,5)];
 return {stage,due,title:stage===1?title:first===1?backers:first===2?workers:'An unanswered case · '+title,choices};
}
export function objection(w,c){
 const h=hearing(w);if(h?.stage!==c.stage)return 'This hearing is closed.';
 if(!w.authority.spend)return 'The public account is in other hands.';
 const k=h.choices[c.choice-1];
 return w.grain<k.aid+k.food?'Not enough grain.':w.treasury<k.coins?'Not enough coins.':null;
}
function support(w,people,council){
 for(const f of w.factions){const n=f.id==='people'?people:f.id==='landowners'?council:0;f.support=Math.max(0,Math.min(100,f.support+n));}
}
export function answerHearing(w,c,ctx,release){
 const h=hearing(w),k=h.choices[c.choice-1];
 w.treasury-=k.coins;w.grain-=k.aid;w.stats.grainLedger.aid+=k.aid;w.stats.grainExported+=k.aid;
 if(k.food)release(w,k.food,'releases');
 rememberHearing(w,'local-hearing',h.title,k);
 support(w,k.people,k.council);w.civic.answers[c.stage-1]=c.choice;
 ctx.report('politics',h.title,k.name+' · '+effectText(k),'significant');
}
export function effectText(k){
 const signed=n=>n>0?'+'+n:String(n);
 return [k.coins?`${k.coins} coins`:k.aid?`${k.aid} grain sent`:k.food?`${k.food} grain shared`:'No charge',`Households ${signed(k.people)}`,`Council ${signed(k.council)}`].join(' · ');
}
export function civicDay(w,ctx){
 anniversaries(w,ctx);
 if(hasGames(w)){gamesDay(w,ctx);contioDay(w,ctx);}
 const g=w.civic.watch;
 if(w.day%30===0&&g.day!==w.day&&!w.settlement.world.threats.length)g.morale+=Math.sign(60-g.morale)*Math.min(3,Math.abs(60-g.morale));
 if(!localCase(w))return;
 for(const [i,[start,end]] of dates.entries()){
  if(start===w.day)ctx.report('politics',hearing(w).title,'Open Goals to give judgment within 30 days.','significant');
  if(end===w.day&&w.civic.answers[i]===null){
   lapseHearing(w,ctx,i,-3);
  }
 }
 if(w.day===promiseDeadline(w))recordLegacy(w,ctx);
}
function recordLegacy(w,ctx){
  const o=w.society.offices[0];
  w.civic.legacy={day:w.day,fed:foodSummary(w),coins:w.treasury,population:w.population,held:o.holder===w.society.player||(!appointed(w)&&w.society.elections.filter(e=>e.office===o.id).at(-1)?.ballots[1]?.actor===w.society.player)};
  ctx.report('politics',localCase(w)[0],epilogue(w),'significant');
}

// Live state and presentation effects for the engine’s clock. Read the roll after
// the day's events: births, deaths and orders can change it during a batch.
export function civicBindings(w,ctx){
 const plea=i=>w.civic.roll.pleas[i],note=i=>w.civic.roll.notes[i];
 return {
  plea_count:()=>w.civic.roll.pleas.length,
  plea_day:i=>plea(i).day,
  plea_mood:i=>plea(i).mood,
  household:i=>plea(i).kind.startsWith('household-'),
  reversed:i=>plea(i).kind==='harvest'&&!w.ration||plea(i).kind==='woodland'&&!w.conserve,
  recall:(i,delta,reversed)=>recallPlea(w,ctx,plea(i),delta,reversed),
  note_count:()=>w.civic.roll.notes.length,
  balance:i=>note(i).balance,
  due:i=>note(i).due,
  treasury:()=>w.treasury,
  settle:(i,paid,trust,report)=>settleNote(w,ctx,note(i),paid,trust,report),
  games_due:()=>{const duty=gamesDuty(w);return duty&&!duty.given?duty.due:-1;},
  family_wealth:()=>gamesPurse(w).wealth,
  games_warning:()=>warnGames(ctx),
  games_fine:(...args)=>fineGames(w,ctx,...args),
  speech:since=>contioDay(w,ctx,since),
  watch:()=>w.civic.watch.day===w.day||w.settlement.world.threats.length?-1:w.civic.watch.morale,
  morale:value=>{w.civic.watch.morale=value;},
  has_case:()=>!!localCase(w),
  hearing:()=>ctx.report('politics',hearing(w).title,'Open Goals to give judgment within 30 days.','significant'),
  unanswered:i=>w.civic.answers[i]===null,
  lapse:(i,penalty)=>lapseHearing(w,ctx,i,penalty),
  deadline:()=>promiseDeadline(w),
  legacy:()=>recordLegacy(w,ctx),
 };
}
function lapseHearing(w,ctx,i,penalty){
 rememberHearing(w,'local-hearing',localCase(w)[0],null);
 w.civic.answers[i]=0;support(w,penalty,penalty);
 ctx.report('politics','The petition lapses','Households and council each lose 3 goodwill.','significant');
}
export function epilogue(w){
 const l=w.civic?.legacy;if(!l)return '';
 const [a,b]=w.civic.answers,entry=localCase(w);
 const fate=!l.held?(appointed(w)?'A recalled prefect':'A house out of office'):l.fed<80?'Hunger overshadows the settlement':!l.coins?'An empty treasury':w.promise?.values&&!pledgeStatus(w,w.promise.pledge).kept?'A broken promise':b===1?'The public account prevails':b===2?'The great estates prevail':'A dispute left open';
 return `${fate} · ${entry[0]}. ${a?entry[a]:'No initial relief'}. ${b===1?'The town paid for a public settlement.':b===2?'The landowners claimed the credit.':'The hearing lapsed.'}`;
}
function validateHearing(w,check,int,record,baseline){
 const {answers,legacy}=w.civic,active=!!localCase(w);
 check(Array.isArray(answers)&&answers.length===2,'hearing register');
 for(const [i,[start,end]] of dates.entries()){
  if(baseline){
   const a=answers[i];
   check(!active||w.day<start?a===null:(int(a,1,2)||a===(w.day>=end?0:null)),'authored hearing timeline');
   continue;
  }
  const cmds=w.journal.filter(e=>e.command.type==='civic.answer'&&e.command.stage===i+1);
  check(cmds.length<=1&&cmds.every(e=>active&&e.day>=start&&e.day<end),'hearing timeline');
  const recorded=w.origin?.state?.civic?.answers?.[i];
  check(recorded==null||!cmds.length,'duplicate case');
  check(answers[i]===(recorded??cmds[0]?.command.choice??(active&&w.day>=end?0:null)),'hearing record');
 }
 const day=promiseDeadline(w);
 if(!active||w.day<day)return check(legacy===null,'premature legacy');
 record(legacy,'day fed coins population held');check(legacy.day===day&&int(legacy.fed,0,100)&&int(legacy.coins)&&int(legacy.population)&&typeof legacy.held==='boolean','closing record');
}
