// Political map of the Mediterranean by era, for the world atlas (presentation only).
// Each era lists the powers of its time as coarse lon/lat polygons. The polygons are traced on
// land frontiers (rivers, mountain lines, the limits of provinces and kingdoms after the standard
// historical atlases) and run out into the open sea where the frontier is a coast: the atlas
// clips them to the land, so only the land boundaries matter. Accuracy is about half a degree.

// ── Shared frontiers ─────────────────────────────────────────────────────
const ITALY = [[9.6, 44.2], [10.9, 44.15], [12.0, 44.1], [12.7, 44.2], [14.0, 43.5], [17.0, 41.5], [19.0, 40.2], [18.8, 39.6], [17.5, 38.5], [16.2, 37.8], [15.6, 37.95], [15.6, 38.2], [15.69, 38.28], [15.6, 38.45], [15.0, 38.6], [12.0, 40.8], [10.6, 42.0], [10.0, 43.3]];
const CISALPINE = [[6.6, 44.2], [7.0, 45.3], [7.6, 46.2], [10.5, 46.6], [12.5, 46.4], [13.9, 45.9], [13.6, 45.5], [12.5, 44.8], [12.7, 44.2], [12.0, 44.1], [10.9, 44.15], [9.6, 44.2], [8.5, 44.6], [7.6, 44.1]];
const ROME_303 = [[11.6, 42.1], [11.9, 42.3], [12.6, 42.3], [13.1, 42.25], [13.6, 42.15], [13.9, 41.8], [14.2, 41.5], [14.6, 41.2], [14.75, 40.95], [14.65, 40.5], [14.0, 40.4], [12.5, 41.3], [11.6, 41.9]];
const SAMNIUM = [[13.9, 41.8], [14.3, 42.1], [15.0, 42.3], [15.6, 41.6], [15.3, 41.0], [15.0, 40.75], [14.75, 40.95], [14.6, 41.2], [14.2, 41.5]];
const ETRURIA = [[9.6, 44.2], [10.9, 44.15], [11.8, 44.0], [12.4, 43.3], [12.4, 42.6], [11.9, 42.3], [11.6, 42.1], [10.6, 42.0], [10.0, 43.3]];
const SOUTH_ITALY = [[15.0, 40.75], [15.3, 41.0], [16.4, 40.9], [17.2, 40.7], [18.6, 40.3], [18.6, 39.7], [17.3, 39.0], [16.5, 38.2], [15.6, 37.95], [15.6, 38.2], [15.69, 38.28], [15.6, 38.45], [15.7, 39.6], [15.4, 40.1]];
const SICILY = [[12.2, 38.3], [15.6, 38.45], [15.69, 38.28], [15.6, 38.2], [15.6, 37.95], [15.4, 36.5], [12.2, 37.4]];
const SICILY_WEST = [[12.2, 38.3], [13.75, 38.3], [13.6, 37.7], [13.3, 37.3], [12.2, 37.4]];
const SICILY_EAST = [[13.75, 38.3], [15.6, 38.45], [15.69, 38.28], [15.6, 38.2], [15.6, 37.95], [15.4, 36.5], [13.3, 37.3], [13.6, 37.7]];
const HIERO = [[15.3, 37.85], [15.6, 37.95], [15.4, 36.5], [14.6, 36.7], [14.6, 37.3], [14.9, 37.5]];
const SICILY_ROMAN = [[12.2, 38.3], [15.6, 38.45], [15.69, 38.28], [15.6, 38.2], [15.6, 37.95], [15.3, 37.85], [14.9, 37.5], [14.6, 37.3], [14.6, 36.7], [12.2, 37.4]];
const SARD_CORS = [[7.9, 38.7], [10.0, 38.7], [10.0, 43.2], [8.3, 43.2]];
const AFRICA = [[8.3, 37.3], [11.5, 37.5], [11.5, 36.0], [11.2, 33.8], [12.5, 32.8], [15.5, 32.3], [19.0, 30.3], [17.0, 29.5], [10.0, 32.5], [9.0, 34.5], [8.3, 36.0]];
const AFRICA_SMALL = [[8.7, 37.3], [11.5, 37.5], [11.2, 35.3], [10.4, 35.3], [9.0, 36.0]];
const NUMIDIA = [[-2.0, 35.3], [-2.0, 36.0], [8.3, 37.3], [8.3, 36.0], [9.0, 34.5], [6.0, 32.5], [-2.0, 33.5]];
const NUMIDIA_BIG = [[-2.0, 35.3], [-2.0, 36.0], [8.7, 37.3], [9.0, 36.0], [10.4, 35.3], [11.2, 35.3], [11.2, 33.8], [12.5, 32.8], [15.5, 32.3], [19.0, 30.3], [17.0, 29.5], [6.0, 31.5], [-2.0, 33.5]];
const MAURETANIA = [[-8.0, 36.0], [-5.6, 35.95], [-2.0, 36.0], [-2.0, 33.5], [-8.0, 33.0]];
const CYRENAICA = [[19.0, 30.3], [19.8, 32.5], [21.8, 33.2], [25.1, 32.0], [25.1, 29.0], [19.5, 29.0]];
const EGYPT = [[25.1, 31.8], [32.3, 31.5], [34.2, 31.3], [34.9, 29.4], [34.9, 29.0], [25.1, 29.0]];
const CYPRUS = [[32.0, 34.4], [34.8, 34.4], [34.8, 35.9], [32.0, 35.5]];
const CRETE = [[23.3, 34.7], [26.6, 34.7], [26.6, 35.8], [23.3, 35.8]];
const LEVANT = [[34.2, 31.3], [34.9, 29.4], [37.0, 29.0], [37.0, 34.5], [36.4, 34.7], [35.9, 34.7], [35.0, 33.0]];
const SYRIA = [[35.9, 34.7], [36.4, 34.7], [37.0, 34.5], [37.0, 37.0], [36.4, 36.8], [35.9, 36.2], [35.6, 35.5]];
const CILICIA = [[30.5, 36.7], [31.3, 36.8], [32.0, 38.2], [33.8, 38.8], [34.5, 37.5], [36.2, 37.8], [36.4, 36.8], [35.9, 36.2], [34.0, 36.0], [32.0, 36.0], [30.5, 36.2]];
const ASIA = [[26.0, 40.4], [29.05, 40.4], [31.5, 39.8], [32.0, 38.2], [31.3, 36.8], [30.5, 36.7], [29.5, 37.4], [28.8, 36.6], [27.2, 36.6], [26.0, 38.0], [25.9, 39.5]];
const PERGAMON = [[26.5, 39.7], [28.0, 39.7], [28.0, 38.8], [26.5, 38.8]];
const BITHYNIA = [[29.05, 40.4], [29.05, 41.3], [31.5, 41.4], [32.6, 41.8], [32.3, 40.6], [31.5, 39.8]];
const PONTUS = [[32.6, 41.8], [37.0, 41.5], [37.0, 39.8], [35.0, 39.8], [33.5, 40.6], [32.3, 40.6]];
const GALATIA = [[31.5, 39.8], [32.3, 40.6], [33.5, 40.6], [35.0, 39.8], [33.8, 38.8], [32.0, 38.2]];
const CAPPADOCIA = [[35.0, 39.8], [37.0, 39.8], [37.0, 37.8], [36.2, 37.8], [34.5, 37.5], [33.8, 38.8]];
const MACEDON = [[20.5, 41.8], [22.5, 42.3], [24.5, 41.6], [24.7, 40.9], [24.0, 40.2], [23.0, 39.8], [22.6, 39.2], [21.2, 39.0], [20.9, 40.0], [20.6, 40.9]];
const THRACE = [[24.5, 41.6], [22.5, 42.3], [23.0, 43.6], [28.0, 43.6], [29.0, 41.3], [29.0, 41.0], [26.8, 40.4], [26.0, 40.8], [24.7, 40.9]];
const EPIRUS = [[19.3, 40.6], [20.6, 40.9], [20.9, 40.0], [21.2, 39.0], [20.6, 38.8], [19.8, 39.4]];
const GREECE = [[20.6, 38.8], [21.2, 39.0], [22.6, 39.2], [24.2, 38.6], [24.2, 37.6], [23.4, 36.3], [22.4, 36.3], [21.5, 36.8], [20.5, 37.9]];
const ILLYRIA = [[14.4, 44.6], [14.5, 45.2], [17.5, 44.3], [19.5, 43.0], [20.6, 42.0], [20.6, 40.9], [19.3, 40.6], [19.0, 41.0], [17.8, 42.3], [16.0, 43.2]];
const SPAIN_CARTHAGE = [[0.9, 40.75], [-1.5, 40.6], [-3.8, 40.0], [-5.5, 38.6], [-7.4, 37.3], [-6.0, 36.0], [-5.4, 35.95], [-2.0, 36.5], [0.5, 38.5], [0.5, 39.5]];
const SPAIN_NE = [[3.4, 42.4], [2.5, 41.2], [0.9, 40.75], [0.2, 41.3], [1.0, 42.0], [2.5, 42.45]];
const HISPANIA_1 = [[3.4, 42.4], [1.5, 42.6], [-0.5, 42.6], [-2.0, 42.0], [-3.0, 40.8], [-4.5, 39.5], [-6.5, 38.6], [-7.4, 37.3], [-6.0, 36.0], [-5.4, 35.95], [-2.0, 36.5], [0.5, 38.5], [0.5, 39.5], [0.9, 40.75], [2.5, 41.2]];
const HISPANIA_2 = [[3.4, 42.4], [1.5, 42.6], [-1.8, 43.0], [-3.5, 42.5], [-6.0, 41.8], [-8.0, 41.2], [-8.0, 37.0], [-7.4, 37.0], [-6.0, 36.0], [-5.4, 35.95], [-2.0, 36.5], [0.5, 38.5], [0.5, 39.5], [0.9, 40.75], [2.5, 41.2]];
const NARBONENSIS = [[3.3, 42.4], [1.8, 42.6], [1.2, 43.6], [2.0, 44.2], [4.5, 45.6], [6.0, 46.3], [7.0, 45.5], [6.8, 44.4], [7.6, 43.8], [7.5, 43.2], [3.6, 43.0]];
// The country of the Helvetii between the lake, the Alps and the Rhine; then the Rhine itself, and the ocean.
const GAUL_NORTH = [[6.0, 46.3], [6.2, 46.2], [6.9, 46.35], [7.4, 46.6], [8.4, 46.9], [9.5, 47.5], [8.6, 47.7], [7.6, 47.55], [7.6, 48.2], [8.3, 49.2], [-5.5, 49.2], [-5.5, 46.0], [-1.5, 45.0]];
const GAUL = [[-1.8, 43.4], [-0.5, 42.9], [1.8, 42.6], [1.2, 43.6], [2.0, 44.2], [4.5, 45.6], ...GAUL_NORTH];
const GAUL_ALL = [[-1.8, 43.4], [-0.5, 42.9], [1.8, 42.6], [3.3, 42.4], [3.6, 43.0], [7.5, 43.2], [7.6, 43.8], [6.8, 44.4], [7.0, 45.5], ...GAUL_NORTH];

