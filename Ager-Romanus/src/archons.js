// The eponymous archons of Athens, 304/3 to 36/5 BCE, by the year in which each entered office. After M. J. Osborne, "The Archons of
// Athens 300/299–228/7", Zeitschrift für Papyrologie und Epigraphik 171 (2009), and his Athens in the Third Century B.C. (2012); J. S. Traill
// and C. Habicht for the years to 141/0; B. D. Meritt, "Athenian Archons 347/6–48/7 B.C.", Historia 26 (1977); S. Follet from 60/59.
// Read in the collected list of the English Wikipedia ("Eponymous archon"), which gives these authorities.
//
// No list of the third century survives. Most of its archons are put in order by the tribe that supplied the secretary of the
// council, which came round in turn, and scholars differ by a year or more: Thrasyphon, for example, used to stand in 221/0 and
// stands here in 220/19, with those about him. A question mark is the scholars' own. A year left out has no known archon.
import { gregorian, midsummer } from './day-count.js';
import { moonAt, SYNODIC_MONTH } from './moon.js';

const RAW = `304 Pherekles|303 Leostratos|302 Nikokles|301 Klearchos|300 Hegemachos|299 Euktemon|298 Mnesidemos|297 Antiphates|296 Nikias|295 Nikostratos
294 Olympiodoros|293 Olympiodoros, for the second time|292 Philippos|291 Charinos?|290 Ambrosios?|289 Ariston?|288 Kimon|287 Xenophon|286 Diokles|285 Diotimos
284 Isaios|283 Euthios|282 Nikias|281 Ourias|280 Telokles|279 Anaxikrates|278 Demokles|277 Aristonymos|276 Philokrates|275 Olbios|274 Euboulos|273 Glaukippos
272 Lysitheides|271 Pytharatos|270 Sosistratos|269 Peithidemos|268 Diogeiton|267 Menekles|266 Nikias of Otryne|265 Euboulos|264 Diognetos|263 Antipatros
262 Arrheneides|261 …sinos|260 Philostratos|259 Philinos|258 Antiphon|257 Thymochares|256 Antimachos|255 Kleomachos|254 Phanostratos|253 Pheidostratos
252 Kallimedes|251 Thersilochos|250 Polyeuktos|249 Hieron|248 Diomedon|247 Theophemos|246 Philoneos|245 Kydenor|244 Lysiades|243 Eurykleides|242 Phanomachos
241 Lykeas|240 Polystratos|239 Athenodoros|238 Lysias|237 Alkibiades|236 Kimon|235 Ekphantos|234 Lysanias|232 Mneseides?|231 Iason?|228 Heliodoros|227 Leochares
226 Theophilos|225 Ergochares|224 Niketes|223 Antiphilos|222 Euxenos|220 Thrasyphon|219 Menekrates|218 Chairephon|217 Kallimachos|215 Hagnias|214 Diokles
213 Euphiletos|212 Herakleitos|211 Archelaos|210 Aischron|207 Kallistratos|206 Pantiades|205 Diodotos|204 Apollodoros|203 Proxenides|202 Dionysios|201 Isokrates
200 Nikophon|199 …ippos|197 Ankylos|196 Pleistainos|194 Dionysios|193 Phanarchides|192 Diodotos|191 Timouchos|190 Demetrios|189 Euthykritos|188 Symmachos
187 Theoxenos|186 Zopyros|185 Eupolemos|184 Charikles|183 Hermogenes|182 Timesianax|181 Hippias|180 Dionysios|179 Menedemos|178 Philon|177 …ippos|176 Hippakos
175 Sonikos|174 Alexandros|173 Alexis|172 Sosigenes|171 Antigenes|170 Aphrodisios|169 Eunikos|168 Xenokles|167 Nikosthenes|166 Achaios?|165 Pelops|164 Euergetes
163 Erastos|162 Poseidonios|161 Aristolas|160 Tychandros|159 Aristaimos|158 Aristaichmos|157 Anthesterios|156 Kallistratos|155 Mnestheos|153 Phaidrias
152 Andreas?|151 Zaleukos?|150 Speusippos?|149 Lysiades?|148 Archon, as the list gives his name|147 Epikrates|146 Aristophantos?|145 Metrophanes?|144 Theaitetos
143 Aristophon|142 Mikion?|141 Dionysios?|140 Hagnotheos|139 Diokles|138 Timarchos|137 Herakleitos|136 Timarchides|135 Dionysios|134 Nikomachos|133 Xenon
132 Ergokles|131 Epikles|130 Demostratos|129 Lykiskos|128 Dionysios|127 Theodorides|126 Diotimos|125 Iason|124 Nikias, who died in office, then Isigenes
123 Demetrios|122 Nikodemos|121 Phokion?|120 Eumachos|119 Hipparchos|118 Lenaios|117 Menoites|116 Sarapion|115 Nausias|114 …raton|113 Paramonos|112 Dionysios
111 Sosikrates|110 Polykleitos|109 Iason|108 Demochares|107 Aristarchos|106 Agathokles|105 Andronides?|104 Herakleides|103 Theokles|102 Echekrates|101 Medeios
100 Theodosios|99 Prokles|98 Argeios|97 Herakleitos|96 …kraton|95 Theodotos|94 Kallias|93 Kriton|92 Menedemos|91 Medeios, for the second time
90 Medeios, for the third time|89 Medeios, for the fourth time|88 -|87 Philanthes|86 the hierophant of Eleusis, whose own name might not be spoken|85 Pythokritos
84 Niketas|83 Pammenes|82 Demetrios|81 Ar…|80 Apollodoros|78 Aischraios|77 Seleukos|76 Herakleodoros|75 Aischines|73 Niketes?|71 Aristoxenos?|70 Kriton?
67 Theoxenos?|66 Medeios?|64 Oinophilos|63 …ios|62 Aristeios|61 Theophemos|60 Herodes|59 Leukios|58 Kalliphon|57 Diokles|56 Kointos|55 Aristoxenos|54 Zenon
53 Diodoros|52 Lysandros|51 Lysiades|50 Demetrios|49 Demochares|48 Philokrates|47 Diokles|46 Eukles|45 Diokles|44 Leukios of Rhamnous|43 Polycharmos
42 Euthydomos|41 Nikandros|40 Philostratos|39 Diokles of Melite|38 Menandros of Steiria|37 Kallikratides?|36 Asklepiodoros`;
const ARCHONS = new Map(RAW.split(/[|\n]/).map(entry => { const at = entry.indexOf(' '); return [Number(entry.slice(0, at)), entry.slice(at + 1)]; }));
const [LAST, FIRST] = [Math.min(...ARCHONS.keys()), Math.max(...ARCHONS.keys())];
/** Held to their years by something better than the order of the secretaries: the death of Epicurus (Diogenes Laertius 10.15), the Marble of Paros, the surrender to Antigonus. */
const HELD = new Set([271, 264, 263, 262]);
const RECONSTRUCTED = year => year <= 291 && year >= 210 && !HELD.has(year);

