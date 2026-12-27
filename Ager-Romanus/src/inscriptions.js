// Building inscriptions. Each public work finished in a settlement campaign is recorded with the names it would bear, as
// the towns of Italy recorded theirs: "de senatu sententia faciundum coeravere eidemque probavere" (Aletrium, CIL I² 1529;
// Pompeii, CIL I² 1627–1636). In a governed town they are those of the decree and the contract: who let the work, under
// which title, and who approved it. Under the older rules the two magistrates of that day sign.
import {magistrates} from './house.js';
import {actorFor, affairs, nameOf, officeDef, officesOf, personOf, rights} from './polity/state.js';

const INSCRIPTION_LIMIT = 60;
/** The works a town put its magistrates' names on. */
const CIVIC = new Set(['well', 'granary', 'market', 'temple', 'forum', 'harbor', 'tower', 'cistern', 'baths', 'theatre', 'monument', 'shrine', 'comitium', 'basilica', 'macellum', 'bridge', 'curia', 'wall', 'emporium', 'warehouse']);
/** Who let or ordered a work of a governed town: the contract says it, else the latest act of a man in office. */
function letBy(w, type, tile) {
  const contract = w.constitution.contracts.findLast(x => x.tile === tile && x.building === type && x.man); if (contract) return contract.by;
  const acts = Object.values(w.constitution.offices).flat().flatMap(h => h.acts.filter(a => a.affair === 'works' && a.act === type).map(a => ({ day: a.day, who: h.holder })));
  return acts.sort((a, b) => b.day - a.day)[0]?.who ?? actorFor(w, affairs(w).works.carryOut);
}
/** The office under which somebody signs for a public work, by its attested title; null where none is attested, or he has left it. */
function signsAs(w, person) {
  const {carryOut, propose, decide} = affairs(w).works, held = officesOf(w, person), id = [...carryOut, ...propose, ...decide].find(x => held.includes(x)) ?? held[0];
  return id ? officeDef(w, id).title.text ?? null : null;
}
export function inscribe(w, type, role, tile) {
  const r = w.settlement?.realm; if (!r || !CIVIC.has(role)) return;
  if (w.constitution) {
    const who = letBy(w, type, tile);
    r.inscriptions.push({ day: w.day, type, tile, names: personOf(w, who) ? [nameOf(w, who)] : [], title: who === null ? null : signsAs(w, who), council: affairs(w).works.decide.includes('council'), approved: null });
  } else r.inscriptions.push({ day: w.day, type, tile, names: magistrates(w).map(id => w.society.actors.find(a => a.id === id)?.name).filter(Boolean) });
  if (r.inscriptions.length > INSCRIPTION_LIMIT) r.inscriptions.shift();
}
/** A contract is closed: when he who let it has left office meanwhile, his successor approves the work, and stands on the stone. */
export function approve(w, contract) {
  const x = w.settlement?.realm?.inscriptions.findLast(i => i.tile === contract.tile && i.type === contract.building); if (!x || x.approved !== null) return;
  const works = rights(w, contract.by, 'works'), who = works.carry || works.alone ? contract.by : actorFor(w, affairs(w).works.carryOut) ?? contract.by; if (personOf(w, who)) x.approved = nameOf(w, who);
}
export function validateInscriptions(w, requireState, int, buildings) {
  const list = w.settlement.realm.inscriptions, keys = o => Object.keys(o).sort().join(), name = n => typeof n === 'string' && n.length <= 60;
  requireState(Array.isArray(list) && list.length <= INSCRIPTION_LIMIT && list.every((x, i) => (keys(x) === 'day,names,tile,type' || keys(x) === 'approved,council,day,names,tile,title,type' && typeof x.council === 'boolean' && [x.title, x.approved].every(v => v === null || name(v))) && int(x.day, 0, w.day) && (!i || x.day >= list[i - 1].day)
    && Object.hasOwn(buildings, x.type) && int(x.tile, 0, w.map.tiles.length - 1) && Array.isArray(x.names) && x.names.length <= 2 && x.names.every(name)), 'inscriptions');
}
