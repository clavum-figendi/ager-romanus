// node tools/build-rust.mjs [engine…]
// Builds the engines of rust/src, all or those named, each into a module of its own (src/wasm), deflated: the page, its
// workers and the server all carry them and need no network. The target is `rustup target add wasm32-unknown-unknown`.
import { deflateRawSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), PAGE = 32768;
/** The stack of each engine in bytes, and what it may ask of its host. */
const ENGINES = Object.freeze({
  checkpoint: [PAGE], civic: [PAGE, 'civic'], client: [PAGE], combat: [PAGE * 2], economy: [PAGE, 'timeline'], households: [PAGE], labor: [PAGE],
  landscape: [PAGE * 2], panel: [PAGE * 2], region: [PAGE, 'region'], relief: [PAGE * 2, 'env'], routing: [PAGE, 'map'], street: [PAGE * 2]
});
const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ENGINES);
mkdirSync(`${root}rust/target`, { recursive: true });
for (const name of wanted) {
  const [stack, host] = ENGINES[name] ?? []; if (!stack) throw Error(`No engine ${name}: ${Object.keys(ENGINES).join(', ')}`);
  const file = `${root}rust/target/${name}.wasm`;
  execFileSync('rustc', ['--edition', '2024', '--target', 'wasm32-unknown-unknown', '--crate-type=cdylib', '-Copt-level=3', '-Cpanic=abort', '-Cstrip=symbols', '-Clto=fat',
    '-Ctarget-feature=+simd128', `-Clink-arg=-zstack-size=${stack}`, ...(name === 'relief' ? ['-Clink-arg=--export=__heap_base'] : []), `rust/src/${name}.rs`, '-o', file], { cwd: root, stdio: 'inherit' });
  const data = readFileSync(file);
  for (const i of WebAssembly.Module.imports(new WebAssembly.Module(data))) if (i.module !== host) throw Error(`${name} asks for ${i.module}.${i.name}`);
  const packed = deflateRawSync(data, { level: 9 });
  writeFileSync(`${root}src/wasm/${name}.js`, `// Generated from rust/src/${name}.rs by tools/build-rust.mjs.\nexport default '${packed.toString('base64')}';\n`);
  console.log(name.padEnd(12), `${data.length} bytes, ${packed.length} deflated`);
}
