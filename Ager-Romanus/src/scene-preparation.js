// The first town and every rebuild use the same generator. Changes during
// play finish before publishing the next world. A title screen can instead
// give input and painting a turn between chunks of geometry.
export function complete(steps){
 let step;
 do{step=steps.next();}while(!step.done);
 return step.value;
}

// A chain of scheduler.yield() continuations has boosted priority in Chrome.
// With a busy software driver it can starve normal UI timers for seconds.
const nextTurn=()=>new Promise(resolve=>setTimeout(resolve,0));

export async function inTurns(steps,current){
 let until=performance.now()+8;
 try{
  while(current()){
   const step=steps.next();
   if(step.done)return step.value;
   if(performance.now()>=until){
    await nextTurn();
    until=performance.now()+8;
   }
  }
 }finally{steps.return();}
}
