// One synchronous host per Wasm instance. Never put a clock, pointer or typed
// buffer into the serializable town. Workers and servers use the same clock.
import {moduleOf} from './engine.js';
import bytes from './wasm/civic.js';
let compiled, shared;
export function civicCore() {
  if (shared && !shared.civic.busy) return shared;
  compiled ??= moduleOf(bytes, 'civic');
  const {imports,bind} = civicHost();
  const civic = bind(new WebAssembly.Instance(compiled, imports).exports);
  const core = {civic};
  // A nested forecast gets its own scratch space without displacing the active instance.
  shared ??= core;
  return core;
}

const active = new WeakMap();
/** The engine at work on a town, or one that is free. */
export const civicEngine = w => active.get(w) ?? civicCore().civic;
/** The rules themselves: numbers in, numbers out. */
export const rulesOf = w => civicEngine(w).rules;
/** Whether a town's day or order is being carried out just now. */
export const atWork = w => active.has(w);
/** Work that asks the town for its ground: done at once inside a day or an order, else with the town bound for as long as it takes. */
export const bound = (w, apply) => { const engine = civicEngine(w); return active.has(w) ? apply(engine) : engine.withWorld(w, {}, () => apply(engine)); };

export function civicHost() {
  let host = null;
  const imports = {};
  for (const name of [
    'plea_count', 'plea_day', 'plea_mood', 'household', 'reversed', 'recall',
    'note_count', 'balance', 'due', 'treasury', 'settle', 'games_due', 'family_wealth',
    'games_warning', 'games_fine', 'speech', 'watch', 'morale', 'has_case', 'hearing',
    'unanswered', 'lapse', 'deadline', 'legacy',
  ]) imports[name] = (...args) => host[name](...args);

  // Fixed-arity calls avoid a rest array for every stage of every day.
  imports.begin = day => host.begin(day);
  imports.dispatch = harvest => host.dispatch(harvest);
  imports.provision = pending => host.provision(pending);
  for(const name of ['society','governance','economy','realm','threats','world','market','fire',
    'promise_day','judge','homes','peers','release_day','chronicle','polity']){
    imports[name] = () => host[name]();
  }
  // This is the hot import during a street search. Avoid an argument array per tile.
  imports.terrain = id => terrainCell(host.town.map.tiles[id]);
  function bind(x) {
    const engine = {
      rules: x,
      get busy() { return !!host; },
      run(w, days, bindings) {
        engine.withWorld(w, bindings, () => x.civic_advance(w.day, days));
      },
      withWorld(w, bindings, apply) {
        if (host || active.has(w)) throw new Error('Already advancing a civic town');
        host = bindings; host.town = w;
        active.set(w, engine);
        try { return apply(); }
        finally { active.delete(w); host = null; }
      },
      ledger(length) {
        const ptr = x.civic_ledger(length);
        return new Float64Array(x.memory.buffer, ptr, length);
      },
      distances(map, sources, limit) {
        x.civic_sources(map.tiles.length, limit);
        for (const t of sources) x.civic_source(t.id);
        const ptr = x.civic_distances(map.width);
        // The next service reuses Wasm's scratch field. Keep a compact owned copy.
        return new Uint8Array(x.memory.buffer, ptr, map.tiles.length).slice();
      },
    };
    return engine;
  }
  return { imports: { civic: imports }, bind };
}

export function terrainCell(t) {
  const type = t.building?.type;
  const blocked = type === 'wall' || !t.road && (t.terrain === 'water' || t.ground === 'marsh' || t.building && type !== 'housing');
  return (t.elevation << 2) | (blocked ? 0 : t.road ? 1 : 3);
}
