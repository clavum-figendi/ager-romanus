// Everyone the town has sent out and not yet seen home: messengers, caravans and ships, grain coming in, voters walking
// to the comitia, men away with the levy. Each view draws them where they are: on the town's road or quay as they leave
// and come back, out in the territory, and along the routes of the region map.
// A traveller: { id, kind, label, mode: road|river|sea, to: {rome}|{neighbor}|{people}|{market}|{sea}, k, span, out, left, count }
// where k runs from 0 at the town gate to 1 at the far end of a journey of `span` days each way.
import {grainJourney} from './logistics.js';
import {errandName} from './view.js';
import {marketOf, passage} from './realm.js';
import {townOf} from './towns.js';
import {homeOf, kindOf} from './visit.js';
import {SERVICE_YEARS} from './house.js';

const MARCH = 10; // days of road between the town and the legions or the voting enclosure, each way, as drawn
const fold = f => Math.max(0, Math.min(1, f < .5 ? f * 2 : (1 - f) * 2));
// A long absence: the march out, the stay, the march home.
const away = (day, depart, returns, march) => { const m = Math.max(1, Math.min(march, Math.floor((returns - depart) / 2))); return { span: m, ...day - depart < m ? { k: (day - depart) / m, out: true } : returns - day < m ? { k: (returns - day) / m, out: false } : { k: 1, out: true } }; };
const legType = (w, s) => w.routes.find(r => r.id === s.route)?.type ?? 'road';

