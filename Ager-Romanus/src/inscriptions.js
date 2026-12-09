// Building inscriptions. Each public work finished in a settlement campaign is recorded with the names of the two
// magistrates in office that day, as the towns of Italy recorded theirs: "de senatu sententia faciundum coeravere
// eidemque probavere", by decree of the council they saw to its building and approved it (so the Republican texts
// of Aletrium, CIL I² 1529, and of Pompeii's magistrates, CIL I² 1627–1636).
import {magistrates} from './house.js';

export const INSCRIPTION_LIMIT = 60;
/** The works a town put its magistrates' names on. */
const CIVIC = new Set(['well', 'granary', 'market', 'temple', 'forum', 'harbor', 'tower', 'cistern', 'baths', 'theatre', 'monument', 'shrine', 'comitium', 'basilica', 'macellum', 'bridge', 'curia', 'wall', 'emporium', 'warehouse']);
export function inscribe(w, type, role, tile) {
  const r = w.settlement?.realm; if (!r || !CIVIC.has(role)) return;
  const names = magistrates(w).map(id => w.society.actors.find(a => a.id === id)?.name).filter(Boolean);
  r.inscriptions.push({ day: w.day, type, tile, names });
  if (r.inscriptions.length > INSCRIPTION_LIMIT) r.inscriptions.shift();
}
export function validateInscriptions(w, requireState, int, buildings) {
  const list = w.settlement.realm.inscriptions, keys = o => Object.keys(o).sort().join();
  requireState(Array.isArray(list) && list.length <= INSCRIPTION_LIMIT && list.every((x, i) => keys(x) === 'day,names,tile,type' && int(x.day, 0, w.day) && (!i || x.day >= list[i - 1].day)
    && Object.hasOwn(buildings, x.type) && int(x.tile, 0, w.map.tiles.length - 1) && Array.isArray(x.names) && x.names.length <= 2 && x.names.every(n => typeof n === 'string' && n.length <= 60)), 'inscriptions');
}
