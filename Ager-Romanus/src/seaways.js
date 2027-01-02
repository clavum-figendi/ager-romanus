// The sea as a merchant knew it: named stretches of water, each with its own dangers, wars and seasons. One curve of
// winter risk serves every hull. Percentages are game values; the wars and pirates behind them are cited beside each.
import { roll } from './kernel.js';
import { TOWNS } from './towns.js';
import { sailingDays, seaCourse } from './sea-lanes.js';

/** Home waters of a campaign with no harbour of its own in the registry: the mouth of the Tiber. */
export const OSTIA = Object.freeze({ at: [12.29, 41.75], via: ['tyrrhenian'] });
const WATERS = Object.freeze({ gades: 'the Ocean beyond the Pillars', pillars: 'the Strait', alboran: 'the coast of Baetica', palos: 'the cape of New Carthage', iberus: 'the Balearic sea', lion: 'the Gulf of Massalia', ligurian: 'the Ligurian coast', corsica: 'the Corsican channel', tyrrhenian: 'the Tyrrhenian sea', campania: 'the Campanian coast', lipari: 'the Lipari islands', messina: 'the strait of Messana', lilybaeum: 'the west of Sicily', sardinia: 'the Sardinian sea', africa: 'the African coast', syrtis: 'the Syrtis', pachynus: 'Cape Pachynus', tarentine: 'the gulf of Tarentum', iapygia: 'the Iapygian cape', otranto: 'the crossing to Illyria', adriatic: 'the Adriatic', histria: 'the head of the Adriatic', ionian: 'the Ionian sea', gulf: 'the Corinthian gulf', taenarum: 'Cape Taenarum', malea: 'Cape Malea', saronic: 'the Saronic gulf', cyclades: 'the Cyclades', icaria: 'the Icarian sea', carpathian: 'the Carpathian sea', crete: 'the south of Crete', libyan: 'the Libyan sea', pharos: 'the coast of Egypt', cyprus: 'the Cilician sea', phoenicia: 'the Phoenician coast', hellespont: 'the Hellespont', bosporus: 'the Bosporus', euxine: 'the Euxine', taphros: 'the strait of Taphros', sardoum: 'the outer Sardinian sea' });
/** Danger from weather on each stretch, in the thousand, by thirty days from 1 March. Vegetius (4.39) shuts the sea from 11 November to 10 March and calls the weeks on either side doubtful. */
export const WEATHER_RISK = Object.freeze([26, 12, 7, 4, 4, 4, 6, 14, 34, 48, 50, 40]);
/** What a passage takes in the same months, in the hundred of a summer one. */
export const SEASON_DAYS = Object.freeze([130, 115, 105, 100, 100, 100, 105, 120, 150, 170, 170, 155]);
const spans = (names, list) => names.map(n => [n, list]);
/** Waters no Roman hull may enter: [from, to] BCE. */
const SHUT = Object.freeze(Object.fromEntries([
  ...spans(['gades', 'pillars', 'alboran'], [[264, 241], [218, 206]]),          // Punic fleets and bases (Polybius 1 to 3; Livy 28.37)
  ...spans(['africa', 'syrtis'], [[264, 241], [218, 202], [149, 146]]),
  ...spans(['cyclades', 'icaria'], [[88, 86]]),                                  // Mithridates’ fleet (Appian, Mithridatic Wars 27–28)
  ...spans(['hellespont', 'bosporus', 'euxine'], [[88, 85], [74, 71]]),
]));
/** Pirates, in the thousand on each stretch: [from, to, risk]. */
const PIRATES = Object.freeze(Object.fromEntries([
  ...spans(['otranto', 'adriatic'], [[260, 229, 45], [220, 219, 30]]),           // Illyrian galleys (Polybius 2.8; 3.16)
  ...spans(['iberus', 'palos'], [[140, 123, 40]]),                               // the Balearic charge against the islanders (Strabo 3.5.1)
  ...spans(['cyprus', 'phoenicia', 'carpathian', 'crete', 'cyclades', 'icaria'], [[139, 67, 55]]), // Cilicians and Cretans (Strabo 14.5.2; Appian, Mithridatic Wars 92–93)
  ...spans(['tyrrhenian', 'campania', 'messina', 'lipari', 'pachynus', 'lilybaeum'], [[74, 67, 40], [42, 36, 50]]), // the raid on Ostia (Cicero, On the Manilian Law 33); Sextus Pompey
  ...spans(['taphros', 'sardoum'], [[41, 38, 50]]),                              // his captains round Sardinia (Appian, Civil Wars 5.56, 5.67, 5.80)
]));
const COMMON = 5, NEAR = 140;
const yearOf = w => w.startYearBCE - Math.floor(w.day / 360), within = (list, year) => list?.find(([a, b]) => year <= a && year >= b) ?? null;
export const monthOf = day => Math.floor((day % 360) / 30);
/** Where the town’s ships put to sea, or null inland. Ostia loads by lighter across the bar, Aquileia through the lagoon. */
export const harbourOf = w => TOWNS[w.options.scenario]?.harbour ?? (w.geography?.placeId === 'ostia' || w.routes.some(r => r.type === 'sea') ? OSTIA : null);
// A colony's direct connections, distinct from a port's existence or a
// temporary blockade. Keep command, caller and replay destination IDs stable.
// The thresholds are modelling choices explained in docs/LIRIS.md.
const earlyPorts = new Set(['Massalia', 'Carthage', 'Syracuse', 'Tarentum']);
export function servesPort(w, port, day = w.day) {
  if (w.options.scenario === 'fregellae-328') return false;
  if (w.options.scenario !== 'tarracina-329') return true;
  const year = w.startYearBCE - Math.floor(day / 360);
  if (port.name === 'Delos') return year <= 166;
  if (port.name === 'Gades') return year <= 240;
  return year <= 273 || earlyPorts.has(port.name);
}
const near = w => w.settlement?.world?.threats.some(t => t.from === 'sea') ?? false;
/** The stretches a voyage crosses, with what threatens each today. */
export function legs(w, port, day = w.day) {
  const home = harbourOf(w); if (!home) return null;
  const year = w.startYearBCE - Math.floor(day / 360), month = monthOf(day);
  return seaCourse(home, port).map((id, i) => ({ id, name: WATERS[id], shut: !!within(SHUT[id], year), weather: WEATHER_RISK[month], pirates: (within(PIRATES[id], year)?.[2] ?? COMMON) + (i === 0 && near(w) ? NEAR : 0), home: i === 0 }));
}
/** Days one way at this season, or null when some stretch is shut to Romans. */
export function sailing(w, port, day = w.day) {
  if (!servesPort(w, port, day)) return null;
  const list = legs(w, port, day); if (!list || list.some(l => l.shut)) return null;
  // With every road to the water watched, nobody weighs anchor.
  const sea = w.routes.filter(r => r.type === 'sea'); if (sea.length && sea.every(r => !r.open || r.closedUntil > day)) return null;
  return Math.ceil(sailingDays(harbourOf(w), port) * SEASON_DAYS[monthOf(day)] / 100);
}
/** The danger of a round trip in the hundred, as a shipmaster would put it, and the worst stretch. */
export function danger(w, port, escort = false) {
  const list = legs(w, port); if (!list) return null;
  const risk = l => l.weather + (escort && l.home ? 0 : l.pirates), safe = list.reduce((n, l) => n * (1 - risk(l) / 1000) ** 2, 1), worst = [...list].sort((a, b) => risk(b) - risk(a))[0];
  return { percent: Math.round((1 - safe) * 100), worst: worst.name, cause: worst.pirates > worst.weather ? 'pirates' : 'weather' };
}
/** What happened to a venture on its way: nothing, a delay, part of the cargo gone, or everything. The town’s warship helps only in the first water outside the harbour. */
export function mishap(w, v, port, escort) {
  const list = legs(w, port); if (!list) return null;
  for (const [i, l] of [...list, ...[...list].reverse()].entries()) {
    const key = `${v.id}:${i}`, n = roll(w, 'sea-leg', key, 1000), pirates = escort && l.home ? 0 : l.pirates;
    if (n < l.weather) { const worst = roll(w, 'sea-storm', key, 10); return { cause: 'weather', where: l.name, kind: worst < 2 ? 'lost' : worst < 5 ? 'part' : 'late', days: 6 + roll(w, 'sea-wait', key, 15) }; }
    if (n < l.weather + pirates) { const worst = roll(w, 'sea-pirates', key, 10); return { cause: 'pirates', where: l.name, kind: worst < 3 ? 'lost' : worst < 8 ? 'part' : 'late', days: 4 + roll(w, 'sea-wait', key, 9) }; }
  }
  return null;
}
export { yearOf };
