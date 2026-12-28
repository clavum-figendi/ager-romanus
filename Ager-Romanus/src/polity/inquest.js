// Four private consignments. These are household accounts, independent of the
// town's stock and its officers. Only a new examination or a seal uses time.
import { dice } from '../kernel.js';
import { grainCase, verdictPoints, findings } from '../grain-case.js';
import { lessonOf } from '../lessons.js';
import { inTown, you } from './state.js';
import { known } from './tale-kit.js';
import { freeParts } from './desk.js';
import { no } from './decrees.js';

const type = 'polity.inquest';
const index = n => Number.isInteger(n) && n >= 0 && n < 4;
const quantities = [14, 16, 18];
const syntax = c => index(c.file) && index(c.index) && (
  c.act === 'read' && Object.keys(c).length === 4 ||
  c.act === 'judge' && Object.keys(c).length === 5 && Number.isInteger(c.amount) && c.amount >= 28 && c.amount <= 162
);

function consignment(w, round) {
  const id = w.constitution.id;
  const tag = 'grain-file-' + id + '-' + w.startYearBCE;
  const causes = [0, 1, 2, 3];
  for (let i = 3; i; i--) {
    const j = dice(w, tag, i, i + 1);
    [causes[i], causes[j]] = [causes[j], causes[i]];
  }
  return grainCase(causes[round], 2 + dice(w, tag + '-lot', round, 8));
}

function context(w, round) {
  const id = w.constitution.id;
  const consignment = /^(agyrium|generated-greek)/.test(id) ? 'A grower has set aside the Sicilian tithe. Your house bought the rest.'
    : /^(tarraco|generated-post)/.test(id) ? 'A merchant supplying the Roman camp has asked your household to check a purchase.'
    : /^(ostia|brundisium|aquileia|carteia|puteoli|narbo|carthage|corinth|sinope|palma|generated-guard)/.test(id) ? 'A shipper wants the grain counted before it goes aboard. Your household stands surety.'
    : w.startYearBCE < 60 ? 'A veteran has asked you to check the grain he bought on credit.'
    : 'Two farm households have asked you to check a joint purchase before they divide the grain.';
  return [consignment, 'A baker has paid in advance. The household that sold the grain asks you to check the shortfall.',
    'Your steward has taken delivery for three neighbouring farms. Settle the figures before the carters leave.',
    'Your household promised the grain for a wedding feast. The hosts want an account of every missing measure.'][round];
}

function obstruction(w) {
  if (w.fate.over || w.fate.town || w.fate.house) return no('BLOCKED', 'Settle the fate of your household first.');
  if (!inTown(w, you(w))) return no('NOT_PRESENT', 'Return to town before examining this consignment.');
  if (!freeParts(w)) return no('NO_TIME', 'Today is spent. Return tomorrow to continue. Your evidence will keep.');
  return null;
}

const points = (file, cmd, clues) => verdictPoints(file, cmd.index, cmd.amount, clues.size);
const change = score => score || -2;

/** Recover all progress from successful orders, including the last signed file
 * after a save. A requested file may be reviewed but never sealed twice. */
export function inquestView(w, requested) {
  if (!w?.constitution || lessonOf(w)) return null;
  const records = Array.from({ length: 4 }, (_, round) => ({
    round, file: consignment(w, round), clues: new Set(), verdict: null, amount: null, score: 0,
  }));
  let next = 0, latest = 0, total = 0;
  for (const { command: c } of w.journal) {
    if (c.type !== type || c.file !== next || !syntax(c)) continue;
    const r = records[next];
    latest = next;
    if (c.act === 'read') r.clues.add(c.index);
    else if (r.clues.size && quantities.includes(c.amount / r.file.size)) {
      r.verdict = c.index;
      r.amount = c.amount;
      r.score = points(r.file, c, r.clues);
      total += r.score;
      next++;
    }
  }
  const round = index(requested) && requested <= next ? requested : latest;
  const r = records[round], blocked = obstruction(w);
  const district = w.country[dice(w, 'grain-account', round, w.country.length || 1)]?.name;
  return { ...r, next, total, district, context: context(w, round), reason: blocked?.message ?? null,
    standing: r.verdict === null ? 0 : change(r.score) };
}

export const INQUEST_ORDER = {
  syntax,
  parts: () => 1,
  issue(w, cmd) {
    const page = inquestView(w, cmd.file);
    if (!page || page.next !== cmd.file) return no('NOT_ASKED', 'This consignment is not open for investigation.');
    if (cmd.act === 'read' && page.clues.has(cmd.index)) return no('NOT_ASKED', 'This evidence is already in your file.');
    if (cmd.act === 'judge' && (!page.clues.size || !quantities.includes(cmd.amount / page.file.size)))
      return no('NOT_ASKED', 'Inspect the evidence and select a quantity first.');
    return obstruction(w);
  },
  run(w, cmd, ctx) {
    // Successful reads are recorded by the journal after the order runs.
    if (cmd.act === 'read') return;
    const { file, clues } = inquestView(w, cmd.file);
    const score = points(file, cmd, clues), delta = change(score);
    known(w, delta);
    ctx.report('politics', 'The short measure · ' + findings[file.cause][1],
      `Your household’s finding was ${score ? 'upheld' : 'overturned'}. Standing ${delta > 0 ? '+' : ''}${delta}.`, 'significant');
  },
};
