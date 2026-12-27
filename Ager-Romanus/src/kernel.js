import {economy} from './economy-engine.js';
// Browser-independent deterministic primitives. No mutable random stream.
export function compareEvents(a,b) {
  return a.day-b.day || a.phase-b.phase || a.priority-b.priority || a.seq-b.seq;
}
export function pushEvent(heap,event) {
  let i=heap.length; heap.push(event);
  while(i>0) { const p=(i-1)>>1; if(compareEvents(heap[p],event)<=0) break; heap[i]=heap[p]; i=p; }
  heap[i]=event;
}
export function popEvent(heap) {
  if(!heap.length) return null;
  const first=heap[0], last=heap.pop();
  if(heap.length) {
    let i=0;
    while(i*2+1<heap.length) {
      let c=i*2+1;
      if(c+1<heap.length && compareEvents(heap[c+1],heap[c])<0) c++;
      if(compareEvents(last,heap[c])<=0) break;
      heap[i]=heap[c]; i=c;
    }
    heap[i]=last;
  }
  return first;
}
export function canonical(value) {
  if(value===null || typeof value==='boolean' || typeof value==='string') return JSON.stringify(value);
  if(typeof value==='number') {
    if(!Number.isSafeInteger(value)) throw new Error('Authority numbers must be safe integers');
    return String(value);
  }
  if(Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if(typeof value==='object') return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  throw new Error('Unsupported state value');
}
// Two independent 32-bit FNV-like lanes over the canonical text: stable integrity fingerprint, not authentication.
// The text is never built: the value is walked and each character fed to both lanes, which gives the same
// fingerprint as hashing `canonical(value)` at a fraction of the time and memory.
export function canonicalHash(value) {
  let a=2166136261,b=2246822519;
  const feed=text=>{for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917);}};
  const put=c=>{a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917);};
  // JSON.stringify only differs from the bare text between quotes when a character needs escaping.
  const quoted=text=>{for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);if(c<32||c>126||c===34||c===92)return feed(JSON.stringify(text));}put(34);feed(text);put(34);};
  const walk=v=>{
    if(v===null) return feed('null');
    switch(typeof v) {
      case 'boolean': return feed(v?'true':'false');
      case 'string': return quoted(v);
      case 'number': if(!Number.isSafeInteger(v)) throw new Error('Authority numbers must be safe integers'); return feed(String(v));
      case 'object': {
        if(Array.isArray(v)) { put(91); for(let i=0;i<v.length;i++){ if(i) put(44); walk(v[i]); } return put(93); }
        const keys=Object.keys(v).sort(); put(123);
        for(let i=0;i<keys.length;i++){ if(i) put(44); quoted(keys[i]); put(58); walk(v[keys[i]]); }
        return put(125);
      }
      default: throw new Error('Unsupported state value');
    }
  };
  walk(value);
  return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
const input=new Uint16Array(economy.memory.buffer,economy.key_input(),256);
function hashKey(text,length,finish){
  let h=2166136261;
  for(let i=0;i<length;){
    const n=Math.min(input.length,length-i);
    for(let j=0;j<n;j++)input[j]=text.charCodeAt(i++);
    h=economy.key_chunk(h,n,finish&&i===length);
  }
  return h>>>0;
}
export function keyedRandom(seed,...keys) {
  const text=JSON.stringify([seed,...keys]);
  return hashKey(text,text.length,true);
}
// Keep only short, reusable system names and one seed. Hit or miss, a
// draw is a pure function of its key and has no mutable stream position.
const prefixes=new Map();
let currentSeed;
export function randomPrefix(seed,system){
  if(seed!==currentSeed){prefixes.clear();currentSeed=seed;}
  let h=prefixes.get(system);
  if(h===undefined){
    const text=JSON.stringify([seed,system,0]);
    h=hashKey(text,text.length-2,false);
    if(prefixes.size>=128)prefixes.clear();
    prefixes.set(system,h);
  }
  return h;
}
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function roll(world,system,id,limit){
  const seed=world.seed;
  if(typeof id==='number'&&(id>>>0)===id&&typeof seed==='number'&&typeof system==='string'&&system.length<=96)
    return (economy.numbered_key(randomPrefix(seed,system),id)>>>0)%limit;
  return keyedRandom(seed,system,id)%limit;
}
/** The same, but another town with the same seed throws another number. */
export const dice=(world,system,id,limit)=>roll(world,system+'/'+world.options.scenario,id,limit);
/** The same words with a capital at the head. */
export const upper=s=>s.replace(/^./,x=>x.toUpperCase());
/** Things in a row, in a sentence: one, two and three. */
export const listed=(xs,or='and')=>xs.length<2?xs.join(''):`${xs.slice(0,-1).join(', ')} ${or} ${xs.at(-1)}`;
/** A number with its noun, one or many. */
export const counted=(q,one,many)=>`${q.toLocaleString('en-GB')} ${q===1?one:many}`;
