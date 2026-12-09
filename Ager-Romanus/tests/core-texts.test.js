import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PETITIONS } from '../src/settlement-story.js';
import { WORLD_PETITIONS } from '../src/settlement-world.js';

// Story and world petitions whose title or text takes the world (it names the town's patron, rival or neighbours) are
// not exported as data (tools/export-rust-data.mjs exports only the constant ones): the Rust core writes them out itself. Every literal run of such a text must appear in the Rust
// source word for word, or the two cores report different words and their state hashes part.
const rust = ['settlement_story.rs', 'settlement_world.rs'].map(f => readFileSync(new URL(`../rust/ager-core/src/${f}`, import.meta.url), 'utf8')).join('\n');
// The literal runs of a function's strings: quoted strings whole, template literals split at their \${…} holes (holes
// may nest strings and templates of their own, which are read in turn).
function literals(fn) {
  const src = fn.toString(), out = [];
  const read = (i, quote) => {                       // src[i] opens a string; returns the index after it
    let run = '';
    for (i++; i < src.length; i++) {
      const c = src[i];
      if (c === '\\') { run += src[++i]; continue; }
      if (c === quote) { out.push(run); return i + 1; }
      if (quote === '`' && c === '$' && src[i + 1] === '{') { out.push(run); run = ''; i = hole(i + 2) - 1; continue; }
      run += c;
    }
    return i;
  };
  const hole = i => { for (let depth = 1; i < src.length;) { const c = src[i]; if (c === "'" || c === '"' || c === '`') i = read(i, c); else { if (c === '{') depth++; else if (c === '}' && !--depth) return i + 1; i++; } } return i; };
  for (let i = 0; i < src.length;) { const c = src[i]; i = c === "'" || c === '"' || c === '`' ? read(i, c) : i + 1; }
  return out.map(s => s.trim()).filter(s => s.length >= 12);
}

test('every computed petition text has the same words in the Rust core', () => {
  const missing = [];
  for (const [table, petitions] of [['story', PETITIONS], ['world', WORLD_PETITIONS]])
    for (const [kind, p] of Object.entries(petitions)) for (const key of ['title', 'text']) if (p[key].length)
      for (const run of literals(p[key])) if (!rust.includes(run)) missing.push(`${table}.${kind}.${key}: ${run}`);
  assert.deepEqual(missing, []);
});