/**
 * The year BCE in which the archon's year in progress on a Julian Day had begun. It began with the month Hekatombaion, in principle at the first new moon
 * after midsummer; the evening of the first crescent is reckoned here from the mean moon. The Athenians put in and left out months and days at will, so that the true day may lie a month off.
 */
export function archonYear(jd) {
  const [year] = gregorian(jd), solstice = midsummer(year), begins = solstice + (360 - moonAt(solstice).elongation) / 360 * SYNODIC_MONTH + 1.5;
  return 1 - year + (jd < begins ? 1 : 0);
}
/** Who gave his name to the Athenian year that began in `year` BCE: `{ years, name, doubt }`, the name null where none is known; null outside the list. `doubt` is `person`, `place` in the order, `damage` to the stone, `none` for the year without an archon, or empty. */
export function archonOf(year) {
  if (year > FIRST || year < LAST) return null;
  const raw = ARCHONS.get(year), end = String(year - 1), years = `${year}/${year % 100 === 0 ? end : year % 10 === 0 ? end.slice(-2) : end.at(-1)}`;
  if (!raw) return { years, name: null, doubt: '' };
  if (raw === '-') return { years, name: null, doubt: 'none' };
  return { years, name: raw.replace('?', ''), doubt: raw.endsWith('?') ? 'person' : raw.includes('…') ? 'damage' : RECONSTRUCTED(year) ? 'place' : '' };
}
