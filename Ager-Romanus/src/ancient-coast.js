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
  // The outline of the land has no lakes in it. Lemannus stands here with the shore of today: at Geneva the piles of the harbour of the late second century
  // BCE show the water within a few metres of its present height. West of 6.5° E the line follows the measured relief; the smaller lakes are true to about a kilometre.
  { name: 'Lacus Lemannus', shore: [[6.155, 46.207], [6.153, 46.215], [6.155, 46.231], [6.157, 46.249], [6.168, 46.268], [6.175, 46.291], [6.191, 46.311], [6.204, 46.329], [6.206, 46.343], [6.213, 46.357], [6.222, 46.368], [6.232, 46.3755], [6.2412, 46.3798], [6.2455, 46.3818], [6.2535, 46.3865], [6.263, 46.389], [6.2745, 46.3925], [6.284, 46.398], [6.292, 46.407], [6.296, 46.42], [6.306, 46.429], [6.32, 46.442], [6.343, 46.457], [6.38, 46.463], [6.412, 46.461], [6.444, 46.47], [6.462, 46.481], [6.483, 46.494], [6.5, 46.507], [6.52, 46.513], [6.55, 46.509], [6.585, 46.5145], [6.605, 46.5145], [6.627, 46.506], [6.66, 46.5045], [6.69, 46.501], [6.73, 46.4875], [6.765, 46.477], [6.8, 46.469], [6.843, 46.459], [6.872, 46.4495], [6.893, 46.4385], [6.912, 46.4325], [6.9205, 46.421], [6.9275, 46.4145], [6.928, 46.403], [6.921, 46.396]], offshore: [[6.893, 46.3935], [6.872, 46.397], [6.858, 46.389], [6.835, 46.3895], [6.805, 46.3935], [6.765, 46.399], [6.72, 46.4075], [6.68, 46.405], [6.64, 46.404], [6.59, 46.4025], [6.55, 46.401], [6.529, 46.402], [6.508, 46.405], [6.492, 46.396], [6.476, 46.38], [6.45, 46.37], [6.425, 46.364], [6.405, 46.353], [6.391, 46.344], [6.372, 46.346], [6.359, 46.354], [6.35, 46.37], [6.327, 46.3725], [6.306, 46.364], [6.288, 46.357], [6.268, 46.343], [6.252, 46.323], [6.243, 46.301], [6.218, 46.276], [6.206, 46.262], [6.19, 46.245], [6.18, 46.226], [6.166, 46.212]] },
  { name: 'Lake of Eburodunum', shore: [[6.64, 46.786], [6.644, 46.808], [6.672, 46.826], [6.718, 46.849], [6.772, 46.893], [6.812, 46.918], [6.852, 46.941], [6.873, 46.966], [6.905, 46.979], [6.936, 46.991], [6.99, 47.011], [7.026, 47.006]], offshore: [[7.034, 46.996], [7.017, 46.956], [6.956, 46.923], [6.903, 46.894], [6.846, 46.857], [6.786, 46.822], [6.745, 46.804], [6.69, 46.789], [6.656, 46.782]] },
  { name: 'Lake of Murten', shore: [[7.032, 46.916], [7.043, 46.931], [7.079, 46.951], [7.108, 46.961]], offshore: [[7.124, 46.951], [7.113, 46.932], [7.081, 46.911], [7.048, 46.905]] },
  { name: 'Lake of Biel', shore: [[7.077, 47.056], [7.098, 47.065], [7.154, 47.094], [7.198, 47.121], [7.236, 47.133]], offshore: [[7.244, 47.122], [7.214, 47.09], [7.17, 47.058], [7.125, 47.046], [7.09, 47.047]] },
  { name: 'Lac de Joux', shore: [[6.236, 46.617], [6.262, 46.64], [6.302, 46.659], [6.327, 46.668]], offshore: [[6.33, 46.659], [6.303, 46.643], [6.27, 46.622], [6.243, 46.611]] },
  { name: 'Lake of Annecy', shore: [[6.131, 45.893], [6.14, 45.902], [6.161, 45.901], [6.187, 45.871], [6.212, 45.853], [6.222, 45.829], [6.231, 45.8]], offshore: [[6.22, 45.796], [6.207, 45.815], [6.197, 45.838], [6.178, 45.849], [6.152, 45.869]] },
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
