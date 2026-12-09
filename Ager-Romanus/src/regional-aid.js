// Revision-gated humanitarian cargo; routing and physical ownership stay in logistics.
import {regionalAidPlan,launchRegionalAid} from './logistics.js';
const fail=(code,message)=>({ok:false,code,message});
export function regionalAidIssue(w,neighbor){
 if(w.options?.contractRevision!=='contracts-v1'||!w.logistics)return fail('UNAVAILABLE','Routed regional aid requires contracts-v1 logistics.');
 if(!Number.isSafeInteger(neighbor)||neighbor<0||neighbor>3||!w.neighbors.some(n=>n.id===neighbor))return fail('NEIGHBOR','Choose an existing neighboring community.');
 if(!w.authority.spend||!w.authority.trade)return fail('AUTHORITY','Public aid requires trade and spending powers.');
 if(w.grain<200)return fail('GRAIN','Aid requires 200 grain from the public reserve.');
 const plan=regionalAidPlan(w,neighbor);
 if(!plan)return fail('ROUTE','Aid needs an open route with spare capacity to the recipient.');
 return w.treasury<plan.cost?fail('FUNDS','The treasury must cover the aid freight.'):null;
}
export function dispatchRegionalAid(w,neighbor){
 const issue=regionalAidIssue(w,neighbor);if(issue)return issue;
 launchRegionalAid(w,neighbor,regionalAidPlan(w,neighbor));return {ok:true};
}
