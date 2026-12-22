//! Port of src/settlement.js: Towns & trades (opt-in settlementRevision 'settlement-v1'…'v4').
//! Estates grow vines and olives; the town buys the harvest, which travels by road like any cargo;
//! kilns, presses and weavers make amphorae, wine, oil and cloth; households buy them and their
//! houses grow more comfortable. Levels 2–4 add ground, stories and the wider world.
use crate::agriculture_work::can_switch_crop;
use crate::contracts::new_contracts;
use crate::json::canonical_hash;
use crate::logistics::{change_public, consume_commodity, graph, produce_commodity, public_stock, route, ship_owned, sync_products};
use crate::settlement_geography as geo;
use crate::sim::{report, report_s, require_state, role};
use crate::transport_graph::{connected_roads, has_road_access, Reached};
use crate::value::*;
use crate::{arr, obj, throw};
use libm::cos;
use std::rc::Rc;

pub const SETTLEMENT_REVISION: &str = "settlement-v6";
const LEVELS: [&str; 6] = ["settlement-v1", "settlement-v2", "settlement-v3", "settlement-v4", "settlement-v5", "settlement-v6"];
const COMFORTS: [&str; 4] = ["salt", "oil", "wine", "cloth"];
const PROCESSORS: [(&str, &str, f64, &str); 3] = [("grapes", "winepress", 40.0, "wine"), ("olives", "oilpress", 40.0, "oil"), ("wool", "weaver", 20.0, "cloth")];
const INITIAL_GROVES: [&str; 3] = ["grapes", "olives", "grapes"];
const MAX_CONVERSIONS: usize = 4;
const EXPORTS: [&str; 5] = ["wine", "oil", "cloth", "tiles", "amphorae"];
pub const DRAINAGE: (f64, f64, f64) = (80.0, 10.0, 12.0);

/// A Towns & trades catalogue table (single-sourced from src/settlement-catalog.js).
pub fn cat(k: &str) -> V { crate::data::get("SETTLEMENT").get(k) }
fn level_of(revision: &V) -> f64 { LEVELS.iter().position(|l| revision.str_eq(l)).map_or(0.0, |i| i as f64 + 1.0) }
pub fn settlement_level(w: &V) -> f64 { level_of(&w.get("options").get("settlementRevision")) }
pub fn year_bce(w: &V) -> f64 { w.f("startYearBCE") - floor(w.f("day") / 360.0) }
pub fn perennial(crop: &str) -> Option<f64> { let p = cat("PERENNIAL").get(crop); p.is_num().then(|| p.n()) }
pub fn functioning(t: &V) -> bool { let b = t.get("building"); b.truthy() && b.f("progress") == 100.0 && b.f_or("condition", 100.0) >= 25.0 }
/// A site serves the houses within its role's radius, or within its own `reach` where the work declares one.
fn near(w: &V, t: &V, list: &[V], r: f64) -> bool { list.iter().any(|o| max((o.f("x") - t.f("x")).abs(), (o.f("y") - t.f("y")).abs()) <= crate::content::building(w, &o.get("building").sv("type")).f_or("reach", r)) }
fn coastal(w: &V) -> bool { w.get("options").is("scenario", "harbor") || crate::towns::town_of(w).t("coastal") || w.get("geography").is("atlasId", "ostia-castrum") }
fn zeros(keys: &[&str]) -> V { V::from_entries(keys.iter().map(|k| (*k, V::from(0.0)))) }
fn tiles(w: &V) -> V { w.get("map").get("tiles") }

pub fn validate_settlement_options(o: &V) -> R<()> {
    crate::settlement_world::validate_world_options(o, level_of(&o.get("settlementRevision")))?;
    if !o.has("settlementRevision") { return Ok(()); }
    if level_of(&o.get("settlementRevision")) == 0.0 { throw!("Unknown settlement revision"); }
    if !o.is("rules", "living") || !o.is("contractRevision", "contracts-v1") { throw!("Towns & trades requires Living rules and Contracts v1"); }
    Ok(())
}
pub fn options_level(o: &V) -> f64 { level_of(&o.get("settlementRevision")) }
/// Buildings a ruleset level adds, in catalogue order.
fn works_at(level: f64) -> Vec<(Key, V)> { let mut v = cat("BUILDINGS").entries(); if level >= 2.0 { v.extend(cat("BUILDINGS_V2").entries()); } if level >= 5.0 { v.extend(cat("BUILDINGS_V5").entries()); } if level >= 6.0 { v.extend(cat("BUILDINGS_V6").entries()); } v }

/// Adds the goods, crops and works of a ruleset level to a catalogue (additive; existing definitions win).
pub fn settlement_content(base: &V, ruleset_level: f64) -> R<V> {
    // Catalogue tiers: levels 1, 2, 5 (civic works) and 6 (the realm); levels 3 and 4 add none.
    let level = if ruleset_level >= 5.0 { ruleset_level } else { min(ruleset_level, 2.0) }; let db = base.deep_clone(); let works = works_at(level);
    let commodities = db.get("commodities");
    let mut goods = cat("COMMODITIES").entries(); if level >= 6.0 { goods.extend(cat("REALM_COMMODITIES").entries()); }
    for (k, d) in goods { if commodities.get(&k).is_nullish() { commodities.set(&k, obj! {"name" => d.at(0), "unit" => d.at(1), "initial" => 0}); } }
    let crops = db.get("crops");
    for (k, d) in cat("CROPS").entries() { if crops.get(&k).is_nullish() { crops.set(&k, d.deep_clone()); } }
    let large = cat("LARGE_WORKS");
    for (k, d) in &works { if !db.get("buildings").has(k) { let b = d.deep_clone(); if level >= 2.0 && large.includes_str(k) { b.set("footprint", 2); } db.get("buildings").set(k, b); } }
    if level >= 2.0 { let g = cat("GENERATED_SCENARIO"); let id = g.sv("id"); if db.get("scenarios").get(&id).is_nullish() { db.get("scenarios").set(&id, g.deep_clone()); } }
    for c in db.get("scenarioContracts").values() {
        if c.get("coverage").some(|r| r.is("id", "settlement-works")) { continue; }
        let mut targets: Vec<V> = works.iter().map(|(id, _)| obj! {"table" => "buildings", "id" => V::str(id), "origin" => "settlement"}).collect();
        for (id, _) in cat("CROPS").entries() { if !base.get("crops").has(&id) { targets.push(obj! {"table" => "crops", "id" => V::str(&id), "origin" => "settlement"}); } }
        c.get("coverage").push(obj! {"id" => "settlement-works", "targets" => V::arr(targets), "history" => arr![], "classification" => "abstraction",
            "bias" => "Kilns, presses, workshops, baths, taverns and theatres are generic Roman forms of the period.",
            "abstraction" => "Fixed monthly recipes, service radii and comfort steps.", "gap" => "No site-specific evidence for these works in this district."});
    }
    db.delete("hash"); let h = canonical_hash(&db)?; db.set("hash", h.as_str());
    crate::content::validate_content(&db)?;
    Ok(db)
}

