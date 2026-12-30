// Passages that a text names in brackets, “(Livy 27.10)”. On a page they go behind the disc that tells how firmly a thing is known
// (surety.js), a message that passes by leaves them out, and the translator knows every text without them as well (localization.js).
const WORKS = ['Livy', 'Polybius', 'Cicero', 'Cato', 'Varro', 'Pliny', 'Plutarch', 'Strabo', 'Appian', 'Ovid', 'Diodorus', 'Dionysius', 'Cassius Dio', 'Velleius', 'Caesar', 'Pausanias', 'Suetonius', 'Gellius', 'Sallust', 'Vitruvius', 'Valerius Maximus',
  'Festus', 'Florus', 'Columella', 'Digest', 'Macrobius', 'Horace', 'Tacitus', 'Vergil', 'Hesiod', 'Seneca', 'Asconius', 'Frontinus', 'Orosius', 'Justin', 'Athenaeus', 'Demosthenes', 'Josephus', 'Diogenes', 'Tertullian', 'Quintilian', 'Pollux', 'Eupolis',
  'Rutilius', 'Pomponius', 'Plautus', 'Verrines', 'On Agriculture', 'Natural History', 'Civil Wars?', 'Roman Questions', 'Periochae', 'Law of', '[Ll]ex', 'Tabula', 'Charter of', 'CIL', 'ILS', 'ILLRP', 'IG', 'AE'];
const PASSAGE = new RegExp(`\\s*\\(((?:cf\\. |see )?[^()]*\\b(?:${WORKS.join('|')})\\b[^()]*\\d[^()]*)\\)`, 'g');
/** A text without the passages that it names, and the passages. */
export function bare(text) {
  const found = [];
  return { text: text.includes('(') ? text.replace(PASSAGE, (_, passage) => { found.push(passage); return ''; }).trimStart() : text, found };
}
/** “Livy 27.10; CIL X 1781” vouches for what stands before it. With words of its own, “Livy 38.35 records fines on dealers”, it tells of something like it. */
export const vouches = passage => !/(?<![\p{L}’])(?!(?:of|the|to|and|in|on|from|lines?|fragment|bronze|epitaph|inscription)(?![\p{L}]))\p{Ll}{2,}/u.test(passage);
