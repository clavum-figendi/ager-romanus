// rustup target add wasm32-unknown-unknown; node tools/build-relief.mjs
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
execFileSync('rustc',['rust/relief.rs','--target','wasm32-unknown-unknown','--crate-type=cdylib','-Copt-level=3','-Cpanic=abort','-Cstrip=symbols','-Clink-arg=--export=__heap_base','-o','dist/relief.wasm']);
const bytes=readFileSync('dist/relief.wasm');
if(!WebAssembly.validate(bytes)) throw Error('Invalid map renderer');
writeFileSync('src/relief-bytes.js',`// Generated from rust/relief.rs by tools/build-relief.mjs.
export default '${bytes.toString('base64')}';
`);