/// Era, ground, footprint and coastal restrictions for a public work; None when it may be built.
pub fn settlement_build_issue(w: &V, d: &V, t: &V) -> Option<(&'static str, String)> {
    if d.has("fromYearBCE") && year_bce(w) > d.f("fromYearBCE") { return Some(("ERA", format!("{} becomes available in {} BCE (it is now {} BCE).", d.sv("name"), num_to_string(d.f("fromYearBCE")), num_to_string(year_bce(w))))); }
    if settlement_level(w) >= 2.0 { return geo::ground_issue(w, d, t).or_else(|| geo::footprint_issue(w, d, t)).map(|m| ("TERRAIN", m.to_string())); }
    if d.is("visual", "saltworks") && !coastal(w) { return Some(("TERRAIN", "Salt pans need the sea. Inland towns buy salt from traders.".into())); }
    None
}
/// A large work's other parcels become annexes pointing at the main parcel.
pub fn place_annexes(w: &V, d: &V, t: &V) {
    if settlement_level(w) < 2.0 || d.f_or("footprint", 1.0) == 1.0 { return; }
    if let Some(cells) = geo::footprint(w, d, t) { for c in &cells[1..] { c.set("building", obj! {"type" => "annex", "progress" => 100, "level" => 1, "condition" => 100, "of" => t.get("id")}); } }
}

pub fn initialize_settlement(w: &V) -> R<()> {
    let level = settlement_level(w); if level == 0.0 { return Ok(()); }
    if w.f("day") != 0.0 { throw!("Towns & trades starts with a new campaign"); }
    for (id, _) in works_at(level) { if !w.get("content").get("buildings").has(&id) { throw!("Towns & trades needs its catalogue"); } }
    if level >= 2.0 { geo::prepare_ground(w); place_roads(w); }
    let l = w.get("logistics");
    l.get("market").get("prices").assign(&cat("PRICES")); if level >= 6.0 { l.get("market").get("prices").assign(&cat("REALM_PRICES")); }
    let trade: Vec<String> = cat("TRADE_GOODS").items().iter().map(|v| v.as_str().to_string()).collect();
    let mut sold: Vec<&str> = COMFORTS.to_vec(); sold.push("tiles");
    w.set("settlement", obj! {"revision" => w.get("options").get("settlementRevision"), "supply" => zeros(&COMFORTS), "groves" => arr![], "lastShiftYear" => -1,
        "bought" => zeros(&["grapes", "olives", "wool"]), "sold" => zeros(&sold), "exported" => zeros(&EXPORTS), "spoiled" => zeros(&trade.iter().map(String::as_str).collect::<Vec<_>>()),
        "revenue" => 0, "spent" => 0, "fees" => 0, "best" => 1, "exports" => true});
    // Owners plant cash crops where carts can reach town: road-linked estates first, then the nearest.
    let ids: Vec<f64> = w.get("estates").items().iter().map(|e| e.f("id")).collect();
    let st = w.get("settlement");
    for (i, estate) in by_access(w, &ids)?.into_iter().take(INITIAL_GROVES.len()).enumerate() {
        cart_track(w, estate);
        st.get("groves").push(obj! {"estate" => estate, "crop" => INITIAL_GROVES[i], "bearsFrom" => w.f("day"), "mixed" => true});
    }
    st.get("groves").sort_by(|a, b| a.f("estate") - b.f("estate"));
    if level >= 4.0 { crate::settlement_world::initialize_world(w)?; }
    if level >= 3.0 { crate::settlement_story::initialize_story(w)?; }
    if level >= 6.0 { crate::realm::initialize_realm(w); }
    Ok(())
}