/** Colour and label style of each kind of power. */
export const POWER_STYLE = Object.freeze({
  rome: { fill: '#a3362a', ink: '#6e1f16' }, carthage: { fill: '#6b4a9a', ink: '#3e2a62' }, macedon: { fill: '#2f6aa8', ink: '#1f3f66' },
  seleucid: { fill: '#c99a45', ink: '#6e4a12' }, ptolemaic: { fill: '#4f8a6f', ink: '#24503d' }, greek: { fill: '#6fa3db', ink: '#28507a' },
  kingdom: { fill: '#b0743a', ink: '#5e3a17' }, peoples: { fill: '#8f8369', ink: '#4c4535' },
});
const P = (name, kind, at, ...polys) => Object.freeze({ name, kind, at, polys });

/** The powers of an era as those of the one before, with what changed: a new power, or null for one that is gone. */
const after = (realms, changes) => [...realms.filter(p => !Object.hasOwn(changes, p.name)), ...Object.entries(changes).flatMap(([name, p]) => p ? [P(name, ...p)] : [])];
/** Rome and what it holds is always the first of the list. */
const roman = (name, ...polys) => P(name, 'rome', [14.6, 41.4], ...polys);
const WAR_WITH_HANNIBAL = [
    roman('Rome and its allies', ITALY, SICILY_ROMAN, SARD_CORS, SPAIN_NE), P('Syracuse', 'greek', [15.0, 37.1], HIERO), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SPAIN_CARTHAGE),
    P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Greek leagues', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS), P('Illyrians', 'peoples', [18.0, 43.2], ILLYRIA),
    P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Seleucid kingdom', 'seleucid', [31.0, 38.3], ASIA, CILICIA, SYRIA), P('Pergamon', 'kingdom', [27.2, 39.25], PERGAMON),
    P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA), P('Pontus', 'kingdom', [35.2, 40.7], PONTUS), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS, LEVANT),
    P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA)];
