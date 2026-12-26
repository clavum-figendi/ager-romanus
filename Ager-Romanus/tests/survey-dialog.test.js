import test from 'node:test';
import assert from 'node:assert/strict';
import {foundingCeremony} from '../src/founding-ui.js';
/** The page as far as its script touches it: the chosen values, the button, the lots, the years and the parts that only a founding has. */
function page(){
 const listeners={},btn={dataset:{},innerHTML:''},lots={hidden:true,innerHTML:'',scrollIntoView(){}},years={innerHTML:''},parts=[{},{}],chosen={charter:'citizen',year:'194',rite:'terrain',auspices:'wait'};
 const dialog={setAttribute(){},addEventListener(k,f){listeners[k]=f;},showModal(){},close(){},remove(){},querySelectorAll:()=>parts,querySelector(q){
  return q==='.found-lots'?lots:q==='.found-actions .cta'?btn:q==='.found-years div'?years:q==='#survey-site'?{value:'vale'}:{value:chosen[q.match(/name="(\w+)"/)[1]]};
 }};
 return {dialog,btn,lots,years,parts,chosen,click:()=>listeners.click({target:{closest:()=>btn}}),change:name=>listeners.change({target:{name,value:chosen[name]}})};
}
async function on(p,run){globalThis.document={createElement:()=>p.dialog,body:{append(){}}};try{await run(foundingCeremony(3));}finally{delete globalThis.document;}}
test('changing the plot after drawing lots resets the button, and the furrow comes after the lots',async()=>{
 const p=page();await on(p,async result=>{
  assert.equal(p.btn.dataset.found,'lots');p.click();assert.equal(p.btn.dataset.found,'found');assert.equal(p.lots.hidden,false);
  p.change('rite');assert.equal(p.btn.dataset.found,'lots');assert.equal(p.lots.hidden,true);
  p.click();p.click();assert.deepEqual(await result,{charter:'citizen',year:194,rite:'terrain',auspices:'wait',landscape:'vale'});
 });
});
test('an older town is entered as it stands: no lots, no survey, its own years',async()=>{
 const p=page();await on(p,async result=>{
  p.chosen.charter='greek';p.chosen.year='90';p.change('charter');
  assert.equal(p.btn.dataset.found,'found');assert.ok(p.parts.every(x=>x.hidden));assert.match(p.years.innerHTML,/120 BCE/);assert.doesNotMatch(p.years.innerHTML,/194 BCE/);
  p.click();assert.deepEqual(await result,{charter:'greek',year:90,rite:'terrain',auspices:'proceed',landscape:'vale'});
 });
});
