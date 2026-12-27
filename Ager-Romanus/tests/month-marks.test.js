import test from 'node:test';
import assert from 'node:assert/strict';
import {civil} from '../src/civil-calendar.js';
import {civilMonths} from '../src/view.js';
test('chart markers preserve intercalary months and skipped Julian dates',()=>{
 for(const startYearBCE of [240,197,47,46,45,20]){
  for(const constitutionRevision of [undefined,'constitution-v1']){
   const w={startYearBCE,options:{constitutionRevision}};
   for(const first of [0,15,359,360,720,1080,36000]){
    const expected=[];
    for(let day=0;day<360;day++){
     const c=civil(first+day,startYearBCE,!constitutionRevision);
     if(!day||c.day===1)expected.push([day,c.month]);
    }
    assert.deepEqual(civilMonths(w,first),expected);
   }
  }
 }
});
