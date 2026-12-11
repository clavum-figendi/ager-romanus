// Who made what, and on which terms. One list feeds the Credits panel, the Compendium and CREDITS.md
// (tools/build-credits.mjs), so the three cannot drift apart.
import { ATLAS_CREDITS } from './atlas-data.js';
import { escapeHTML as e } from './view.js';

export const RELEASE = '1.55.0';
const MIT = ['MIT', 'https://opensource.org/license/mit'], BY_SA = ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
  PUBLIC = ['Public domain', ''], WILDFIRE = 'https://www.wildfiregames.com/', OWN = 'Ager Romanus contributors';
const item = (what, who, licence, note = '', url = '') => ({ what, who, licence, note, url });
const translation = (what, who, text) => item(what, who, PUBLIC, 'Short passages, quoted from the transcription by Bill Thayer at LacusCurtius.', `https://penelope.uchicago.edu/Thayer/E/Roman/Texts/${text}`);

/** Sections of [heading, items]; an item is { what, who, licence: [name, url], note, url }. */
export const CREDITS = Object.freeze([
  ['The game', [
    item('Design, rules, program and text; interface icons, 3D models and drawn landscapes', OWN, MIT, '© 2026. Written with AI assistance.'),
  ]],
  ['Illustrations', [
    item('Painted scenes of towns, works and occasions; card pictures; family seals; the inscription stone; the title painting; trees and meadow', OWN, MIT, 'AI generated for this game, then cut, scaled and encoded for it.'),
    item('Roman houses, farmstead, workshop and storehouse; Mediterranean ground textures', 'Wildfire Games and contributors, from 0 A.D.', BY_SA, 'Adapted: models converted and fitted to the game’s parcels, textures recompressed, previews rendered from them. The adapted art stays under CC BY-SA 3.0.', WILDFIRE),
  ]],
  ['Music and sound', [
    item('“The Governor”, “Roman Ingenuity” and “Harvest Festival”; a harbour ambience and a forge', 'Wildfire Games, from 0 A.D.', BY_SA, '© 2009 Wildfire Games. The soundtrack’s main composer is Omri Lahav (play0ad.com/media/music). Re-encoded at a lower bitrate for the single-file game; the source archive keeps the original recordings.', WILDFIRE),
    item('“The Salt Road”, “Courts of Olive” and “Lamps on the Tiber”; the sounds of the town and the interface', OWN, MIT, 'AI generated for this game: written and synthesised in code.'),
  ]],
  ['Maps and geographic data', ATLAS_CREDITS.map(c => item(c.what, c.label, [c.rights, c.licenseUrl], c.changes, c.url))],
  ['Ancient texts', [
    ...[['Cato', 'Cato/De_Agricultura/A*.html'], ['Varro', 'Varro/de_Re_Rustica/1*.html']].map(([author, text]) => translation(`${author}, On Agriculture`, 'Translated by W. D. Hooper, revised by H. B. Ash (1934)', text)),
    translation('Polybius, Histories', 'Translated by W. R. Paton (1923)', 'Polybius/6*.html'),
  ]],
  ['Software', [
    item('three.js, the 3D renderer', '© 2010–2026 three.js authors', MIT, '', 'https://threejs.org/'),
    item('fflate, for content packs', '© Arjun Barrett', MIT, '', 'https://github.com/101arrowz/fflate'),
  ]],
]);
export const CREDITS_NOTE = 'Each licence covers its own material only. No author or institution named here endorses the game. The source archive holds the full licence texts (docs/licenses), the record of every asset (ASSET-MANIFEST.json) and the original files with their conversion records.';

const link = (text, url) => url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>` : e(text);
/** The credits as a panel body. */
export const creditsHTML = () => `<section class="credits"><p class="intro">Ager Romanus ${RELEASE}</p>${CREDITS.map(([heading, items]) => `<h3>${e(heading)}</h3><dl>${items.map(c => `<dt>${e(c.what)}</dt><dd>${link(c.who, c.url)} · ${link(c.licence[0], c.licence[1])}${c.note ? `<small>${e(c.note)}</small>` : ''}</dd>`).join('')}</dl>`).join('')}<p class="fine-print">${e(CREDITS_NOTE)}</p></section>`;

const mdLink = (text, url) => url ? `[${text}](${url})` : text;
/** The same credits as the Markdown of CREDITS.md. */
export const creditsMarkdown = () => `# Ager Romanus ${RELEASE} · Credits and licences\n\n${CREDITS.map(([heading, items]) => `## ${heading}\n\n${items.map(c => `- **${c.what}.** ${mdLink(c.who, c.url)} · ${mdLink(c.licence[0], c.licence[1])}.${c.note ? ` ${c.note}` : ''}`).join('\n')}`).join('\n\n')}\n\n${CREDITS_NOTE}\n`;
