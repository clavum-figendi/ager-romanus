// Ancient waters around 200 BCE that modern outlines lack. All lines are generalised
// reconstructions (degrees, WGS84), drawn to show the character of the land, not surveyed limits.
// The Tiber delta has built out several kilometres since antiquity: Ostia lay at the river mouth
// on the shore, and the later harbours of Claudius and Trajan (Portus) are now well inland. Behind
// the dunes lay lagoons and salt marshes (the Ostian salt pans, the Maccarese lagoon), and the
// Pomptine marshes filled the plain south-east of the Alban Hills until modern drainage.
export const ANCIENT_SEA = Object.freeze([
  { name: 'Tiber delta shore c. 200 BCE', shore: [[12.135, 41.905], [12.181, 41.855], [12.218, 41.83], [12.249, 41.81], [12.272, 41.782], [12.281, 41.762], [12.287, 41.751], [12.298, 41.738], [12.322, 41.716], [12.356, 41.69], [12.392, 41.664]], offshore: [[12.30, 41.60], [12.08, 41.72], [12.10, 41.93]] },
  // Narbo stood on a lagoon open to the sea, the Lacus Rubresus (Pliny, NH 3.32; Mela 2.81), of which the étangs of Bages,
  // Sigean and Gruissan are the silted remains; ships came up it to the town.
  { name: 'Lacus Rubresus', shore: [[3.02, 43.16], [3.08, 43.17], [3.14, 43.15], [3.16, 43.10], [3.12, 43.04], [3.05, 43.01]], offshore: [[3.00, 43.03], [2.99, 43.09]] },
  // Behind Puteoli lay the Lucrine lake, cut off from the bay by a causeway, and the crater lake of Avernus (Strabo 5.4.5–6).
  { name: 'Lacus Lucrinus', shore: [[14.072, 40.829], [14.088, 40.834], [14.102, 40.829]], offshore: [[14.09, 40.822], [14.076, 40.824]] },
  // The Pomptine shore: lagoons behind a line of dunes from Astura to Circeii, the promontory that had once been an island
  // (Strabo 5.3.6; Pliny, NH 3.57). The modern lakes of Fogliano, Monaci, Caprolace and Paola are what is left of them.
  { name: 'Lagoon of Fogliano', shore: [[12.877, 41.428], [12.9, 41.41], [12.925, 41.388]], offshore: [[12.918, 41.384], [12.895, 41.402], [12.872, 41.424]] },
  { name: 'Lagoon of the Monaci', shore: [[12.935, 41.378], [12.945, 41.37]], offshore: [[12.94, 41.366], [12.931, 41.374]] },
  { name: 'Lagoon of Caprolace', shore: [[12.955, 41.358], [12.975, 41.345], [12.99, 41.333]], offshore: [[12.985, 41.329], [12.97, 41.34], [12.951, 41.354]] },
  { name: 'Lagoon of Paola', shore: [[13.02, 41.3], [13.045, 41.28], [13.07, 41.255]], offshore: [[13.065, 41.25], [13.04, 41.275], [13.015, 41.297]] },
  { name: 'Lacus Avernus', shore: [[14.07, 40.84], [14.08, 40.844], [14.086, 40.839]], offshore: [[14.08, 40.834], [14.072, 40.835]] },
]);

// The Tiber's lower course ran past the north side of Ostia to a mouth beside the town (its old
// meander survives as the Fiume Morto); the modern channel runs further west.
export const ANCIENT_RIVERS = Object.freeze([
  { name: 'Tiberis', line: [[12.372, 41.786], [12.348, 41.774], [12.326, 41.772], [12.31, 41.765], [12.298, 41.759], [12.289, 41.757], [12.281, 41.761]] },
]);

export const MARSHES = Object.freeze([
  { name: 'Salt marsh of Ostia', ring: [[12.300, 41.758], [12.318, 41.770], [12.345, 41.771], [12.362, 41.760], [12.350, 41.746], [12.322, 41.742], [12.305, 41.747]] },
  { name: 'Campus salinarum', ring: [[12.262, 41.792], [12.282, 41.806], [12.300, 41.800], [12.296, 41.781], [12.276, 41.776]] },
  { name: 'Maccarese lagoon', ring: [[12.212, 41.866], [12.236, 41.884], [12.262, 41.876], [12.258, 41.852], [12.232, 41.846]] },
  { name: 'Paludes Pomptinae', ring: [[12.86, 41.47], [12.98, 41.50], [13.12, 41.44], [13.22, 41.35], [13.24, 41.29], [13.12, 41.30], [12.98, 41.36], [12.88, 41.41]] },
  { name: 'Lagoon of Cosa', ring: [[11.300, 42.402], [11.330, 42.410], [11.372, 42.404], [11.410, 42.397], [11.432, 42.388], [11.400, 42.386], [11.350, 42.392], [11.312, 42.396]] },
  // Aquileia, like Altinum and Ravenna, stood among marshes (Vitruvius 1.4.11); the lagoon of Grado formed later.
  { name: 'Marshes of Aquileia', ring: [[13.2, 45.74], [13.3, 45.76], [13.45, 45.75], [13.52, 45.71], [13.45, 45.68], [13.3, 45.68], [13.18, 45.7]] },
  // Strabo calls Poseidonia unhealthy for the river that spreads into marshes beside it (5.4.13): the Salso, south of the walls.
  { name: 'Marsh of the Salso', ring: [[14.993, 40.404], [15.003, 40.408], [15.012, 40.406], [15.008, 40.399], [14.996, 40.398]] },
  { name: 'Lacus Pergusa', ring: [[14.296, 37.522], [14.304, 37.528], [14.312, 37.523], [14.306, 37.515], [14.298, 37.516]] },
]);

/** Even-odd point-in-ring test. */
export function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export const ancientSeaRing = s => [...s.shore, ...s.offshore];
/** A ring with the box round it: nearly every point asked about lies outside the box, and so outside the ring. */
const fenced = ring => { const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]); return { ring, west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) }; };
const within = (lon, lat, f) => lon >= f.west && lon <= f.east && lat >= f.south && lat <= f.north && inRing(lon, lat, f.ring);
const SEA_FENCES = ANCIENT_SEA.map(s => fenced(ancientSeaRing(s))), MARSH_FENCES = MARSHES.map(m => fenced(m.ring));
/** True where the sea or a lagoon stood c. 200 BCE on what is land today. */
export const ancientWater = (lon, lat) => SEA_FENCES.some(f => within(lon, lat, f));
export const marshAt = (lon, lat) => MARSHES.find((_, i) => within(lon, lat, MARSH_FENCES[i])) ?? null;
