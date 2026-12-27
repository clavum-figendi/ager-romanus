// The default civic engine needs no legacy catalogues. Bundle this small
// module with the game so starting a campaign never depends on a fetch.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const file=root+'rust/target/civic.wasm';
mkdirSync(root+'rust/target',{recursive:true});
execFileSync('rustc',['--edition','2024','--target','wasm32-unknown-unknown','--crate-type=cdylib',
  '-Copt-level=3','-Cpanic=abort','-Cstrip=symbols','-Clto=fat','-Clink-arg=-zstack-size=65536',
  'rust/ager-wasm/src/civic.rs','-o',file],{cwd:root,stdio:'inherit'});
const data=readFileSync(file);
if(!WebAssembly.validate(data))throw new Error('Invalid civic Wasm');
writeFileSync(root+'src/wasm/civic.js',`// Generated from rust/ager-wasm/src/civic.rs by tools/build-civic.mjs.\nexport default '${data.toString('base64')}';\n`);
console.log('Civic engine built:',data.length,'bytes');
