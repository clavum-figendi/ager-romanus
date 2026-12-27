// Builds the Rust core: refreshes its data export from the JS catalogues, compiles the `ager` CLI
// for this machine and the WebAssembly module the browser loads (src/wasm/ager_core.wasm).
// Uses the rustup wasm32 target when installed, otherwise rebuilds std from rust-src.
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {rustCoreData} from './export-rust-data.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),rust=root+'rust',target='wasm32-unknown-unknown';
const run=(args,env={})=>execFileSync('cargo',args,{cwd:rust,stdio:'inherit',env:{...process.env,...env}});
writeFileSync(rust+'/ager-core/data/core-data.json',JSON.stringify(rustCoreData())+'\n');
if(!process.argv.includes('--wasm-only'))run(['build','--release','-p','ager-cli']);
const sysroot=execFileSync('rustc',['--print','sysroot'],{encoding:'utf8'}).trim();
const prebuilt=existsSync(`${sysroot}/lib/rustlib/${target}/lib`);
run(['build','--profile','wasm','-p','ager-wasm','--target',target,...prebuilt?[]:['-Zbuild-std=std,panic_abort']],prebuilt?{}:{RUSTC_BOOTSTRAP:'1'});
mkdirSync(root+'src/wasm',{recursive:true});
copyFileSync(`${rust}/target/${target}/wasm/ager_wasm.wasm`,root+'src/wasm/ager_core.wasm');
if(prebuilt){await import('./build-civic.mjs');await import('./build-simulation.mjs');}
else console.warn('Run node tools/build-civic.mjs with the wasm32 target installed to update the standalone civic clock.');
console.log(`Rust core built: ${rust}/target/release/ager, src/wasm/ager_core.wasm`);
