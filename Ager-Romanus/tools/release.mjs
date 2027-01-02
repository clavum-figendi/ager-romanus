// npm run stage -- [major.minor.patch]
// Build from the project directory and stage the playable copies. A versioned
// download belongs in dist/ for release upload, never in the Git checkout root.
import {writeCheckout} from './checkout.mjs';
import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = path => readFile(resolve(root,path),'utf8');
const current = JSON.parse(await read('package.json')).version;
const version = process.argv[2] ?? current;
if (process.argv.length > 3 || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
  throw Error('Use npm run stage -- major.minor.patch');
}
const updates = [];
for (const [file,pattern] of [
  ['package.json', /"version": "([\d.]+)"/],
  ['package-lock.json', /"version": "([\d.]+)"/g],
  ['src/credits.js', /export const RELEASE = '([\d.]+)'/],
  ['README.md', /^# Ager Romanus · ([\d.]+)/],
  ['../README.md', /^# Ager Romanus · ([\d.]+)/]
]) {
  const input = await read(file);
  let count = 0;
  const output = input.replace(pattern,(match,v) => {
    if (count >= 2) return match;
    if (v !== current) throw Error('Version mismatch in '+file);
    count++;
    return match.replace(v,version);
  });
  if (count !== (file==='package-lock.json' ? 2 : 1)) throw Error('Missing version in '+file);
  if (output !== input) updates.push([file,output]);
}
for (const [file,text] of updates) await writeFile(resolve(root,file),text);
for (const script of ['tools/build-credits.mjs','tools/build.mjs','tools/hosted.mjs']) {
  execFileSync(process.execPath,[script],{cwd:root,stdio:'inherit'});
}
await writeCheckout(root);
for (const [source,targets] of [
  ['dist/Ager Romanus.html',[`dist/Ager-Romanus-${version}.html`]],
  ['dist/Ager Romanus sounds.js',['Ager Romanus sounds.js','../Ager-Romanus-server/client/Ager Romanus sounds.js']],
  ['CREDITS.md',['../CREDITS.md','../Ager-Romanus-server/CREDITS.md']],
  ['dist/Ager-Romanus-server.mjs',['Ager-Romanus-server.mjs','../Ager-Romanus-server/server.mjs']]
]) {
  const bytes = await readFile(resolve(root,source));
  for (const target of targets) {
    await copyFile(resolve(root,source),resolve(root,target));
    if (!bytes.equals(await readFile(resolve(root,target)))) throw Error('Copy mismatch in '+target);
  }
}