/// JS connectedRoads(map) with its default origins: every forum parcel and its four neighbours.
pub fn default_reached(map: &V) -> Reached {
    let (wd, h) = (map.f("width") as usize, map.f("height") as usize); let mut starts = Vec::new();
    for t in map.get("tiles").items() {
        if !t.get("building").is("type", "forum") { continue; }
        let id = t.f("id") as usize; let (x, y) = (id % wd, id / wd); starts.push(id);
        if x > 0 { starts.push(id - 1) } if x < wd - 1 { starts.push(id + 1) } if y > 0 { starts.push(id - wd) } if y < h - 1 { starts.push(id + wd) }
    }
    connected_roads(map, &starts)
}
/// Estate ids ordered by cart access to town: open haul road first, then distance to a street.
fn by_access(w: &V, ids: &[f64]) -> R<Vec<f64>> {
    let g = graph(w)?;
    let open: Vec<f64> = g.edges.iter().filter(|e| e.open && e.id.starts_with("estate") && e.id.ends_with(":haul") && e.id[6..e.id.len() - 5].chars().all(|c| c.is_ascii_digit()) && e.id.len() > 11).map(|e| e.id[6..e.id.len() - 5].parse::<f64>().unwrap_or(f64::NAN)).collect();
    let all = tiles(w).items(); let roads: Vec<&V> = all.iter().filter(|t| t.t("road")).collect();
    let mut first: Vec<(f64, &V)> = Vec::new();
    for t in &all { let e = t.get("estateId"); if !e.is_undef() && !first.iter().any(|(id, _)| *id == e.n()) { first.push((e.n(), t)); } }
    let gap = |id: f64| { let t = first.iter().find(|(e, _)| *e == id).expect("estate parcel").1; roads.iter().fold(1e9, |m, r| min(m, (r.f("x") - t.f("x")).abs() + (r.f("y") - t.f("y")).abs())) };
    let mut rows: Vec<(f64, f64, f64)> = ids.iter().map(|&id| (id, if open.contains(&id) { 0.0 } else { 1.0 }, gap(id))).collect();
    rows.sort_by(|a, b| ord(a.1 - b.1).then(ord(a.2 - b.2)).then(ord(a.0 - b.0)));
    Ok(rows.into_iter().map(|r| r.0).collect())
}
/// An old cart track: the shortest run of open public ground from an estate to the streets.
fn cart_track(w: &V, estate: f64) {
    let map = w.get("map"); let reached = default_reached(&map); let all = map.get("tiles").items(); let wd = map.f("width") as i64;
    let start = all.iter().find(|t| t.get("estateId").same(&V::from(estate))).expect("estate parcel").clone();
    if has_road_access(&map, start.f("id") as usize, &reached) { return; }
    let step = |t: &V| -> Vec<V> { [(0, -1), (-1, 0), (1, 0), (0, 1)].iter().filter_map(|&(dx, dy)| { let i = (t.f("y") as i64 + dy) * wd + t.f("x") as i64 + dx; (i >= 0 && (i as usize) < all.len()).then(|| all[i as usize].clone()).filter(|n| (n.f("x") - t.f("x")).abs() + (n.f("y") - t.f("y")).abs() == 1.0) }).collect() };
    let open = |t: &V| t.is("owner", "public") && !t.is("terrain", "water") && !t.is("ground", "marsh") && !t.t("building") && !t.t("road");
    let mut prev: Vec<i64> = vec![i64::MIN; all.len()]; let mut queue: Vec<usize> = Vec::new();
    for n in step(&start) { if open(&n) { prev[n.f("id") as usize] = -1; queue.push(n.f("id") as usize); } }
    let mut i = 0;
    while i < queue.len() {
        let id = queue[i]; i += 1;
        if has_road_access(&map, id, &reached) { let mut at = id as i64; while at != -1 { all[at as usize].set("road", true); at = prev[at as usize]; } return; }
        for n in step(&all[id]) { let nid = n.f("id") as usize; if open(&n) && prev[nid] == i64::MIN { prev[nid] = id as i64; queue.push(nid); } }
    }
}
/// Neighbour names for a generated map, and road, river and sea journeys measured on the real map.
fn place_roads(w: &V) {
    let generated = cat("GENERATED_SCENARIO").sv("id");
    if w.get("options").is("scenario", &generated) { for (i, n) in w.get("neighbors").items().iter().enumerate() { n.set("name", cat("GENERATED_NEIGHBORS").at(i)); } }
    let town: Key = match w.get("options").get("scenario").as_str() { "colony" => "Ostia".into(), "sicily-agyrium" => "Agyrium".into(), s => { let t = crate::towns::town(s); if t.is_obj() { t.sv("town") } else { return } } };
    let coords = cat("PLACE_COORDINATES"); let home = coords.get(&town); if !home.truthy() { return; }
    let km = |a: &V, b: &V| { let k = std::f64::consts::PI / 180.0; let x = (b.at(0).n() - a.at(0).n()) * k * cos((a.at(1).n() + b.at(1).n()) * k / 2.0); let y = (b.at(1).n() - a.at(1).n()) * k; max(1.0, round(hypot(x, y) * 6371.0)) };
    for r in w.get("routes").items() {
        let n = w.get("neighbors").getv(&r.get("from")); let there = coords.get(&n.sv("name")); if !there.truthy() { continue; }
        let d = km(&home, &there); n.set("distance", d);
        r.set("travelDays", min(360.0, ceil(d / match r.get("type").as_str() { "road" => 12.0, "river" => 10.0, _ => 40.0 }) + 1.0));
    }
}
/// True when another batch of these outputs would only spoil in full stores.
pub fn stores_full(w: &V, outputs: &V) -> bool {
    let room = 300.0 + 600.0 * service_sites(w).warehouse; let goods = cat("TRADE_GOODS");
    outputs.keys().iter().all(|k| goods.includes_str(k) && public_stock(w, k) >= room)
}
/// Vines and olives are set out between the grain harvest and autumn sowing, on an uncommitted field.
pub fn can_plant(w: &V, a: &V, crop: &str) -> R<bool> {
    if !w.has("settlement") || perennial(crop).is_none() { return can_switch_crop(w, a, crop); }
    let day = w.f("day"); let doy = (day - 1.0 + 360.0) % 360.0 + 1.0; let r = a.get("work");
    Ok((121.0..=210.0).contains(&doy) && !(a.is("crop", "grain") && r.truthy() && r.f("seedSpent") > 0.0 && day > r.f("sowStart") && day <= r.f("harvestDay")))
}
/// Keeps the grove register in step with an estate's crop (player or autonomous change).
pub fn crop_changed(w: &V, estate: f64, crop: &str) {
    let s = w.get("settlement"); if !s.truthy() { return; }
    s.set("groves", s.get("groves").filter(|g| g.f("estate") != estate));
    if let Some(p) = perennial(crop) { s.get("groves").push(obj! {"estate" => estate, "crop" => crop, "bearsFrom" => w.f("day") + p, "mixed" => false}); s.get("groves").sort_by(|a, b| a.f("estate") - b.f("estate")); }
}
/// Young vines and olive trees bear nothing until they are established.
pub fn bearing(w: &V, estate: f64) -> bool {
    let s = w.get("settlement"); if !s.truthy() { return true; }
    let g = s.get("groves").find(|g| g.f("estate") == estate);
    !g.truthy() || g.t("mixed") || g.f("bearsFrom") <= w.f("day")
}
fn pick_mixed(w: &V) -> R<()> {
    let doy = (w.f("day") - 1.0) % 360.0 + 1.0; let l = w.get("logistics");
    for g in w.get("settlement").get("groves").items() {
        let crop = g.sv("crop"); let h = crate::living::harvest_day_of_id(w, &w.get("content").get("crops").get(&crop), Some(&crop))?;
        if !g.t("mixed") || h > doy || h <= doy - 30.0 { continue; }
        let e = w.get("estates").getv(&g.get("estate")); let q = floor(e.f("area") * 10.0 * e.f("soil") / 100.0);
        l.get("privateInventory").getv(&e.get("owner")).add(&crop, q); produce_commodity(w, &crop, q);
        let cp = w.get("stats").get("commodityProduced"); cp.set(&crop, cp.get(&crop).or_n(0.0) + q);
    }
    Ok(())
}