// Until the peace of Apamea (188) the west of Asia Minor was the Seleucid king's or its cities' own; the Boii were beaten in 191.
const AFTER_ZAMA = [
    roman('Rome and its allies', ITALY, SICILY, SARD_CORS, HISPANIA_1), P('Gauls of the Po', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [10.0, 36.3], AFRICA_SMALL), P('Numidia', 'kingdom', [4.0, 34.6], NUMIDIA_BIG),
    P('Mauretania', 'kingdom', [-5.0, 34.3], MAURETANIA), P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Achaean & Aetolian leagues', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Illyrians', 'peoples', [18.0, 43.2], ILLYRIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Pergamon', 'kingdom', [27.2, 39.25], PERGAMON), P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA),
    P('Pontus', 'kingdom', [35.2, 40.7], PONTUS), P('Galatians', 'peoples', [33.1, 39.5], GALATIA), P('Cappadocia', 'kingdom', [35.6, 38.7], CAPPADOCIA),
    P('Seleucid kingdom', 'seleucid', [35.4, 35.6], ASIA, CILICIA, SYRIA, LEVANT), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS), P('Gauls', 'peoples', [2.0, 45.5], GAUL_ALL)];
const BOII_BEATEN = [roman('Rome and its allies', ITALY, CISALPINE, SICILY, SARD_CORS, HISPANIA_1), ...after(AFTER_ZAMA.slice(1), { 'Gauls of the Po': null })];
const APAMEA = after(BOII_BEATEN, { Pergamon: ['kingdom', [28.4, 38.8], ASIA], 'Seleucid kingdom': ['seleucid', [35.4, 35.6], CILICIA, SYRIA, LEVANT] });
const PROVINCES = [ITALY, CISALPINE, SICILY, SARD_CORS, HISPANIA_2, AFRICA_SMALL, MACEDON, EPIRUS, GREECE, ILLYRIA];
const AFTER_CORINTH = [roman('Roman Republic', ...PROVINCES), ...after(APAMEA.slice(1), { Carthage: null, Macedon: null, 'Achaean & Aetolian leagues': null, Epirus: null, Illyrians: null })];
const ASIA_ROMAN = [roman('Roman Republic', ...PROVINCES, ASIA), ...after(AFTER_CORINTH.slice(1), { Pergamon: null })];
const MARIUS = [roman('Roman Republic', ...PROVINCES, ASIA, NARBONENSIS, CILICIA), P('Numidia', 'kingdom', [4.0, 34.6], NUMIDIA_BIG), P('Mauretania', 'kingdom', [-5.0, 34.3], MAURETANIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA), P('Pontus', 'kingdom', [35.0, 40.6], PONTUS, CAPPADOCIA),
    P('Galatians', 'peoples', [33.1, 39.5], GALATIA), P('Seleucid kingdom', 'seleucid', [36.3, 35.4], SYRIA, LEVANT), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYPRUS), P('Cyrene', 'ptolemaic', [22.3, 31.3], CYRENAICA), P('Gauls', 'peoples', [1.0, 45.6], GAUL)];
