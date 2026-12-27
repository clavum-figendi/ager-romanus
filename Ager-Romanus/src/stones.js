// The words cut for a public work, in Latin as the towns of Republican Italy cut them: the names, the office, "by decree of
// the senate he saw to the building and approved it" (Aletrium, CIL I² 1529; Pompeii, CIL I² 1627–1636). A title stands on
// a stone only where the town's record has it; elsewhere the names stand alone. A Greek city has a Greek stone. Presentation only.
const PRAENOMEN = { Aulus: 'A', Appius: 'AP', Gaius: 'C', Gnaeus: 'CN', Decimus: 'D', Lucius: 'L', Marcus: 'M', Manius: 'M’', Mamercus: 'MAM', Numerius: 'N', Publius: 'P', Quintus: 'Q', Servius: 'SER', Sextus: 'SEX', Spurius: 'SP', Titus: 'T', Tiberius: 'TI' };
/** What each work was called, in the accusative, with its gender; `p` is a neuter plural. */
const WORKS = Object.freeze({
  well: ['PVTEVM', 'm'], granary: ['HORREVM', 'n'], market: ['PORTICVM', 'f'], temple: ['AEDEM', 'f'], capitolium: ['CAPITOLIVM', 'n'], forum: ['FORVM', 'n'], road: ['VIAM', 'f'],
  wall: ['MVRVM', 'm'], tower: ['TVRRIM', 'f'], cistern: ['CISTERNAM', 'f'], baths: ['BALNEVM', 'n'], theatre: ['THEATRVM', 'n'], amphitheatre: ['SPECTACVLA', 'p'], shrine: ['SACELLVM', 'n'], compitum: ['COMPITVM', 'n'],
  basilica: ['BASILICAM', 'f'], curia: ['CVRIAM', 'f'], bridge: ['PONTEM', 'm'], harbor: ['PORTVM', 'm'], warehouse: ['HORREA', 'p'], emporium: ['EMPORIVM', 'n'], monument: ['STATVAM', 'f'], arch: ['FORNICEM', 'm'], ludus: ['LVDVM', 'm'],
  macellum: ['MACELLVM', 'n'], comitium: ['COMITIVM', 'n'], fountain: ['LACVM', 'm'], aqueduct: ['AQVAM', 'f'], porticus: ['PORTICVM', 'f']
});
const FACIVND = Object.freeze({ m: 'FACIVNDVM', f: 'FACIVNDAM', n: 'FACIVNDVM', p: 'FACIVNDA' });
/** The titles a record can attest, as they were shortened for one man and for two. */
const TITLES = Object.freeze({ Quaestor: ['Q', 'Q · Q'], Censor: ['CENS', 'CENS'], Praetor: ['PR', 'PR · PR'], Aedile: ['AED', 'AED'], Duovir: ['IIVIR', 'IIVIRI'], Quattuorvir: ['IIIIVIR', 'IIIIVIRI'], Prefect: ['PRAEF', 'PRAEF'], Magister: ['MAG', 'MAG'], Consul: ['COS', 'COSS'] });
const NUMERAL = ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const stone = s => s.toUpperCase().replaceAll('U', 'V').replaceAll('J', 'I');
/** A name without the record's own marks, such as "(composite)". */
export const plainName = name => String(name).replace(/\s*\([^)]*\)/g, '').trim();
/** A name as it was cut: the praenomen abbreviated, V for U. */
export function stoneName(name) { const parts = plainName(name).split(/\s+/); return [PRAENOMEN[parts[0]] ?? stone(parts[0]), ...parts.slice(1).map(stone)].join(' · '); }
export const inGreek = w => w.governance?.institution?.status === 'provincial-city' || w.options?.scenario === 'sicily-agyrium' || w.options?.scenario === 'generated-colony-greek';
/** A title on the stone, held `times` times; null where the record attests none. */
export const titleCut = (title, count = 1, times = 1) => TITLES[title] ? TITLES[title][+(count > 1)] + (times > 1 ? ` · ${NUMERAL[times] ?? times}` : '') : null;
/** Several works as they stand on a stone, and the gerundive that agrees with them. */
export function worksCut(types) {
  const known = [...new Map(types.map(t => WORKS[t]).filter(Boolean).map(x => [x[0], x])).values()].slice(0, 6);
  return { nouns: known.map(x => x[0]), faciunda: known.length > 1 ? 'FACIVNDA' : FACIVND[known[0]?.[1] ?? 'n'] };
}
const list = names => names.map(plainName).join(' and ');
/** Records of older rules carry no title: there two magistrates of the first office are meant. */
const titleOn = (w, x) => x.title === undefined ? w.constitution ? null : 'Duovir' : x.title;
/**
 * The stone of one recorded work: its lines, the language, its plain meaning, and a note where the wording is made for the
 * game. `short` abbreviates the formula, as on a small stone.
 */
export function stoneOf(w, x, { short = false, work = 'work' } = {}) {
  const names = list(x.names), two = x.names.length > 1, council = x.council ?? true;
  if (inGreek(w)) return { lang: 'grc', lines: ['Ο ΔΑΜΟΣ'], meaning: `“The people.” ${names} saw to the building of the ${work}.`, note: 'A form Greek cities used; that Agyrium cut it here is invented.'.replace('Agyrium', w.options?.scenario === 'sicily-agyrium' ? 'Agyrium' : 'this town') };
  const title = titleOn(w, x), cut = titleCut(title, x.names.length), { nouns: [noun], faciunda } = worksCut([x.type]), year = (w.startYearBCE ?? 240) - Math.floor((x.day ?? 0) / 360), late = year <= 89;
  const decree = !council ? null : short ? late ? 'D · D' : 'D · S · S' : late ? 'DECVRIONVM · DECRETO' : 'DE · SENATVS · SENTENTIA', other = x.approved && !x.names.includes(x.approved) ? stoneName(x.approved) : null;
  const built = short ? 'FAC · COER' : `${faciunda} · ${two ? 'COERAVERE' : 'COERAVIT'}`, approved = other ? short ? `${other} · PROB` : `${other} · PROBAVIT` : short ? `${two ? 'EIDEMQ' : 'IDEMQ'} · PROB` : `${two ? 'EIDEMQVE' : 'IDEMQVE'} · ${two ? 'PROBAVERE' : 'PROBAVIT'}`;
  const office = !cut ? '' : title === 'Duovir' ? two ? ', the two magistrates' : ', magistrate' : `, ${title.toLowerCase()}${two ? 's' : ''}`;
  return { lang: 'la', lines: [x.names.map(stoneName).join(' · '), [cut, decree, noun ?? (short ? null : 'OPVS')].filter(Boolean).join(' · '), ...(short || !other ? [`${built} · ${approved}`] : [built, approved])], meaning: `${names}${office}${council ? ', by decree of the council' : ''} saw to the building of the ${work}${other ? `, and ${plainName(x.approved)} approved it` : ' and approved it'}.`, note: '' };
}
