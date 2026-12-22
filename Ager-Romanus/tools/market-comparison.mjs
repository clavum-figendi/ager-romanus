// Run with node tools/market-comparison.mjs [seed]. Each row compares two
// paths from the same district with no orders after the opening policy.
import {startCampaign,scenarios} from './start-campaign.mjs';
import {projection} from '../src/roll-ui.js';
import {command} from '../src/sim.js';

const seed=Number(process.argv[2]??240);
function compare(w){
 const months=projection(w);
 const gaps=months.map(month=>month.rows.filter(m=>m.fed<m.need));
 return {
  first:months[gaps.findIndex(rows=>rows.length)]?.day??null,
  peak:Math.max(...gaps.map(rows=>rows.length)),
  missed:gaps.flat().reduce((sum,m)=>sum+m.need-m.fed,0),
  borrowers:months.at(-1).rows.filter(m=>m.loan).length,
  used:months.reduce((sum,month)=>sum+month.used,0)
 };
}
for(const id of scenarios){
 const w=startCampaign(id,{seed}),base=compare(w);
 const order=command(w,{type:'ration',enabled:true});
 if(!order.ok)throw Error(id+' '+order.message);
 console.log(JSON.stringify({id,base,open:compare(w)}));
}