const CAESAR = [roman('Roman Republic', ...PROVINCES, ASIA, GAUL_ALL, CILICIA, CYRENAICA, BITHYNIA, PONTUS, SYRIA, LEVANT, CRETE, CYPRUS), P('Numidia', 'kingdom', [4.0, 34.6], NUMIDIA_BIG),
    P('Mauretania', 'kingdom', [-5.0, 34.3], MAURETANIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Galatia', 'kingdom', [33.1, 39.5], GALATIA), P('Cappadocia', 'kingdom', [35.6, 38.7], CAPPADOCIA), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT)];

// The west and the Aegean from the colonies of 329 and 328 until the Successors call themselves kings.
const BEFORE_THE_KINGS = [
    P('Rome and its allies', 'rome', [12.78, 41.78], [[11.97, 42.08], [12.45, 42.2], [12.97, 41.97], [13.34, 41.72], [13.36, 41.42], [13.62, 41.36], [14.2, 41.21], [14.38, 41.02], [14.1, 40.92], [13.69, 41.18], [12.94, 41.12], [12.3, 41.57]]),
    P('Samnites', 'peoples', [14.6, 41.55], SAMNIUM), P('Etruscan cities', 'peoples', [11.3, 43.1], ETRURIA),
    P('Greek cities & Italic peoples', 'greek', [16.3, 39.6], SOUTH_ITALY), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SICILY_WEST, SARD_CORS),
    P('Sicilian cities', 'greek', [14.6, 37.4], SICILY_EAST), P('Greek cities', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Bithynians', 'peoples', [30.6, 40.8], BITHYNIA), P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA)];

/** Eras, newest last; an era applies from its `from` year BCE down to the next era's start. */
export const POLITICAL_ERAS = Object.freeze([
  // Livy 8.14, 8.19–23. A zone of Roman alliances on the coast, with the disputed valley between it and
  // Samnium left uncoloured. In the east Alexander holds Asia Minor, Syria and Egypt by 331 (Arrian 1–3),
  // while Cyrene treats with him and Bithynia and Cappadocia stay under their own rulers.
  { from: Infinity, label: 'The Mediterranean c. 330 BCE', realms: [...BEFORE_THE_KINGS,
    P('Macedon', 'macedon', [22.4, 40.9], MACEDON, THRACE), P('Alexander’s conquests', 'macedon', [31.0, 38.3], ASIA, CILICIA, SYRIA, LEVANT, EGYPT, CYPRUS),
    P('Cyrene', 'greek', [22.3, 31.3], CYRENAICA), P('Cappadocia', 'kingdom', [35.6, 38.7], CAPPADOCIA)] },
  // From Alexander’s death to the year his generals took the name of kings: a view of about 315, when Antigonus
  // held Asia from the Hellespont to Gaza and Seleucus was beyond this map (Diodorus 18.3, 19.57–59, 20.53).
  { from: 323, label: 'The Successors, 323–305 BCE', realms: [...BEFORE_THE_KINGS,
    P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Lysimachus', 'kingdom', [26.0, 42.6], THRACE),
    P('Antigonus', 'seleucid', [31.0, 38.3], ASIA, CILICIA, SYRIA, LEVANT, CAPPADOCIA), P('Ptolemy', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS)] },
  { from: 304, label: 'The Mediterranean c. 300 BCE', realms: [
    P('Rome and the Latins', 'rome', [12.9, 41.75], ROME_303), P('Samnites', 'peoples', [14.6, 41.55], SAMNIUM), P('Etruscan cities', 'peoples', [11.3, 43.1], ETRURIA),
    P('Greek cities & Lucanians', 'greek', [16.3, 39.6], SOUTH_ITALY), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SICILY_WEST, SARD_CORS),
    P('Syracuse', 'greek', [14.6, 37.4], SICILY_EAST), P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Greek cities', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Lysimachus', 'kingdom', [26.5, 42.4], THRACE, ASIA), P('Seleucus', 'seleucid', [35.0, 37.0], CILICIA, SYRIA, CAPPADOCIA), P('Ptolemy', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS, LEVANT),
    P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA)] },
  { from: 289, label: 'The Mediterranean c. 270 BCE', realms: [
    P('Rome and its allies', 'rome', [14.6, 41.4], ITALY), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SICILY_WEST, SARD_CORS),
    P('Syracuse', 'greek', [14.6, 37.4], SICILY_EAST), P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Greek leagues', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Seleucid kingdom', 'seleucid', [31.0, 38.3], ASIA, CILICIA, SYRIA), P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA), P('Pontus', 'kingdom', [35.2, 40.7], PONTUS),
    P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS, LEVANT), P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA)] },
  { from: 264, label: 'The First Punic War, 264–241 BCE', realms: [
    P('Rome and its allies', 'rome', [14.6, 41.4], ITALY), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SICILY_WEST, SARD_CORS),
    P('Hiero of Syracuse', 'greek', [15.0, 37.1], HIERO), P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Greek leagues', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Illyrians', 'peoples', [18.0, 43.2], ILLYRIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Seleucid kingdom', 'seleucid', [31.0, 38.3], ASIA, CILICIA, SYRIA),
    P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA), P('Pontus', 'kingdom', [35.2, 40.7], PONTUS), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS, LEVANT),
    P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA)] },
  { from: 240, label: 'Between the Punic Wars, 241–218 BCE', realms: [
    P('Rome and its allies', 'rome', [14.6, 41.4], ITALY, SICILY_ROMAN, SARD_CORS), P('Gauls', 'peoples', [10.0, 45.3], CISALPINE), P('Carthage', 'carthage', [9.6, 34.8], AFRICA, SPAIN_CARTHAGE),
    P('Hiero of Syracuse', 'greek', [15.0, 37.1], HIERO), P('Macedon', 'macedon', [22.4, 40.9], MACEDON), P('Greek leagues', 'greek', [22.2, 37.7], GREECE), P('Epirus', 'greek', [20.4, 39.6], EPIRUS),
    P('Illyrians', 'peoples', [18.0, 43.2], ILLYRIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Seleucid kingdom', 'seleucid', [31.0, 38.3], ASIA, CILICIA, SYRIA), P('Pergamon', 'kingdom', [27.2, 39.25], PERGAMON),
    P('Bithynia', 'kingdom', [30.6, 40.8], BITHYNIA), P('Pontus', 'kingdom', [35.2, 40.7], PONTUS), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT, CYRENAICA, CYPRUS, LEVANT),
    P('Numidians', 'peoples', [3.0, 34.8], NUMIDIA), P('Moors', 'peoples', [-5.0, 34.3], MAURETANIA), P('Iberians & Celtiberians', 'peoples', [-3.5, 41.6], [[-1.5, 40.6], [0.2, 41.3], [1.0, 42.0], [-0.5, 42.6], [-1.8, 43.0], [-6.0, 41.8], [-5.5, 38.6], [-3.8, 40.0]])] },
  { from: 218, label: 'Hannibal’s War, 218–212 BCE', realms: WAR_WITH_HANNIBAL },
  // Marcellus took Syracuse in 212 (Livy 25.23–31).
  { from: 211, label: 'Hannibal’s War, 211–201 BCE', realms: [roman('Rome and its allies', ITALY, SICILY, SARD_CORS, SPAIN_NE), ...after(WAR_WITH_HANNIBAL.slice(1), { Syracuse: null })] },
  { from: 200, label: 'Rome and the kingdoms, 200–191 BCE', realms: AFTER_ZAMA },
  { from: 190, label: 'The war with Antiochus, 190–189 BCE', realms: BOII_BEATEN },
  { from: 188, label: 'After the peace of Apamea, 188–168 BCE', realms: APAMEA },
  // Pydna and the settlement of 167: Macedon in four republics, seventy towns of Epirus plundered (Livy 45.29, 45.34).
  { from: 167, label: 'After Pydna, 167–147 BCE', realms: after(APAMEA, { Macedon: null, 'The four Macedonian republics': ['greek', [22.4, 40.9], MACEDON], Epirus: null, 'What is left of Epirus': ['peoples', [20.4, 39.6], EPIRUS] }) },
  { from: 146, label: 'The provinces after 146 BCE', realms: AFTER_CORINTH },
  // Attalus III left his kingdom to Rome in 133; the province was in order by 129.
  { from: 133, label: 'Asia is Rome’s, 133–122 BCE', realms: ASIA_ROMAN },
  { from: 121, label: 'The age of Marius and Sulla, 121–75 BCE', realms: MARIUS },
  { from: 74, label: 'Bithynia and Cyrene are Rome’s, 74–67 BCE', realms: [roman('Roman Republic', ...PROVINCES, ASIA, NARBONENSIS, CILICIA, CYRENAICA, BITHYNIA), ...after(MARIUS.slice(1), { Bithynia: null, Cyrene: null })] },
  { from: 66, label: 'Pompey’s settlement, 66–51 BCE', realms: [
    P('Roman Republic', 'rome', [14.6, 41.4], ITALY, CISALPINE, SICILY, SARD_CORS, HISPANIA_2, AFRICA_SMALL, MACEDON, EPIRUS, GREECE, ILLYRIA, ASIA, NARBONENSIS, CILICIA, CYRENAICA, BITHYNIA, PONTUS, SYRIA, LEVANT, CRETE, CYPRUS),
    P('Numidia', 'kingdom', [4.0, 34.6], NUMIDIA_BIG), P('Mauretania', 'kingdom', [-5.0, 34.3], MAURETANIA), P('Thracians', 'peoples', [26.0, 42.6], THRACE), P('Galatia', 'kingdom', [33.1, 39.5], GALATIA),
    P('Cappadocia', 'kingdom', [35.6, 38.7], CAPPADOCIA), P('Ptolemaic Egypt', 'ptolemaic', [29.5, 30.3], EGYPT), P('Gauls', 'peoples', [1.0, 45.6], GAUL)] },
  { from: 50, label: 'Caesar’s Mediterranean, 50–47 BCE', realms: CAESAR },
  // After Thapsus Caesar made Numidia a province (Bell. Afr. 97).
  { from: 46, label: 'Caesar’s Mediterranean, from 46 BCE', realms: [roman('Roman Republic', ...CAESAR[0].polys, NUMIDIA_BIG), ...after(CAESAR.slice(1), { Numidia: null })] },
]);

/** The political era for a year BCE. */
export const politicalEra = yearBCE => POLITICAL_ERAS.findLast(e => yearBCE <= e.from) ?? POLITICAL_ERAS[0];