fn house_capacity(w: &V, level: &V) -> f64 {
    let base = crate::sim::district_size(w);
    if base == 0.0 { level.f("capacity") } else { floor(base * level.f("capacity") / 28.0) }
}

pub fn housing_capacity(w: &V) -> f64 {
    let levels = cat("HOUSE_LEVELS"); let mut n = 0.0;
    for t in tiles(w).items() { if functioning(&t) && &*role(w, &t.get("building").sv("type")) == "housing" { n += house_capacity(w, &levels.at(t.get("building").f("level") as usize)); } }
    n
}

/// Working service sites by kind, gathered once per review.
#[derive(Default)]
pub struct Sites { pub water: Vec<V>, pub market: Vec<V>, pub temple: Vec<V>, pub bakery: Vec<V>, pub granary: Vec<V>, pub baths: Vec<V>, pub tavern: Vec<V>, pub theatre: Vec<V>, pub monument: Vec<V>, pub necropolis: Vec<V>, pub shrine: Vec<V>, pub comitium: Vec<V>, pub basilica: Vec<V>, pub macellum: Vec<V>, pub warehouse: f64, pub houses: Vec<V>, pub producers: Vec<(Rc<str>, f64)> }
impl Sites { fn producers(&self, ty: &str) -> f64 { self.producers.iter().find(|(k, _)| &**k == ty).map_or(0.0, |p| p.1) } }
pub fn service_sites(w: &V) -> Sites {
    let mut s = Sites::default();
    for t in tiles(w).items() {
        if !functioning(&t) { continue; }
        let ty = t.get("building").sv("type"); let r = role(w, &ty);
        match &*r {
            "well" | "cistern" => s.water.push(t), "housing" => s.houses.push(t), "warehouse" => s.warehouse += 1.0,
            "producer" => { if let Some(p) = s.producers.iter_mut().find(|(k, _)| *k == ty) { p.1 += 1.0 } else { s.producers.push((ty, 1.0)) } }
            "market" => s.market.push(t), "temple" => s.temple.push(t), "bakery" => s.bakery.push(t), "granary" => s.granary.push(t), "baths" => s.baths.push(t),
            "tavern" => s.tavern.push(t), "theatre" => s.theatre.push(t), "monument" => s.monument.push(t), "necropolis" => s.necropolis.push(t),
            "shrine" => s.shrine.push(t), "comitium" => s.comitium.push(t), "basilica" => s.basilica.push(t), "macellum" => s.macellum.push(t), _ => {}
        }
    }
    s
}
/// Highest comfort step a house could reach now.
fn house_level(w: &V, t: &V, s: &Sites) -> f64 {
    let supply = w.get("settlement").get("supply"); let r = cat("RADIUS"); let bakeries = year_bce(w) <= crate::content::building(w, "bakery").f("fromYearBCE");
    let steps = [near(w, t, &s.water, r.f("water")), near(w, t, &s.market, r.f("market")) || near(w, t, &s.macellum, r.f("macellum")), near(w, t, &s.temple, r.f("temple")) || near(w, t, &s.shrine, r.f("shrine")), supply.f("salt") >= 50.0,
        near(w, t, &s.bakery, r.f("bakery")) || near(w, t, &s.granary, r.f("granary")), near(w, t, &s.baths, r.f("baths")) || near(w, t, &s.tavern, r.f("tavern")), supply.f("oil") >= 50.0,
        near(w, t, &s.theatre, r.f("theatre")) || near(w, t, &s.monument, r.f("monument")), !bakeries || near(w, t, &s.bakery, r.f("bakery")), supply.f("wine") >= 50.0, supply.f("cloth") >= 50.0];
    let gates = [2usize, 7, 11]; let mut level = 1.0;
    for (i, &end) in gates.iter().enumerate() { let from = if i > 0 { gates[i - 1] } else { 0 }; if steps[from..end].iter().all(|&ok| ok) { level = i as f64 + 2.0 } else { break } }
    level
}

