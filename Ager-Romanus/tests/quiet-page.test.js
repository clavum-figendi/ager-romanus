// A browser redraws, blends and shows the whole window for the smallest thing that moves on it. Chromium spent all of a weak
// graphics chip's time on one pulsing glow while the game was paused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
const frames = new Map([...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map(([, name, body]) => [name, new Set([...body.matchAll(/([\w-]+)\s*:/g)].map(m => m[1]))]));
const endless = [...css.matchAll(/animation:[^;}]*\binfinite\b[^;}]*/g)].map(m => ({ rule: css.slice(css.lastIndexOf('}', m.index) + 1, m.index).trim(), text: m[0] }));

test('nothing that moves without end repaints what lies round it', () => {
  assert.ok(frames.size > 5 && endless.length, 'the style sheet is read');
  for (const { rule, text } of endless) for (const [name, changes] of frames) if (new RegExp(`(^|[\\s:,])${name}(?![\\w-])`).test(text))
    for (const property of changes) assert.ok(['opacity', 'transform', 'translate', 'rotate', 'scale', 'stroke-dashoffset', 'background-position'].includes(property), `${rule.slice(0, 80)} changes ${property} for ever`);
});

test('no sheet as large as the window lies over the 3D map', async () => {
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /mode === 'webgl'\).*\$\('\.vignette'\)\.remove\(\)/, 'the 3D town darkens its own rim'); assert.match(css, /body\.gl:not\(\.walk\) \.weather-veil\s*\{\s*display:\s*none/); assert.match(main, /classList\.(add|toggle)\('gl'/);
});
