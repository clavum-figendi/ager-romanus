//! Port of src/fire.js: spatial fire (opt-in hazardRevision 'spatial-v1').
use crate::kernel::roll;
use crate::sim::{report_s, require_state, role};
use crate::value::*;
use crate::obj;
pub const HAZARD_REVISION: &str = "spatial-v1";
pub const BUCKET_COINS: f64 = 20.0;
pub const BUCKET_LABOR: f64 = 20.0;
const FLAMMABLE: [&str; 15] = ["housing", "market", "granary", "smithy", "producer", "forester", "shipyard", "barracks", "landing", "clinic", "fishery", "tavern", "bakery", "warehouse", "theatre"];
pub fn has_spatial_fire(w: &V) -> bool { w.get("options").is("hazardRevision", HAZARD_REVISION) }
fn weather_risk(w: &str) -> f64 { match w { "dry" => 14.0, "rain" => 1.0, "storm" => 3.0, _ => 7.0 } }
fn working(t: &V) -> bool { let b = t.get("building"); b.f("progress") == 100.0 && b.f_or("condition", 100.0) >= 25.0 }
fn near(map: &V, t: &V) -> Vec<V> {
    let (w, h, tiles) = (map.f("width"), map.f("height"), map.get("tiles"));
    [(1.0, 0.0), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0)].iter().filter_map(|&(dx, dy)| { let (x, y) = (t.f("x") + dx, t.f("y") + dy); (x >= 0.0 && y >= 0.0 && x < w && y < h).then(|| tiles.at((y * w + x) as usize)) }).collect()
}
pub struct Sites { pub wells: Vec<(f64, f64)>, pub watches: Vec<(f64, f64)> }
pub fn guard_sites(w: &V) -> Sites {
    let (mut wells, mut watches) = (Vec::new(), Vec::new());
    for o in w.get("map").get("tiles").items() { if working(&o) { match &*role(w, &o.get("building").sv("type")) { "well" => wells.push((o.f("x"), o.f("y"))), "firewatch" => watches.push((o.f("x"), o.f("y"))), _ => {} } } }
    Sites { wells, watches }
}
fn distance_to(t: &V, sites: &[(f64, f64)], cap: f64) -> f64 { sites.iter().fold(cap, |best, &(x, y)| min(best, max((x - t.f("x")).abs(), (y - t.f("y")).abs()))) }
pub fn flammable(w: &V, t: &V) -> bool { let b = t.get("building"); b.truthy() && b.f("progress") == 100.0 && FLAMMABLE.contains(&&*role(w, &b.sv("type"))) }
pub fn fire_risk(w: &V, t: &V, sites: &Sites) -> f64 {
    if !flammable(w, t) { return 0.0; }
    let crowd = near(&w.get("map"), t).iter().filter(|o| o.t("building")).count() as f64 * 3.0;
    let well = if distance_to(t, &sites.wells, 9.0) <= 4.0 { -6.0 } else { 6.0 };
    let watch = if distance_to(t, &sites.watches, 9.0) <= 6.0 { -8.0 } else { 0.0 };
    let crowded = if w.f("population") > w.f("housing") { 4.0 } else { 0.0 };
    clamp(weather_risk(w.get("weather").as_str()) + crowd + well + watch + crowded, 0.0, 40.0)
}
pub fn create_fires(w: &V) { if has_spatial_fire(w) { w.set("fires", V::arr(Vec::new())); } }
pub fn ignite(w: &V, tile: f64) -> bool {
    let fires = w.get("fires");
    if !fires.truthy() || fires.some(|f| f.f("tile") == tile) { return false; }
    fires.push(obj! {"tile" => tile, "intensity" => 1, "since" => w.f("day")});
    fires.sort_by(|a, b| a.f("tile") - b.f("tile"));
    report_s(w, "environment", "Fire!", "Flames have caught in a crowded quarter. Send a bucket chain before they spread.", "urgent");
    true
}
pub fn daily_fire(w: &V) {
    let fires = w.get("fires"); if !fires.truthy() { return; }
    let day = w.f("day");
    if w.is("weather", "dry") && fires.is_empty() && roll(w, "fire-ignite", &V::from(day), 1000.0) < if w.f("population") > w.f("housing") { 8.0 } else { 3.0 } {
        let homes: Vec<V> = w.get("map").get("tiles").items().into_iter().filter(|t| flammable(w, t) && &*role(w, &t.get("building").sv("type")) == "housing").collect();
        if !homes.is_empty() { ignite(w, homes[roll(w, "fire-site", &V::from(day), homes.len() as f64) as usize].f("id")); }
    }
    let fires = w.get("fires"); if fires.is_empty() { return; }
    let sites = guard_sites(w); let tiles = w.get("map").get("tiles"); let map = w.get("map");
    let mut next: Vec<V> = Vec::new(); let mut spread: Vec<f64> = Vec::new();
    for f in fires.items() {
        let t = tiles.getv(&f.get("tile")); let b = t.get("building");
        if !b.truthy() { continue; }
        let fi = f.f("intensity"); let ft = f.f("tile");
        b.set("condition", max(0.0, b.f_or("condition", 100.0) - 6.0 * fi));
        if &*role(w, &b.sv("type")) == "granary" && w.f("grain") > 0.0 { let lost = min(w.f("grain"), ceil(w.f("grain") * fi / 40.0)); w.add("grain", -lost); w.get("stats").add("losses", lost); w.get("stats").get("grainLedger").add("losses", lost); }
        let mut intensity = fi;
        if w.is("weather", "rain") || w.is("weather", "storm") { intensity -= 2.0; }
        else if roll(w, "fire-grow", &V::from(day * 4096.0 + ft), 100.0) < fire_risk(w, &t, &sites) * 2.0 { intensity += 1.0; }
        if sites.watches.iter().any(|&(x, y)| max((x - t.f("x")).abs(), (y - t.f("y")).abs()) <= 6.0) { intensity -= 1.0; }
        intensity = clamp(intensity, 0.0, 5.0);
        for (k, o) in near(&map, &t).iter().enumerate() {
            if !fires.some(|x| x.get("tile").same(&o.get("id"))) && roll(w, "fire-spread", &V::from((day * 4096.0 + ft) * 4.0 + k as f64), 100.0) < fire_risk(w, o, &sites) * intensity / 2.0 { spread.push(o.f("id")); }
        }
        if intensity > 0.0 && b.f("condition") > 0.0 && day - f.f("since") < 8.0 { let n = f.shallow(); n.set("intensity", intensity); next.push(n); }
        else { let alive = b.f("condition") > 0.0; report_s(w, "environment", if alive { "Fire out" } else { "A building burned down" }, if alive { "The flames are out; repairs can begin." } else { "Only charred beams remain. It must be rebuilt." }, if alive { "info" } else { "significant" }); }
    }
    let mut unique = spread.clone(); unique.sort_by(|a, b| a.partial_cmp(b).unwrap()); unique.dedup();
    for &id in &unique { if !next.iter().any(|f| f.f("tile") == id) { next.push(obj! {"tile" => id, "intensity" => 1, "since" => day}); } }
    if !spread.is_empty() { let n = unique.len(); report_s(w, "environment", "The fire spreads", &format!("Flames leap to {} more building{}.", n, if n > 1 { "s" } else { "" }), "urgent"); }
    let next = V::arr(next); next.sort_by(|a, b| a.f("tile") - b.f("tile")); w.set("fires", next);
}
pub fn fight_issue(w: &V, c: &V) -> Option<String> {
    let fires = w.get("fires");
    if !fires.truthy() { return Some("There is no fire service in this campaign.".into()); }
    if !fires.some(|f| f.get("tile").same(&c.get("tile"))) { return Some("That parcel is not burning.".into()); }
    if w.f("treasury") < BUCKET_COINS { return Some(format!("A bucket chain costs {BUCKET_COINS} coins.")); }
    if w.f("labor") < BUCKET_LABOR { return Some(format!("A bucket chain needs {BUCKET_LABOR} free hands.")); }
    None
}
pub fn fight_fire(w: &V, tile: f64) {
    let f = w.get("fires").find(|x| x.f("tile") == tile); let t = w.get("map").get("tiles").at(tile as usize);
    w.add("treasury", -BUCKET_COINS);
    f.add("intensity", if distance_to(&t, &guard_sites(w).wells, 9.0) <= 4.0 { -4.0 } else { -3.0 });
    if f.f("intensity") <= 0.0 { w.set("fires", w.get("fires").filter(|x| !x.same(&f))); report_s(w, "environment", "Fire out", "The bucket chain beat the flames back.", "info"); }
}
pub fn validate_fires(w: &V) -> R<()> {
    if !has_spatial_fire(w) { return require_state(!w.has("fires"), "fires without the spatial hazard revision"); }
    let fires = w.get("fires"); let n = w.get("map").get("tiles").len() as f64;
    require_state(fires.is_arr() && fires.len() as f64 <= n, "fires")?;
    let mut last = -1.0;
    for f in fires.items() {
        let mut keys: Vec<String> = f.keys().iter().map(|k| k.to_string()).collect(); keys.sort();
        require_state(f.is_obj() && keys.join(",") == "intensity,since,tile" && int(&f.get("tile"), 0.0, n - 1.0) && f.f("tile") > last && int(&f.get("intensity"), 1.0, 5.0) && int(&f.get("since"), 0.0, w.f("day")) && w.get("map").get("tiles").getv(&f.get("tile")).t("building"), "fire record")?;
        last = f.f("tile");
    }
    Ok(())
}