// Inhabitants pay for comforts from up to half their means, wealthiest first.
fn payable(w: &V) -> f64 { w.get("cohorts").sum(|c| floor(c.f("wealth") / 2.0)) }
pub(crate) fn pay(w: &V, mut cost: f64) -> R<()> {
    for i in [3, 2, 1, 0] { let c = w.get("cohorts").at(i); let q = min(cost, floor(c.f("wealth") / 2.0)); c.add("wealth", -q); cost -= q; if cost == 0.0 { break; } }
    if cost != 0.0 { throw!("Settlement payment exceeds household means"); }
    Ok(())
}
fn sell(w: &V, k: &str, q: f64) -> R<()> {
    let price = w.get("logistics").get("market").get("prices").f(k) * q;
    pay(w, price)?; change_public(w, k, -q); consume_commodity(w, k, q)?; w.add("treasury", price); w.get("settlement").add("revenue", price);
    Ok(())
}
/// Changes every household group's health and republishes cohort and town health.
pub fn publish_health(w: &V, delta: f64) {
    let groups = w.get("society").get("groups");
    for g in groups.items() { g.set("health", clamp(g.f("health") + delta, 0.0, 100.0)); }
    for c in w.get("cohorts").items() {
        let members = groups.filter(|g| g.get("cohort").same(&c.get("id")));
        let h = if c.f("count") != 0.0 { floor(members.sum(|g| g.f("health") * g.f("count")) / c.f("count")) } else { 0.0 };
        c.set("health", h); w.get("society").get("aggregate").getv(&c.get("id")).set("health", h);
    }
    w.set("health", floor(w.get("cohorts").sum(|c| c.f("health") * c.f("count")) / max(1.0, w.f("population"))));
}
fn in_transit(w: &V, k: &str) -> f64 { w.get("logistics").get("shipments").sum(|p| if !p.is("status", "arrived") && p.is("to", "city") && p.is("commodity", k) { p.f("quantity") } else { 0.0 }) }

/// Coastal salt reaches inland markets overland from the cheapest neighbouring road.
fn salt_traders(w: &V, s: &Sites) -> R<()> {
    let l = w.get("logistics"); let goods = l.get("market").get("goods"); let restock = min(20.0, 500.0 - goods.f("salt"));
    if restock > 0.0 { goods.add("salt", restock); l.get("ledger").get("salt").add("boundaryIn", restock); }
    if s.market.is_empty() || public_stock(w, "salt") + in_transit(w, "salt") >= 40.0 { return Ok(()); }
    let q = min(60.0, goods.f("salt")); if q == 0.0 { return Ok(()); }
    let Some((from, plan)) = cheapest_in(w, q)? else { return Ok(()) };
    let price = q * (l.get("market").get("prices").f("salt") + 1.0); if w.f("treasury") < price + plan.f("cost") { return Ok(()); }
    cart_in(w, "salt", q, price, &from, &plan)
}
fn cheapest_in(w: &V, q: f64) -> R<Option<(String, V)>> {
    let mut found: Vec<(String, V)> = Vec::new();
    for n in w.get("neighbors").items() { let from = format!("n{}", n.get("id").to_js_string()); let p = route(w, &from, "city", q)?; if p.truthy() { found.push((from, p)); } }
    found.sort_by(|a, b| ord(a.1.f("cost") - b.1.f("cost")));
    Ok(found.into_iter().next())
}
/// Merchant goods leave the external market, are paid for, and travel by road from a neighbour.
fn cart_in(w: &V, k: &str, q: f64, price: f64, from: &str, plan: &V) -> R<()> {
    let l = w.get("logistics"); let m = l.get("market");
    m.get("goods").add(k, -q); m.add("cash", price); m.add("received", price); w.add("treasury", -(price + plan.f("cost"))); l.add("freight", plan.f("cost")); w.get("settlement").add("spent", price + plan.f("cost"));
    ship_owned(w, from, "city", k, q, "trade", plan)?; Ok(())
}
/// Road and freight for a merchant's cargo offer, or None when no road is open or the treasury cannot pay both.
pub fn cargo_plan(w: &V, offer: &V) -> R<Option<(String, V)>> {
    Ok(cheapest_in(w, offer.f("quantity"))?.filter(|(_, p)| w.f("treasury") >= offer.f("price") + p.f("cost")))
}
/// Buys a merchant's cargo: the goods enter the market from outside the region, then come by road.
pub fn buy_cargo(w: &V, offer: &V) -> R<()> {
    let Some((from, plan)) = cargo_plan(w, offer)? else { throw!("Merchant cargo without a road") };
    let l = w.get("logistics"); let k = offer.sv("good"); let q = offer.f("quantity");
    l.get("market").get("goods").add(&k, q); l.get("ledger").get(&k).add("boundaryIn", q);
    cart_in(w, &k, q, offer.f("price"), &from, &plan)
}
/// Export merchants buy the town's surplus above a working reserve at two-thirds of the price.
fn export_merchants(w: &V) -> R<()> {
    let l = w.get("logistics"); let st = w.get("settlement"); if !st.t("exports") { return Ok(()); }
    for k in EXPORTS {
        let q = min(public_stock(w, k) - 150.0, 80.0); if q < 10.0 { continue; }
        let mut found: Vec<(String, V)> = Vec::new();
        let p = route(w, "city", "external", q)?; if p.truthy() { found.push(("external".into(), p)); }
        for n in w.get("neighbors").items() { let to = format!("n{}", n.get("id").to_js_string()); let p = route(w, "city", &to, q)?; if p.truthy() { found.push((to, p)); } }
        found.sort_by(|a, b| ord(a.1.f("cost") - b.1.f("cost")));
        let price = floor(q * l.get("market").get("prices").f(k) * 2.0 / 3.0);
        let Some((to, plan)) = found.into_iter().next() else { continue };
        if l.get("market").f("cash") < price || w.f("treasury") + price < plan.f("cost") { continue; }
        change_public(w, k, -q); l.get("market").add("cash", -price); l.get("market").add("spent", price); w.add("treasury", price - plan.f("cost")); l.add("freight", plan.f("cost"));
        st.get("exported").add(k, q); st.add("revenue", price); st.add("spent", plan.f("cost"));
        ship_owned(w, "city", &to, k, q, "trade", &plan)?;
    }
    Ok(())
}

