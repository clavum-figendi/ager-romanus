import {immersiveContent} from '../src/immersive-campaign.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';

// ContentUI applies every catalogue layer, including when a local pack is selected.
export function browserCampaignContent(base) {
 return expandedContent(frontierContent(provincialContent(immersiveContent(base))));
}

export async function bounded(promise,label,timeout=10000) {
 let timer;
 try {
  return await Promise.race([promise,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new Error(`${label} timed out after ${timeout}ms`)),timeout);
  })]);
 } finally {clearTimeout(timer);}
}
