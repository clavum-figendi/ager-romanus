import {leanSeason} from './district.js';
import {supplyFault,townSupply} from './town-supply.js';
import {targetedRelief,provincialShare} from './civic-costs.js';
import {legalPopulations} from './legal-population.js';
import {reconcileSociety,advanceSociety,publishSociety} from './society.js';
import {weigh,householdCore} from './residents.js';

const CUT='Bread is not reaching the table';
// See provisions.rs. The two phases surround rents and secured installments.
// Use one reusable numeric buffer, including for estate stocks and bid results.
function accounts(w, buying) {
  const x=householdCore(), groups=w.society.groups, n=groups.length;
  const size=8+11*n+(buying ? w.estates.length*3+9*n : 0);
  const ptr=x.accounts(size);
  const view=()=>new Float64Array(x.memory.buffer,ptr,size), a=view();
  const ids=new Map(groups.map((g,i)=>[g.id,i])), legal=legalPopulations(w);
  const tie=[],claims=new Map();
  if(buying) {
    groups.map((_,i)=>i).sort((i,j)=>groups[i].id.localeCompare(groups[j].id)).forEach((i,rank)=>{tie[i]=rank;});
    for(const l of w.society.loans)if(l.status!=='paid')claims.set(l.borrower,(claims.get(l.borrower)??0)+l.principal);
  }
  let k=8;
  for(const [index,g] of groups.entries()) {
    a[k++]=g.cohort; a[k++]=legal&&g.legalCondition==='enslaved'?ids.get(g.controller):-1;
    a[k++]=tie[index]??0; a[k++]=g.count; a[k++]=g.wealth; a[k++]=g.debt;
    a[k++]=claims.get(g.id)??0; a[k++]=g.inventory; a[k++]=g.health; a[k++]=g.food; a[k++]=g.hungryMonths;
  }
  if(buying)for(const e of w.estates) {
    a[k++]=e.grain; a[k++]=e.seed; a[k++]=ids.get(w.society.tenures.find(t=>t.estate===e.id).owner);
  }
  return {x,a,view,groups,offset:k};
}
export function householdFoodMarket(w,{markets,well,report,context}) {
  reconcileSociety(w);
  const supply=townSupply(w), share=supply?.share??100, water=supply?supply.healthy:well;
  if(share<100&&!w.events.some(e=>e.title===CUT&&w.day-e.day<90))
    report('economy',CUT,supplyFault(supply)+' Homes get '+share+'% of the usual bread.','urgent');
  const priorShare=provincialShare(w),lean=leanSeason(w);
  {
    const {x,a,view,groups}=accounts(w,false);
    for(const c of w.cohorts)a[c.id]=c.count;
    a[4]=w.taxRate; a[5]=w.activeLevy; a[6]=w.baseLabor;
    x.settle_income(groups.length,!!markets,!!lean,w.options.difficulty==='hard');
    const out=view();
    for(let i=0;i<groups.length;i++)groups[i].wealth=out[12+11*i];
    w.stats.taxCollected+=out[0];
    w.treasury+=out[0]-(provincialShare(w)-priorShare);
  }
  publishSociety(w);
  advanceSociety(w,context);
  const {x,a,view,groups,offset}=accounts(w,true);
  a[0]=w.price; a[1]=w.ration?Math.min(w.grain,w.population*2):0; a[2]=share;
  x.settle_market(groups.length,w.estates.length,!!lean,!!water,!!targetedRelief(w));
  let out=view();
  const q=out[0], meals=[];
  if(q>0){
    w.grain-=q;w.stats.grainLedger.rations+=q;
    report('economy','Grain reaches households',q+' units transferred from the public reserve.');
  }
  for(let i=0;i<groups.length;i++){
    const j=offset+9*i;
    meals.push({g:groups[out[j]],need:out[j+1],fed:out[j+2],purchase:out[j+3],borrowed:out[j+4],
      limited:!!out[j+5],cut:!!out[j+6],access:out[j+7],leaving:out[j+8]});
  }
  // The scales use the pre-migration rolls. Census work can grow memory.
  weigh(w,meals);
  out=view();
  for(const {g,need,fed,purchase,borrowed,access,leaving} of meals) {
    w.stats.consumed+=fed;
    g.lastMarket={day:w.day,need,purchased:purchase,consumed:fed,borrowed,access};
    if(leaving)report('population','Households leave','Persistent hunger drives '+leaving+' residents away from '+g.name+'.','urgent');
  }
  for(let i=0;i<groups.length;i++){
    const g=groups[i],j=8+11*i;
    g.count=out[j]; g.wealth=out[j+1]; g.debt=out[j+2]; g.inventory=out[j+3];
    g.health=out[j+4]; g.food=out[j+5]; g.hungryMonths=out[j+6];
  }
  for(let i=0;i<w.estates.length;i++)w.estates[i].grain=out[8+11*groups.length+3*i];
  w.stats.householdImports+=out[1];
  publishSociety(w);
  w.health=Math.floor(w.cohorts.reduce((n,c)=>n+c.health*c.count,0)/Math.max(1,w.population));
}