pub fn settlement_syntax(c: &V, w: &V) -> bool {
    let level = settlement_level(w);
    if level >= 6.0 && c.get("type").as_str().starts_with("realm.") { return crate::realm::realm_syntax(c, w); }
    level > 0.0 && c.len() == 2 && ((c.is("type", "settlement.exports") && c.get("enabled").is_bool()) || (level >= 4.0 && crate::settlement_world::world_syntax(c))
        || (c.is("type", "settlement.drain") && level >= 2.0 && int(&c.get("tile"), 0.0, tiles(w).len() as f64 - 1.0)))
}
fn issue(code: &str, message: &str) -> Option<V> { Some(obj! {"ok" => false, "code" => code, "message" => message}) }
pub fn settlement_issue(w: &V, c: &V) -> Option<V> {
    if !settlement_syntax(c, w) { return issue("MALFORMED", "This towns & trades command has invalid fields."); }
    if c.get("type").as_str().starts_with("realm.") { return crate::realm::realm_issue(w, c); }
    let auth = w.get("authority");
    if c.is("type", "settlement.exports") { return if auth.t("trade") { None } else { issue("AUTHORITY", "Your office cannot regulate trade.") }; }
    if !c.is("type", "settlement.drain") { return crate::settlement_world::world_issue(w, c); }
    let t = tiles(w).getv(&c.get("tile"));
    if !auth.t("construct") || !auth.t("spend") { return issue("AUTHORITY", "Your office cannot commission drainage."); }
    if !t.is("ground", "marsh") || !t.is("owner", "public") { return issue("TERRAIN", "Only public marsh can be drained."); }
    if w.f("treasury") < DRAINAGE.0 || w.f("timber") < DRAINAGE.1 { return issue("RESOURCES", "Drainage ditches cost 80 coins and 10 timber."); }
    if w.f("labor") < DRAINAGE.2 { issue("LABOR", "Digging ditches needs 12 free hands.") } else { None }
}
pub fn execute_settlement_command(w: &V, c: &V) -> R<()> {
    if c.get("type").as_str().starts_with("realm.") { return crate::realm::execute_realm(w, c); }
    if c.is("type", "settlement.exports") { w.get("settlement").set("exports", c.get("enabled")); return Ok(()); }
    if !c.is("type", "settlement.drain") { return crate::settlement_world::execute_world_command(w, c); }
    let t = tiles(w).getv(&c.get("tile"));
    w.add("treasury", -DRAINAGE.0); w.add("timber", -DRAINAGE.1); consume_commodity(w, "timber", DRAINAGE.1)?; t.delete("ground");
    report(w, "construction", "Marsh drained", "Ditches carry the water away: dry ground to build on, and less fever.");
    Ok(())
}

/// The town buys enough vintage, olives and wool to keep its presses and looms busy.
fn buy_harvests(w: &V, s: &Sites) -> R<()> {
    let l = w.get("logistics"); let st = w.get("settlement"); let prices = l.get("market").get("prices");
    for (k, ty, batch, _) in PROCESSORS {
        let mut want = s.producers(ty) * batch * 2.0 - public_stock(w, k) - in_transit(w, k);
        let sellers: Vec<f64> = if k == "wool" { l.get("productStores").items().iter().map(|p| p.f("estate")).collect() } else { st.get("groves").items().iter().filter(|g| g.is("crop", k)).map(|g| g.f("estate")).collect() };
        for estate in sellers {
            if want <= 0.0 { break; }
            let cohort = w.get("estates").at(estate as usize).get("owner");
            let held = if k == "wool" { l.get("productStores").at(estate as usize).get("goods").f("wool") } else { l.get("privateInventory").getv(&cohort).f(k) };
            let q = min(min(held, want), 150.0); if q <= 0.0 { continue; }
            // Carts on a farm track carry 150 at road freight; without one, hired mules bring 40 at a coin each.
            let plan = route(w, &format!("estate{}", num_to_string(estate)), "city", q)?;
            let n = if plan.truthy() { q } else { min(q, if settlement_level(w) >= 4.0 { crate::settlement_world::mule_load(w) } else { 40.0 }) };
            let freight = if plan.truthy() { plan.f("cost") } else { n };
            let price = n * prices.f(k); if w.f("treasury") < price + freight { break; }
            if k == "wool" { l.get("productStores").at(estate as usize).get("goods").add("wool", -n); let owner = w.get("society").get("tenures").find(|t| t.f("estate") == estate).get("owner"); crate::society::change_group_wealth(w, &owner, price)?; }
            else { l.get("privateInventory").getv(&cohort).add(k, -n); w.get("cohorts").getv(&cohort).add("wealth", price); }
            w.add("treasury", -(price + freight)); l.add("freight", freight); st.get("bought").add(k, n); st.add("spent", price + freight); want -= n;
            if plan.truthy() { ship_owned(w, &format!("estate{}", num_to_string(estate)), "city", k, n, "trade", &plan)?; } else { change_public(w, k, n); }
        }
    }
    sync_products(w)
}

