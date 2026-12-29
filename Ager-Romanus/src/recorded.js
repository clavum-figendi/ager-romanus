// Who of the people on the page is in the sources: whoever holds an office that a source gives to a man by name, and the families that
// are known in a town. Everybody else is invented.
import NAMED from '../content/constitutions/holders.json' with { type: 'json' };
import { basis, disc } from './surety.js';
import { isRealPerson } from './view.js';

const flat = value => typeof value === 'string' ? [value] : Object.values(value).flatMap(flat);
const HOLDERS = new Map(Object.entries(NAMED).map(([id, phases]) => [id, new Set(flat(phases))]));
/** Families named in a town, with the source. The man of the game is invented all the same. */
const HOUSES = Object.freeze({
  cosa: { Sestius: 'The Sestii are known at Cosa by the stamps on its wine jars, from the second century BCE on.' }, fregellae: { Sextilius: 'Marcus Sextilius of Fregellae spoke for the loyal colonies in 209 BCE (Livy 27.10.3).' },
  puteoli: { Granius: 'The Granii were magistrates at Puteoli (Plutarch, Sulla 37).', Vestorius: 'Vestorius was a banker at Puteoli (Cicero, Letters to Atticus 14.12).', Cluvius: 'Cluvius of Puteoli lent money in Asia (Cicero, Letters to Friends 13.56).' },
  aquileia: { Barbius: 'The Barbii are known at Aquileia from inscriptions.', Caesernius: 'The Caesernii are known at Aquileia from inscriptions.' }, brundisium: { Laenius: 'Laenius Flaccus of Brundisium sheltered Cicero in 58 BCE (For Plancius 97).' },
  corinth: { Babbius: 'Gnaeus Babbius Philinus built at Corinth under Augustus and Tiberius.' }, ostia: { Lucilius: 'The Lucilii are known at Ostia from the first century BCE (CIL XIV 375).', Cartilius: 'The Cartilii are known at Ostia from the first century BCE.' }
});
/** One of the Romans whom the chronicle names, or the leading man of Agyrium: a townsman who only bears such a name is made up. */
const real = p => (p.roles.includes('roman') || p.name === 'Apollodorus Pyragrus') && isRealPerson(p.name);
/** The disc beside a person: on record, of a family on record, or made up. */
export function personMark(w, p) {
  if (HOLDERS.get(w.constitution?.id)?.has(p.name) || real(p)) return disc('attested');
  const known = HOUSES[w.geography?.placeId], gens = known && Object.keys(known).find(g => p.name.includes(` ${g}`));
  return gens ? basis(`${known[gens]} This member of the family is invented.`, 'partly') : disc('invented');
}
