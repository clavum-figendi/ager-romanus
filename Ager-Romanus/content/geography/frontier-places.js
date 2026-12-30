// Pleiades representative points for the frontier campaign towns.
// `slug` names the Pleiades name record for the display name, where one is attested for the Republic.
const place = (id, name, lat, lon, pleiades, fromBCE, region, modernName, slug = '', notes = 'Representative point in modern WGS84.') => Object.freeze({
  id, name, lat, lon, period: Object.freeze({ fromBCE, toBCE: 30 }), modernName, kind: 'settlement', region,
  sourceUrl: `https://pleiades.stoa.org/places/${pleiades}`, nameSourceUrl: `https://pleiades.stoa.org/places/${pleiades}${slug && '/' + slug}`, sourceId: `pleiades:${pleiades}`,
  coordinateSystem: 'EPSG:4326', coordinatePrecision: 'precise', rights: 'CC-BY-3.0', credit: 'Pleiades contributors; representative point',
  evidencePeriods: ['hellenistic-republican', 'roman'], notes,
});
export const FRONTIER_PLACES = Object.freeze([
  place('cosa', 'Cosa', 42.4114104, 11.2883770, 413107, 273, 'Etruria', 'Ansedonia'),
  place('fregellae', 'Fregellae', 41.536667, 13.538889, 432846, 328, 'Latium', 'Arce / Ceprano'),
  place('agyrium', 'Agyrium', 37.6562406, 14.5259926, 462082, 400, 'Sicilia', 'Agira'),
  place('alba-fucens', 'Alba Fucens', 42.07990437219554, 13.411179118219938, 413005, 303, 'Aequi · Marsic frontier', 'Massa d’Albe', 'alba-fucens'),
  place('placentia', 'Placentia', 45.0525855, 9.6976645, 383741, 218, 'Gallia Cisalpina', 'Piacenza', 'placentia', 'Representative point in modern WGS84. Pleiades attests the name from the early Empire; Polybius 3.40 and Livy 21.25 name the colony at its foundation in 218 BCE.'),
  place('aquileia', 'Aquileia', 45.769631, 13.370946, 187290, 181, 'Venetia', 'Aquileia', 'aquileia'),
  place('tarraco', 'Tarraco', 41.116892, 1.2583375, 246349, 218, 'Hispania Citerior', 'Tarragona', 'col-tarraco', 'Representative point in modern WGS84. An Iberian town with a Roman base from 218 BCE; the colonia came under Caesar.'),
  place('puteoli', 'Puteoli', 40.825838, 14.1217415, 432815, 194, 'Campania', 'Pozzuoli', 'puteoli', 'Representative point in modern WGS84. Greek Dikaiarcheia until the citizen colony of 194 BCE.'),
  place('carteia', 'Carteia', 36.185662, -5.4067773, 256063, 171, 'Hispania Ulterior', 'San Roque', '', 'Representative point in modern WGS84 (the theatre). A Punic town refounded in 171 BCE as a Latin colony for the sons of Roman soldiers and Spanish women (Livy 43.3).'),
  place('narbo', 'Narbo Martius', 43.1836165, 3.004203, 246347, 118, 'Gallia Transalpina', 'Narbonne', 'col-narbo-martius', 'Representative point in modern WGS84. A citizen colony founded in 118 BCE on the Domitian road.'),
  place('corinth', 'Corinthus', 37.9056416, 22.8786144, 570182, 44, 'Achaia', 'Archaia Korinthos', 'korinthos', 'Representative point in modern WGS84. Destroyed by Mummius in 146 BCE and refounded by Caesar in 44 BCE as Colonia Laus Iulia Corinthiensis.'),
  place('carthage', 'Carthago', 36.853056, 10.323056, 314921, 122, 'Africa', 'Carthage', 'carthago', 'Representative point in modern WGS84. Destroyed in 146 BCE; a colony, Junonia, was led out to the site in 122 BCE under the Rubrian law and disowned the next year; refounded by Caesar and Augustus.'),
  place('palma', 'Palma', 39.569443, 2.649993, 265998, 123, 'Hispania Citerior', 'Palma de Mallorca', 'palma', 'Representative point in modern WGS84. Founded with Pollentia by Q. Caecilius Metellus in 123 BCE (Strabo 3.5.1).'),
  place('sinope', 'Sinope', 42.025776, 35.143037, 857321, 45, 'Pontus', 'Sinop', 'sinope', 'Representative point in modern WGS84. A Milesian colony and the capital of Mithridates; Colonia Iulia Felix from about 45 BCE (Strabo 12.3.11).'),
  place('luna', 'Luna', 44.063991, 10.016789, 403235, 177, 'Liguria', 'Luni', 'luna', 'Representative point in modern WGS84. A citizen colony of two thousand settled in 177 BCE (Livy 41.13.4–5); the shore has since moved about two kilometres seaward.'),
  place('copia', 'Copia', 39.717328, 16.494263, 452457, 193, 'Bruttium', 'Sibari', 'copia', 'Representative point in modern WGS84. Sybaris, then Thurii, then the Latin colony settled in 193 BCE (Livy 34.53, 35.9), named Copia on its coins.'),
  place('turris', 'Turris Libisonis', 40.837244, 8.395657, 472035, 41, 'Sardinia', 'Porto Torres', 'turris-libisonis', 'Representative point in modern WGS84. The one Roman colony of Sardinia (Pliny, NH 3.85); the date, between 46 and 27 BCE, is disputed.'),
  place('buthrotum', 'Buthrotum', 39.745830, 20.020782, 530824, 44, 'Epirus', 'Butrint', 'bouthroton', 'Representative point in modern WGS84. A Greek city of Chaonia, settled as a Roman colony in the summer of 44 BCE (Cicero, Att. 16.16A–F) and again under Augustus.'),
  place('aleria', 'Aleria', 42.102485, 9.510482, 472048, 81, 'Corsica', 'Aléria', 'aleria', 'Representative point in modern WGS84. Alalia of the Phocaeans, later Etruscan, taken by Rome in 259 BCE and settled by Sulla as dictator (Pliny, NH 3.80); 81 BCE is the conventional year.'),
  place('equestris', 'Equestris', 46.3822, 6.2397, 177496, 45, 'Gallia Comata', 'Nyon', 'equestris', 'Representative point in modern WGS84. Colonia Iulia Equestris, one of the two colonies that Pliny names in this country (NH 4.106); Noviodunum in the lists of the late empire. The year is not recorded; 45 BCE is this game’s choice.'),
  place('muranum', 'Muranum', 39.8425, 16.137, 452386, 132, 'Lucania', 'Morano Calabro', 'muranum', 'Representative point in modern WGS84. Muranum on the stone of Polla (CIL I² 638), Summuranum, “below Muranum”, in the Antonine Itinerary. That the village stood on the cone of rock is inferred. It was no colony; 132 BCE is the year in which it is first named.'),
  place('lugdunum', 'Lugdunum', 45.758866, 4.8194815, 167717, 43, 'Gallia Comata', 'Lyon', 'lugdunum', 'Representative point in modern WGS84. Founded by L. Munatius Plancus in 43 BCE (Cassius Dio 46.50).'),
]);
