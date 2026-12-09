//! Port of src/logistics.js: spatial deposits, routed cargo, crops, animals and urban workshops.
use crate::agriculture_work::{create_staple_work, staple_yield_factor, validate_staple_work};
use crate::chronology::schedule_timeline;
use crate::content::{buildings, get_content};
use crate::contracts::new_contracts;
use crate::kernel::keyed;
use crate::living::harvest_day_of;
use crate::maritime::{harbor_capacity_bp, has_water_access, security_bonus_bp, storm_factor, works_count};
use crate::provincial_scenario::{provincial_duty, SICILY_ID};
use crate::scenario_contracts::validate_required_markets;
use crate::sim::{report, report_s, schedule};
use crate::society::{allocate, change_group_wealth, reconcile_society};
use crate::transport_graph::{connected_roads, has_road_access, plan, Edge, Graph, Reached, RouteOpts};
use crate::value::*;
use crate::{arr, obj, throw};
use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;

const ROOT: [&str; 6] = ["grain", "timber", "stone", "iron", "ore", "tools"];
/// Shares of a hill's ore by the worth of its lode: poor, fair, good, rich.
const LODE_WEIGHTS: [f64; 4] = [1.0, 2.0, 3.0, 6.0];
/// Grain an estate brings in, per hundred of the base yield (logistics.js).
const GRAIN_YIELD: f64 = 140.0;
fn integer(v: &V) -> bool { v.int_in(0.0, 1e12) }
fn role(w: &V, t: &V) -> Rc<str> { buildings(w).get(&t.get("building").sv("type")).sv("role") }
fn functioning(t: &V) -> bool {
    t.with(|t| match crate::ic!(t, "building") { Some(V::Obj(b)) => { let b = b.borrow(); crate::ic!(b, "progress").map_or(f64::NAN, V::n) == 100.0 && crate::ic!(b, "condition").map_or(f64::NAN, V::n) >= 25.0 } _ => false }).unwrap_or(false)
}
fn complete_any(w: &V, r: &str) -> bool { w.get("map").get("tiles").some(|t| functioning(t) && &*role(w, t) == r) }
fn goods(w: &V) -> V { V::from_entries(get_content(w).get("commodities").keys().into_iter().map(|k| (k, V::from(0)))) }
fn title(w: &V, estate: &V) -> V { w.get("society").get("tenures").find(|t| t.get("estate").same(estate)).get("owner") }
pub fn public_stock(w: &V, k: &str) -> f64 { if ROOT.contains(&k) { w.f(k) } else { w.get("inventory").f(k) } }
pub fn change_public(w: &V, k: &str, q: f64) { if ROOT.contains(&k) { w.add(k, q); } else { w.get("inventory").add(k, q); } }
fn count(w: &V, k: &str, q: f64) { if k == "grain" { return; } let l = w.get("logistics").get("ledger").get(k); l.add(if q >= 0.0 { "produced" } else { "consumed" }, q.abs()); }
pub fn consume_commodity(w: &V, k: &str, q: f64) -> R<()> {
    let lg = w.get("logistics");
    if k != "grain" { lg.get("ledger").get(k).add("consumed", q); }
    if k == "meat" { lg.get("productLedger").set("meatConsumed", lg.get("ledger").get("meat").get("consumed")); }
    Ok(())
}
pub fn produce_commodity(w: &V, k: &str, q: f64) {
    count(w, k, q);
    if k == "meat" || k == "wool" { let lg = w.get("logistics"); lg.get("productLedger").set(&format!("{k}Produced"), lg.get("ledger").get(k).get("produced")); }
}
fn add_produced(w: &V, k: &str, q: f64) { let cp = w.get("stats").get("commodityProduced"); cp.set(k, cp.get(k).or_n(0.0) + q); }
/// Four-neighbourhood in parcel-id order (north, west, east, south).
pub fn adj(w: &V, t: &V) -> Vec<V> {
    let map = w.get("map"); let (wd, h, tiles) = (map.f("width"), map.f("height"), map.get("tiles")); let id = t.f("id") as usize; let wi = wd as usize;
    let mut out = Vec::with_capacity(4);
    if t.f("y") > 0.0 { out.push(tiles.at(id - wi)); } if t.f("x") > 0.0 { out.push(tiles.at(id - 1)); }
    if t.f("x") < wd - 1.0 { out.push(tiles.at(id + 1)); } if t.f("y") < h - 1.0 { out.push(tiles.at(id + wi)); }
    out
}
fn access(w: &V) -> Reached {
    let mut starts = Vec::new();
    for t in w.get("map").get("tiles").items() { if functioning(&t) && &*role(w, &t) == "forum" { starts.push(t.f("id") as usize); starts.extend(adj(w, &t).iter().map(|n| n.f("id") as usize)); } }
    connected_roads(&w.get("map"), &starts)
}
fn total_commodity(w: &V, k: &str) -> f64 {
    let l = w.get("logistics");
    public_stock(w, k) + l.get("stores").sum(|s| s.get("goods").get(k).or_n(0.0)) + l.get("privateInventory").sum(|s| s.f(k)) + l.get("productStores").sum(|s| s.get("goods").get(k).or_n(0.0))
        + l.get("market").get("goods").f(k) + l.get("shipments").items().iter().filter(|s| !s.is("status", "arrived") && s.is("commodity", k)).map(|s| s.f("quantity")).sum::<f64>()
}
pub fn commodity_balance(w: &V) -> V {
    V::from_entries(w.get("logistics").get("ledger").entries().into_iter().map(|(k, l)| {
        let actual = total_commodity(w, &k); let expected = l.f("initial") + l.f("produced") - l.f("consumed") + l.f("boundaryIn") - l.f("boundaryOut");
        (k, obj! {"actual" => actual, "expected" => expected, "error" => actual - expected})
    }))
}
pub fn create_logistics(w: &V) -> R<V> {
    let empty = goods(w); let deposits = arr![]; let tiles = w.get("map").get("tiles").items();
    for (commodity, terrain, total) in [("stone", "hill", w.get("deposits").f("stone")), ("ore", "hill", w.get("deposits").f("iron")), ("timber", "forest", w.get("deposits").f("timber"))] {
        let ts: Vec<&V> = tiles.iter().filter(|t| t.is("terrain", terrain)).collect();
        if ts.is_empty() && total != 0.0 { throw!("Spatial deposits require suitable terrain"); }
        // Ore lies in lodes of uneven worth (poor, fair, good, rich: weights 1, 2, 3, 6); stone and timber are spread evenly.
        let weights: Vec<f64> = ts.iter().map(|t| if commodity == "ore" { LODE_WEIGHTS[crate::kernel::roll_n(w, "lode", t.f("id"), 4.0) as usize] } else { 1.0 }).collect();
        let sum: f64 = weights.iter().sum(); let base: Vec<f64> = weights.iter().map(|x| floor(total * x / sum)).collect(); let left = total - base.iter().sum::<f64>();
        for (i, t) in ts.iter().enumerate() { let q = base[i] + if (i as f64) < left { 1.0 } else { 0.0 }; deposits.push(obj! {"tile" => t.get("id"), "commodity" => commodity, "remaining" => q, "capacity" => q}); }
    }
    let mut store_tiles: Vec<f64> = deposits.items().iter().map(|d| d.f("tile")).collect();
    store_tiles.sort_by(|a, b| a.partial_cmp(b).unwrap()); store_tiles.dedup();
    let keys = empty.keys(); let day = w.f("day");
    let mk_goods = |f: &dyn Fn(&str) -> f64| V::from_entries(keys.iter().map(|k| (k.clone(), V::from(f(k)))));
    let grazing = V::arr([3.0, 17.0].iter().enumerate().map(|(herd, &estate)| obj! {"herd" => herd, "estate" => estate, "tile" => tiles.iter().find(|t| t.f("estateId") == estate).map(|t| t.get("id")).unwrap_or_default(), "grass" => w.get("herds").at(herd).get("pasture"), "disease" => 0}).collect());
    let wildlife = V::arr(deposits.items().into_iter().filter(|d| d.is("commodity", "timber") && adj(w, &tiles[d.f("tile") as usize]).iter().any(|t| t.is("terrain", "field"))).take(32)
        .map(|d| obj! {"tile" => d.get("tile"), "population" => 8, "capacity" => 12, "initial" => 8, "born" => 0, "hunted" => 0, "displaced" => 0, "cropLoss" => 0, "herdLoss" => 0}).collect());
    let l = obj! {"version" => 2, "deposits" => deposits.clone(), "stores" => V::arr(store_tiles.iter().map(|&t| obj! {"node" => format!("tile{}", num_to_string(t)), "tile" => t, "goods" => obj! {"timber" => 0, "stone" => 0, "ore" => 0}}).collect()), "workers" => obj!(),
        "crops" => V::arr(w.get("estates").items().iter().map(|e| obj! {"estate" => e.get("id"), "crop" => "grain", "planted" => day, "lastHarvest" => day}).collect()),
        "privateInventory" => V::arr(w.get("cohorts").items().iter().map(|_| empty.shallow()).collect()),
        "market" => obj! {"node" => "external", "cash" => 100000, "goods" => mk_goods(&|k| if ["grain", "wool", "meat"].contains(&k) { 0.0 } else { 500.0 }), "prices" => mk_goods(&|k| match k { "tools" => 8.0, "iron" => 5.0, _ => 2.0 }), "spent" => 0, "received" => 0},
        "shipments" => arr![], "nextShipment" => 0, "legacy" => obj!(), "freight" => 0, "ledger" => obj!(), "strategic" => obj! {"applied" => arr![], "roadSecurityDelta" => 0, "seaSecurityDelta" => 0, "militaryDemandBp" => 10000, "externalSupplyBp" => 10000, "until" => 0},
        "grazing" => grazing, "productStores" => V::arr(w.get("estates").items().iter().map(|e| obj! {"estate" => e.get("id"), "goods" => obj! {"wool" => 0, "meat" => 0}}).collect()),
        "products" => V::arr(w.get("cohorts").items().iter().map(|_| obj! {"wool" => 0, "meat" => 0}).collect()), "productLedger" => obj! {"woolProduced" => 0, "meatProduced" => 0, "meatConsumed" => 0},
        "wildlife" => wildlife, "landValues" => arr![], "privateReviews" => 0, "monthAudits" => arr![]};
    let previous = w.get("logistics"); let had = w.has("logistics"); w.set("logistics", l.clone());
    for k in keys.iter().filter(|k| &***k != "grain") { l.get("ledger").set(k, obj! {"initial" => total_commodity(w, k), "produced" => 0, "consumed" => 0, "boundaryIn" => 0, "boundaryOut" => 0}); }
    let r = (|| -> R<()> { if w.path(&["content", "scenarioContracts"]).get(&w.get("options").sv("scenario")).truthy() { validate_required_markets(w, &graph(w)?)?; } Ok(()) })();
    if had && previous.truthy() { w.set("logistics", previous); } else { w.delete("logistics"); }
    r?; Ok(l)
}
fn active_legacy(w: &V) -> Vec<V> {
    let legacy = w.get("logistics").get("legacy");
    w.get("queue").items().iter().filter(|e| e.is("type", "arrival")).map(|e| legacy.get(&e.get("data").get("id").to_js_string())).filter(|p| p.truthy()).collect()
}
fn used_edges(w: &V) -> V {
    let used = obj!(); let day = w.f("day");
    for p in w.get("logistics").get("shipments").items().into_iter().chain(active_legacy(w)) {
        if p.t("edge") && p.f("due") > day {
            let q = p.get("quantity").or(w.get("shipments").at(p.get("shipment").n() as usize).get("quantity")).or_n(0.0);
            let e = p.sv("edge"); used.set(&e, used.get(&e).or_n(0.0) + q);
        }
    }
    used
}
fn edge(id: String, from: &str, to: &str, ty: &Rc<str>, days: f64, cost: f64, capacity: f64, open: bool, security: f64, river: bool) -> Edge {
    Edge { id: id.into(), from: from.into(), to: to.into(), ty: ty.clone(), days, cost, capacity, open, security, water: if river { Some((V::from(50), V::from(130))) } else { None }, season: None }
}
/// The logistics transport graph in typed form (`logisticsGraph`).
pub fn graph(w: &V) -> R<Graph> {
    let geo = w.get("geography"); let ostia = geo.is("atlasId", "ostia-castrum");
    let map = w.get("map"); let tiles = map.get("tiles");
    let forum = if geo.truthy() { tiles.find(|t| functioning(t) && &*role(w, t) == "forum") } else { V::Null };
    let (cx, cy) = (forum.get("x").or_n(12.0), forum.get("y").or_n(13.0));
    let l = w.get("logistics"); let reached = access(w);
    let mut nodes: Vec<Rc<str>> = vec!["city".into(), "external".into()];
    let neighbors = w.get("neighbors").items();
    for n in &neighbors { nodes.push(format!("n{}", n.get("id").to_js_string()).into()); }
    for n in &neighbors { nodes.push(format!("port{}", n.get("id").to_js_string()).into()); }
    let stores = l.get("stores").items();
    for s in &stores { nodes.push(s.sv("node")); }
    let estates = w.get("estates").items();
    for e in &estates { nodes.push(format!("estate{}", e.get("id").to_js_string()).into()); }
    let mut edges: Vec<Edge> = Vec::with_capacity(36 + stores.len() + estates.len());
    let risk = l.get("strategic"); let works = works_count(w); let landing = has_water_access(&works); let guard = security_bonus_bp(&works);
    let weather = w.sv("weather"); let day = w.f("day");
    for r in w.get("routes").items() {
        let ty = r.sv("type"); let t: &str = &ty;
        let water = if t == "river" { match &*weather { "dry" => 45.0, "storm" => storm_factor(&works), _ => 100.0 } } else { 100.0 };
        let cap = max(1.0, floor(r.f("capacity") * water * r.f("condition") * if t == "road" { 10000.0 } else { harbor_capacity_bp(&works) } / 100000000.0));
        let open = r.t("open") && r.f("closedUntil") <= day && r.f("condition") >= 20.0 && (t == "road" || landing);
        let security = clamp(10000.0 + match t { "road" => risk.f("roadSecurityDelta"), "sea" => risk.f("seaSecurityDelta"), _ => 0.0 } + if t == "river" { 0.0 } else { guard }, 0.0, 10000.0);
        let days = r.f("travelDays"); let first = max(1.0, floor(days / 2.0)); let second = max(1.0, days - first); let cost = match t { "road" => 18.0, "river" => 8.0, _ => 6.0 };
        let rid = r.get("id").to_js_string(); let from = r.get("from").to_js_string();
        let a = format!("n{from}"); let b = if ostia && r.f("id") >= 4.0 && r.f("id") <= 6.0 { "n3".to_string() } else { format!("port{from}") };
        let river = t == "river"; let up_cap = if river { max(1.0, floor(cap * 65.0 / 100.0)) } else { cap };
        edges.push(edge(format!("r{rid}:a"), &a, &b, &ty, first, floor(cost / 2.0) + ceil((10000.0 - security) / 1000.0), cap, open, security, river));
        edges.push(edge(format!("r{rid}:b"), &b, "city", &ty, second, ceil(cost / 2.0), cap, open, security, river));
        edges.push(edge(format!("r{rid}:up-a"), "city", &b, &ty, second + if river { 2.0 } else { 0.0 }, ceil(cost / 2.0) + if river { 4.0 } else { 0.0 }, up_cap, open, security, river));
        edges.push(edge(format!("r{rid}:up-b"), &b, &a, &ty, first + if river { 1.0 } else { 0.0 }, floor(cost / 2.0) + if river { 3.0 } else { 0.0 }, up_cap, open, security, river));
    }
    let sea_open = landing && &*weather != "storm"; let supply = risk.f("externalSupplyBp"); let sec = clamp(9500.0 + risk.f("seaSecurityDelta"), 0.0, 10000.0);
    let port = if ostia { "city" } else { "n3" }; let st: Rc<str> = "sea".into(); let season = Some((V::from(30), V::from(330)));
    let mut e_in = edge("external:in".into(), "external", port, &st, 5.0, 6.0, max(1.0, floor(800.0 * supply / 10000.0)), sea_open, sec, false); e_in.season = season.clone(); edges.push(e_in);
    let mut e_out = edge("external:out".into(), port, "external", &st, 4.0, 5.0, 800.0, sea_open, sec, false); e_out.season = season; edges.push(e_out);
    let road: Rc<str> = "road".into(); let wd = map.f("width") as usize;
    let dist = |id: usize| max(1.0, ceil((((id % wd) as f64 - cx).abs() + ((id / wd) as f64 - cy).abs()) / 5.0));
    for s in &stores { let id = s.f("tile") as usize; edges.push(edge(format!("{}:haul", s.sv("node")), &s.sv("node"), "city", &road, dist(id), 2.0, 150.0, has_road_access(&map, id, &reached), 10000.0, false)); }
    let mut estate_tile: HashMap<i64, usize> = HashMap::new();
    tiles.each(|t| { let e = t.get("estateId"); if !e.is_undef() { estate_tile.entry(e.i()).or_insert(t.f("id") as usize); } });
    for e in &estates {
        let id = e.get("id").to_js_string(); let t = estate_tile.get(&e.i_id()).copied().unwrap_or(0);
        edges.push(edge(format!("estate{id}:haul"), &format!("estate{id}"), "city", &road, dist(t), 2.0, 150.0, has_road_access(&map, t, &reached), 10000.0, false));
    }
    Ok(Graph { nodes, edges })
}
/// `logisticsGraph(w)` in JS object form.
pub fn logistics_graph(w: &V) -> R<V> { Ok(graph(w)?.to_v()) }
impl V { fn i_id(&self) -> i64 { self.get("id").i() } }
fn route_options(w: &V, q: f64) -> RouteOpts { RouteOpts::simple(w.f("day"), q, match w.get("weather").as_str() { "dry" => 45.0, "storm" => 140.0, _ => 100.0 }) }
pub fn regional_plan(w: &V, neighbor: f64, q: f64) -> R<V> { route(w, &format!("n{}", num_to_string(neighbor)), "city", q) }
pub fn regional_aid_plan(w: &V, neighbor: f64) -> R<V> { route(w, "city", &format!("n{}", num_to_string(neighbor)), 200.0) }
pub fn launch_regional_aid(w: &V, neighbor: f64, plan: &V) -> R<()> {
    w.add("grain", -200.0); w.get("stats").get("grainLedger").add("aid", 200.0); w.add("treasury", -plan.f("cost")); w.get("logistics").add("freight", plan.f("cost"));
    let cargo = ship(w, "city", &format!("n{}", num_to_string(neighbor)), "grain", 200.0, plan)?; cargo.set("purpose", "aid");
    Ok(())
}
pub fn route(w: &V, from: &str, to: &str, q: f64) -> R<V> { plan(&graph(w)?, from, to, &route_options(w, q), &used_edges(w)) }
/// Destination node of a logistics edge, derived from its identifier exactly as `logisticsGraph` names it.
fn edge_to(w: &V, id: &str) -> R<V> {
    let ostia = w.get("geography").is("atlasId", "ostia-castrum");
    if id.ends_with(":haul") || id == "external:in" && ostia { return Ok(V::str("city")); }
    match id { "external:in" => return Ok(V::str("n3")), "external:out" => return Ok(V::str("external")), _ => {} }
    let (head, leg) = id.split_once(':').ok_or_else(|| Error("Unknown logistics edge".into()))?;
    let rid: f64 = head.strip_prefix('r').and_then(|n| n.parse().ok()).ok_or_else(|| Error("Unknown logistics edge".into()))?;
    let r = w.get("routes").find(|r| r.f("id") == rid); if !r.truthy() { throw!("Unknown logistics edge"); }
    let from = r.get("from").to_js_string();
    let b = if ostia && (4.0..=6.0).contains(&rid) { "n3".to_string() } else { format!("port{from}") };
    Ok(V::from(match leg { "a" | "up-a" => b, "b" => "city".to_string(), _ => format!("n{from}") }))
}
fn launch(w: &V, p: &V, from: &str, to: &str, q: f64, plan: &V) -> R<()> {
    p.set("node", from); p.set("to", to); p.set("edge", V::Null); p.set("due", 0); p.set("path", plan.get("edges")); p.set("reroutes", 0); p.set("freightRemaining", plan.get("cost"));
    start_leg(w, p, q, Some(plan.clone()))?; Ok(())
}
fn start_leg(w: &V, p: &V, q: f64, given: Option<V>) -> R<bool> {
    let g = graph(w)?;
    let plan = match given { Some(pl) => pl, None => plan(&g, p.get("node").as_str(), p.get("to").as_str(), &route_options(w, q), &used_edges(w))? };
    if !plan.truthy() { p.set("edge", V::Null); p.set("due", 0); p.set("status", "held"); return Ok(false); }
    let first = plan.get("edges").at(0);
    let Some(edge) = g.edge(first.as_str()) else { return Ok(false) };
    let cost = ceil(q * edge.cost / 100.0); let extra = max(0.0, cost - p.f("freightRemaining"));
    let legacy = if p.get("shipment").is_undef() { V::Null } else { w.get("shipments").at(p.get("shipment").n() as usize) };
    let private_payer = legacy.is("to", "market");
    let payer = if private_payer { let owner = title(w, &legacy.get("estate").or(V::from(0))); w.get("society").get("groups").find(|g| g.get("id").same(&owner)) } else { V::Null };
    let cash = if payer.truthy() { payer.f("wealth") } else { w.f("treasury") };
    if cash < extra { p.set("edge", V::Null); p.set("due", 0); p.set("status", "held"); return Ok(false); }
    if extra != 0.0 { if payer.truthy() { change_group_wealth(w, &payer.get("id"), -extra)?; } else { w.add("treasury", -extra); } w.get("logistics").add("freight", extra); p.add("freightRemaining", extra); }
    p.add("freightRemaining", -cost);
    let p0 = p.get("path").at(0);
    if p0.truthy() && !p0.str_eq(&edge.id) { p.add("reroutes", 1.0); }
    p.set("path", plan.get("edges")); p.set("edge", edge.id.clone()); p.set("due", w.f("day") + edge.days); p.set("status", "transit");
    Ok(true)
}
fn step(w: &V, p: &V, q: f64) -> R<bool> {
    if p.t("edge") && w.f("day") >= p.f("due") {
        p.set("node", edge_to(w, p.get("edge").as_str())?); p.set("path", p.get("path").slice(1, None)); p.set("edge", V::Null); p.set("due", 0);
    }
    if p.get("node").same(&p.get("to")) { p.set("status", "arrived"); return Ok(true); }
    if !p.t("edge") { start_leg(w, p, q, None)?; }
    Ok(false)
}
pub fn launch_legacy(w: &V, s: &V, plan: &V) -> R<()> {
    let id = s.get("id").to_js_string(); let p = obj! {"shipment" => id.clone()};
    w.get("logistics").get("legacy").set(&id, p.clone());
    launch(w, &p, &format!("n{}", s.get("from").to_js_string()), "city", s.f("quantity"), plan)
}
pub fn step_legacy(w: &V, s: &V) -> R<bool> {
    let p = w.get("logistics").get("legacy").get(&s.get("id").to_js_string());
    if !p.truthy() { throw!("Missing native grain routing"); }
    step(w, &p, s.f("quantity"))
}
pub fn legacy_next_day(w: &V, s: &V) -> f64 { let p = w.get("logistics").get("legacy").get(&s.get("id").to_js_string()); max(w.f("day") + 1.0, p.get("due").or_n(0.0)) }
const FIELDS: [(&str, &str); 6] = [("remit", "quantity"), ("extract", "tile workers"), ("haul", "tile commodity quantity"), ("crop", "estate crop"), ("trade", "commodity quantity direction"), ("purchaseProduct", "estate commodity quantity")];
pub fn logistics_syntax(c: &V, w: &V) -> bool {
    if !c.is_obj() || !c.get("type").is_str() { return false; }
    let suffix = c.sv("type"); let suffix = suffix.get(10..).unwrap_or("");
    let Some((_, f)) = FIELDS.iter().find(|(k, _)| *k == suffix) else { return false };
    let fields: Vec<&str> = f.split(' ').collect();
    if c.len() != fields.len() + 1 || !fields.iter().all(|k| c.has(k)) { return false; }
    let tmax = { let t = w.path(&["map", "tiles"]); if t.is_undef() { 784.0 } else { t.len() as f64 } } - 1.0;
    fields.iter().all(|&k| match k { "tile" => c.get(k).int_in(0.0, tmax), "estate" => c.get(k).int_in(0.0, 19.0), "workers" => c.get(k).int_in(1.0, 24.0), "quantity" => c.get(k).int_in(1.0, 1e6), _ => { let v = c.get(k); v.is_str() && !v.as_str().is_empty() && js_len(v.as_str()) <= 80 } })
}
fn failure(code: &str, message: &str) -> V { obj! {"ok" => false, "code" => code, "message" => message} }
fn ok() -> V { obj! {"ok" => true} }
pub fn validate_logistics_command(w: &V, c: &V) -> R<V> {
    if !logistics_syntax(c, w) { return Ok(failure("MALFORMED", "Unexpected logistics command fields or values.")); }
    let l = w.get("logistics"); if !l.truthy() { return Ok(failure("UNAVAILABLE", "No logistics state")); }
    let ty = c.sv("type"); let s = w.get("society");
    if &*ty == "logistics.crop" {
        let actor = s.get("actors").find(|a| a.get("id").same(&s.get("player"))); let family = s.get("groups").find(|g| g.get("id").same(&actor.get("group")));
        if !w.get("content").get("crops").has(c.get("crop").as_str()) || !s.get("tenures").find(|t| t.get("estate").same(&c.get("estate"))).get("owner").same(&family.get("id")) { return Ok(failure("OWNERSHIP", "Crop assignments require the player family estate and a defined crop.")); }
        let a = l.get("crops").getv(&c.get("estate"));
        if a.get("crop").same(&c.get("crop")) { return Ok(failure("CROP", "That crop is already assigned.")); }
        if new_contracts(w) && !crate::settlement::can_plant(w, &a, c.get("crop").as_str())? { return Ok(failure("SEASON", if w.has("settlement") && crate::settlement::perennial(c.get("crop").as_str()).is_some() { "Vines and olives are set out between the grain harvest and autumn sowing (days 121–210)." } else { "Crop changes require an establishment window and an uncommitted field." })); }
        return Ok(if w.get("estates").getv(&c.get("estate")).f("grain") < 20.0 || family.f("wealth") < 5.0 { failure("SEED", "Planting needs 20 privately held grain and 5 family coins.") } else { ok() });
    }
    let auth = w.get("authority");
    if !auth.t("spend") || !auth.t("trade") { return Ok(failure("AUTHORITY", "Public logistics requires trade and spending powers.")); }
    let q = c.f("quantity");
    match &*ty {
        "logistics.remit" => {
            if !w.get("options").is("scenario", SICILY_ID) || q > provincial_duty(w).f("remaining") { return Ok(failure("MANDATE", "Only the outstanding Agyrium annual grain mandate may be dispatched.")); }
            if w.f("grain") < q { return Ok(failure("STOCK", "The civic reserve lacks this grain; private holdings are not confiscated.")); }
            let p = route(w, "city", "n3", q)?;
            Ok(if !p.truthy() { failure("ROUTE", "The Syracuse depot needs an open road with spare capacity.") } else if w.f("treasury") < p.f("cost") { failure("FUNDS", "The treasury must cover the freight.") } else { ok() })
        }
        "logistics.purchaseProduct" => {
            let st = l.get("productStores").getv(&c.get("estate")); let k = c.sv("commodity");
            if !["wool", "meat"].contains(&&*k) || !st.truthy() || st.get("goods").f(&k) < q { return Ok(failure("STOCK", "Purchase actual estate-owned animal goods.")); }
            let p = route(w, &format!("estate{}", c.get("estate").to_js_string()), "city", q)?; if !p.truthy() { return Ok(failure("ROUTE", "The estate needs connected roads and free capacity.")); }
            Ok(if w.f("treasury") < q * l.get("market").get("prices").f(&k) + p.f("cost") { failure("FUNDS", "Treasury must cover the owner price and freight.") } else { ok() })
        }
        "logistics.extract" => {
            let t = w.get("map").get("tiles").getv(&c.get("tile")); let r = role(w, &t);
            if !auth.t("construct") || !t.is("owner", "public") || !functioning(&t) || !["quarry", "mine", "forester"].contains(&&*r) { return Ok(failure("OWNERSHIP", "Assign crews only to functioning public extraction works on owned land.")); }
            Ok(if c.f("workers") > w.f("labor") { failure("LABOR", "Available labor cannot cover this crew.") } else { ok() })
        }
        "logistics.haul" => {
            let st = l.get("stores").find(|s| s.get("tile").same(&c.get("tile"))); let k = c.sv("commodity");
            if !st.truthy() || !w.get("map").get("tiles").getv(&c.get("tile")).is("owner", "public") || !st.get("goods").has(&k) || st.get("goods").get(&k).or_n(0.0) < q { return Ok(failure("STOCK", "Haul actual publicly owned material at this deposit.")); }
            let p = route(w, st.get("node").as_str(), "city", q)?;
            Ok(if !p.truthy() { failure("ROUTE", "No connected road with free capacity.") } else if w.f("treasury") < p.f("cost") { failure("FUNDS", "Freight requires existing treasury coins.") } else { ok() })
        }
        _ => {
            let k = c.sv("commodity");
            if !w.get("content").get("commodities").has(&k) || &*k == "grain" || !["buy", "sell"].contains(&c.get("direction").as_str()) { return Ok(failure("TRADE", "Trade a defined non-grain commodity and explicit buy/sell direction.")); }
            let buy = c.is("direction", "buy"); let (from, to) = if buy { ("external", "city") } else { ("city", "external") };
            let p = route(w, from, to, q)?; let price = l.get("market").get("prices").f(&k) * q;
            if !p.truthy() { return Ok(failure("ROUTE", "No currently navigable external route with capacity.")); }
            if (if buy { l.get("market").get("goods").f(&k) } else { public_stock(w, &k) }) < q { return Ok(failure("STOCK", "Seller lacks this finite commodity stock.")); }
            Ok(if (if buy { w.f("treasury") } else { l.get("market").f("cash") }) < price + if buy { p.f("cost") } else { 0.0 } || (!buy && w.f("treasury") < p.f("cost")) { failure("FUNDS", "Buyer and freight payer must hold real coins.") } else { ok() })
        }
    }
}
fn ship(w: &V, from: &str, to: &str, commodity: &str, quantity: f64, plan: &V) -> R<V> { ship_owned(w, from, to, commodity, quantity, "public", plan) }
/// A shipment with an explicit owner ('trade' for Towns & trades merchant cargo).
pub fn ship_owned(w: &V, from: &str, to: &str, commodity: &str, quantity: f64, owner: &str, plan: &V) -> R<V> {
    let l = w.get("logistics"); let id = l.f("nextShipment"); l.set("nextShipment", id + 1.0);
    let p = obj! {"id" => id, "commodity" => commodity, "quantity" => quantity, "owner" => owner, "depart" => w.f("day"), "status" => "transit", "node" => from, "to" => to, "edge" => V::Null, "due" => 0, "path" => arr![], "reroutes" => 0};
    launch(w, &p, from, to, quantity, plan)?; l.get("shipments").push(p.clone());
    Ok(p)
}
pub fn execute_logistics_command(w: &V, c: &V) -> R<V> {
    let valid = validate_logistics_command(w, c)?; if !valid.t("ok") { return Ok(valid); }
    let l = w.get("logistics"); let q = c.f("quantity"); let s = w.get("society");
    match &*c.sv("type") {
        "logistics.remit" => {
            let plan = route(w, "city", "n3", q)?; w.add("grain", -q); w.get("stats").get("grainLedger").add("aid", q); w.add("treasury", -plan.f("cost")); l.add("freight", plan.f("cost"));
            ship(w, "city", "n3", "grain", q, &plan)?;
        }
        "logistics.purchaseProduct" => {
            let from = format!("estate{}", c.get("estate").to_js_string()); let k = c.sv("commodity");
            let plan = route(w, &from, "city", q)?; let price = q * l.get("market").get("prices").f(&k); let owner = s.get("tenures").find(|t| t.get("estate").same(&c.get("estate"))).get("owner");
            l.get("productStores").getv(&c.get("estate")).get("goods").add(&k, -q); w.add("treasury", -(price + plan.f("cost"))); change_group_wealth(w, &owner, price)?; l.add("freight", plan.f("cost"));
            ship(w, &from, "city", &k, q, &plan)?; sync_products(w)?;
        }
        "logistics.extract" => l.get("workers").set(&c.get("tile").to_js_string(), c.get("workers")),
        "logistics.crop" => {
            let e = w.get("estates").getv(&c.get("estate")); let actor = s.get("actors").find(|a| a.get("id").same(&s.get("player")));
            let payer = s.get("groups").find(|g| g.get("id").same(&actor.get("group"))); let artisan = s.get("groups").find(|g| g.f("cohort") == 2.0);
            let seed = if new_contracts(w) && c.is("crop", "grain") { 0.0 } else { 20.0 };
            e.add("grain", -seed); w.get("stats").add("consumed", seed);
            for (g, d) in [(payer, -5.0), (artisan, 5.0)] { g.add("wealth", d); w.get("cohorts").getv(&g.get("cohort")).add("wealth", d); s.get("aggregate").getv(&g.get("cohort")).add("wealth", d); }
            let a = l.get("crops").getv(&c.get("estate")); a.set("crop", c.get("crop")); a.set("planted", w.f("day")); a.set("lastHarvest", w.f("day"));
            if new_contracts(w) { let work = if c.is("crop", "grain") { create_staple_work(w, &a, w.f("day"))? } else { V::Null }; a.set("work", work); }
            crate::settlement::crop_changed(w, c.f("estate"), c.get("crop").as_str());
        }
        "logistics.haul" => {
            let st = l.get("stores").find(|s| s.get("tile").same(&c.get("tile"))); let plan = route(w, st.get("node").as_str(), "city", q)?;
            st.get("goods").add(c.get("commodity").as_str(), -q); w.add("treasury", -plan.f("cost")); l.add("freight", plan.f("cost"));
            ship(w, st.get("node").as_str(), "city", c.get("commodity").as_str(), q, &plan)?;
        }
        _ => {
            let k = c.sv("commodity"); let buy = c.is("direction", "buy"); let (from, to) = if buy { ("external", "city") } else { ("city", "external") };
            let plan = route(w, from, to, q)?; let price = l.get("market").get("prices").f(&k) * q; let m = l.get("market");
            if buy { m.get("goods").add(&k, -q); w.add("treasury", -(price + plan.f("cost"))); m.add("cash", price); m.add("received", price); }
            else { change_public(w, &k, -q); m.add("cash", -price); w.add("treasury", price - plan.f("cost")); m.add("spent", price); }
            l.add("freight", plan.f("cost")); ship(w, from, to, &k, q, &plan)?;
        }
    }
    Ok(ok())
}
pub fn harvest_crops(w: &V) -> R<V> {
    let (mut total, mut tax, mut harvested) = (0.0, 0.0, false);
    let labor = clamp(floor(w.f("labor") * 100.0 / max(1.0, w.f("baseLabor"))), 20.0, 100.0);
    let traction = if w.get("herds").at(0).f("count") >= 20.0 && w.get("logistics").get("grazing").at(0).f("disease") == 0.0 { 105.0 } else { 90.0 };
    let tools = if w.f("tools") >= 20.0 { 105.0 } else { 95.0 };
    let day = w.f("day"); let crops = w.get("content").get("crops"); let nc = new_contracts(w);
    for a in w.get("logistics").get("crops").items() {
        let crop = crops.get(&a.sv("crop"));
        if (day - 1.0) % 360.0 + 1.0 != harvest_day_of(w, &crop)? || a.f("lastHarvest") == day || day - a.f("planted") < 30.0 || !crate::settlement::bearing(w, a.f("estate")) { continue; }
        let e = w.get("estates").getv(&a.get("estate"));
        let variation = 90.0 + keyed(&[w.get("seed"), V::from("yield"), V::from(format!("{}:{}", e.get("id").to_js_string(), num_to_string(day)))]) % 21.0;
        let worked = nc && a.is("crop", "grain"); let effective = if worked { 100.0 } else { labor };
        let base = floor(e.f("area") * crop.f("yield") * e.f("soil") * w.f("harvestForecast") * effective * traction * tools * variation * if crop.is("commodity", "grain") && nc { GRAIN_YIELD } else { 100.0 } / 100000000000000.0);
        let q = if worked { floor(base * staple_yield_factor(w, &a) / 10000.0) } else { base };
        a.set("lastHarvest", day); harvested = true;
        let commodity = crop.sv("commodity");
        if &*commodity == "grain" { let share = floor(q * w.f("taxRate") / 100.0); e.add("grain", q - share); crate::realm::tenant_harvest(w, &e, q, q - share); total += q; tax += share; }
        else { w.get("logistics").get("privateInventory").getv(&e.get("owner")).add(&commodity, q); produce_commodity(w, &commodity, q); add_produced(w, &commodity, q); }
        e.set("soil", clamp(e.f("soil") + if w.t("conserve") { 1.0 } else { -1.0 }, 55.0, 100.0));
    }
    if total != 0.0 || tax != 0.0 { w.add("grain", tax); let st = w.get("stats"); st.get("grainLedger").add("harvest", tax); st.add("produced", total); st.set("harvest", total); st.set("lastHarvest", total); }
    if harvested { let worn = min(w.f("tools"), 8.0); w.add("tools", -worn); consume_commodity(w, "tools", worn)?; }
    Ok(obj! {"total" => total, "tax" => tax, "labor" => labor})
}
thread_local! { static TIMELINES: RefCell<HashMap<String, V>> = RefCell::new(HashMap::new()); }
fn timeline_for(w: &V) -> R<V> {
    let key = format!("{}|{}|{}", w.get("seed").to_js_string(), w.get("startYearBCE").to_js_string(), w.get("historyMode").to_js_string());
    if let Some(t) = TIMELINES.with(|m| m.borrow().get(&key).cloned()) { return Ok(t); }
    let t = if w.f("startYearBCE") >= 1.0 { schedule_timeline(w.f("seed"), w.f("startYearBCE"), w.get("historyMode").as_str())? } else { arr![] };
    TIMELINES.with(|m| m.borrow_mut().insert(key, t.clone()));
    Ok(t)
}
fn strategic(w: &V) -> R<()> {
    let s = w.get("logistics").get("strategic"); let day = w.f("day");
    if s.t("until") && day > s.f("until") { s.set("roadSecurityDelta", 0); s.set("seaSecurityDelta", 0); s.set("militaryDemandBp", 10000); s.set("externalSupplyBp", 10000); s.set("until", 0); }
    for event in timeline_for(w)?.items() {
        if event.f("day") == day && !s.get("applied").includes(&event.get("id")) {
            s.get("applied").push(event.get("id")); s.assign(&event.get("modifiers")); s.set("until", day + event.f("duration"));
            report_s(w, "region", &event.sv("title"), &event.sv("text"), "significant");
        }
    }
    Ok(())
}
pub fn advance_logistics(w: &V) -> R<()> {
    let l = w.get("logistics"); strategic(w)?;
    for p in active_legacy(w) { let s = w.get("shipments").at(p.get("shipment").n() as usize); if s.is("status", "transit") { step(w, &p, s.f("quantity"))?; } }
    for p in l.get("shipments").items() {
        if p.is("status", "arrived") || !step(w, &p, p.f("quantity"))? { continue; }
        let k = p.sv("commodity"); let q = p.f("quantity");
        if &*k == "grain" {
            let neighbor = w.get("neighbors").find(|n| p.get("to").str_eq(&format!("n{}", n.get("id").to_js_string())));
            neighbor.add("grain", q);
            if p.is("purpose", "aid") {
                neighbor.set("trust", clamp(neighbor.f("trust") + 15.0, 0.0, 100.0));
                w.get("society").get("relations").find(|r| r.get("neighbor").same(&neighbor.get("id"))).set("trust", neighbor.get("trust"));
                let m = neighbor.get("memories"); m.push(obj! {"day" => w.f("day"), "action" => "aid"}); if m.len() > 20 { m.shift(); }
            }
        } else if p.is("to", "city") { change_public(w, &k, q); } else { l.get("market").get("goods").add(&k, q); }
        p.set("status", "arrived"); p.set("edge", V::Null); p.set("due", 0); p.set("path", arr![]);
        if !p.is("owner", "trade") { report(w, "region", "Material delivered", &format!("{} {} reached {}.", num_to_string(q), k, p.sv("to"))); }
    }
    Ok(())
}
pub fn monthly_logistics(w: &V) -> R<()> {
    let l = w.get("logistics"); let mut labor = w.f("labor"); let defs = buildings(w); let tiles = w.get("map").get("tiles");
    for t in tiles.items() {
        let d = defs.get(&t.get("building").sv("type")); let p = d.get("production");
        if !functioning(&t) { continue; }
        if p.truthy() && labor >= p.f("labor") && t.is("owner", "public") && !p.get("inputs").entries().iter().any(|(k, q)| public_stock(w, k) < q.n()) && !(w.has("settlement") && crate::settlement::stores_full(w, &p.get("outputs"))) {
            labor -= p.f("labor");
            for (k, q) in p.get("inputs").entries() { change_public(w, &k, -q.n()); consume_commodity(w, &k, q.n())?; }
            for (k, q) in p.get("outputs").entries() { change_public(w, &k, q.n()); produce_commodity(w, &k, q.n()); add_produced(w, &k, q.n()); }
        }
        let k = match d.get("role").as_str() { "quarry" => "stone", "mine" => "ore", "forester" => "timber", _ => continue };
        if !t.is("owner", "public") { continue; }
        let workers = min(l.get("workers").get(&t.get("id").to_js_string()).or_n(8.0), labor);
        let near: Vec<f64> = if k == "timber" { adj(w, &t).iter().map(|n| n.f("id")).collect() } else { vec![] };
        let deposit = l.get("deposits").find(|a| a.is("commodity", k) && a.f("remaining") > 0.0 && (a.get("tile").same(&t.get("id")) || (k == "timber" && near.contains(&a.f("tile")))) && tiles.at(a.f("tile") as usize).is("owner", "public"));
        if !deposit.truthy() || workers < 1.0 || w.f("tools") < 1.0 { continue; }
        let q = minn(&[deposit.f("remaining"), workers * if k == "ore" { 2.0 } else if k == "timber" && w.t("conserve") { 1.0 } else { 3.0 }, if k == "ore" { w.f("timber") * 2.0 } else { 1e6 }]);
        if q == 0.0 { continue; }
        labor -= workers; w.add("tools", -1.0); consume_commodity(w, "tools", 1.0)?;
        if k == "ore" { let fuel = ceil(q / 2.0); w.add("timber", -fuel); consume_commodity(w, "timber", fuel)?; }
        deposit.add("remaining", -q); l.get("stores").find(|s| s.get("tile").same(&deposit.get("tile"))).get("goods").add(k, q); produce_commodity(w, k, q);
        if k != "ore" { w.get("stats").get("resourceProduced").add(k, q); } else { add_produced(w, "ore", q); }
    }
    for t in tiles.items().into_iter().filter(|t| functioning(t) && &*role(w, t) == "smithy" && t.is("owner", "public")) {
        let _ = t;
        let q = minn(&[w.f("ore"), w.f("timber"), min(8.0, labor)]);
        if q != 0.0 { labor -= q; w.add("ore", -q); w.add("timber", -q); w.add("iron", q); consume_commodity(w, "ore", q)?; consume_commodity(w, "timber", q)?; produce_commodity(w, "iron", q); w.get("stats").get("resourceProduced").add("iron", q); }
        let tools = minn(&[w.f("iron"), 4.0, floor(labor / 2.0)]); labor -= tools * 2.0; w.add("iron", -tools); w.add("tools", tools); consume_commodity(w, "iron", tools)?; produce_commodity(w, "tools", tools); w.get("stats").get("resourceProduced").add("tools", tools);
    }
    let mut growth = if w.t("conserve") { 12.0 } else if l.get("grazing").some(|g| g.f("grass") < 40.0 && adj(w, &tiles.at(g.f("tile") as usize)).iter().any(|t| t.is("terrain", "forest"))) { 1.0 } else { 3.0 };
    for d in l.get("deposits").items().into_iter().filter(|d| d.is("commodity", "timber")) { let q = min(growth, d.f("capacity") - d.f("remaining")); d.add("remaining", q); growth -= q; if growth == 0.0 { break; } }
    let dep_sum = |c: &str| l.get("deposits").items().iter().filter(|d| d.is("commodity", c)).map(|d| d.f("remaining")).sum::<f64>();
    let deps = w.get("deposits"); deps.set("stone", dep_sum("stone")); deps.set("iron", dep_sum("ore")); deps.set("timber", dep_sum("timber"));
    for s in l.get("stores").items() {
        for (k, stock) in s.get("goods").entries() {
            if stock.n() > 0.0 && tiles.at(s.f("tile") as usize).is("owner", "public") {
                let q = min(stock.n(), 150.0); let plan = route(w, s.get("node").as_str(), "city", q)?;
                if plan.truthy() && w.f("treasury") >= plan.f("cost") { s.get("goods").add(&k, -q); w.add("treasury", -plan.f("cost")); l.add("freight", plan.f("cost")); ship(w, s.get("node").as_str(), "city", &k, q, &plan)?; }
            }
        }
    }
    consume_meat(w)?; labor = wildlife(w, labor)?; animals(w); urban(w, labor)?; sync_products(w)?;
    let audits = l.get("monthAudits"); audits.push(obj! {"day" => w.f("day"), "balance" => commodity_balance(w)}); if audits.len() > 120 { audits.shift(); }
    Ok(())
}
fn animals(w: &V) {
    let l = w.get("logistics"); let tiles = w.get("map").get("tiles"); let herds = w.get("herds"); let day = w.f("day");
    let pastures = tiles.count(|n| functioning(n) && &*role(w, n) == "pasture") as f64 * 40.0;
    for g in l.get("grazing").items() {
        let h = herds.getv(&g.get("herd")); let t = tiles.at(g.f("tile") as usize);
        let capacity = 40.0 + adj(w, &t).iter().filter(|n| n.is("terrain", "grass") || n.is("terrain", "field")).count() as f64 * 20.0 + pastures;
        let pressure = h.f("count") * if h.is("species", "cattle") { 2.0 } else { 1.0 };
        let regional = herds.at(0).f("count") * 2.0 + herds.at(1).f("count"); let regional_cap = 100.0 + pastures;
        g.set("grass", clamp(g.f("grass") + if pressure > capacity || regional > regional_cap { -4.0 } else { 2.0 } + if w.t("conserve") { 1.0 } else { 0.0 }, 0.0, 100.0));
        g.set("disease", max(0.0, g.f("disease") - 10.0));
        if day > 360.0 && keyed(&[w.get("seed"), V::from("herd-disease"), V::from(day), h.get("id")]) % 100.0 < if g.f("grass") < 30.0 { 25.0 } else { 2.0 } { g.set("disease", 50); }
        if day % 180.0 == 0.0 && g.f("grass") > 50.0 && !g.t("disease") { h.add("count", max(1.0, floor(h.f("count") / 20.0))); }
        if (g.f("grass") < 20.0 || g.f("disease") > 0.0) && h.f("count") > 5.0 { h.add("count", -1.0); animal_output(w, &g.get("estate"), "meat", 6.0); }
        h.set("pasture", g.get("grass"));
    }
    let grazing = l.get("grazing");
    w.set("pasture", floor(grazing.sum(|g| g.f("grass")) / grazing.len() as f64));
    if day % 90.0 == 0.0 { animal_output(w, &grazing.at(1).get("estate"), "wool", floor(herds.at(1).f("count") / 2.0)); }
}
fn animal_output(w: &V, estate: &V, k: &str, q: f64) {
    w.get("logistics").get("productStores").getv(estate).get("goods").add(k, q); produce_commodity(w, k, q); w.get("stats").add(k, q); add_produced(w, k, q);
}
pub fn sync_products(w: &V) -> R<()> {
    let l = w.get("logistics");
    let products = V::arr(w.get("cohorts").items().iter().map(|_| obj! {"wool" => 0, "meat" => 0}).collect()); l.set("products", products.clone());
    for s in l.get("productStores").items() { let owner = w.get("estates").getv(&s.get("estate")).get("owner"); for k in ["wool", "meat"] { products.getv(&owner).add(k, s.get("goods").f(k)); } }
    let pl = l.get("productLedger"); let ledger = l.get("ledger");
    pl.set("woolProduced", ledger.get("wool").get("produced")); pl.set("meatProduced", ledger.get("meat").get("produced")); pl.set("meatConsumed", ledger.get("meat").get("consumed"));
    Ok(())
}
fn consume_meat(w: &V) -> R<()> {
    reconcile_society(w)?; let l = w.get("logistics"); let s = w.get("society");
    let meal = |g: &V, q: f64| -> R<()> {
        if q == 0.0 { return Ok(()); }
        consume_commodity(w, "meat", q)?;
        let food = min(10.0, floor(q * 100.0 / max(1.0, g.f("count")))); let health = min(3.0, q);
        g.set("food", clamp(g.f("food") + food, 0.0, 100.0)); g.set("health", clamp(g.f("health") + health, 0.0, 100.0)); Ok(())
    };
    for st in l.get("productStores").items() {
        let owner = title(w, &st.get("estate")); let g = s.get("groups").find(|g| g.get("id").same(&owner));
        let q = if g.t("count") { min(6.0, st.get("goods").f("meat")) } else { 0.0 };
        st.get("goods").add("meat", -q); meal(&g, q)?;
    }
    let q = min(public_stock(w, "meat"), ceil(w.f("population") / 10.0)); change_public(w, "meat", -q);
    let groups = s.get("groups").items();
    let shares = allocate(q, &groups.iter().map(|g| g.f("count")).collect::<Vec<_>>());
    for (i, g) in groups.iter().enumerate() { meal(g, shares[i])?; }
    let agg = s.get("aggregate");
    for c in w.get("cohorts").items() {
        for k in ["food", "health"] {
            let v = if c.t("count") { floor(groups.iter().filter(|g| g.get("cohort").same(&c.get("id"))).map(|g| g.f(k) * g.f("count")).sum::<f64>() / c.f("count")) } else { 0.0 };
            c.set(k, v); agg.getv(&c.get("id")).set(k, v);
        }
    }
    w.set("health", floor(w.get("cohorts").sum(|c| c.f("health") * c.f("count")) / max(1.0, w.f("population"))));
    Ok(())
}
fn wildlife(w: &V, mut labor: f64) -> R<f64> {
    let l = w.get("logistics"); let tiles = w.get("map").get("tiles"); let day = w.f("day"); let seed = w.get("seed");
    for z in l.get("wildlife").items() {
        let t = tiles.at(z.f("tile") as usize);
        let d = l.get("deposits").find(|d| d.get("tile").same(&z.get("tile")) && d.is("commodity", "timber"));
        let habitat = t.is("terrain", "forest") && !t.t("building") && !t.t("road");
        z.set("capacity", if habitat { floor(12.0 * d.f("remaining") / max(1.0, d.f("capacity"))) } else { 0.0 });
        if z.f("population") > z.f("capacity") { let lost = z.f("population") - z.f("capacity"); z.add("population", -lost); z.add("displaced", lost); }
        if z.f("population") < z.f("capacity") && day % 90.0 == 0.0 { z.add("population", 1.0); z.add("born", 1.0); }
        // Parcels within Manhattan distance 2, visited in parcel-id order (row-major), carrying an estate.
        let (wd, ht) = (w.get("map").f("width") as i64, w.get("map").f("height") as i64); let (tx, ty) = (t.f("x") as i64, t.f("y") as i64);
        let mut nearby: Vec<V> = Vec::new();
        for y in (ty - 2).max(0)..=(ty + 2).min(ht - 1) { let r = 2 - (y - ty).abs(); for x in (tx - r).max(0)..=(tx + r).min(wd - 1) { let n = tiles.at((y * wd + x) as usize); if !n.get("estateId").is_undef() { nearby.push(n); } } }
        let zt = z.get("tile");
        if z.t("population") && !nearby.is_empty() && keyed(&[seed.clone(), V::from("wildlife-crops"), V::from(day), zt.clone()]) % 3.0 == 0.0 {
            let target = &nearby[(keyed(&[seed.clone(), V::from("wildlife-target"), V::from(day), zt.clone()]) % nearby.len() as f64) as usize];
            let e = w.get("estates").getv(&target.get("estateId")); let q = min(e.f("grain"), z.f("population"));
            e.add("grain", -q); z.add("cropLoss", q); w.get("stats").add("losses", q);
        }
        for g in l.get("grazing").items() {
            let gt = tiles.at(g.f("tile") as usize); let herd = w.get("herds").getv(&g.get("herd"));
            if z.t("population") && (t.f("x") - gt.f("x")).abs() + (t.f("y") - gt.f("y")).abs() <= 2.0 && herd.f("count") > 5.0 && keyed(&[seed.clone(), V::from("wildlife-predation"), V::from(day), zt.clone(), g.get("herd")]) % 12.0 == 0.0 { herd.add("count", -1.0); z.add("herdLoss", 1.0); }
        }
        if !w.t("conserve") && day % 90.0 == 0.0 && z.f("population") > 2.0 && t.is("owner", "public") && w.get("authority").t("spend") && w.f("tools") > 0.0 && w.f("timber") > 0.0 && labor >= 3.0 {
            labor -= 3.0; z.add("population", -1.0); z.add("hunted", 1.0); w.add("timber", -1.0); consume_commodity(w, "timber", 1.0)?; change_public(w, "meat", 6.0); produce_commodity(w, "meat", 6.0); w.get("stats").add("meat", 6.0); add_produced(w, "meat", 6.0);
        }
    }
    Ok(labor)
}
fn urban(w: &V, mut labor: f64) -> R<()> {
    let l = w.get("logistics"); let reached = access(w); let market = complete_any(w, "market"); l.add("privateReviews", 1.0);
    let map = w.get("map"); let tiles = map.get("tiles");
    l.set("landValues", V::arr(tiles.items().iter().filter(|t| t.is("owner", "private") && t.is("terrain", "grass")).map(|t| obj! {"tile" => t.get("id"), "value" => 120.0 + if has_road_access(&map, t.f("id") as usize, &reached) { 100.0 } else { 0.0 } + if market { 30.0 } else { 0.0 }}).collect()));
    let pinv = l.get("privateInventory"); let defs = buildings(w); let prices = l.get("market").get("prices"); let auth = w.get("authority"); let owner_c = w.get("cohorts").at(3);
    let definitions: Vec<(Rc<str>, V)> = defs.entries().into_iter().filter(|(_, d)| d.is("role", "producer") && int(&d.get("days"), 1.0, 1000.0) && d.get("production").get("inputs").len() > 0 && d.get("production").get("outputs").keys().iter().any(|k| pinv.at(3).f(k) < 100.0)).collect();
    for t in tiles.items().into_iter().filter(|t| t.is("owner", "private") && functioning(t) && &*role(w, t) == "producer" && has_road_access(&map, t.f("id") as usize, &reached)) {
        let p = defs.get(&t.get("building").sv("type")).get("production"); let own = pinv.at(3);
        if labor < p.f("labor") { continue; }
        let purchases: Vec<(Rc<str>, f64)> = p.get("inputs").entries().into_iter().map(|(k, q)| { let need = max(0.0, q.n() - own.f(&k)); (k, need) }).collect();
        let cost: f64 = purchases.iter().map(|(k, q)| q * prices.get(k).or_n(2.0)).sum();
        if cost != 0.0 && auth.t("trade") && auth.t("spend") && owner_c.f("wealth") >= cost && purchases.iter().all(|(k, q)| public_stock(w, k) >= *q) {
            for (k, q) in &purchases { change_public(w, k, -q); own.add(k, *q); } owner_c.add("wealth", -cost); w.add("treasury", cost);
        }
        if p.get("inputs").entries().iter().any(|(k, q)| own.f(k) < q.n()) { continue; }
        labor -= p.f("labor");
        for (k, q) in p.get("inputs").entries() { own.add(&k, -q.n()); consume_commodity(w, &k, q.n())?; }
        for (k, q) in p.get("outputs").entries() { own.add(&k, q.n()); produce_commodity(w, &k, q.n()); add_produced(w, &k, q.n()); }
        for k in p.get("outputs").keys() {
            if auth.t("trade") && auth.t("spend") && public_stock(w, &k) < 20.0 {
                let price = prices.get(&k).or_n(2.0); let q = minn(&[10.0, own.f(&k), 20.0 - public_stock(w, &k), floor(w.f("treasury") / price)]);
                if q != 0.0 { own.add(&k, -q); change_public(w, &k, q); w.add("treasury", -(q * price)); owner_c.add("wealth", q * price); }
            }
        }
    }
    if definitions.is_empty() || w.f("population") * 100.0 >= w.f("housing") * 85.0 || tiles.some(|t| t.get("building").t("private") && &*role(w, t) == "producer") { return Ok(()); }
    let Some((id, d)) = definitions.iter().find(|(_, d)| d.get("production").get("inputs").entries().iter().all(|(k, q)| public_stock(w, k) >= q.n())).cloned() else { return Ok(()) };
    let mats = d.get("materials").or(V::obj());
    if owner_c.f("wealth") < d.f("cost") + 100.0 || w.f("timber") < d.f("timber") || w.f("stone") < d.f("stone") || mats.entries().iter().any(|(k, q)| public_stock(w, k) < q.n() + if &**k == "timber" { d.f("timber") } else if &**k == "stone" { d.f("stone") } else { 0.0 })
        || labor < d.get("production").f("labor") || !auth.t("trade") || !auth.t("spend") { return Ok(()); }
    let t = tiles.find(|t| t.is("owner", "private") && t.is("terrain", "grass") && !t.t("building") && !t.t("road") && has_road_access(&map, t.f("id") as usize, &reached) && (!d.t("terrain") || d.get("terrain").same(&t.get("terrain"))) && (!d.t("adjacentTerrain") || adj(w, t).iter().any(|n| n.get("terrain").same(&d.get("adjacentTerrain")))));
    if !t.truthy() { return Ok(()); }
    owner_c.add("wealth", -d.f("cost")); w.add("treasury", d.f("cost")); w.add("timber", -d.f("timber")); w.add("stone", -d.f("stone")); consume_commodity(w, "timber", d.f("timber"))?; consume_commodity(w, "stone", d.f("stone"))?;
    for (k, q) in mats.entries() { change_public(w, &k, -q.n()); consume_commodity(w, &k, q.n())?; }
    t.set("building", obj! {"type" => id, "progress" => 0, "level" => 1, "condition" => 100, "work" => 0, "required" => d.f("days") * 6.0, "started" => w.f("day"), "private" => true});
    schedule(w, w.f("day") + 1.0, 2.0, "construction", obj! {"tile" => t.get("id")}, 0.0); crate::sim::refresh(w)?;
    report(w, "economy", "Private workshop commissioned", "Connected streets and finite family capital fund a privately owned workshop.");
    Ok(())
}
fn rec(v: &V, keys: &str) -> R<()> {
    let mut a: Vec<String> = v.keys().iter().map(|k| k.to_string()).collect(); a.sort_by(|x, y| utf16_cmp(x, y));
    let mut b: Vec<&str> = keys.split(' ').collect(); b.sort_by(|x, y| utf16_cmp(x, y));
    if !v.is_obj() || a.join(" ") != b.join(" ") { throw!("Invalid logistics record"); }
    Ok(())
}
fn inventory(w: &V, v: &V) -> R<()> {
    rec(v, &w.get("content").get("commodities").keys().iter().map(|k| k.to_string()).collect::<Vec<_>>().join(" "))?;
    for q in v.values() { if !integer(&q) { throw!("Invalid logistics inventory"); } }
    Ok(())
}
pub fn validate_logistics(w: &V) -> R<()> {
    let tiles = w.get("map").get("tiles"); let max_tile = tiles.len() as f64 - 1.0; let day = w.f("day");
    let l = w.get("logistics");
    rec(&l, "version deposits stores workers crops privateInventory market shipments nextShipment legacy freight ledger strategic grazing products productStores productLedger wildlife landValues privateReviews monthAudits")?;
    if l.f("version") != 2.0 || !integer(&l.get("nextShipment")) || !integer(&l.get("freight")) || !integer(&l.get("privateReviews")) { throw!("Invalid logistics metadata"); }
    let mut set: Vec<String> = Vec::new();
    for d in l.get("deposits").items() {
        rec(&d, "tile commodity remaining capacity")?; let key = format!("{}:{}", d.get("tile").to_js_string(), d.get("commodity").to_js_string());
        if set.contains(&key) || !d.get("tile").int_in(0.0, max_tile) || !["stone", "ore", "timber"].contains(&d.get("commodity").as_str()) || !d.get("commodity").is_str() || !d.get("remaining").int_in(0.0, d.f("capacity")) || !integer(&d.get("capacity")) { throw!("Invalid spatial deposit"); }
        set.push(key);
    }
    let w28 = w.get("map").f("width") == 28.0; let nt = tiles.len();
    if l.get("deposits").len() > if w28 { 784 } else { 2 * nt } || l.get("stores").len() > if w28 { 400 } else { nt } || l.get("crops").len() != 20 || l.get("privateInventory").len() != 4 || l.get("products").len() != 4 || l.get("grazing").len() != 2 { throw!("Invalid logistics bounds"); }
    let mut stores: Vec<f64> = Vec::new();
    for s in l.get("stores").items() {
        rec(&s, "node tile goods")?;
        if !s.get("node").str_eq(&format!("tile{}", s.get("tile").to_js_string())) || !s.get("tile").int_in(0.0, max_tile) || stores.contains(&s.f("tile")) || !l.get("deposits").some(|d| d.get("tile").same(&s.get("tile"))) { throw!("Invalid deposit store"); }
        stores.push(s.f("tile")); rec(&s.get("goods"), "ore stone timber")?; if s.get("goods").values().iter().any(|q| !integer(q)) { throw!("Invalid logistics inventory"); }
    }
    if l.get("deposits").some(|d| !stores.contains(&d.f("tile"))) { throw!("Missing spatial deposit store"); }
    for (key, n) in l.get("workers").entries() { if key.is_empty() || !key.bytes().all(|b| b.is_ascii_digit()) || !V::Num(key.parse().unwrap_or(f64::NAN)).int_in(0.0, max_tile) || !n.int_in(1.0, 24.0) { throw!("Invalid extraction workers"); } }
    let nc = new_contracts(w);
    for (i, a) in l.get("crops").items().iter().enumerate() {
        rec(a, if nc { "estate crop planted lastHarvest work" } else { "estate crop planted lastHarvest" })?;
        if nc { validate_staple_work(w, a)?; }
        if a.f("estate") != i as f64 || !w.get("content").get("crops").has(a.get("crop").as_str()) || !a.get("crop").is_str() || !a.get("planted").int_in(0.0, day) || !a.get("lastHarvest").int_in(0.0, day) { throw!("Invalid assigned crop"); }
    }
    for v in l.get("privateInventory").items() { inventory(w, &v)?; if v.f("grain") != 0.0 { throw!("Duplicate private grain"); } }
    let m = l.get("market");
    rec(&m, "node cash goods prices spent received")?; inventory(w, &m.get("goods"))?; if m.get("goods").f("grain") != 0.0 { throw!("Untracked external grain boundary"); }
    rec(&m.get("prices"), &w.get("content").get("commodities").keys().iter().map(|k| k.to_string()).collect::<Vec<_>>().join(" "))?;
    if !m.is("node", "external") || !integer(&m.get("cash")) || !integer(&m.get("spent")) || !integer(&m.get("received")) || m.get("prices").values().iter().any(|p| !p.int_in(1.0, 10000.0)) { throw!("Invalid finite external market"); }
    for (key, commodity) in [("stone", "stone"), ("iron", "ore"), ("timber", "timber")] { if w.get("deposits").f(key) != l.get("deposits").items().iter().filter(|d| d.is("commodity", commodity)).map(|d| d.f("remaining")).sum::<f64>() { throw!("Spatial deposits do not reconcile"); } }
    let graph = logistics_graph(w)?; let gedges = graph.get("edges").items();
    let nodes: Vec<Rc<str>> = graph.get("nodes").items().iter().map(|n| n.sv("id")).collect(); let edges: Vec<Rc<str>> = gedges.iter().map(|e| e.sv("id")).collect();
    let has_node = |v: &V| v.is_str() && nodes.iter().any(|n| **n == *v.as_str()); let has_edge = |v: &V| v.is_str() && edges.iter().any(|n| **n == *v.as_str());
    let find_edge = |v: &V| gedges.iter().find(|e| e.get("id").same(v)).cloned().unwrap_or_default();
    let path = |p: &V, q: &V| -> R<()> {
        let pa = p.get("path"); let edge = p.get("edge"); let st = p.get("status");
        if !integer(&p.get("freightRemaining")) || !has_node(&p.get("node")) || !has_node(&p.get("to")) || !pa.is_arr() || pa.len() > 512 || pa.some(|id| !has_edge(id)) || !p.get("due").int_in(0.0, day + 360.0) || !integer(&p.get("reroutes"))
            || !st.is_str() || !["transit", "held", "arrived"].contains(&st.as_str()) || (!edge.is_null() && !has_edge(&edge)) || (!edge.is_null() && p.f("due") <= day) || !q.int_in(1.0, 1e6) { throw!("Invalid routed cargo"); }
        if (!edge.is_null() && (!find_edge(&edge).get("from").same(&p.get("node")) || !pa.at(0).same(&edge))) || (st.str_eq("held") && (!edge.is_null() || p.f("due") != 0.0)) || (st.str_eq("arrived") && (!p.get("node").same(&p.get("to")) || !edge.is_null() || pa.len() > 0)) { throw!("Invalid routed cargo position"); }
        let mut node = p.get("node");
        for id in pa.items() { let e = find_edge(&id); if !e.get("from").same(&node) { throw!("Disconnected cargo path"); } node = e.get("to"); }
        if pa.len() > 0 && !node.same(&p.get("to")) { throw!("Wrong cargo destination"); }
        Ok(())
    };
    let mut ids: Vec<f64> = Vec::new();
    if l.get("shipments").len() > 100000 { throw!("Too many logistics shipments"); }
    for s in l.get("shipments").items() {
        let aid = s.has("purpose");
        rec(&s, if aid { "id commodity quantity owner depart status node to edge due path reroutes freightRemaining purpose" } else { "id commodity quantity owner depart status node to edge due path reroutes freightRemaining" })?;
        let grain_allowed = if aid { w.get("options").is("contractRevision", "contracts-v1") && s.is("purpose", "aid") && s.is("commodity", "grain") && s.f("quantity") == 200.0 && w.get("neighbors").some(|n| s.get("to").str_eq(&format!("n{}", n.get("id").to_js_string()))) } else { w.get("options").is("scenario", SICILY_ID) && s.is("to", "n3") };
        if !s.get("id").int_in(0.0, l.f("nextShipment") - 1.0) || ids.contains(&s.f("id")) || !w.get("content").get("commodities").has(s.get("commodity").as_str()) || !s.get("commodity").is_str() || ((s.is("commodity", "grain") || aid) && !grain_allowed) || (!s.is("owner", "public") && !(w.has("settlement") && s.is("owner", "trade"))) || !s.get("depart").int_in(0.0, day) { throw!("Invalid material shipment"); }
        ids.push(s.f("id")); path(&s, &s.get("quantity"))?;
        if aid && ((s.is("status", "transit") && s.get("edge").is_null()) || (s.is("status", "held") && s.get("node").same(&s.get("to"))) || (s.f("depart") == day && !s.is("node", "city"))) { throw!("Invalid aid cargo position"); }
        if s.is("status", "arrived") && (!s.get("node").same(&s.get("to")) || !s.get("edge").is_null() || s.get("path").len() > 0) { throw!("Invalid material arrival"); }
    }
    if w.get("options").is("contractRevision", "contracts-v1") && l.get("shipments").items().iter().filter(|s| s.is("commodity", "grain")).map(|s| s.f("quantity")).sum::<f64>() > w.get("stats").get("grainLedger").f("aid") { throw!("Regional aid cargo exceeds the recorded grain debit"); }
    for (id, p) in l.get("legacy").entries() {
        rec(&p, "shipment node to edge due path reroutes status freightRemaining")?;
        let s = w.get("shipments").at(id.parse::<usize>().unwrap_or(usize::MAX));
        let canon = id == "0".into() || (!id.starts_with('0') && !id.is_empty() && id.bytes().all(|b| b.is_ascii_digit()));
        if !canon || !s.truthy() || !p.get("shipment").str_eq(&id) || !p.is("to", "city") || (s.is("status", "arrived") && !p.is("status", "arrived")) || (s.is("status", "transit") && p.is("status", "arrived")) { throw!("Invalid legacy route reference"); }
        path(&p, &s.get("quantity"))?;
        if s.f("depart") == day && (!p.get("node").str_eq(&format!("n{}", s.get("from").to_js_string())) || !p.get("edge").as_str().starts_with(&format!("r{}:", s.get("route").to_js_string())) || !p.get("edge").is_str()) { throw!("Invalid shipment departure"); }
    }
    for s in w.get("shipments").items() { if !l.get("legacy").has(&s.get("id").to_js_string()) { throw!("Missing native grain route metadata"); } }
    let non_grain: Vec<Rc<str>> = w.get("content").get("commodities").keys().into_iter().filter(|k| &**k != "grain").collect();
    for k in &non_grain { let v = l.get("ledger").get(k); rec(&v, "initial produced consumed boundaryIn boundaryOut")?; if v.values().iter().any(|n| !integer(n)) { throw!("Invalid commodity ledger"); } }
    rec(&l.get("ledger"), &non_grain.iter().map(|k| k.to_string()).collect::<Vec<_>>().join(" "))?;
    for b in commodity_balance(w).values() { if b.f("error") != 0.0 { throw!("Commodity ledger does not reconcile"); } }
    let st = l.get("strategic"); rec(&st, "applied roadSecurityDelta seaSecurityDelta militaryDemandBp externalSupplyBp until")?;
    let timeline = timeline_for(w)?; let applied = st.get("applied"); let ai = applied.items();
    if !applied.is_arr() || ai.iter().enumerate().any(|(i, x)| ai[..i].iter().any(|y| y.same_zero(x))) || ai.iter().any(|id| !timeline.some(|e| e.get("id").same(id) && e.f("day") <= day))
        || !st.get("roadSecurityDelta").int_in(-10000.0, 0.0) || !st.get("seaSecurityDelta").int_in(-10000.0, 0.0) || !st.get("militaryDemandBp").int_in(10000.0, 20000.0) || !st.get("externalSupplyBp").int_in(0.0, 10000.0) || !st.get("until").int_in(0.0, day + 540.0) { throw!("Invalid strategic conditions"); }
    let last = timeline.items().into_iter().filter(|e| applied.includes(&e.get("id"))).last();
    for key in ["roadSecurityDelta", "seaSecurityDelta", "militaryDemandBp", "externalSupplyBp", "until"] {
        let active = last.as_ref().is_some_and(|e| day <= e.f("day") + e.f("duration"));
        let expected = if key == "until" { if active { let e = last.as_ref().unwrap(); e.f("day") + e.f("duration") } else { 0.0 } } else if active { last.as_ref().unwrap().get("modifiers").f(key) } else if key.ends_with("Delta") { 0.0 } else { 10000.0 };
        if st.f(key) != expected { throw!("Strategic conditions do not match chronology"); }
    }
    for (i, g) in l.get("grazing").items().iter().enumerate() {
        rec(g, "herd estate tile grass disease")?;
        if g.f("herd") != i as f64 || !g.get("estate").int_in(0.0, 19.0) || !g.get("tile").int_in(0.0, max_tile) || !tiles.at(g.f("tile") as usize).get("estateId").same(&g.get("estate")) || !g.get("grass").int_in(0.0, 100.0) || !g.get("disease").int_in(0.0, 100.0) || !g.get("grass").same(&w.get("herds").at(i).get("pasture")) { throw!("Invalid grazing ecology"); }
    }
    if !l.get("productStores").is_arr() || l.get("productStores").len() != 20 { throw!("Invalid animal store bounds"); }
    let mut expected: Vec<(f64, f64)> = vec![(0.0, 0.0); w.get("cohorts").len()];
    for (i, s) in l.get("productStores").items().iter().enumerate() {
        rec(s, "estate goods")?; rec(&s.get("goods"), "wool meat")?;
        if s.f("estate") != i as f64 || s.get("goods").values().iter().any(|q| !integer(q)) { throw!("Invalid estate animal stock"); }
        let o = w.get("estates").at(i).f("owner") as usize; expected[o].0 += s.get("goods").f("wool"); expected[o].1 += s.get("goods").f("meat");
    }
    for (i, p) in l.get("products").items().iter().enumerate() { rec(p, "wool meat")?; if !integer(&p.get("wool")) || !integer(&p.get("meat")) || p.f("wool") != expected[i].0 || p.f("meat") != expected[i].1 { throw!("Invalid animal product compatibility view"); } }
    let pl = l.get("productLedger"); rec(&pl, "woolProduced meatProduced meatConsumed")?;
    let lg = l.get("ledger");
    if pl.f("woolProduced") != lg.get("wool").f("produced") || pl.f("meatProduced") != lg.get("meat").f("produced") || pl.f("meatConsumed") != lg.get("meat").f("consumed") { throw!("Animal product ledger does not reconcile"); }
    if !l.get("wildlife").is_arr() || l.get("wildlife").len() > 32 { throw!("Invalid wildlife bounds"); }
    let mut habitats: Vec<f64> = Vec::new();
    for z in l.get("wildlife").items() {
        rec(&z, "tile population capacity initial born hunted displaced cropLoss herdLoss")?;
        if !z.get("tile").int_in(0.0, max_tile) || habitats.contains(&z.f("tile")) || !l.get("deposits").some(|d| d.get("tile").same(&z.get("tile")) && d.is("commodity", "timber")) || !z.get("population").int_in(0.0, 12.0) || !z.get("capacity").int_in(0.0, 12.0) || !z.get("initial").int_in(0.0, 12.0)
            || ["born", "hunted", "displaced", "cropLoss", "herdLoss"].iter().any(|k| !integer(&z.get(k))) || z.f("population") != z.f("initial") + z.f("born") - z.f("hunted") - z.f("displaced") { throw!("Invalid spatial wildlife"); }
        habitats.push(z.f("tile"));
    }
    for v in l.get("landValues").items() { rec(&v, "tile value")?; if !v.get("tile").int_in(0.0, max_tile) || !v.get("value").int_in(1.0, 10000.0) { throw!("Invalid urban land value"); } }
    if l.get("landValues").len() > nt || l.get("monthAudits").len() > 120 { throw!("Invalid economic history bounds"); }
    let mut prev = -1.0; let lkeys = lg.keys().iter().map(|k| k.to_string()).collect::<Vec<_>>().join(" ");
    for a in l.get("monthAudits").items() {
        rec(&a, "day balance")?; if !a.get("day").int_in(prev + 1.0, day) || a.f("day") % 30.0 != 0.0 { throw!("Invalid monthly audit date"); } prev = a.f("day");
        rec(&a.get("balance"), &lkeys)?;
        for b in a.get("balance").values() { rec(&b, "actual expected error")?; if !integer(&b.get("actual")) || !integer(&b.get("expected")) || b.f("error") != 0.0 { throw!("Invalid monthly conservation audit"); } }
    }
    Ok(())
}
