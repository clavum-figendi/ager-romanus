// Who made what, and on which terms. One list feeds the Credits panel, the Compendium and CREDITS.md
// (tools/build-credits.mjs), so the three cannot drift apart.
import { ATLAS_CREDITS } from './atlas-data.js';
import { escapeHTML as e } from './view.js';

export const RELEASE = '6.9.0';
const CC_ZERO = ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'];
const MIT = ['MIT', 'https://opensource.org/license/mit'], BY_SA = ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
  OFL = ['SIL OFL 1.1', 'https://openfontlicense.org/'], PUBLIC = ['Public domain', ''], WILDFIRE = 'https://www.wildfiregames.com/', OWN = 'Ager Romanus contributors';
const item = (what, who, licence, note = '', url = '') => ({ what, who, licence, note, url });
const translation = (what, who, text) => item(what, who, PUBLIC, 'Short passages, quoted from the transcription by Bill Thayer at LacusCurtius.', `https://penelope.uchicago.edu/Thayer/E/Roman/Texts/${text}`);

/** Sections of [heading, items]; an item is { what, who, licence: [name, url], note, url }. */
export const CREDITS = Object.freeze([
  ['The game', [
    item('Design, rules, program and text; interface icons, 3D models and drawn landscapes', OWN, MIT, '© 2026. Written with AI assistance.'),
  ]],
  ['Illustrations', [
    item('The Ostia waterfront, limestone, meadow, basalt paving, dressed stone and painted plaster', OWN, MIT, 'Original artwork made with OpenAI image generation.'),
    item('Six street portraits, shop emblems and woven borders', OWN, MIT, 'Original AI-generated artwork made with OpenAI image generation.'),
    item('Ostia at dawn, painted towns, field weather, signal fires, water carriers, market day, night watch, harvest scene for the field survey, grain itinerary and map travellers, granary casebook, facial and material textures, painted shields, campaign openings, lessons, works, occasions, Compendium scenes and portraits; family seals; trees and meadow', OWN, MIT, 'AI generated for this game, then cut, scaled and encoded for it.'),
    item('The pictures of the feasts and of the news in the streets, Cosa in 197, Equestris, Muranum, Tarracina in 329, Fregellae in 328 and twelve scenes of working and civic life', OWN, MIT, 'New illustrations made with OpenAI image generation. The former pictures based on 0 A.D. remain under CC BY-SA 3.0 in earlier releases.'),
    item('Roman, Greek, Punic, Gallic and Iberian civilian buildings and regional ground textures', 'Wildfire Games and contributors, from 0 A.D.', BY_SA, 'Adapted: models converted and fitted to the game’s parcels, textures recompressed, previews rendered from them. The adapted art stays under CC BY-SA 3.0.', WILDFIRE),
  ]],
  ['Typefaces', [
    item('EB Garamond, for titles, registers and the lettering of the maps', 'The EB Garamond Project Authors', OFL, 'Latin subset, unmodified.', 'https://github.com/octaviopardo/EBGaramond12'),
    item('Cabin, for controls and figures', 'The Cabin Project Authors', OFL, 'Latin subset, unmodified.', 'https://github.com/impallari/Cabin'),
  ]],
  ['Music and sound', [
    item('Night insects, dawn in the grove, market, quayside, hearth, rain on the roof and sandals on four surfaces', OWN, MIT, 'Original effects made with OpenAI Sound, edited and mixed for the game.'),
    item('Ballots, courtyard, spectators, cheers, racing wheels, hoofbeats, breaking wood, game pieces and shields', OWN, MIT, 'Original effects generated with OpenAI Sound, edited and mixed for the game.'),
    item('Passing cart, courtyard doves and handling pottery', OWN, MIT, 'Original AI-generated sound effects made with OpenAI Sound.'),
    item('“The Governor”, “Roman Ingenuity”, “Harvest Festival”, “Juno Protect You”, “Helen Leaves Sparta”, “Celtica”, “The Hellespont” and “Peaks of Atlas”; harbour, market, farmyard, shore, river, birdsong, wind and thunder; a forge, a gate, a ship and a falling building', 'Wildfire Games, from 0 A.D.', BY_SA, '© 2009 Wildfire Games. The soundtrack’s main composer is Omri Lahav (play0ad.com/media/music). Re-encoded at a lower bitrate.', WILDFIRE),
    item('“Honor Bound”, “Mediterranean Waves”, “Elysian Fields”, “Water’s Edge”, “Sunrise”, “Cisalpine Gaul”, “The Pillars of Hercules”, “Harsh Lands, Rugged People”, “Forging a City-State”, “An Old Warhorse Goes to Pasture”, “From Every Corner”, “Harvest Moon”, “Expedition” and “Northern Frontier”', 'Wildfire Games, from 0 A.D.', BY_SA, '© 2009 Wildfire Games. Re-encoded at a lower bitrate.', WILDFIRE),
    item('“Dried Tears”; cattle, hens, pigs, sheep and horses; saw, mallet, chisel, axe, pick and sickle; greetings in Latin and Greek', 'Wildfire Games, from 0 A.D.', BY_SA, '© 2009 Wildfire Games. The music is encoded again as Opus. The single-file game holds the sounds at a lower bitrate; the source archive keeps the original recordings.', WILDFIRE),
    item('“Alba Longa Burns”, “Mountain Idyll”, rain, outdoor crowd and town alarm', 'Wildfire Games and contributors, from 0 A.D.', BY_SA, 'Resampled and re-encoded for the game.', WILDFIRE),
    item('Epitaph of Seikilos, sung', 'Marcus Harvey (User:Byz)', ['CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/'], 'Re-encoded as Ogg Vorbis.', 'https://commons.wikimedia.org/wiki/File:%CE%9F_%CE%95%CF%80%CE%B9%CF%84%CE%AC%CF%86%CE%B9%CE%BF%CF%82_%CF%84%CE%BF%CF%85_%CE%A3%CE%B5%E1%BF%96%CE%BA%CE%B9%CE%BB%CE%BF%CF%85_-_Epitaph_of_Seikilos.ogg'),
    item('Epitaph of Seikilos, MIDI', 'Chinasaur', PUBLIC, 'Rendered with a synthesized plucked instrument.', 'https://commons.wikimedia.org/wiki/File:Seikilos.mid'),
    item('First Delphic Hymn, MIDI', 'Rnabet, revised by Codell', PUBLIC, 'Rendered with synthesized plucked instruments.', 'https://commons.wikimedia.org/wiki/File:1st_delphic_hymn.mid'),
    item('Carnyx', 'Kabuto 7', BY_SA, 'Re-encoded as Ogg Vorbis.', 'https://commons.wikimedia.org/wiki/File:Carnyx.ogg'),
    item('Lyre at Dusk, a colonnade and a clay counter on wood', OWN, MIT, 'Original music and sounds generated with OpenAI Sound for this game. The melody is invented.'),
    item('“Salt and Laurel”, “The Potter’s Garden”, “Night Ferries” and “Travertine Steps”', OWN, MIT, 'Original compositions for paired strings, pipe and frame drum. Rendered with tools/render-town.py.'),
    item('“Septenarii” and “Anapaests”, for the plays', OWN, MIT, 'Two reed pipes and a foot-clapper, synthesised in code with tools/render-stage-music.py. The rhythms are those of comic and tragic verse. The tunes are invented, for none survives.'),
    item('“The Open Court”, “Stepping Stones”, “The Speaker’s Step”, “Incense”, “Dice and Must”, “Furrow and Fallow” and “The Coasting Ship”', OWN, MIT, 'Original compositions for house, street, forum, temple, tavern, country and sea: lyre, double pipe, frame drum, bronze and horn, synthesised in code.'),
    item('Paean in Fives, Three Pipes, Two Horns, Mist on the Macra and Pelodes at Dusk', OWN, MIT, 'Original instrumental music generated with OpenAI Sound. The Sardinian triple-pipe figure and Polybius 12.4 inspired the instrumentation. All melodies are invented.'),
    item('“Song of Seikilos”', 'The melody cut on the Seikilos stele (Tralles, first or second century CE)', MIT, 'The oldest complete melody that survives, in the public domain. Its notes are played on a plucked string and a reed pipe synthesised in code for this game; the note lengths follow the long and short marks on the stone.'),
    item('Twenty-seven town ambiences including the open strand at Tarracina, twelve situation cues, sixteen close-ups of work and twelve selection sounds (“The sounds of the Republic”)', OWN, MIT, 'AI generated for this game with Sound, then edited, looped and levelled. Interpretations of ancient life, not reconstructions.'),
  ]],
  ['Field recordings and Foley', [
    item('Cloth, locks, doors, coins, paper and tableware', 'OwlishMedia', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/202-more-sound-effects'),
    item('Wood, stone and hand tools', 'Bart', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/68-workshop-sounds'),
    item('Steps on stone and sand', 'Fantozzi via qubodup', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/fantozzis-footsteps-grasssand-stone'),
    item('Bird calls', 'isaiah658', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/ambient-bird-sounds'),
    item('Summer insects', 'syncopika', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/cicada-sounds'),
    item('Fireplace', 'AntumDeluge', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/fire-crackling'),
    item('Sheep', 'mikewest via AntumDeluge', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/sheep-baa'),
    item('Running water', 'TyberiusGames', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://opengameart.org/content/waterflow-sound'),
    item('Headless tambourine', 'Michielderoo', CC_ZERO, 'Excerpt · trimmed, filtered and levelled for the game.', 'https://commons.wikimedia.org/wiki/File:Headless_tambourine.wav'),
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
const CREDITS_NOTE = 'Each licence covers its own material only. No author or institution named here endorses the game. The source archive holds the full licence texts (docs/licenses), the record of every asset (ASSET-MANIFEST.json) and the conversion records. Field recordings are included as game-ready excerpts with pinned links to the originals.';

const link = (text, url) => url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>` : e(text);
/** The credits as a panel body. */
export const creditsHTML = () => `<section class="credits"><p class="intro">Ager Romanus ${RELEASE}</p>${CREDITS.map(([heading, items]) => `<h3>${e(heading)}</h3><dl>${items.map(c => `<dt>${e(c.what)}</dt><dd>${link(c.who, c.url)} · ${link(c.licence[0], c.licence[1])}${c.note ? `<small>${e(c.note)}</small>` : ''}</dd>`).join('')}</dl>`).join('')}<p class="fine-print">${e(CREDITS_NOTE)}</p></section>`;

const mdLink = (text, url) => url ? `[${text}](${url})` : text;
/** The same credits as the Markdown of CREDITS.md. */
export const creditsMarkdown = () => `# Ager Romanus ${RELEASE} · Credits and licences\n\n${CREDITS.map(([heading, items]) => `## ${heading}\n\n${items.map(c => `- **${c.what}.** ${mdLink(c.who, c.url)} · ${mdLink(c.licence[0], c.licence[1])}.${c.note ? ` ${c.note}` : ''}`).join('\n')}`).join('\n\n')}\n\n${CREDITS_NOTE}\n`;