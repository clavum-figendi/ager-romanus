//! Port of src/transport-graph.js: deterministic directed transport graph.
//! Graphs are typed internally (`Graph`/`Edge`); `to_v`/`from_v` give the JS object form.
use crate::value::*;
use crate::{obj, throw};
type HashMap<K, T> = FxMap<K, T>;
type HashSet<K> = FxSet<K>;
use std::rc::Rc;

#[derive(Clone, Debug)]
pub struct Edge {
    pub id: Rc<str>, pub from: Rc<str>, pub to: Rc<str>, pub ty: Rc<str>,
    pub days: f64, pub cost: f64, pub capacity: f64, pub open: bool, pub security: f64,
    pub water: Option<(V, V)>, pub season: Option<(V, V)>,
}
#[derive(Clone, Debug, Default)]
pub struct Graph { pub nodes: Vec<Rc<str>>, pub edges: Vec<Edge> }
impl Edge {
    pub fn water_min(&self) -> f64 { self.water.as_ref().map_or(0.0, |w| w.0.or_n(0.0)) }
    pub fn water_max(&self) -> f64 { self.water.as_ref().map_or(200.0, |w| w.1.or_n(200.0)) }
    pub fn to_v(&self) -> V {
        let e = obj! {"id" => self.id.clone(), "from" => self.from.clone(), "to" => self.to.clone(), "type" => self.ty.clone(), "days" => self.days, "cost" => self.cost, "capacity" => self.capacity, "open" => self.open, "security" => self.security};
        if let Some((a, b)) = &self.season { e.set("seasonStart", a.clone()); e.set("seasonEnd", b.clone()); }
        if let Some((a, b)) = &self.water { e.set("waterMin", a.clone()); e.set("waterMax", b.clone()); }
        e
    }
}
impl Graph {
    pub fn to_v(&self) -> V { obj! {"nodes" => V::arr(self.nodes.iter().map(|n| obj! {"id" => n.clone()}).collect()), "edges" => V::arr(self.edges.iter().map(Edge::to_v).collect())} }
    pub fn edge(&self, id: &str) -> Option<&Edge> { self.edges.iter().find(|e| &*e.id == id) }
    /// Read a JS-shaped graph; shape errors surface as validation failures.
    pub fn from_v(g: &V) -> R<Graph> {
        let (nodes, edges) = (g.get("nodes"), g.get("edges"));
        if !g.truthy() || !nodes.is_arr() || !edges.is_arr() { throw!("Invalid transport graph bounds"); }
        let opt = |e: &V, a: &str, b: &str| if e.has(a) || e.has(b) { Some((e.get(a), e.get(b))) } else { None };
        Ok(Graph {
            nodes: nodes.items().iter().map(|n| { let id = n.get("id"); if id.is_str() { id.s() } else { "".into() } }).collect(),
            edges: edges.items().iter().map(|e| Edge { id: e.sv("id"), from: e.sv("from"), to: e.sv("to"), ty: e.sv("type"), days: e.f("days"), cost: e.f("cost"), capacity: e.f("capacity"), open: e.get("open").same(&V::Bool(true)), security: e.f("security"), water: opt(e, "waterMin", "waterMax"), season: opt(e, "seasonStart", "seasonEnd") }).collect(),
        })
    }
}
fn identifier(t: &str) -> bool { (1..=80).contains(&t.len()) && t.bytes().all(|b| b.is_ascii_alphanumeric() || b"_.:-".contains(&b)) && !["__proto__", "constructor", "prototype"].contains(&t) }
pub fn validate_graph(graph: &V) -> R<()> {
    let (nodes, edges) = (graph.get("nodes"), graph.get("edges"));
    if !graph.truthy() || !nodes.is_arr() || !edges.is_arr() { throw!("Invalid transport graph bounds"); }
    if nodes.items().iter().any(|n| !n.get("id").is_str()) { throw!("Invalid transport node"); }
    for e in edges.items() {
        if ["id", "from", "to", "type"].iter().any(|k| !e.get(k).is_str()) || !e.get("open").is_bool() { throw!("Invalid transport edge"); }
        for k in ["days", "cost", "capacity", "security"] { if !e.get(k).is_safe_int() { throw!("Invalid transport edge"); } }
        for k in ["seasonStart", "seasonEnd"] { if !e.get(k).is_undef() && !int(&e.get(k), 0.0, 359.0) { throw!("Invalid route season"); } }
        for k in ["waterMin", "waterMax"] { if !e.get(k).is_undef() && !int(&e.get(k), 0.0, 200.0) { throw!("Invalid navigability"); } }
    }
    validate(&Graph::from_v(graph)?)
}
/// Structural validation (`validateGraph`) on the typed form.
pub fn validate(g: &Graph) -> R<()> {
    if g.nodes.is_empty() || g.nodes.len() > 4126 || g.edges.len() > 8192 { throw!("Invalid transport graph bounds"); }
    let mut ns: HashSet<&str> = HashSet::with_capacity_and_hasher(g.nodes.len(), Default::default());
    for n in &g.nodes { if !identifier(n) || !ns.insert(n) { throw!("Invalid transport node"); } }
    let mut es: HashSet<&str> = HashSet::with_capacity_and_hasher(g.edges.len(), Default::default());
    for e in &g.edges {
        if !identifier(&e.id) || es.contains(&*e.id) || !ns.contains(&*e.from) || !ns.contains(&*e.to) || e.from == e.to || !["road", "river", "sea"].contains(&&*e.ty)
            || !int(&V::from(e.days), 1.0, 360.0) || !int(&V::from(e.cost), 0.0, 1e6) || !int(&V::from(e.capacity), 1.0, 1e9) || !int(&V::from(e.security), 0.0, 10000.0) { throw!("Invalid transport edge"); }
        if let Some((a, b)) = &e.season { for v in [a, b] { if !v.is_undef() && !int(v, 0.0, 359.0) { throw!("Invalid route season"); } } }
        if let Some((a, b)) = &e.water {
            for v in [a, b] { if !v.is_undef() && !int(v, 0.0, 200.0) { throw!("Invalid navigability"); } }
            if !a.is_undef() && !b.is_undef() && a.n() > b.n() { throw!("Invalid water window"); }
        }
        es.insert(&e.id);
    }
    Ok(())
}
pub struct RouteOpts { pub day: f64, pub quantity: f64, pub water_level: f64, pub min_security: f64, pub allowed: Vec<Rc<str>> }
impl RouteOpts {
    /// `{waterLevel:100,minSecurity:0,allowedTypes:[...all],...options}` from a JS-style options object.
    pub fn from(o: &V) -> RouteOpts {
        let allowed = o.get("allowedTypes");
        RouteOpts { day: o.f("day"), quantity: o.f("quantity"), water_level: o.get("waterLevel").or_n(100.0), min_security: o.get("minSecurity").or_n(0.0),
            allowed: if allowed.is_undef() { vec!["road".into(), "river".into(), "sea".into()] } else { allowed.items().iter().map(V::s).collect() } }
    }
    pub fn simple(day: f64, quantity: f64, water_level: f64) -> RouteOpts { RouteOpts { day, quantity, water_level, min_security: 0.0, allowed: vec!["road".into(), "river".into(), "sea".into()] } }
}
pub fn edge_available(edge: &Edge, o: &RouteOpts, used: &HashMap<Rc<str>, f64>) -> bool {
    if !edge.open || !o.allowed.iter().any(|t| *t == edge.ty) || edge.security < o.min_security { return false; }
    let u = used.get(&edge.id).copied().unwrap_or(0.0);
    if edge.capacity - u < o.quantity { return false; }
    let season = o.day % 360.0;
    let (start, end) = edge.season.as_ref().map_or((0.0, 359.0), |s| (s.0.or_n(0.0), s.1.or_n(359.0)));
    if if start <= end { season < start || season > end } else { season < start && season > end } { return false; }
    &*edge.ty != "river" || (o.water_level >= edge.water_min() && o.water_level <= edge.water_max())
}
/// Road parcels reachable from `starts` (insertion-ordered ids plus a membership mask).
pub struct Reached { pub order: Vec<usize>, pub mask: Vec<bool>, pub width: usize, pub height: usize }
impl Reached { pub fn has(&self, id: usize) -> bool { self.mask.get(id).copied().unwrap_or(false) } }
pub fn connected_roads(map: &V, starts: &[usize]) -> Reached {
    let tiles = map.get("tiles"); let (w, h) = (map.f("width") as usize, map.f("height") as usize);
    let mut road = Vec::with_capacity(w * h); tiles.each(|t| road.push(t.with(|t| crate::ic!(t, "road").is_some_and(V::truthy)).unwrap_or(false)));
    let mut seen = vec![false; road.len()]; let mut order = Vec::new();
    let mut queue: Vec<usize> = starts.iter().copied().filter(|&id| id < road.len() && road[id]).collect();
    let mut i = 0;
    while i < queue.len() {
        let id = queue[i]; i += 1;
        if seen[id] { continue; } seen[id] = true; order.push(id);
        let (x, y) = (id % w, id / w);
        if x > 0 && !seen[id - 1] && road[id - 1] { queue.push(id - 1) } if x < w - 1 && !seen[id + 1] && road[id + 1] { queue.push(id + 1) }
        if y > 0 && !seen[id - w] && road[id - w] { queue.push(id - w) } if y < h - 1 && !seen[id + w] && road[id + w] { queue.push(id + w) }
    }
    Reached { order, mask: seen, width: w, height: h }
}
pub fn has_road_access(_map: &V, tile: usize, reached: &Reached) -> bool {
    let (w, h) = (reached.width, reached.height);
    if tile >= w * h { return false; }
    if reached.has(tile) { return true; }
    let (x, y) = (tile % w, tile / w);
    (x > 0 && reached.has(tile - 1)) || (x < w - 1 && reached.has(tile + 1)) || (y > 0 && reached.has(tile - w)) || (y < h - 1 && reached.has(tile + w))
}
fn used_map(used: &V) -> HashMap<Rc<str>, f64> { used.entries().into_iter().map(|(k, v)| (k, if v.truthy() { v.n() } else { 0.0 })).collect() }
#[derive(Clone)]
struct State { node: Rc<str>, nodes: Vec<Rc<str>>, edges: Vec<Rc<str>>, legs: Vec<(usize, f64, f64, f64)>, cost: f64, days: f64, risk: f64, key: String }
/// `planRoute` over a JS-shaped graph.
pub fn plan_route(graph: &V, from: &str, to: &str, options: &V, used: &V) -> R<V> {
    validate_graph(graph)?;
    let at = options.get("allowedTypes");
    if !int(&options.get("quantity"), 1.0, 1e6) || (!at.is_undef() && !at.is_arr()) { throw!("Invalid route request"); }
    plan(&Graph::from_v(graph)?, from, to, &RouteOpts::from(options), used)
}
/// `planRoute` over a typed graph (`used` maps edge ids to reserved capacity).
pub fn plan(g: &Graph, from: &str, to: &str, o: &RouteOpts, used: &V) -> R<V> {
    validate(g)?;
    if !int(&V::from(o.day), 0.0, 1e9) || !int(&V::from(o.quantity), 1.0, 1e6) || !int(&V::from(o.water_level), 0.0, 200.0) || !int(&V::from(o.min_security), 0.0, 10000.0)
        || o.allowed.iter().any(|t| !["road", "river", "sea"].contains(&&**t)) || used.values().iter().any(|n| !int(n, 0.0, 1e9)) { throw!("Invalid route request"); }
    if !g.nodes.iter().any(|n| &**n == from) || !g.nodes.iter().any(|n| &**n == to) { throw!("Unknown route endpoint"); }
    let used = used_map(used);
    let mut outgoing: HashMap<&str, Vec<usize>> = g.nodes.iter().map(|n| (&**n, Vec::new())).collect();
    for (i, e) in g.edges.iter().enumerate() { if let Some(l) = outgoing.get_mut(&*e.from) { l.push(i); } }
    for l in outgoing.values_mut() { l.sort_by(|&a, &b| utf16_cmp(&g.edges[a].id, &g.edges[b].id)); }
    let mut queue = vec![State { node: from.into(), nodes: vec![from.into()], edges: vec![], legs: vec![], cost: 0.0, days: 0.0, risk: 0.0, key: String::new() }];
    let mut seen: HashSet<Rc<str>> = HashSet::default();
    while !queue.is_empty() {
        queue.sort_by(|a, b| ord(if a.cost != b.cost { a.cost - b.cost } else if a.days != b.days { a.days - b.days } else { str_cmp(&a.key, &b.key) }));
        let cur = queue.remove(0);
        if seen.contains(&cur.node) { continue; }
        if &*cur.node == to {
            let legs = cur.legs.iter().map(|&(i, d0, d1, c)| { let e = &g.edges[i]; obj! {"edge" => e.id.clone(), "from" => e.from.clone(), "to" => e.to.clone(), "departOffset" => d0, "arrivalOffset" => d1, "cost" => c} }).collect();
            return Ok(obj! {"nodes" => V::arr(cur.nodes.iter().map(V::from).collect()), "edges" => V::arr(cur.edges.iter().map(V::from).collect()), "legs" => V::arr(legs), "cost" => cur.cost, "days" => cur.days, "risk" => cur.risk, "from" => from, "to" => to});
        }
        seen.insert(cur.node.clone());
        for &i in outgoing.get(&*cur.node).map(Vec::as_slice).unwrap_or(&[]) {
            let edge = &g.edges[i];
            if seen.contains(&edge.to) || !edge_available(edge, o, &used) { continue; }
            let cost = ceil(o.quantity * edge.cost / 100.0); let days = cur.days + edge.days;
            let mut nodes = cur.nodes.clone(); nodes.push(edge.to.clone());
            let mut edges = cur.edges.clone(); edges.push(edge.id.clone());
            let mut legs = cur.legs.clone(); legs.push((i, cur.days, days, cost));
            queue.push(State { node: edge.to.clone(), nodes, edges, legs, cost: cur.cost + cost, days, risk: max(cur.risk, 10000.0 - edge.security), key: format!("{}|{}", cur.key, edge.id) });
        }
    }
    Ok(V::Null)
}
