import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
// The rules must give the same answer everywhere: no host clocks, entropy, DOM, timers or renderer.
const FORBIDDEN=[/Math\.random/,/Date\.now|new Date\b/,/\bperformance\./,/\bdocument\./,/\bwindow\./,/localStorage|sessionStorage/,/\bfetch\(/,/setTimeout|setInterval|requestAnimationFrame/,/\bcrypto\./];
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:\\'"`])\/\/.*$/gm,'$1');
function coreClosure(entry='src/sim.js'){
 const seen=new Set(),bare=new Set(),queue=[entry];
 while(queue.length){const file=queue.pop();if(seen.has(file))continue;seen.add(file);if(!file.endsWith('.js'))continue;
  for(const [,spec] of readFileSync(file,'utf8').matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]/g))spec.startsWith('.')?queue.push(join(dirname(file),spec)):bare.add(spec);}
 return {files:[...seen].sort(),bare:[...bare]};
}
test('simulation core imports only local, host-independent modules',()=>{
 const {files,bare}=coreClosure();
 assert.deepEqual(bare,['fflate']); // unpacks the Rust engine
 assert.ok(files.includes('src/engine.js'));
 assert.ok(files.includes('src/fire.js')&&!files.some(f=>/scene-|renderer|audio|main\.js|panels/.test(f)));
 const impure=files.filter(f=>f.endsWith('.js')).flatMap(f=>{const s=strip(readFileSync(f,'utf8'));return FORBIDDEN.filter(re=>re.test(s)).map(re=>`${f} ${re}`);});
 assert.deepEqual(impure,[]);
});
