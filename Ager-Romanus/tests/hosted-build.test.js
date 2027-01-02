// The hosted page keeps pictures and sounds out of its script, and nothing it names is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { buildHosted, lift } from '../tools/hosted.mjs';
import { FOLEY_MEDIA } from '../src/foley-media.js';

test('embedded files are lifted out wherever they stand, and small ones stay', () => {
  const big = 'A'.repeat(8000), seen = [], put = (mime, data) => { seen.push([mime, data.length]); return 'play/x.webp'; };
  assert.equal(lift(`export default 'data:image/webp;base64,${big}';const a="data:image/png;base64,AAAA",b="data:${''}";`, put), 'export default \'play/x.webp\';const a="data:image/png;base64,AAAA",b="data:";');
  assert.deepEqual(seen, [['image/webp', 8000]]);
});
test('the hosted game is a small page, its script, scenes fetched when they are opened, and files that all exist', async () => {
  const into = await mkdtemp(join(tmpdir(), 'ager-hosted-'));
  try {
    const size = await buildHosted(into), files = new Set(await readdir(join(into, 'play'))), page = await readFile(join(into, 'index.html'), 'utf8'), app = page.match(/type="module" src="play\/([^"]+\.js)"/)[1], ahead = [...page.matchAll(/rel="modulepreload" href="play\/([^"]+)"/g)].map(m => m[1]), parts = new Map(await Promise.all([app, ...[...files].filter(f => f.startsWith('chunk-'))].map(async f => [f, await readFile(join(into, 'play', f), 'utf8')]))), script = [...parts.values()].join('\n');
    assert.ok(size.page < 500000 && size.script < 16000000, `${size.page} and ${size.script} bytes`);
    const sculpt = page.match(/data-sculpt="play\/([0-9a-f]{16}\.js)"/)?.[1];
    assert.ok(files.has(sculpt), 'the hosted street has a dedicated sculpting worker');
    const primary = new Set();
    function checkMp3(clip, bytes) {
      const file = createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.mp3';
      assert.ok(files.has(file) && script.includes('play/'+file),clip+' is a primary MP3');
      primary.add(file);
    }
    for (const clip of ['cart','ceramic','doves']) checkMp3(clip, await readFile(new URL('../assets/street/'+clip+'.mp3',import.meta.url)));
    for (const [clip, url] of Object.entries(FOLEY_MEDIA)) checkMp3(clip, Buffer.from(url.split(',')[1], 'base64'));
    assert.equal(primary.size, 13, 'three street sounds, six local loops and four banks of footsteps');
    const fallback = [...files].filter(f => f.endsWith('.mp3') && !primary.has(f) && script.includes('play/' + f));
    const { clips } = JSON.parse(await readFile(new URL('../assets/situations/intake.json', import.meta.url), 'utf8'));
    const expected = await Promise.all(Object.values(clips).map(async ({ file }) => {
      const bytes = await readFile(new URL('../assets/situations/mp3/' + file.replace(/\.ogg$/, '.mp3'), import.meta.url));
      return createHash('sha256').update(bytes).digest('hex').slice(0, 16) + '.mp3';
    }));
    assert.equal(new Set(expected).size, expected.length, 'each recording has a separate MP3 alternative');
    assert.deepEqual(fallback.sort(), expected.sort(), 'each MP3 is both packaged and referenced');
    const named = [...(page + script).matchAll(/play\/([0-9a-f]{16}\.\w+)/g)].map(m => m[1]); assert.ok(named.length > 300); for (const f of named) assert.ok(files.has(f), f);
    // Everything a part imports is there; what it imports outright is asked for by the page; the scenes and the dictionaries are not.
    const outright = new Set([app]), from = (text, how) => [...text.matchAll(how)].map(m => m[1]); for (const f of outright) for (const g of from(parts.get(f), /(?:from|import)"\.\/(chunk-\w+\.js|[\w-]+\.js)"/g)) outright.add(g); outright.delete(app); assert.deepEqual([...outright].sort(), ahead.sort());
    const later = [...new Set([...parts.values()].flatMap(text => from(text, /import\("\.\/([\w-]+\.js)"\)/g)))], scenes = later.filter(f => parts.has(f)); assert.ok(scenes.length >= 7, `${scenes.length} scenes`); assert.equal(later.length - scenes.length, 6, 'six dictionaries'); for (const f of later) assert.ok(files.has(f) && !outright.has(f), f);
    const { version, build } = JSON.parse(await readFile(join(into, 'play/version.json'), 'utf8')); assert.equal(version, JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version); assert.ok(page.includes(`play/${build}.js`) && page.includes(`"${build}"`), 'the page knows which build it is');
    assert.equal(/data:(image|audio)\/[\w+]+;base64,[A-Za-z0-9+/]{8000}/.test(script), false, "no picture or sound is left in the script");
    // What makes an app of the page: a name, a place to start and pictures of the sizes they say.
    const { name, start_url, scope, display, icons } = JSON.parse(await readFile(join(into, 'manifest.webmanifest'), 'utf8')); assert.ok(page.includes('<link rel="manifest" href="manifest.webmanifest">')); assert.deepEqual([name, start_url, scope, display], ['Ager Romanus', './', './', 'standalone']);
    assert.deepEqual(icons.map(i => [i.sizes, i.purpose]), [['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']]); for (const { src, sizes } of icons) { const png = await readFile(join(into, src)); assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src); }
    // What a device keeps: the list has every file with its bytes, and says which are for one language or one format of sound.
    const list = page.match(/data-files="play\/([0-9a-f]{16}\.json)"/)[1], parcel = JSON.parse(await readFile(join(into, 'play', list), 'utf8')); assert.deepEqual([...parcel.map(([file]) => file), list, 'version.json', 'CREDITS.md'].sort(), [...files].sort());
    for (const [file, , mark] of parcel) if (primary.has(file)) assert.ok(!mark, file + ' is kept on all browsers');
    for (const [file, bytes] of parcel) assert.equal((await stat(join(into, 'play', file))).size, bytes, file); assert.deepEqual(parcel.map(p => p[2]).filter(mark => mark && mark !== 'mp3').sort(), ['de', 'el', 'es', 'fr', 'it', 'la', 'plain']);
    // The engines without vectors are fetched only where WebAssembly has none: before the game's script, and by its workers.
    const engines = parcel.find(p => p[2] === 'plain')[0], ask = page.indexOf(`play/${engines}`); assert.ok(ask > 0 && ask < page.indexOf('type="module"')); for (const worker of [sculpt, page.match(/data-background="play\/([^"]+)"/)[1]]) assert.match(await readFile(join(into, 'play', worker), 'utf8'), new RegExp(`^self\\.WebAssembly&&!WebAssembly\\.validate\\([^;]+importScripts\\("${engines}"\\);`)); assert.match(await readFile(join(into, 'play', engines), 'utf8'), /^self\.AGER_PLAIN=\{"checkpoint":"/); assert.equal(parcel.filter(p => p[2] === 'mp3').length, fallback.length);
    const weight = parcel.reduce((sum, [, bytes, mark]) => mark ? sum : sum + bytes, 0) / 1e6; assert.ok(page.includes(`data-weight="${Math.round(weight)}"`) && weight < 120, `${weight} MB`); assert.match(await readFile(join(into, 'sw.js'), 'utf8'), /addEventListener\("fetch"/);
  } finally { await rm(into, { recursive: true, force: true }); }
});

test('hosted geography preserves every terrain value, vertex and road attribute', async () => {
  const { packedGeography } = await import('../tools/hosted.mjs');
  const { build } = await import('esbuild');
  const { fileURLToPath } = await import('node:url');
  for (const file of ['offline-geometry', 'regional-terrain', 'regional-road-candidates']) {
    const url = new URL('../content/geography/' + file + '.js', import.meta.url);
    const packed = await build({entryPoints:[fileURLToPath(url)], bundle:true, format:'esm',
      minify:true, write:false, plugins:[packedGeography]});
    const bytes = packed.outputFiles[0].contents;
    assert.ok(bytes.length < (await stat(url)).size, file);
    const actual = await import('data:text/javascript;base64,' + Buffer.from(bytes).toString('base64'));
    assert.equal(JSON.stringify(actual), JSON.stringify(await import(url)), file);
  }
});
