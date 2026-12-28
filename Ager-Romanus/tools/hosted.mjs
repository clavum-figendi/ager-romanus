// The game for a web address: a small page, one script, and the pictures and sounds as files that are fetched when they
// are first needed. The single offline file (build.mjs) stays as it was. Files are named by their contents, so a browser
// keeps what has not changed from one release to the next.
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { build, transform } from 'esbuild';
import { assembleHTML } from './build.mjs';
import { backgroundScript, leanMedia, MEDIA_SOURCES } from './lean-media.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), LEAST = 6000;
const BAR = '\n#newer-version{position:fixed;inset:auto 0 0;z-index:9999;padding:.6rem 1rem calc(.6rem + env(safe-area-inset-bottom));background:#1f1813;color:#e9dcc3;text-align:center;border-top:1px solid #a5793f}#newer-version button{min-height:44px;margin-left:.5rem;padding:0 1rem}\n';
const EXTENSION = Object.freeze({ 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3', 'font/woff2': 'woff2' });
const name = (bytes, mime) => `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${EXTENSION[mime] ?? 'bin'}`;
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
/** Writes `index.html` into `into` and everything else into `into/play`. Returns the bytes of page, script and media. */
export async function buildHosted(into = resolve(ROOT, '..')) {
  const play = resolve(into, 'play'), files = new Map(), put = (mime, base64) => { const bytes = Buffer.from(base64, 'base64'), file = name(bytes, mime); files.set(file, bytes); return `play/${file}`; };
  // The hosted game loads only one encoding per clip on browsers without Vorbis.
  const { clips } = JSON.parse(await readFile(resolve(ROOT, 'assets/situations/intake.json'), 'utf8'));
  const alternatives = {};
  for (const [key, { file }] of Object.entries(clips)) {
    const bytes = await readFile(resolve(ROOT, 'assets/situations/mp3', file.replace(/\.ogg$/, '.mp3')));
    const mp3 = name(bytes, 'audio/mpeg');
    files.set(mp3, bytes);
    alternatives[key] = 'play/' + mp3;
  }
  const lean = leanMedia({ root: ROOT.replace(/\/$/, ''), external: m => put(m.mime, m.base64) });
  // A player only downloads the dictionary they choose. A dynamic import from
  // the bundled script is relative to that script's own directory (play/).
  const languages = { name: 'languages', setup(b) {
    b.onResolve({ filter: /^\.\/locales\/[a-z]{2}\.js$/ }, async ({ path, resolveDir }) => {
      const bytes = await readFile(resolve(resolveDir, path));
      const file = name(bytes, 'js').replace(/bin$/, 'js');
      files.set(file, bytes);
      return { path: './' + file, external: true };
    });
  } };
  const loose = { name: 'loose-media', setup(b) { b.onLoad({ filter: /\.js$/ }, async ({ path }) => MEDIA_SOURCES.test(path) ? undefined : { contents: lift(await readFile(path, 'utf8'), put), loader: 'js' }); } };
  const result = await build({ entryPoints: [resolve(ROOT, 'src/main.js')], bundle: true, format: 'iife', target: 'es2022', write: false, minify: true, legalComments: 'none', define: { AGER_RELEASE: 'true', AGER_AUDIO_ALTERNATIVES: JSON.stringify(alternatives) }, plugins: [languages, loose, lean.plugin] });
  const script = Buffer.from(result.outputFiles[0].contents), app = name(script, 'js').replace(/bin$/, 'js'); files.set(app, script);
  const [html, sheet, core, newest, { version }] = await Promise.all([readFile(resolve(ROOT, 'index.html'), 'utf8'), readFile(resolve(ROOT, 'styles.css'), 'utf8'), readFile(resolve(ROOT, 'src/wasm/ager_core.wasm')), readFile(resolve(ROOT, 'tools/hosted-page.js'), 'utf8'), readFile(resolve(ROOT, 'package.json'), 'utf8').then(JSON.parse)]);
  const wasm = `${createHash('sha256').update(core).digest('hex').slice(0, 16)}.wasm`; files.set(wasm, core);
  const helper = await backgroundScript(ROOT), background = name(helper, 'js').replace(/bin$/, 'js'); files.set(background, helper);
  const shapes = await backgroundScript(ROOT, 'stage/shape-worker'), sculpt = name(shapes, 'js').replace(/bin$/, 'js'); files.set(sculpt, shapes);
  let css = sheet; for (const [, path] of sheet.matchAll(/url\(["']?(assets\/[\w./-]+)["']?\)/g)) { const bytes = await readFile(resolve(ROOT, path)), file = name(bytes, path.endsWith('.woff2') ? 'font/woff2' : `image/${path.split('.').at(-1)}`); files.set(file, bytes); css = css.replaceAll(path, `play/${file}`); }
  const head = (await transform(newest.replace('BUILD', app.slice(0, 16)), { minify: true, target: 'es2022' })).code.trim(); files.set('version.json', Buffer.from(JSON.stringify({ version, build: app.slice(0, 16) }) + '\n'));
  const page = assembleHTML(html.replace(/<html/, `<html data-core="play/${wasm}" data-background="play/${background}" data-sculpt="play/${sculpt}"`).replace('</title>', () => `</title>\n<script>${head}</script>`), `${css}${BAR}`, '', '').replace(/<script><\/script>/, () => `<script defer src="play/${app}"></script>`);
  await mkdir(play, { recursive: true });
  await Promise.all((await readdir(play)).filter(f => !files.has(f) && f !== 'CREDITS.md').map(f => rm(resolve(play, f), { recursive: true })));
  await Promise.all([...files].map(([f, bytes]) => writeFile(resolve(play, f), bytes))); await writeFile(resolve(into, 'index.html'), page);
  await copyFile(resolve(ROOT, 'CREDITS.md'), resolve(play, 'CREDITS.md'));
  const media = [...files].reduce((n, [f, b]) => n + (f === app ? 0 : b.length), 0);
  console.log(`Hosted game built: ${into}/index.html (${Buffer.byteLength(page)} bytes), script ${script.length} bytes, ${files.size - 1} files of ${media} bytes fetched when needed`);
  return { page: Buffer.byteLength(page), script: script.length, media, files: files.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await buildHosted(process.argv[2] ? resolve(process.argv[2]) : undefined);
