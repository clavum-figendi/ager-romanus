// Compare complete route records, customer-facing markup and local hauling.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createWorld} from '../src/sim.js';
import {startCampaign} from '../src/new-campaign.js';
import {logisticsGraph,route} from '../src/logistics.js';
import {regionPanel} from '../src/logistics-ui.js';

const load=file=>import(pathToFileURL(resolve(process.argv[2],'src',file+'.js')));
const prior=await load('logistics'),view=await load('logistics-ui');
let count=0;
for(const w of [createWorld(),...['cosa-218','tarraco-218','fregellae-209'].map(id=>startCampaign(id,{seed:240}))]){
 w.neighbors[0].name='A & B <C> 🏛';
 for(const [i,weather] of ['fair','storm','rain','dry'].entries()){
  w.day=i*90;
  w.weather=weather;
  w.routes[0].closedUntil=i%2?500:0;
  w.logistics.strategic.roadSecurityDelta=-1777*i;
  w.logistics.strategic.seaSecurityDelta=-111*i;
  const graph=logisticsGraph(w);
  assert.deepEqual(graph,prior.logisticsGraph(w));
  for(const from of ['n0','external','estate0',w.logistics.stores[0].node]){
   assert.deepEqual(route(w,from,'city',20),prior.route(w,from,'city',20));
  }
  const a=regionPanel(w),b=view.regionPanel(w);
  if(a!==b){
   let k=0;while(a[k]===b[k])k++;
   assert.equal(a.slice(k-15,k+120),b.slice(k-15,k+120));
  }
  count++;
 }
}
console.log(count,'trade panels, graphs and 4 freight queries each matched');