export function travellers(w) {
  const day = w.day, list = [], realm = w.settlement?.realm;
  for (const e of w.queue ?? []) {
    if (e.type !== 'errand' || e.data.command.type === 'festival') continue;
    const c = e.data.command, f = (day - e.data.sent) / Math.max(1, e.day - e.data.sent);
    list.push({ id: `errand-${e.seq}`, kind: 'envoy', label: errandName(w, c), mode: 'road', to: c.type === 'realm.rome' ? { rome: true } : c.type === 'realm.people' ? { people: c.people } : { neighbor: c.neighbor }, k: fold(f), span: (e.day - e.data.sent) / 2, out: f < .5, left: e.day - day, count: 3 });
  }
  // The magistrate himself, there and back again (visit.js).
  const trip = w.peers?.visit;
  if (trip) {
    const span = trip.arrive - trip.left, there = trip.home === null, k = there ? Math.min(1, (day - trip.left) / span) : Math.max(0, Math.min(1, (trip.home - day) / span)), kind = kindOf(trip.to);
    list.push({ id: 'visit', kind: kind === 'port' ? 'ship' : 'envoy', label: there ? day >= trip.arrive ? `You are at ${homeOf(w, trip.to)}` : `You, bound for ${homeOf(w, trip.to)}` : `You, coming home from ${homeOf(w, trip.to)}`, mode: kind === 'port' ? 'sea' : 'road', to: kind === 'rome' ? { rome: true } : kind === 'town' ? { neighbor: trip.to } : { market: trip.to, sea: true }, k, span, out: there, left: there ? Math.max(0, trip.arrive - day) : trip.home - day, count: 5 });
  }
  for (const v of realm?.voyages ?? []) {
    const days = 2 * (passage(w, v.market, v.mode) ?? (v.mode === 'road' ? 5 : 10)) + 2, left = Math.max(0, v.returns - day), f = 1 - left / days, m = marketOf(w, v.market);
    list.push({ id: `voyage-${v.id}`, kind: v.mode === 'road' ? 'caravan' : 'ship', label: `${v.mode === 'road' ? 'Caravan' : v.mode === 'river' ? 'Barge' : 'Ship'} to ${m.name}`, mode: v.mode, to: v.market < w.neighbors.length ? { neighbor: v.market } : { market: v.market, sea: true }, good: v.good, quantity: v.quantity, back: v.back, backQuantity: v.backQuantity, k: fold(f), span: days / 2, out: f < .5, left, count: Math.max(2, Math.ceil(v.quantity / 10)) });
  }
  for (const s of w.shipments ?? []) {
    if (s.status !== 'transit' || typeof s.from !== 'number') continue;
    const j = grainJourney(w,s,day), edge = w.logistics?.legacy?.[s.id]?.edge;
    const mode = w.routes.find(r=>edge?.startsWith('r'+r.id+':'))?.type ?? legType(w,s);
    list.push({ id: `grain-${s.id}`, kind: mode === 'road' ? 'cargo' : 'ship', label: `${s.quantity} ${s.commodity ?? 'grain'} from ${w.neighbors[s.from]?.name ?? 'a neighbour'}`, mode, to: { neighbor: s.from }, k: 1-j.progress, span: j.span, out: false, left: (j.eta??s.arrival)-day, count: Math.max(2, Math.ceil(s.quantity / 100)) });
  }
  const c = w.governance?.comitia;
  if (c?.status === 'away') list.push({ id: 'comitia', kind: 'voters', label: `${c.count} voters for the comitia`, mode: 'road', to: { rome: true }, ...away(day, c.depart, c.returns, MARCH), left: c.returns - day, count: c.count });
  for (const g of w.governance?.cohorts ?? []) if (g.status === 'away') list.push({ id: g.id, kind: 'soldiers', label: `${g.count} men with the legions`, mode: 'road', to: { rome: true }, ...away(day, g.depart, g.returns, MARCH), left: g.returns - day, count: g.count });
  if (w.activeLevy > 0 && !w.governance?.cohorts?.some(g => g.status === 'away')) {
    const back = (w.queue ?? []).find(e => e.type === 'returnLevy');
    if (back) list.push({ id: 'levy', kind: 'soldiers', label: `${w.activeLevy} men with the dilectus`, mode: 'road', to: { rome: true }, ...away(day, back.day - 180, back.day, MARCH), left: back.day - day, count: w.activeLevy });
  }
  // The house in the streets: a son riding off to the army and home again, a funeral carried out to the tombs along the
  // road beyond the walls, a bride led to her new home.
  for (const m of realm?.house?.members ?? []) if (m.service > 0) list.push({ id: `serve-${m.id}`, kind: 'soldiers', label: `${m.name} with the army`, mode: 'road', to: { rome: true }, ...away(day, m.service - SERVICE_YEARS * 360, m.service, MARCH), left: m.service - day, count: 1, house: true });
  for (const ev of w.events ?? []) {
    if (day - ev.day > 3) break;
    const died = / has died$/.test(ev.title), wed = ev.title.startsWith('A marriage with the house of');
    if (died || wed) list.push({ id: `${died ? 'funeral' : 'wedding'}-${ev.id}`, kind: died ? 'funeral' : 'wedding', label: died ? `Funeral of ${ev.title.replace(/ has died$/, '')}` : ev.title, mode: 'road', to: { local: died ? 'tombs' : 'home' }, k: (day - ev.day) / 3, span: 2, out: true, left: 3 - (day - ev.day), count: 12, house: true });
  }
  return list;
}
/** Travellers within `days` of the town gate, as the town view shows them on its road or at its quay. */
export const gateDays = t => Math.max(.5,Math.min(2,Math.floor(t.span/2)));
export function atGate(t,days=2){
 if(t.to.local)return true;
 const distance=t.k*t.span,gate=Math.min(days,gateDays(t));
 return t.out ? distance<gate-1e-8 : distance<=gate+1e-8 && t.k<1;
}
export const nearTown = (w, days = 2) => travellers(w).filter(t=>atGate(t,days));
export const territoryTravellers = w => travellers(w).filter(t=>!atGate(t)).map(t=>{
 const gate=gateDays(t);return {...t,k:Math.max(0,(t.k*t.span-gate)/Math.max(.5,t.span-gate))};
});
/** Where a traveller is bound, by name. */
export const placeName = (w, to) => to.local ? (to.local === 'tombs' ? 'the tombs beyond the walls' : 'the bridegroom’s house') : to.rome ? 'Rome' : to.people !== undefined ? townOf(w.options.scenario)?.peoples?.[to.people]?.name ?? 'the hill peoples' : to.market !== undefined ? marketOf(w, to.market).name : w.neighbors[to.neighbor]?.name ?? 'a neighbour';