/// At most one estate a year turns from grain to vines or olives while presses stand short.
fn shift_crops(w: &V, s: &Sites) -> R<()> {
    let st = w.get("settlement"); let l = w.get("logistics"); let year = floor(w.f("day") / 360.0);
    if year <= st.f("lastShiftYear") { return Ok(()); }
    let soc = w.get("society"); let player = soc.get("actors").find(|a| a.get("id").same(&soc.get("player"))).get("group");
    for (crop, ty, _, product) in &PROCESSORS[..2] {
        let presses = s.producers(ty);
        if presses == 0.0 || public_stock(w, product) >= 150.0 * presses || st.get("groves").count(|g| !g.t("mixed")) >= MAX_CONVERSIONS { continue; }
        let mut ids = Vec::new();
        for a in l.get("crops").items() { if a.is("crop", "grain") && !soc.get("tenures").find(|t| t.get("estate").same(&a.get("estate"))).get("owner").same(&player) && can_plant(w, &a, crop)? { ids.push(a.f("estate")); } }
        if ids.is_empty() { continue; }
        let a = l.get("crops").at(by_access(w, &ids)?[0] as usize);
        a.set("crop", *crop); a.set("planted", w.f("day")); a.set("lastHarvest", w.f("day")); if new_contracts(w) { a.set("work", V::Null); }
        crop_changed(w, a.f("estate"), crop); st.set("lastShiftYear", year);
        let name = w.get("estates").getv(&a.get("estate")).sv("name"); let name = name.strip_suffix(" (schematic)").unwrap_or(&name);
        report_s(w, "agriculture", &format!("{name} plants {}", if *crop == "grapes" { "vines" } else { "olives" }),
            &format!("With presses short of fruit, the owners trade grain for a cash crop. It bears in {} years and grows no grain meanwhile.", num_to_string(perennial(crop).unwrap_or(0.0) / 360.0)), "significant");
        return Ok(());
    }
    Ok(())
}

pub fn monthly_settlement(w: &V) -> R<()> {
    let st = w.get("settlement"); if !st.truthy() { return Ok(()); }
    let mut s = service_sites(w);
    pick_mixed(w)?;
    // Baths burn timber and taverns pour wine; an unsupplied one serves nobody this month.
    let mut baths = Vec::new(); for b in std::mem::take(&mut s.baths) { if w.f("timber") < 3.0 { continue; } w.add("timber", -3.0); consume_commodity(w, "timber", 3.0)?; baths.push(b); } s.baths = baths;
    let mut taverns = Vec::new(); for t in std::mem::take(&mut s.tavern) { if public_stock(w, "wine") < 2.0 || payable(w) < 2.0 * w.get("logistics").get("market").get("prices").f("wine") { continue; } sell(w, "wine", 2.0)?; taverns.push(t); } s.tavern = taverns;
    salt_traders(w, &s)?;
    // Households buy the goods their comfort needs, as far as stock and means allow.
    let goods = cat("HOUSE_GOODS"); let mut demand = [0.0f64; 4];
    for t in &s.houses { for (k, q) in goods.at(t.get("building").f("level") as usize).entries() { if let Some(i) = COMFORTS.iter().position(|c| *c == &*k) { demand[i] += q.n(); } } }
    let prices = w.get("logistics").get("market").get("prices");
    for (i, k) in COMFORTS.iter().enumerate() {
        if demand[i] == 0.0 { st.get("supply").set(k, if public_stock(w, k) > 0.0 { 100.0 } else { 0.0 }); continue; }
        let q = min(min(demand[i], public_stock(w, k)), floor(payable(w) / prices.f(k)));
        if q != 0.0 { sell(w, k, q)?; st.get("sold").add(k, q); }
        st.get("supply").set(k, floor(q * 100.0 / demand[i]));
    }
    // Each house moves at most one comfort step a month; going up to 3 or 4 needs roof tiles.
    let tile_price = prices.f("tiles") * 4.0; let levels = cat("HOUSE_LEVELS");
    for t in &s.houses {
        let b = t.get("building"); let target = house_level(w, t, &s);
        if target > b.f("level") {
            if b.f("level") >= 2.0 { if public_stock(w, "tiles") < 4.0 || payable(w) < tile_price { continue; } sell(w, "tiles", 4.0)?; st.get("sold").add("tiles", 4.0); }
            b.add("level", 1.0);
            if b.f("level") > st.f("best") {
                st.set("best", b.f("level")); let h = levels.at(b.f("level") as usize);
                report_s(w, "population", &format!("The first {}", h.sv("name").to_lowercase()), &format!("Services and goods within reach let a household rebuild: room for {} people instead of {}.", num_to_string(house_capacity(w, &h)), num_to_string(house_capacity(w, &cat("HOUSE_LEVELS").at(1)))), "significant");
            }
        } else if target < b.f("level") { b.add("level", -1.0); }
    }
    if !s.baths.is_empty() { publish_health(w, 1.0); }
    if settlement_level(w) >= 2.0 {
        geo::ground_month(w, &s.houses, |t| {
            if &*role(w, &t.get("building").sv("type")) != "granary" || w.f("grain") == 0.0 { return; }
            let lost = min(w.f("grain"), ceil(w.f("grain") / 50.0)); w.add("grain", -lost); w.get("stats").add("losses", lost); w.get("stats").get("grainLedger").add("losses", lost);
        });
        // Burial outside the walls: the priests mind its absence after the first year.
        let priests = w.get("factions").at(2);
        if !s.necropolis.is_empty() { if priests.f("support") < 70.0 { priests.add("support", 1.0); } }
        else if w.f("day") >= 360.0 && priests.f("support") > 40.0 { priests.add("support", -1.0); if w.f("day") % 360.0 == 0.0 { report_s(w, "religion", "No burial ground", "Families must carry their dead far along the roads. The priesthood asks for a burial ground outside the walls.", "significant"); } }
    }
    if !s.theatre.is_empty() && w.get("factions").at(0).f("support") < 75.0 { w.get("factions").at(0).add("support", 1.0); }
    if !s.monument.is_empty() && w.get("factions").at(1).f("support") < 75.0 { w.get("factions").at(1).add("support", 1.0); }
    // The assembly gives every order a hearing: the least contented gains first.
    if !s.comitium.is_empty() { let mut low = w.get("factions").at(0); for f in w.get("factions").items() { if f.f("support") < low.f("support") { low = f; } } if low.f("support") < 70.0 { low.add("support", 1.0); } }
    // Court fees and stall rents.
    let stalls = if s.macellum.is_empty() { 0.0 } else { 3.0 * tiles(w).count(|t| functioning(t) && ["pasture", "fishery"].contains(&&*role(w, &t.get("building").sv("type")))) as f64 };
    let income = if s.basilica.is_empty() { 0.0 } else { floor(w.f("population") / 40.0) } + stalls;
    w.add("treasury", income); w.get("settlement").add("revenue", income);
    buy_harvests(w, &s)?;
    export_merchants(w)?;
    shift_crops(w, &s)?;
    // Delivered trade cargo leaves the shipment register after a month, so saves stay small.
    let l = w.get("logistics"); let day = w.f("day");
    l.set("shipments", l.get("shipments").filter(|p| !(p.is("owner", "trade") && p.is("status", "arrived") && day - p.f("depart") > 30.0)));
    // Stores beyond the warehouses' room spoil, break or are pilfered.
    let room = 300.0 + 600.0 * s.warehouse; let mut lost = 0.0;
    for k in cat("TRADE_GOODS").items() { let k = k.as_str(); let over = public_stock(w, k) - room; if over > 0.0 { change_public(w, k, -over); consume_commodity(w, k, over)?; st.get("spoiled").add(k, over); lost += over; } }
    if lost != 0.0 && w.f("day") % 90.0 == 0.0 { report_s(w, "economy", "Goods spoil in crowded stores", &format!("{} units of trade goods were lost beyond the {} the town can store of each. Build a warehouse or sell the surplus.", num_to_string(lost), num_to_string(room)), "significant"); }
    if settlement_level(w) >= 4.0 { crate::settlement_world::monthly_world(w)?; }
    if settlement_level(w) >= 6.0 { crate::realm::monthly_realm(w)?; }
    if settlement_level(w) >= 3.0 { crate::settlement_story::monthly_story(w)?; }
    Ok(())
}

