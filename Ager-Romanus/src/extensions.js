// Versioned presentation extension boundary. Trusted JS is NOT sandboxed.
const EXTENSION_API_VERSION=1;
const blocked=new Set(['__proto__','prototype','constructor']);
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
function immutable(value){return freeze(structuredClone(value));}
function metadata(extension){
 if(!extension||typeof extension!=='object'||typeof extension.id!=='string'||!/^[a-z][a-z0-9.-]{2,79}$/.test(extension.id)||typeof extension.version!=='string'||!/^\d+\.\d+\.\d+$/.test(extension.version)||extension.apiVersion!==EXTENSION_API_VERSION||typeof extension.name!=='string'||extension.name.length<1||extension.name.length>80)throw new Error('Invalid or unsupported extension metadata');
}
const text=(value,max=120)=>typeof value==='string'&&value.length>0&&value.length<=max;
function shape(value,required,optional=[]){if(!value||typeof value!=='object'||Array.isArray(value)||!required.every(k=>Object.hasOwn(value,k))||Object.keys(value).some(k=>![...required,...optional].includes(k)))throw new Error('Invalid extension schema');}
function path(value){if(!text(value,120)||!value.split('.').every(k=>/^[A-Za-z0-9_]+$/.test(k)&&!blocked.has(k)))throw new Error('Invalid extension data path');}
function field(view,key){let value=view;for(const k of key.split('.')){if(!value||typeof value!=='object'||!Object.hasOwn(value,k))return null;value=value[k];}return value;}
function metricValue(view,metric){let value=field(view,metric.path);if(metric.aggregate){const rows=Array.isArray(value)?value.slice(0,10000):[];const values=metric.field?rows.map(r=>field(r,metric.field)).filter(Number.isFinite):[];value=metric.aggregate==='count'?rows.length:metric.aggregate==='mean'?(values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):0):values.reduce((a,b)=>a+b,0);}return {label:metric.label,value:typeof value==='number'||typeof value==='string'||typeof value==='boolean'?value:null,format:metric.format||'integer'};}
export function parseExtension(json){
 if(typeof json!=='string'||json.length>131072)throw new Error('Extension exceeds 128 KiB limit');let d;try{d=JSON.parse(json);}catch{throw new Error('Invalid extension JSON');}
 shape(d,['id','name','version','apiVersion','panels','overlays']);metadata(d);
 if(!Array.isArray(d.panels)||d.panels.length>8||!Array.isArray(d.overlays)||d.overlays.length>8)throw new Error('Too many extension surfaces');
 const ids=new Set();function identity(id){if(!text(id,40)||!/^[a-z][a-z0-9-]{0,39}$/.test(id)||ids.has(id))throw new Error('Invalid or duplicate surface ID');ids.add(id);}
 for(const p of d.panels){shape(p,['id','title','description','metrics'],['table','chart']);identity(p.id);if(!text(p.title)||!text(p.description,600)||!Array.isArray(p.metrics)||p.metrics.length>12)throw new Error('Invalid panel');
  for(const m of p.metrics){shape(m,['label','path'],['aggregate','field','format']);path(m.path);if(!text(m.label))throw new Error('Invalid metric label');if(m.aggregate&&!['sum','mean','count'].includes(m.aggregate))throw new Error('Invalid aggregate');if(m.aggregate){path(m.field||'id');if(m.aggregate!=='count'&&!m.field)throw new Error('Aggregate requires field');}if(m.format&&!['integer','percent','currency'].includes(m.format))throw new Error('Invalid metric format');}
  if(p.table){shape(p.table,['path','columns']);path(p.table.path);if(!Array.isArray(p.table.columns)||p.table.columns.length>8)throw new Error('Invalid table');for(const c of p.table.columns){shape(c,['label','field']);if(!text(c.label))throw new Error('Invalid column');path(c.field);}}
  if(p.chart){shape(p.chart,['path','x','y']);path(p.chart.path);path(p.chart.x);path(p.chart.y);}
 }
 for(const o of d.overlays){shape(o,['id','label','path','value','colors']);identity(o.id);path(o.path);path(o.value);if(!text(o.label)||!Array.isArray(o.colors)||o.colors.length<1||o.colors.length>8)throw new Error('Invalid overlay');let last=-Infinity;for(const c of o.colors){shape(c,['upto','color','label']);if(!Number.isSafeInteger(c.upto)||c.upto<=last||!/^#[a-fA-F0-9]{6}$/.test(c.color)||!text(c.label))throw new Error('Invalid overlay color threshold');last=c.upto;}}
 return immutable(d);
}
export class ExtensionHost{
 #read;#dispatch;#entries=new Map();#listeners=new Map();#nextListener=0;
 constructor({read,dispatch}){if(typeof read!=='function'||typeof dispatch!=='function')throw new Error('Extensions require read and validated-command adapters');this.#read=read;this.#dispatch=dispatch;}
 registerTrusted(extension){
  metadata(extension);if(this.#entries.has(extension.id))throw new Error('Duplicate extension ID');if(typeof extension.setup!=='function')throw new Error('Trusted extension needs setup');
  const owned=new Set(),api=Object.freeze({version:EXTENSION_API_VERSION,snapshot:()=>immutable(this.#read()),command:cmd=>this.#dispatch(immutable(cmd)),subscribe:fn=>{if(typeof fn!=='function'||owned.size>=16)throw new Error('Invalid extension subscription');const id=this.#nextListener++;owned.add(id);this.#listeners.set(id,fn);return()=>{owned.delete(id);this.#listeners.delete(id);};}});
  let dispose;try{dispose=extension.setup(api);}catch(error){for(const id of owned)this.#listeners.delete(id);throw error;}
  this.#entries.set(extension.id,{id:extension.id,name:extension.name,version:extension.version,kind:'trusted',dispose:()=>{for(const id of owned)this.#listeners.delete(id);if(typeof dispose==='function')dispose();}});
  return api;
 }
 list(){return [...this.#entries.values()].map(({id,name,version,kind})=>({id,name,version,kind}));}
 registerDeclarative(pack){const descriptor=parseExtension(JSON.stringify(pack));if(this.#entries.has(descriptor.id))throw new Error('Duplicate extension ID');this.#entries.set(descriptor.id,{...descriptor,kind:'declarative'});return descriptor.id;}
 panels(){const view=immutable(this.#read()),out=[];for(const entry of this.#entries.values())for(const p of entry.panels||[]){const table=p.table?field(view,p.table.path):null,chart=p.chart?field(view,p.chart.path):null;out.push({id:entry.id+':'+p.id,title:p.title,description:p.description,metrics:p.metrics.map(m=>metricValue(view,m)),table:p.table?{columns:p.table.columns.map(c=>c.label),rows:(Array.isArray(table)?table:[]).slice(0,256).map(row=>p.table.columns.map(c=>{const v=field(row,c.field);return typeof v==='object'?null:v;}))}:null,chart:p.chart?(Array.isArray(chart)?chart:[]).slice(-256).map(row=>({x:field(row,p.chart.x),y:field(row,p.chart.y)})).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)):null});}return immutable(out);}
 overlays(){const view=immutable(this.#read()),out=[];for(const entry of this.#entries.values())for(const o of entry.overlays||[]){const rows=field(view,o.path),cells=[];for(const row of (Array.isArray(rows)?rows:[]).slice(0,16384)){const raw=field(row,o.value),value=typeof raw==='boolean'?Number(raw):raw;if(!Number.isFinite(value)||!Number.isSafeInteger(row.id))continue;const color=o.colors.find(c=>value<=c.upto);if(color)cells.push({id:row.id,value,color:color.color});}out.push({id:entry.id+':'+o.id,label:o.label,legend:o.colors,cells});}return immutable(out);}
 remove(id){const entry=this.#entries.get(id);if(!entry)return false;entry.dispose?.();this.#entries.delete(id);return true;}
 /** Tells the subscribers. The copy of the town is made only where somebody listens. */
 publish(){if(!this.#listeners.size)return [];const view=immutable(this.#read()),errors=[];for(const [id,fn]of this.#listeners){try{fn(view);}catch(error){errors.push({subscription:id,message:String(error.message||error)});}}return errors;}
 destroy(){for(const id of [...this.#entries.keys()])this.remove(id);}
}
