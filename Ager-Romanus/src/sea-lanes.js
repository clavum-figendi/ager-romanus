import {economy} from './economy-engine.js';
// Sailing distances by the sea lanes of the ancient Mediterranean. A coarse graph of open-water
// waypoints stands for the routes ships actually took round capes and through straits; a port joins
// the graph at the waypoints named for it (a town on an isthmus may have two). Used once, at load, to tabulate days at sea from each town to
// each distant market, so the rules of both cores read whole numbers and never do trigonometry.
const WAYPOINTS = Object.freeze({
  gades: [-6.6, 36.3], pillars: [-5.4, 35.95], alboran: [-1.2, 36.5], palos: [0.0, 37.9], iberus: [1.6, 40.7], lion: [4.2, 42.7], ligurian: [8.6, 43.6],
  corsica: [9.9, 42.6], tyrrhenian: [12.0, 41.2], campania: [13.8, 40.4], lipari: [15.2, 38.6], messina: [15.7, 38.1], lilybaeum: [12.2, 37.8], sardinia: [9.4, 38.6],
  africa: [10.6, 37.2], syrtis: [15.5, 34.0], pachynus: [15.3, 36.5], tarentine: [17.4, 39.6], iapygia: [18.6, 39.7], otranto: [19.0, 40.6], adriatic: [16.6, 42.6], histria: [13.3, 45.0],
  ionian: [20.3, 38.2], gulf: [22.6, 38.1], taenarum: [22.5, 36.3], malea: [23.3, 36.3], saronic: [23.4, 37.6], cyclades: [25.3, 37.3], icaria: [26.6, 37.6], carpathian: [27.6, 36.1],
  crete: [24.0, 34.6], libyan: [26.5, 32.8], pharos: [29.8, 31.4], cyprus: [32.6, 34.4], phoenicia: [35.0, 33.4],
  hellespont: [26.1, 40.0], bosporus: [29.1, 41.25], euxine: [33.4, 42.25],
  taphros: [9.2, 41.3], sardoum: [7.9, 39.8],
});
const LANES = Object.freeze([
  ['gades', 'pillars'], ['pillars', 'alboran'], ['alboran', 'palos'], ['palos', 'iberus'], ['iberus', 'lion'], ['lion', 'ligurian'], ['ligurian', 'corsica'], ['corsica', 'tyrrhenian'],
  ['lion', 'sardinia'], ['palos', 'sardinia'], ['sardinia', 'africa'], ['sardinia', 'tyrrhenian'], ['sardinia', 'lilybaeum'], ['tyrrhenian', 'campania'], ['campania', 'lipari'], ['lipari', 'messina'],
  ['campania', 'lilybaeum'], ['lipari', 'lilybaeum'], ['lilybaeum', 'africa'], ['lilybaeum', 'pachynus'], ['africa', 'syrtis'], ['messina', 'pachynus'], ['messina', 'tarentine'], ['pachynus', 'syrtis'],
  ['pachynus', 'ionian'], ['pachynus', 'crete'], ['tarentine', 'iapygia'], ['iapygia', 'otranto'], ['iapygia', 'ionian'], ['otranto', 'adriatic'], ['adriatic', 'histria'], ['otranto', 'ionian'],
  ['ionian', 'gulf'], ['ionian', 'taenarum'], ['taenarum', 'malea'], ['taenarum', 'crete'], ['malea', 'saronic'], ['malea', 'cyclades'], ['saronic', 'cyclades'], ['cyclades', 'icaria'],
  ['cyclades', 'carpathian'], ['icaria', 'carpathian'], ['crete', 'carpathian'], ['crete', 'libyan'], ['syrtis', 'libyan'], ['libyan', 'pharos'], ['carpathian', 'pharos'], ['carpathian', 'cyprus'],
  ['cyprus', 'phoenicia'], ['pharos', 'phoenicia'], ['icaria', 'hellespont'], ['hellespont', 'bosporus'], ['bosporus', 'euxine'],
  ['taphros', 'corsica'], ['taphros', 'tyrrhenian'], ['sardoum', 'sardinia'],
]);
const RAD = Math.PI / 180;
/** Great-circle kilometres between two [lon, lat] points. */
export function kilometres([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin((lat2 - lat1) * RAD / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
const NAMES = Object.keys(WAYPOINTS);
const ids=new Map(NAMES.map((name,i)=>[name,i]));
economy.sea_init(NAMES.length);
for(const [a,b] of LANES)economy.sea_lane(ids.get(a),ids.get(b),kilometres(WAYPOINTS[a],WAYPOINTS[b]));
economy.sea_solve(NAMES.length);
/** Kilometres by sea between two ports, each joined to the lanes at its named waypoints (`{ at: [lon, lat], via: [waypoint…] }`). */
function passage(from, to) {
  let best = { km: Infinity };
  for (const m of from.via) for (const n of to.via) { const km = m === n ? kilometres(from.at, to.at) : kilometres(from.at, WAYPOINTS[m]) + economy.sea_km(ids.get(m),ids.get(n)) + kilometres(WAYPOINTS[n], to.at); if (km < best.km) best = { km, m, n }; }
  return best;
}
const seaKilometres = (from, to) => passage(from, to).km;
/** A port at a place on the coast with no waypoints named for it: it joins the lanes at the nearest one. For display only. */
export const portAt = at => ({ at, via: [NAMES.reduce((best, n) => kilometres(at, WAYPOINTS[n]) < kilometres(at, WAYPOINTS[best]) ? n : best)] });
/** A freighter made about a hundred and ten kilometres in a day and a night with ordinary winds, and lost a day in port at each end. */
const SAILING_KM_PER_DAY = 110;
export const sailingDays = (from, to) => Math.ceil(seaKilometres(from, to) / SAILING_KM_PER_DAY) + 2;
const COURSES=new Map();
/** The waters a voyage between two ports crosses, by name, in order. */
export function seaCourse(from, to) {
  const { m, n } = passage(from, to), key = `${m}|${n}`; if (COURSES.has(key)) return COURSES.get(key);
  const start=ids.get(m),end=ids.get(n),course=[m];
  for(let at=start;at!==end;){
    at=economy.sea_next(start,at,end);
    if(at<0||course.length>=NAMES.length)throw Error('Disconnected sailing course');
    course.push(NAMES[at]);
  }
  COURSES.set(key, Object.freeze(course)); return course;
}
/** The [lon, lat] course between two ports, for drawing a voyage on the world map. */
export function seaRoute(from, to) {
  const course = seaCourse(from, to);
  return [from.at, ...(course.length > 1 ? course.map(k => WAYPOINTS[k]) : []), to.at];
}