pub fn sorted_keys(o: &V) -> String { let mut k: Vec<String> = o.keys().iter().map(|k| k.to_string()).collect(); k.sort_by(|a, b| utf16_cmp(a, b)); k.join(",") }
fn sorted_list(v: &[&str]) -> String { let mut k: Vec<&str> = v.to_vec(); k.sort(); k.join(",") }
pub fn validate_settlement(w: &V) -> R<()> {
    let level = settlement_level(w);
    if level == 0.0 { return require_state(!w.has("settlement"), "settlement state without its revision"); }
    let s = w.get("settlement");
    let expected = format!("best,bought,exported,exports,fees,groves,lastShiftYear,{}revenue,revision,sold,spent,spoiled,{}supply{}", if level >= 6.0 { "realm," } else { "" }, if level >= 3.0 { "story," } else { "" }, if level >= 4.0 { ",world" } else { "" });
    require_state(s.is_obj() && sorted_keys(&s) == expected && s.get("revision").same(&w.get("options").get("settlementRevision")) && s.get("exports").is_bool(), "settlement record")?;
    require_state(sorted_keys(&s.get("supply")) == sorted_list(&COMFORTS) && COMFORTS.iter().all(|k| int(&s.get("supply").get(k), 0.0, 100.0)), "settlement supply")?;
    let mut sold = COMFORTS.to_vec(); sold.push("tiles");
    let trade: Vec<String> = cat("TRADE_GOODS").items().iter().map(|v| v.as_str().to_string()).collect();
    require_state(sorted_keys(&s.get("bought")) == "grapes,olives,wool" && sorted_keys(&s.get("sold")) == sorted_list(&sold) && sorted_keys(&s.get("spoiled")) == sorted_list(&trade.iter().map(String::as_str).collect::<Vec<_>>()) && sorted_keys(&s.get("exported")) == sorted_list(&EXPORTS), "settlement ledgers")?;
    for k in ["bought", "sold", "exported", "spoiled"] { for v in s.get(k).values() { require_state(int0(&v), "settlement ledger value")?; } }
    for k in ["revenue", "spent", "fees"] { require_state(int0(&s.get(k)), "settlement ledger value")?; }
    let groves = s.get("groves");
    require_state(int(&s.get("lastShiftYear"), -1.0, floor(w.f("day") / 360.0)) && int(&s.get("best"), 1.0, 4.0) && groves.is_arr() && groves.len() <= w.get("estates").len(), "settlement progress")?;
    let crops = w.get("logistics").get("crops"); let mut last = -1.0;
    for g in groves.items() {
        let crop = g.sv("crop"); let assigned = crops.at(g.f("estate").max(0.0) as usize).sv("crop");
        require_state(g.is_obj() && sorted_keys(&g) == "bearsFrom,crop,estate,mixed" && g.get("mixed").is_bool() && int(&g.get("estate"), last + 1.0, w.get("estates").len() as f64 - 1.0) && perennial(&crop).is_some()
            && (if g.t("mixed") { perennial(&assigned).is_none() } else { *assigned == *crop }) && int(&g.get("bearsFrom"), 0.0, w.f("day") + perennial(&crop).unwrap_or(0.0)), "grove record")?;
        last = g.f("estate");
    }
    require_state(crops.every(|a| perennial(a.get("crop").as_str()).is_none() || groves.some(|g| g.get("estate").same(&a.get("estate")) && !g.t("mixed"))), "perennial crop without grove record")?;
    let defs = crate::content::buildings(w);
    for (id, _) in works_at(level) { require_state(defs.has(&id), "settlement catalogue")?; }
    if level >= 2.0 { geo::validate_ground(w)?; }
    if level >= 3.0 { crate::settlement_story::validate_story(w)?; }
    if level >= 4.0 { crate::settlement_world::validate_world_state(w)?; }
    if level >= 6.0 { crate::realm::validate_realm(w)?; }
    for t in tiles(w).items() { let b = t.get("building"); if b.truthy() && &*role(w, &b.sv("type")) == "housing" { require_state(int(&b.get("level"), 1.0, 4.0), "house comfort step")?; } }
    Ok(())
}
