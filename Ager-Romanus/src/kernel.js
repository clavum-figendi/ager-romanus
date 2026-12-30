import {economy} from './economy-engine.js';
export {pushEvent,popEvent} from './economy-engine.js';
export function compareEvents(a,b){
  return economy.compare_event(a.day,a.phase,a.priority,a.seq,b.day,b.phase,b.priority,b.seq);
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
// Keep one recent layout per width. Verify every key before reusing its
// canonical order. Never retain records, values or arbitrary long key names.
const layouts=[];
// Common map layouts share fixed key text. Verify the complete sorted
// field list before selecting the writer, including on imported maps.
const parcelKeys=['building','elevation','fertility','id','owner','road','terrain','x','y'];
const groundKeys=['building','elevation','fertility','ground','id','owner','road','terrain','x','y'];
const parcelHeaders=new Map([parcelKeys,groundKeys].map(keys=>[keys,
  keys.map((k,i)=>Uint16Array.from((i?',':'{')+JSON.stringify(k)+':',c=>c.charCodeAt(0)))
]));
function orderedKeys(value){
  const keys=Object.keys(value), n=keys.length;
  if(n<2)return keys;
  if(n>48)return keys.sort();
  const prior=layouts[n];
  if(prior){
    let i=0;
    while(i<n&&prior.keys[i]===keys[i])i++;
    if(i===n)return prior.sorted;
  }
  for(let i=0;i<n;i++)if(keys[i].length>64)return keys.sort();
  let sorted=keys.slice().sort();
  const parcel=n===9?parcelKeys:n===10?groundKeys:null;
  if(parcel&&parcel.every((k,i)=>sorted[i]===k))sorted=parcel;
  layouts[n]={keys,sorted};
  return sorted;
}

// Keep the canonical stream bounded even for full multiplayer snapshots.
// A getter may itself request a fingerprint. Preserve any pending outer block.
const block=new Uint16Array(economy.memory.buffer,economy.text_input(),4096);
let hashing=false;
export function canonicalHash(value) {
  const saved=hashing?block.slice():null;
  hashing=true;
  let a=2166136261,b=2246822519,n=0;
  const flush=()=>{
    const result=economy.fingerprint(a,b,n);
    a=Number(result>>32n);b=Number(result&0xffffffffn);n=0;
  };
  const put=c=>{
    block[n++]=c;
    if(n===4096)flush();
  };
  const feed=text=>{
    for(let i=0;i<text.length;){
      const end=Math.min(text.length,i+4096-n);
      while(i<end)block[n++]=text.charCodeAt(i++);
      if(n===4096)flush();
    }
  };
  const copy=units=>{
    const room=block.length-n;
    if(units.length<=room){
      block.set(units,n);
      n+=units.length;
      if(n===block.length)flush();
    }else{
      // Keep exactly the same block boundaries at the Wasm interface.
      block.set(units.subarray(0,room),n);
      n=block.length;
      flush();
      block.set(units.subarray(room));
      n=units.length-room;
    }
  };
  const quoted=text=>{
    if(text.length+2>4096-n)return feed(JSON.stringify(text));
    const start=n;
    block[n++]=34;
    for(let i=0;i<text.length;i++){
      const c=text.charCodeAt(i);
      if(c<32||c===34||c===92||(c>=0xd800&&c<=0xdfff)){
        n=start;
        return feed(JSON.stringify(text));
      }
      block[n++]=c;
    }
    put(34);
  };
  const walk=v=>{
    if(v===null) return feed('null');
    switch(typeof v) {
      case 'boolean': return feed(v?'true':'false');
      case 'string': return quoted(v);
      case 'number': if(!Number.isSafeInteger(v)) throw new Error('Authority numbers must be safe integers'); if(v>=0&&v<10)return put(48+v); return feed(String(v));
      case 'object': {
        if(Array.isArray(v)) { put(91); for(let i=0;i<v.length;i++){ if(i) put(44); walk(v[i]); } return put(93); }
        const keys=orderedKeys(v);
        if(keys===parcelKeys||keys===groundKeys){
          // Keep the generic value checks, getter order, escaping and
          // bounded Wasm buffer. Only the repeated key text is constant.
          const headers=parcelHeaders.get(keys);
          for(let i=0;i<keys.length;i++){copy(headers[i]);walk(v[keys[i]]);}
          return put(125);
        }
        put(123);
        for(let i=0;i<keys.length;i++){ if(i) put(44); quoted(keys[i]); put(58); walk(v[keys[i]]); }
        return put(125);
      }
      default: throw new Error('Unsupported state value');
    }
  };
  try{
    walk(value);
    return BigInt.asUintN(64,economy.fingerprint(a,b,n)).toString(16).padStart(16,'0');
  }finally{
    if(saved)block.set(saved);
    else hashing=false;
  }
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
/** Its first letter small, for a name inside a sentence: “ask Rome to send the next families”. */
export const lower=s=>s.replace(/^./,x=>x.toLowerCase());
/** Things in a row, in a sentence: one, two and three. */
export const listed=(xs,or='and')=>xs.length<2?xs.join(''):`${xs.slice(0,-1).join(', ')} ${or} ${xs.at(-1)}`;
/** A number with its noun, one or many. */
export const counted=(q,one,many)=>`${q.toLocaleString('en-GB')} ${q===1?one:many}`;
/** Quotation marks round a text that has none of its own: an answer may be something that is said, and a headline may name a matter. */
export const quoted=text=>/[“”]/.test(text)?text:`“${text}”`;
/** A matter and what was settled in it: “The boundary: Let them dig”, “Who builds the wall? Marcus Critonius”. */
export const settledAs=(title,choice)=>`${title}${/[?!]$/.test(title)?'':':'} ${choice}`;
