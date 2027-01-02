// Four private sales between people of the town, in which you are asked to find out where a sack went. They are kept apart from
// the town's stock and its officers; what you rule stays with those whom it concerns. Only a new examination or a ruling uses time.
import { dice } from '../kernel.js';
import { grainCase, priceOf, rulings, verdictPoints, findings } from '../grain-case.js';
import { isLesson } from '../lesson-seeds.js';
import { HOUSE, fit, inTown, nameOf, personOf, you } from './state.js';
import { changeTie, owe } from './people.js';
import { known } from './tale-kit.js';
import { freeParts } from './desk.js';
import { no } from './decrees.js';

const type = 'polity.inquest';
const index = n => Number.isInteger(n) && n >= 0 && n < 4;
const quantities = [14, 16, 18];
const syntax = c => index(c.file) && index(c.index) && (
  c.act === 'read' && Object.keys(c).length === 4 ||
  // An order of an older save names no ruling, and moves nothing but your name.
  c.act === 'judge' && (Object.keys(c).length === 5 || Object.keys(c).length === 6 && Object.hasOwn(rulings[c.index], c.ruling)) && Number.isInteger(c.amount) && c.amount >= 28 && c.amount <= 162
);
/** Who sold, who bought and who wrote it down: people of this town, the same as long as they live here. */
export function parties(w, round) {
  const from = groups => w.people.filter(p => p.household !== HOUSE && p.where !== 'army' && !p.roles.includes('roman') && groups.includes(p.interest)), taken = new Set();
  const pick = (part, ...choices) => { for (const groups of choices) { const list = from(groups).filter(p => !taken.has(p.id)).map(p => [dice(w, `grain-${part}-${p.id}`, round, 1e6), p.id]).sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); if (list.length) { taken.add(list[0][1]); return list[0][1]; } } return null; };
  return { seller: pick('seller', ['traders'], ['landed', 'old']), buyer: pick('buyer', ['smallholders', 'new', 'veterans'], ['old', 'tenants', 'earlier'], ['landed']), clerk: pick('clerk', ['freed', 'labourers'], ['foreigners', 'women', 'tenants', 'earlier']) };
}
/** Whom a wrong finding wrongs: he is blamed for what he has not done, or waits for what will not come. */
const wronged = Object.freeze(['seller', 'clerk', 'buyer', 'buyer']);
/** What a ruling does, whether or not it holds, as changes to the people and the town. */
export function effects(w, round, file, index, ruling, holds) {
  const who = parties(w, round); if (!holds) return { ties: [[who[wronged[index]], -10]], name: 0, justice: -2, pays: 0, owes: null };
  const [, , x] = rulings[index][ruling]; return { ties: ['seller', 'buyer', 'clerk'].filter(k => x[k] && who[k]).map(k => [who[k], x[k]]), name: x.name ?? 0, justice: x.justice ?? 0, pays: x.pays ? priceOf(file) : 0, owes: x.owes ? who[x.owes] : null };
}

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
    : id === 'fregellae-328' ? 'Two carriers from the Liris crossing have brought a farmer’s grain up to the terrace. He asks you to check the weight.'
    : id === 'tarracina-329' ? 'The watch above the bay has sent back a short measure. Your people carried the sacks up from the beach.'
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

/** The findings of the last `days` about missing sacks, for whatever grows out of them later (aftermath.js): what you found, what it was, and whom it concerned. */
export function found(w, days) {
  const out = []; for (let i = w.journal.length - 1; i >= 0 && w.day - w.journal[i].day <= days; i--) {
    const { day, command: c } = w.journal[i]; if (c?.type !== type || c.act !== 'judge') continue;
    const file = consignment(w, c.file), who = parties(w, c.file); out.push({ id: `sale-${c.file}`, day, finding: c.index, cause: file.cause, holds: c.index === file.cause, ruling: c.ruling ?? null, coins: priceOf(file), ...who, wronged: who[wronged[c.index]] });
  }
  return out;
}

/** Recover all progress from successful orders, including the last signed file
 * after a save. A requested file may be reviewed but never sealed twice. */
export function inquestView(w, requested) {
  if (!w?.constitution || isLesson(w)) return null;
  const records = Array.from({ length: 4 }, (_, round) => ({
    round, file: consignment(w, round), clues: new Set(), verdict: null, amount: null, ruling: null, score: 0,
  }));
  let next = 0, latest = 0, total = 0;
  for (const { command: c } of w.journal) {
    if (c.type !== type || c.file !== next || !syntax(c)) continue;
    const r = records[next];
    latest = next;
    if (c.act === 'read') r.clues.add(c.index);
    else if (r.clues.size && quantities.includes(c.amount / r.file.size)) {
      r.verdict = c.index;
      r.amount = c.amount; r.ruling = c.ruling ?? null;
      r.score = points(r.file, c, r.clues);
      total += r.score;
      next++;
    }
  }
  const round = index(requested) && requested <= next ? requested : latest;
  const r = records[round], blocked = obstruction(w);
  const district = w.country[dice(w, 'grain-account', round, w.country.length || 1)]?.name;
  return { ...r, next, total, scores: records.map(x => x.score), district, parties: parties(w, round), context: context(w, round), reason: blocked?.message ?? null,
    standing: r.verdict === null ? 0 : change(r.score) };
}

/** What a sale was for, and the next one that you have not looked into, with those whom it concerns: null while one is in hand, and when all four are settled. */
export const saleOf = context;
export function nextSale(w) { const { next, round, clues } = inquestView(w) ?? {}; return next < 4 && !(round === next && clues.size) ? { file: next, ...parties(w, next) } : null; }

export const INQUEST_ORDER = {
  syntax,
  parts: () => 1,
  issue(w, cmd, ctx) {
    const page = inquestView(w, cmd.file);
    if (!page || page.next !== cmd.file) return no('NOT_ASKED', 'This consignment is not open for investigation.');
    if (cmd.act === 'read' && page.clues.has(cmd.index)) return no('NOT_ASKED', 'This evidence is already in your file.');
    if (cmd.act === 'judge' && (!page.clues.size || !quantities.includes(cmd.amount / page.file.size)))
      return no('NOT_ASKED', 'Look at the evidence and say how much is missing first.');
    if (cmd.ruling === 'pay' && ctx.purse(w).wealth < priceOf(page.file)) return no('OVER_BUDGET', 'Your family has not the money.');
    return obstruction(w);
  },
  run(w, cmd, ctx) {
    // Successful reads are recorded by the journal after the order runs.
    if (cmd.act === 'read') return;
    const { file, clues } = inquestView(w, cmd.file);
    const score = points(file, cmd, clues), delta = change(score);
    known(w, delta);
    if (cmd.ruling) {
      const x = effects(w, cmd.file, file, cmd.index, cmd.ruling, score > 0); for (const [id, n] of x.ties) changeTie(personOf(w, id), HOUSE, n);
      if (x.name) known(w, x.name); w.constitution.justice = fit(w.constitution.justice + x.justice, 0, 100); if (x.pays) ctx.pay(w, x.pays); if (x.owes) owe(w, x.owes, you(w), 'support');
    }
    const { seller, buyer } = parties(w, cmd.file), named = seller && buyer ? ` ${nameOf(w, seller)} had sold eight sacks to ${nameOf(w, buyer)}.` : '';
    ctx.report('politics', 'The short measure', `${findings[file.cause][1]}.${named} ${score ? `You ruled: ${cmd.ruling ? rulings[cmd.index][cmd.ruling][0] : findings[cmd.index][1]}.` : 'You had found otherwise, and were wrong.'}`, 'significant');
  },
};
