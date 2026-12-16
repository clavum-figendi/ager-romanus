// Original close Foley. A short filtered collision excites damped material
// modes; small delayed reflections suggest a courtyard without a long tail.
const materials={
 wood:[[1,1,.046],[2.18,.39,.029],[3.79,.18,.016],[6.3,.09,.009]],
 bronze:[[1,.8,.087],[1.53,.39,.060],[2.77,.16,.031],[3.95,.07,.017]],
 clay:[[1,.75,.034],[1.68,.4,.021],[3.46,.17,.014]],
 wax:[[1,.22,.025],[2.85,.13,.012]],
};
// time, material, fundamental, strength, position; settling impacts lose energy.
const actions={
 latch:[[.012,'wood',314,.68,-.18],[.079,'bronze',976,.14,.12],[.095,'wood',418,.31,.16]],
 shut:[[.014,'wood',162,.83,.09],[.04,'wood',233,.28,-.1],[.101,'clay',504,.10,-.18]],
 ratchet:[[.011,'wood',504,.44,-.16],[.056,'wood',447,.28,.05],[.092,'wood',336,.32,.14]],
 stylus:[[.012,'wax',385,.6,-.19],[.059,'wax',476,.48,.02],[.104,'wood',645,.13,.19]],
 coins:[[.012,'wood',227,.35,-.1],[.023,'bronze',1221,.28,-.15],[.086,'bronze',1537,.21,.23],[.124,'bronze',1244,.105,.15],[.162,'bronze',1256,.05,.1]],
 mallet:[[.015,'wood',147,.86,-.1],[.019,'wood',307,.43,.11],[.051,'clay',673,.12,.17],[.12,'wood',182,.18,-.13]],
};
export function contactSound(ctx,key){
 if(!Object.hasOwn(actions,key)||!ctx.createBuffer)return null;
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(2,Math.ceil(rate*.65),rate);
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
 let seed=38127,peak=.001;
 for(const [when,kind,f,amp,pan] of actions[key]){
  const start=Math.floor(rate*when),duration=kind==='bronze'?.42:.22;
  let noise=0;
  for(let i=0;i<rate*duration;i++){
   const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   noise=.74*noise+.26*(seed/2147483648-1);
   let v=noise*(kind==='wax'?1.9:.92)*Math.exp(-t/(kind==='wax'?.026:.008));
   for(const [ratio,gain,decay] of materials[kind])if(ratio*f<rate*.45)
    v+=gain*Math.sin(2*Math.PI*f*ratio*t)*Math.exp(-t/decay);
   v*=amp*(1-Math.exp(-t/.0007))*Math.min(1,(duration-t)*110);
   const j=start+i;
   left[j]+=v*(1-pan);right[j]+=v*(1+pan);
   left[j+Math.round(.013*rate)]+=v*.11;right[j+Math.round(.018*rate)]+=v*.09;
  }
 }
 for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const gain=(kindPeak[key]??.36)/peak;
 for(let i=0;i<left.length;i++){left[i]*=gain;right[i]*=gain;}
 return buffer;
}
const kindPeak={coins:.28,stylus:.24,mallet:.44};
