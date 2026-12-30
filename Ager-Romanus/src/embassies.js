import { consumeCommodity } from './logistics.js';
// Optional, once per campaign. Only a signed order changes the world. Dates,
// speakers, contracts and local choices are fiction. See the notes in each story.
import { localDay } from './local-weather.js';
import { townSupply, hasTownSupply } from './town-supply.js';
import { changeGroupWealth } from './society.js';
import { rememberHearing, reformed } from './residents.js';
import { governanceLevyIssue, plannedDilectus, departDilectus, republicanGovernance } from './republican-governance.js';
import { levy, market, river } from './story-acts.js';

export const STORY_ORDER = 'civic.story';
const interval = 8, grace = 16, opening = 90;
export const STORY_LIMIT = opening + 3*(interval+grace);
export function storyFor(w) {
  // A town with a constitution has matters of its own, each with an owner (src/polity/matters.js).
  if (w.constitution) return null;
  if (!w.civic?.roll || !hasTownSupply(w) || !republicanGovernance(w)) return null;
  // World-editor exports deliberately discard journals. Do not reopen a
  // story whose orders have already been baked into an authored origin.
  if (w.origin?.state.civic?.roll?.pleas.some(p=>p.kind==='story')) return null;
  if (w.startYearBCE===209 && ['alba-fucens-303','fregellae-209'].includes(w.options.scenario)) return levy;
  return ['colony','harbor','wartime-218'].includes(w.options.scenario) ? river : market;
}
const storyOrders = w => w.journal.filter(e => e.command.type===STORY_ORDER);

// Reading the calendar is cheap enough for the clock. Resolve terrain, weather
// and eligibility only when displaying or authorising an actual decision.
export function storyClock(w) {
  const story=storyFor(w);
  if (!story) return null;
  const orders=storyOrders(w), stage=orders.length, last=orders.at(-1);
  const ready=last ? last.day+interval : 0, due=last ? ready+grace : opening;
  const done=stage===story.acts.length;
  if (!stage && w.day>=opening) return null;
  return {story,orders,stage,ready,due,done,expired:!done && w.day>=due};
}
export function validStoryHistory(w) {
  let after=0;
  return storyOrders(w).every(({day,command:c},i) => {
    const legal=c.stage===i && day>=after && day<(i?after+grace:opening);
    after=day+interval;
    return legal;
  });
}
export function storyPage(w) {
  const clock=storyClock(w);
  if (!clock) return null;
  const {story,orders,stage,done,ready,expired}=clock;
  const choices=orders.map(e=>e.command.choice);
  const {sky}=localDay(w);
  const conditions={wet:sky==='rain'||sky==='storm',storm:sky==='storm',alba:w.options.scenario==='alba-fucens-303',supply:townSupply(w),
    // The first release had a baker here, too early for most of these towns (Pliny, Natural History 18.107).
    seller:reformed(w)?'dealer':'baker'};
  const past=orders.map(({day},i)=>{
    const act=story.acts[i](choices.slice(0,i),conditions);
    const {name,result}=act.options[choices[i]-1];
    return {day,name,result,title:act.title,art:act.art};
  });
  const page={...clock,past};
  if (done && story===levy) {
    const agrees=(choices[3]===3)===conditions.alba;
    page.comparison=(agrees?'Your district followed the colony. ':'Your district broke with the colony. ')+
      (conditions.alba?'Livy puts Alba among the twelve that refused. Five years later the Senate demanded extra infantry, cavalry and money.':
        'Livy names Marcus Sextilius of Fregellae as spokesman for the eighteen colonies that pledged their support.');
  }
  if (expired || done || w.day<ready) return page;
  const act=story.acts[stage](choices,conditions);
  for (const o of act.options) {
    if (o.service) o.men=plannedDilectus(w);
    o.issue=objection(w,o);
  }
  return {...page,act};
}

function objection(w,o) {
  if (!w.authority.spend) return 'Only the sitting magistrate can seal the order.';
  if (o.blocked) return o.blocked;
  if (o.service) {
    const reason=governanceLevyIssue(w,true);
    if (reason) return reason.message;
    if (w.levyDue) return 'Settle the outstanding levy first.';
  }
  if (o.wages && !workers(w)) return 'No free labourers are available.';
  if (w.treasury<o.coins+o.wages) return 'The treasury cannot cover the cost.';
  if (w.timber<(o.timber||0)) return 'The yards lack timber.';
  if (w.grain+(o.imports||0)<o.food+(o.service?200:0)) return 'The public store lacks grain.';
  return '';
}
const workers=w=>w.society.groups.find(g=>g.cohort===0 && g.count && g.legalCondition!=='enslaved');
export function storyIssue(w,c) {
  const page=storyPage(w);
  if (!page?.act || page.stage!==c.stage) return 'This decision is not before you.';
  return page.act.options[c.choice-1].issue;
}
export function signStory(w,c,ctx,release) {
  const {story,act}=storyPage(w), o=act.options[c.choice-1];
  w.treasury+=(o.income||0)-o.coins-o.wages;
  if (o.timber) { w.timber-=o.timber; consumeCommodity(w,'timber',o.timber); }
  if (o.wages) changeGroupWealth(w,workers(w).id,o.wages);
  if (o.imports) {
    w.grain+=o.imports;
    w.stats.imported+=o.imports;
    w.stats.grainLedger.imports+=o.imports;
  }
  if (o.food) release(w,o.food,'releases');
  if (o.service) departDilectus(w,ctx);
  for (const faction of w.factions) {
    const delta=faction.id==='people'?o.people:faction.id==='landowners'?o.council:0;
    faction.support=Math.max(0,Math.min(100,faction.support+delta));
  }
  rememberHearing(w,'story',act.title,o);
  ctx.refresh();
  ctx.report('politics',story.title+' · '+act.title,o.name+'. '+o.result,'significant');
}
