// The game for a web address: a small page, its script, and the pictures, the sounds and the code of the 3D scenes as files that
// are fetched when they are first needed. The single offline file (build.mjs) stays as it was. Files are named by their contents, so a browser
// keeps what has not changed from one release to the next. Beside the page lie what makes an app of it (manifest.webmanifest)
// and the worker of a game that is kept on a device (sw.js, from src/service-worker.js).
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { basename, resolve } from 'node:path';
import { build, transform } from 'esbuild';
import { assembleHTML, leanStyles } from './build.mjs';
import { backgroundScript, leanMedia, MEDIA_SOURCES } from './lean-media.mjs';
import { sharedJson } from './shared-json.mjs';
import PLAIN from '../src/wasm/plain.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), LEAST = 6000;
const BAR = '\n#newer-version{position:fixed;inset:auto 0 0;z-index:9999;padding:.6rem 1rem calc(.6rem + env(safe-area-inset-bottom));background:#1f1813;color:#e9dcc3;text-align:center;border-top:1px solid #a5793f}#newer-version button{min-height:44px;margin-left:.5rem;padding:0 1rem}\n';
const EXTENSION = Object.freeze({ 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3', 'font/woff2': 'woff2', 'application/json': 'json' });
const name = (bytes, mime) => `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${EXTENSION[mime] ?? 'bin'}`;
/** Does `act` where WebAssembly has no vectors: Firefox on 32-bit phones takes engines that were built without them. */
const withoutVectors = act => `self.WebAssembly&&!WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))&&${act};`;
/** Every embedded file of a source text, found in one pass and handed to `put`, which answers with an address. */
export function lift(text, put) {
  const parts = []; let last = 0;
  for (let at = text.indexOf('data:'); at >= 0; at = text.indexOf('data:', at + 5)) {
    const comma = text.indexOf(';base64,', at); if (comma < 0) break; if (comma - at > 40) continue;
    let end = comma + 8; while (/[A-Za-z0-9+/=]/.test(text[end] ?? '')) end++;
    if (end - comma < LEAST) continue;
    parts.push(text.slice(last, at), put(text.slice(at + 5, comma), text.slice(comma + 8, end))); last = at = end;
  }
  return parts.join('') + text.slice(last);
}
// Keep every surveyed vertex and terrain sample while avoiding large
// arrays of numeric literals in the hosted startup script. Only these
// generated plain JSON modules use the existing engine's byte decoder.
export const packedGeography = {
  name: 'packed-geography',
  setup(b) {
    b.onLoad({ filter: /[\\/]geography[\\/](offline-geometry|regional-terrain|regional-road-candidates)\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const match = source.match(/^export const ([A-Z_]+)\s*=\s*(.+);\s*$/m);
      if (!match || !source.endsWith(match[0])) return;
      const [, id, text] = match;
      const bytes = deflateRawSync(JSON.stringify(JSON.parse(text)), { level: 9 }).toString('base64');
      return { contents: `import {bytesOf} from '../../src/engine.js';
        import {inflateSync} from 'fflate';
        export const ${id}=JSON.parse(new TextDecoder().decode(inflateSync(bytesOf('${bytes}'))));` };
    });
  }
};

/** Writes `index.html`, `manifest.webmanifest` and `sw.js` into `into` and everything else into `into/play`. Returns the bytes of page, script and media. */
export async function buildHosted(into = resolve(ROOT, '..')) {
  // `only`: whom a file is for, if not for everybody: a language, browsers that do not play Vorbis, or those without vectors.
  const play = resolve(into, 'play'), files = new Map(), only = new Map(), put = (mime, base64) => { const bytes = Buffer.from(base64, 'base64'), file = name(bytes, mime); files.set(file, bytes); return `play/${file}`; };
  // The hosted game loads only one encoding per clip on browsers without Vorbis.
  const { clips } = JSON.parse(await readFile(resolve(ROOT, 'assets/situations/intake.json'), 'utf8'));
  const alternatives = {};
  for (const [key, { file }] of Object.entries(clips)) {
    const bytes = await readFile(resolve(ROOT, 'assets/situations/mp3', file.replace(/\.ogg$/, '.mp3')));
    const mp3 = name(bytes, 'audio/mpeg');
    files.set(mp3, bytes); only.set(mp3, 'mp3');
    alternatives[key] = 'play/' + mp3;
  }
  const lean = leanMedia({ root: ROOT.replace(/\/$/, ''), external: m => put(m.mime, m.base64) });
  // A player only downloads the dictionary they choose. A dynamic import from
  // the bundled script is relative to that script's own directory (play/).
  const languages = { name: 'languages', setup(b) {
    b.onResolve({ filter: /^\.\/locales\/[a-z]{2}\.js$/ }, async ({ path, resolveDir }) => {
      const { default: words } = await import(pathToFileURL(resolve(resolveDir, path)));
      const bytes = Buffer.from(`export default JSON.parse(${JSON.stringify(JSON.stringify(words))})`);
      const file = name(bytes, 'js').replace(/bin$/, 'js');
      files.set(file, bytes); only.set(file, basename(path, '.js'));
      return { path: './' + file, external: true };
    });
  } };
  const loose = { name: 'loose-media', setup(b) { b.onLoad({ filter: /\.js$/ }, async ({ path }) => MEDIA_SOURCES.test(path) ? undefined : { contents: lift(await readFile(path, 'utf8'), put), loader: 'js' }); } };
  const result = await build({ entryPoints: [resolve(ROOT, 'src/main.js')], bundle: true, format: 'esm', splitting: true, outdir: play, chunkNames: 'chunk-[hash]', charset: 'utf8', metafile: true, target: 'es2022', write: false, minify: true, legalComments: 'none', define: { AGER_RELEASE: 'true', AGER_AUDIO_ALTERNATIVES: JSON.stringify(alternatives) }, plugins: [languages, packedGeography, loose, sharedJson, lean.plugin] });
  // What the page needs at once, the entry and all it imports outright, is asked for together; the rest waits for an import() in play.
  const parts = new Map(result.outputFiles.map(f => [basename(f.path), Buffer.from(f.contents)])), needs = new Map(Object.entries(result.metafile.outputs).map(([path, o]) => [basename(path), o.imports.filter(i => i.kind === 'import-statement').map(i => basename(i.path))])), first = new Set(['main.js']);
  for (const part of first) for (const next of needs.get(part)) first.add(next);
  const app = name(parts.get('main.js'), 'js').replace(/bin$/, 'js'), size = [...first].reduce((n, part) => n + parts.get(part).length, 0); for (const [part, bytes] of parts) files.set(part === 'main.js' ? app : part, bytes); first.delete('main.js');
  const [html, sheet, newest, { version }] = await Promise.all([readFile(resolve(ROOT, 'index.html'), 'utf8'), readFile(resolve(ROOT, 'styles.css'), 'utf8'), readFile(resolve(ROOT, 'tools/hosted-page.js'), 'utf8'), readFile(resolve(ROOT, 'package.json'), 'utf8').then(JSON.parse)]);
  const engines = Buffer.from(`self.AGER_PLAIN=${JSON.stringify(PLAIN)}`), plain = name(engines, 'js').replace(/bin$/, 'js'); files.set(plain, engines); only.set(plain, 'plain');
  const worker = async entry => Buffer.concat([Buffer.from(withoutVectors(`importScripts("${plain}")`)), await backgroundScript(ROOT, entry)]);
  const helper = await worker('background'), background = name(helper, 'js').replace(/bin$/, 'js'); files.set(background, helper);
  const shapes = await worker('stage/shape-worker'), sculpt = name(shapes, 'js').replace(/bin$/, 'js'); files.set(sculpt, shapes);
  let css = sheet; for (const [, path] of sheet.matchAll(/url\(["']?(assets\/[\w./-]+)["']?\)/g)) { const bytes = await readFile(resolve(ROOT, path)), file = name(bytes, path.endsWith('.woff2') ? 'font/woff2' : `image/${path.split('.').at(-1)}`); files.set(file, bytes); css = css.replaceAll(path, `play/${file}`); }
  const head = (await transform(newest.replace('BUILD', app.slice(0, 16)), { minify: true, target: 'es2022' })).code.trim(); files.set('version.json', Buffer.from(JSON.stringify({ version, build: app.slice(0, 16) }) + '\n'));
  const icons = await Promise.all(['icon-192', 'icon-512', 'icon-maskable-512'].map(async icon => { const side = icon.split('-').at(-1); return { src: put('image/png', await readFile(resolve(ROOT, `assets/app/${icon}.png`), 'base64')), sizes: `${side}x${side}`, type: 'image/png', purpose: icon.includes('maskable') ? 'maskable' : 'any' }; }));
  const said = key => html.match(new RegExp(`="${key}" content="([^"]+)"`))[1];
  const manifest = { name: 'Ager Romanus', short_name: 'Ager Romanus', description: said('og:description'), lang: 'en', categories: ['games'], start_url: './', scope: './', display: 'standalone', background_color: said('theme-color'), theme_color: said('theme-color'), icons };
  // What a game kept on a device is made of (src/kept-game.js): each file, its bytes and whom it is for, if not for everybody.
  const parcel = [...files].filter(([file]) => file !== 'version.json').map(([file, { length }]) => only.has(file) ? [file, length, only.get(file)] : [file, length]), weight = Math.round(parcel.reduce((sum, [, bytes, mark]) => mark ? sum : sum + bytes, 0) / 1e6);
  const list = put('application/json', Buffer.from(JSON.stringify(parcel)).toString('base64'));
  const page = assembleHTML(html.replace(/<html/, `<html data-background="play/${background}" data-sculpt="play/${sculpt}" data-files="${list}" data-weight="${weight}"`).replace('</title>', () => `</title>\n<link rel="manifest" href="manifest.webmanifest">\n<script>${head}${withoutVectors(`document.write('<script src="play/${plain}"><\\/script>')`)}</script>`), await leanStyles(css + BAR), '', '').replace(/<script><\/script>/, () => `${[...first].map(part => `<link rel="modulepreload" href="play/${part}">`).join('')}<script type="module" src="play/${app}"></script>`);
  await mkdir(play, { recursive: true });
  await Promise.all((await readdir(play)).filter(f => !files.has(f) && f !== 'CREDITS.md').map(f => rm(resolve(play, f), { recursive: true })));
  await Promise.all([...files].map(([f, bytes]) => writeFile(resolve(play, f), bytes))); await writeFile(resolve(into, 'index.html'), page);
  await writeFile(resolve(into, 'manifest.webmanifest'), JSON.stringify(manifest)); await writeFile(resolve(into, 'sw.js'), await backgroundScript(ROOT, 'service-worker'));
  await copyFile(resolve(ROOT, 'CREDITS.md'), resolve(play, 'CREDITS.md'));
  const media = [...files].reduce((n, [f, b]) => n + b.length, 0) - size;
  console.log(`Hosted game built: ${into}/index.html (${Buffer.byteLength(page)} bytes), script ${size} bytes, ${files.size - 1 - first.size} files of ${media} bytes fetched when needed`);
  return { page: Buffer.byteLength(page), script: size, media, files: files.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await buildHosted(process.argv[2] ? resolve(process.argv[2]) : undefined);
