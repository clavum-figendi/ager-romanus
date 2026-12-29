// How firmly a thing is known, as one small disc: full, a source says so for this town and this time; half full, a source says part of it; a
// point, worked out from elsewhere; empty, made up for the game. What it rests on stands in the card behind the disc (about-ui.js opens it),
// and in no other place on the page.
import { escapeHTML as e } from './view.js';
import { bare, vouches } from './citations.js';

export const SURE = Object.freeze({
  attested: ['Attested', 'A source says so for this town and this time.'], partly: ['Attested in part', 'A source says part of it. The rest is worked out or made up.'],
  inferred: ['Inferred', 'Worked out from other towns, or from later sources.'], invented: ['Invented', 'Made up for the game, because no source says.']
});
const MADE = /\b(?:invent\w*|made up|imagined|the game’s|not recorded|unknown|not known|no source|nothing is known|assum\w*|fair guess)\b/i, WORKED = /^(?:reconstruct|borrowed|worked out|inferred)|\b(?:reconstruct\w*|infer\w*|borrowed|a type|general(?: knowledge| Roman)?|comparative|parallel)\b/i, CITED = /\d|\b(?:Livy|Cicero|Cato|Varro|Pliny|Polybius|Plautus|Strabo|Plutarch|Appian|Festus|Gellius|Digest|Urso|Bantia|Puteoli|excavat\w*|inscription|coins?)\b/i;
/** How firmly a note about sources speaks: one that begins with “Invented” is taken at its word, and a bare “Livy 21.25” does not say how much it covers. */
export const suretyOf = note => /^(?:invented|made up)\b/i.test(note) ? 'invented' : MADE.test(note) ? CITED.test(note) ? 'partly' : 'invented' : WORKED.test(note) ? 'inferred' : vouches(note) ? 'partly' : 'attested';
/** The sign itself, a disc as full as the thing is certain. Drawn, because every machine has these characters in another size. */
export const dot = (kind, more = '') => `<i class="pl-dot ${kind} ${more}" aria-hidden="true"></i>`;
/** The disc. `note` is HTML that tells what it rests on; it lies ready in the button and is seen in the card alone. */
export const disc = (kind, note = '', disputed = false) => `<button type="button" class="sure ${kind}" data-about="sure:${kind}" aria-label="${SURE[kind][0]}${disputed ? ', disputed' : ''}">${dot(kind)}${disputed ? '<b aria-hidden="true">?</b>' : ''}${note ? `<template>${note}</template>` : ''}</button>`;
/** A list of sources behind the mark of a page that rests on several. */
export const footnote = html => disc('partly', html);
/** The disc for a plain note, which says itself how firm it is unless `kind` does. */
export const basis = (note, kind = note && suretyOf(note)) => note ? disc(kind, `<p>${e(note)}</p>`) : '';
/** On a page as it stands: running text that names its sources in brackets keeps the sentence, and the passages go behind a disc after it. */
export function tuckPassages(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => n.data.includes('(') && !n.parentElement.closest('button, a, option, cite, textarea') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP), texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const node of texts) {
    const { text, found } = bare(node.data); if (!found.length) continue; node.data = text;
    node.after(' ', document.createRange().createContextualFragment(disc(found.every(vouches) ? 'attested' : 'inferred', found.map(p => `<p>${e(p)}</p>`).join(''))));
  }
}
