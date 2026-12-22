import {leanSeason} from './district.js';
import {supplyFault,townSupply} from './town-supply.js';
import {targetedRelief,provincialShare} from './civic-costs.js';
import {legalPopulations} from './legal-population.js';
import {clamp} from './kernel.js';
import {allocate,reconcileSociety,advanceSociety,publishSociety} from './society.js';

// Monthly earnings per hundred households, by stratum: labourers, smallholders, artisans, landed. A labourer's family earns a
// little more than its bread at an ordinary price (3 grain a month at 100): Cato's hired hands and the 12 asses a day of
// Cicero's day labourer (Pro Roscio Comoedo 28) against three sesterces a modius of wheat (Verr. 2.3.163). The landed live
// on their harvests and rents, not on a wage. Markets add a tenth to a labourer's earnings.
const WAGES=Object.freeze([420,200,500,400]);
const CUT='Bread is not reaching the table';
/** Share of the labourers' wage paid by the landed who hire them. */
const HIRED=70;
/** Cash a household keeps in hand, by stratum, before it spends: some months of bread for the poor, more for the rich. */
const RESERVE=Object.freeze([12,20,60,400]);
// Contracts-only market. Roots publish detail, never a second set of buyers.
import {weigh} from './residents.js';
export function householdFoodMarket(w,{markets,well,buyFood,report,context}){
 reconcileSociety(w);
 const groups=w.society.groups,settlements=[],creditor=groups.find(g=>g.cohort===3);
 const supply=townSupply(w),share=supply?.share??100,water=supply?supply.water===100:well;
 if(share<100&&!w.events.some(e=>e.title===CUT&&w.day-e.day<90))report('economy',CUT,supplyFault(supply)+' Homes get '+share+'% of the usual bread.','urgent');
 const priorShare=provincialShare(w),lean=leanSeason(w);
 // Preserve root wage/tax rounding, allocate the actual cash by population.
 for(const c of w.cohorts){
  const gs=groups.filter(g=>g.cohort===c.id),wage=Math.floor(c.count*(lean&&c.id===0?(w.options.difficulty==='hard'?160:200):WAGES[c.id])*(c.id===0&&markets?110:100)/10000);
  const earned=Math.floor(wage*Math.max(50,100-Math.floor(w.activeLevy*100/Math.max(1,w.baseLabor)))/100),wages=allocate(earned,gs.map(g=>g.count));
  // The landed hire most of the labourers' days: that part of the wage comes out of their purse, the rest from the town's
  // other work (carting, building, the harbour). Money goes round instead of piling up with the rich.
  if(c.id===0&&creditor){const hired=Math.min(creditor.wealth,Math.floor(earned*HIRED/100));creditor.wealth-=hired;}
  const dues=allocate(Math.floor(c.count*w.taxRate/20),gs.map(g=>g.count));
  gs.forEach((g,i)=>{let earned=wages[i];if(legalPopulations(w)&&g.legalCondition==='enslaved'){const transferred=earned-Math.floor(earned/5);groups.find(x=>x.id===g.controller).wealth+=transferred;earned-=transferred;}g.wealth+=earned;const tax=Math.min(g.wealth,dues[i]);g.wealth-=tax;w.treasury+=tax;w.stats.taxCollected+=tax;});
 }
 w.treasury-=provincialShare(w)-priorShare;
 publishSociety(w);
 // Rent and secured installments precede disposable-cash food bids.
 advanceSociety(w,context);
 const relief=targetedRelief(w)&&w.ration&&w.grain>0;
 if(!relief&&w.ration&&w.grain>0){
  const q=Math.min(w.grain,w.population*2),poor=groups.filter(g=>g.count>0&&g.wealth<g.count*20),eligible=poor.length?poor:groups;
  const shares=allocate(q,eligible.map(g=>g.count));
  eligible.forEach((g,i)=>g.inventory+=shares[i]);w.grain-=q;w.stats.grainLedger.rations+=q;
  report('economy','Grain reaches households',q+' units transferred from the public reserve.');
 }
 const bids=[...groups].sort((a,b)=>{
  const aa=BigInt(a.wealth)*BigInt(Math.max(1,b.count)),bb=BigInt(b.wealth)*BigInt(Math.max(1,a.count));
  return aa===bb?a.id.localeCompare(b.id):aa>bb?-1:1;
 });
 const meals=[];
 for(const g of bids){
  const need=g.count*3;let fed=Math.min(need,g.inventory);g.inventory-=fed;
  const missing=Math.min(need-fed,Math.floor(need*share/100)),stock=()=>w.estates.reduce((n,e)=>n+Math.max(0,e.grain-e.seed),0);
  if(legalPopulations(w)&&g.legalCondition==='enslaved'){const controller=groups.find(x=>x.id===g.controller),q=Math.min(controller.wealth,Math.max(0,Math.ceil(Math.min(missing,stock())*w.price/100)-g.wealth));controller.wealth-=q;g.wealth+=q;}
  let purchase=Math.min(missing,Math.floor(g.wealth*100/w.price),stock()),borrowed=0;
  if(purchase<missing&&stock()>purchase&&g!==creditor&&(!legalPopulations(w)||g.legalCondition!=='enslaved')){
   borrowed=Math.min(Math.ceil((missing-purchase)*w.price/100),Math.max(0,g.count*(lean?2:8)-g.debt),creditor.wealth);
   creditor.wealth-=borrowed;g.wealth+=borrowed;g.debt+=borrowed;
   purchase=Math.min(missing,Math.floor(g.wealth*100/w.price),stock());
  }
  fed+=buyFood(g,purchase,settlements);
  meals.push({g,need,fed,purchase,borrowed,limited:fed<need&&stock()===0,cut:share<100&&fed<need&&purchase===missing});
  // Generic debt must not extinguish registered collateral claims.
  const claims=w.society.loans.filter(l=>l.borrower===g.id&&l.status!=='paid').reduce((n,l)=>n+l.principal,0);
  const unsecured=Math.max(0,g.debt-claims);
  if(unsecured&&g.wealth>g.count*5&&g!==creditor&&(!legalPopulations(w)||g.legalCondition!=='enslaved')){const pay=Math.min(unsecured,Math.floor(g.wealth/10));g.wealth-=pay;g.debt-=pay;creditor.wealth+=pay;}
  if(unsecured)g.debt+=Math.min(Math.floor(unsecured/100),Math.max(0,g.count*32-g.debt));
 }
 // Settle food and health only after all bids. A poor group can no longer
 // receive the whole town's ration in advance and store months of surplus.
 if(relief){
  const gaps=meals.map(m=>m.need-m.fed);
  const q=Math.min(w.grain,w.population*2,gaps.reduce((a,b)=>a+b,0));
  if(q>0){
   const shares=allocate(q,gaps);
   meals.forEach((m,i)=>m.fed+=shares[i]);
   w.grain-=q;
   w.stats.grainLedger.rations+=q;
   report('economy','Grain reaches households',q+' units transferred from the public reserve.');
  }
 }
 weigh(w,meals);
 for(const {g,need,fed,purchase,borrowed} of meals){
  w.stats.consumed+=fed;
  const access=need?Math.floor(fed*100/need):100;
  g.food=Math.floor((g.food+access*2)/3);g.hungryMonths=access<85?g.hungryMonths+1:0;
  g.lastMarket={day:w.day,need,purchased:purchase,consumed:fed,borrowed,access};
  g.health=clamp(g.health+(g.food>=85?1:g.food>=70?-1:-3)+(water?1:-2),10,100);
  if(g.food<35&&g.count>5&&(!legalPopulations(w)||g.legalCondition!=='enslaved')){const leaving=Math.max(1,Math.floor(g.count/100));g.count-=leaving;report('population','Households leave','Persistent hunger drives '+leaving+' residents away from '+g.name+'.','urgent');}
 }
 // Receipts fund no second bid; pay the actual title holder, not its stratum.
 for(const s of settlements)groups.find(g=>g.id===s.owner).wealth+=s.cost;
 // What a household holds beyond a few months' needs it spends: a fifth of the excess each month, half of it with the
 // town's craftsmen (the craftsmen spend theirs with the landed), half on goods from outside. Cash does not pile up,
 // and a dear harvest still bites the poor.
 const artisans=groups.find(g=>g.cohort===2);
 for(const g of groups){
  if(legalPopulations(w)&&g.legalCondition==='enslaved')continue;
  const spare=g.wealth-g.count*RESERVE[g.cohort];if(spare<5)continue;
  const spent=Math.floor(spare/5),to=g.cohort===2?creditor:artisans,local=to&&to!==g?Math.floor(spent/2):0;g.wealth-=spent;if(local)to.wealth+=local;w.stats.householdImports+=spent-local;
 }
 publishSociety(w);
 w.health=Math.floor(w.cohorts.reduce((n,c)=>n+c.health*c.count,0)/Math.max(1,w.population));
}
