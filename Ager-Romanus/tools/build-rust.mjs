// node tools/build-rust.mjs [--plain] [engine…]
// Builds the engines of rust/src, all or those named, each into a module of its own (src/wasm), deflated: the page, its
// workers and the server all carry them and need no network. The target is `rustup target add wasm32-unknown-unknown`.
// With --plain it builds what Firefox on 32-bit phones needs, whose WebAssembly has no vectors: the same engines without
// them, together in src/wasm/plain.js, which the hosted page fetches only there (hosted.mjs).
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
const plain = process.argv.includes('--plain'), named = process.argv.slice(2).filter(a => a !== '--plain'), wanted = named.length ? named : Object.keys(ENGINES);
const together = plain ? { ...(await import('../src/wasm/plain.js').catch(() => ({}))).default } : null;
mkdirSync(`${root}rust/target`, { recursive: true });
for (const name of wanted) {
  const [stack, host] = ENGINES[name] ?? []; if (!stack) throw Error(`No engine ${name}: ${Object.keys(ENGINES).join(', ')}`);
  const file = `${root}rust/target/${name}.wasm`;
  execFileSync('rustc', ['--edition', '2024', '--target', 'wasm32-unknown-unknown', '--crate-type=cdylib', '-Copt-level=3', '-Cpanic=abort', '-Cstrip=symbols', '-Clto=fat',
    `-Ctarget-feature=${plain ? '-' : '+'}simd128`, `-Clink-arg=-zstack-size=${stack}`, ...(name === 'relief' ? ['-Clink-arg=--export=__heap_base'] : []), `rust/src/${name}.rs`, '-o', file], { cwd: root, stdio: 'inherit' });
  const data = readFileSync(file);
  for (const i of WebAssembly.Module.imports(new WebAssembly.Module(data))) if (i.module !== host) throw Error(`${name} asks for ${i.module}.${i.name}`);
  const packed = deflateRawSync(data, { level: 9 });
  if (plain) together[name] = packed.toString('base64'); else writeFileSync(`${root}src/wasm/${name}.js`, `// Generated from rust/src/${name}.rs by tools/build-rust.mjs.\nexport default '${packed.toString('base64')}';\n`);
  console.log(name.padEnd(12), `${data.length} bytes, ${packed.length} deflated`);
}
if (plain) writeFileSync(`${root}src/wasm/plain.js`, `// Generated from rust/src by tools/build-rust.mjs --plain.\nexport default ${JSON.stringify(Object.fromEntries(Object.entries(together).sort()), null, 1)};\n`);
