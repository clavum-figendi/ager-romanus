// The town constitutions against their schema and against the rules a schema cannot express.
// Usage: node tools/check-constitutions.mjs [constitutions.json]
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { check, sleeping, unsourced } from '../src/polity/check.js';
import { fits } from '../src/polity/schema.js';

export * from '../src/polity/check.js';
export const RECORDS = new URL('../content/constitutions/constitutions.json', import.meta.url);

/** Faults of shape first: a record of the wrong shape cannot be read any further. */
export function faultsOf(data) { const shape = fits(data); return shape.length ? shape : check(data); }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = JSON.parse(fs.readFileSync(process.argv[2] ?? RECORDS, 'utf8')), faults = faultsOf(data), notes = faults.length ? [] : sleeping(data), open = faults.length ? [] : unsourced(data);
  console.log(faults.length ? faults.join('\n') : `No faults in ${data.constitutions.length} constitutions.`);
  if (notes.length) console.log(`\nDuties that sleep in some phase (${notes.length}):\n${notes.join('\n')}`);
  if (open.length) console.log(`\nBorrowed without a source yet (${open.length}):\n${open.join('\n')}`);
  process.exitCode = faults.length ? 1 : 0;
}
