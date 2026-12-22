//! Port of src/settlement-geography.js: ground and footprints (settlementRevision 'settlement-v2').
//! Every parcel gets an elevation; open water, marsh and shore are told apart; big works cover 2×2
//! parcels; burials belong outside the town circuit.
use crate::kernel::roll;
use crate::settlement::publish_health;
use crate::sim::{report_s, require_state};
use crate::value::*;

fn near4(map: &V, t: &V) -> Vec<V> {
    let (wd, tiles) = (map.f("width") as i64, map.get("tiles")); let n = tiles.len() as i64;
    [(0, -1), (-1, 0), (1, 0), (0, 1)].iter().filter_map(|&(dx, dy)| { let i = (t.f("y") as i64 + dy) * wd + t.f("x") as i64 + dx; (i >= 0 && i < n).then(|| tiles.at(i as usize)).filter(|o| (o.f("x") - t.f("x")).abs() + (o.f("y") - t.f("y")).abs() == 1.0) }).collect()
}
fn at(map: &V, x: f64, y: f64) -> Option<V> { (x >= 0.0 && y >= 0.0 && x < map.f("width") && y < map.f("height")).then(|| map.get("tiles").at((y * map.f("width") + x) as usize)) }

/// Breadth-first distance (4-neighbour steps, capped) from every parcel to the nearest parcel passing `test`.
fn distances(map: &V, test: impl Fn(&V) -> bool, cap: u8) -> Vec<u8> {
    let tiles = map.get("tiles").items(); let mut d = vec![cap; tiles.len()]; let mut queue: Vec<usize> = Vec::new();
    for t in &tiles { if test(t) { d[t.f("id") as usize] = 0; queue.push(t.f("id") as usize); } }
    let mut i = 0;
    while i < queue.len() {
        let id = queue[i]; i += 1; if d[id] >= cap { continue; }
        for n in near4(map, &tiles[id]) { let nid = n.f("id") as usize; if d[nid] > d[id] + 1 { d[nid] = d[id] + 1; queue.push(nid); } }
    }
    d
}

/// Elevation 0–9 from water and hills; open water reaching the map edge is sea; marsh on low public
/// grass beside the water (more beside sea and lagoons); dry land by the sea is shore.
pub fn prepare_ground(w: &V) {
    let map = w.get("map"); let tiles = map.get("tiles").items(); let water = |t: &V| t.is("terrain", "water");
    let from_water = distances(&map, water, 12); let into_hill = distances(&map, |t| !t.is("terrain", "hill"), 6);
    for t in &tiles {
        let id = t.f("id") as usize;
        t.set("elevation", if water(t) { 0.0 } else if t.is("terrain", "hill") { min(9.0, 4.0 + into_hill[id] as f64) } else { min(5.0, (from_water[id] >> 1) as f64 + if t.is("terrain", "forest") { 1.0 } else { 0.0 }) });
    }
    // Open water: at least 20 of the 25 parcels around it are water (beyond the edge counts), in a body touching the edge.
    let open = |t: &V| { let mut n = 0; for dy in -2..=2 { for dx in -2..=2 { match at(&map, t.f("x") + dx as f64, t.f("y") + dy as f64) { None => n += 1, Some(o) if o.is("terrain", "water") => n += 1, _ => {} } } } n >= 20 };
    let mut body = vec![false; tiles.len()]; let mut order: Vec<usize> = Vec::new(); let mut queue: Vec<usize> = Vec::new();
    let (mw, mh) = (map.f("width"), map.f("height"));
    for t in tiles.iter().filter(|t| water(t) && open(t)) { if t.f("x") == 0.0 || t.f("y") == 0.0 || t.f("x") == mw - 1.0 || t.f("y") == mh - 1.0 { let id = t.f("id") as usize; body[id] = true; order.push(id); queue.push(id); } }
    let mut i = 0;
    while i < queue.len() { let id = queue[i]; i += 1; for n in near4(&map, &tiles[id]) { let nid = n.f("id") as usize; if water(&n) && open(&n) && !body[nid] { body[nid] = true; order.push(nid); queue.push(nid); } } }
    // The narrow fringe of water along the coast belongs to the sea too (two steps, so rivers stay rivers).
    for _ in 0..2 { for id in order.clone() { for n in near4(&map, &tiles[id]) { let nid = n.f("id") as usize; if water(&n) && !body[nid] { body[nid] = true; order.push(nid); } } } }
    for &id in &order { tiles[id].set("ground", "sea"); }
    let sea = distances(&map, |t| t.is("ground", "sea"), 3); let broad = distances(&map, |t| water(t) && open(t), 3);
    // The settled core has long been drained: no marsh within 12 parcels of the forum.
    let forum = tiles.iter().find(|t| t.get("building").is("type", "forum")).cloned();
    let urban = |t: &V| forum.as_ref().is_some_and(|f| max((t.f("x") - f.f("x")).abs(), (t.f("y") - f.f("y")).abs()) < 12.0);
    let low = |t: &V| t.is("owner", "public") && t.is("terrain", "grass") && t.f("elevation") <= 1.0 && !urban(t);
    let wet = |t: &V| roll(w, "marsh", &t.get("id"), 100.0) < if broad[t.f("id") as usize] <= 2 { 55.0 } else { 25.0 };
    // Wet ground gathers: in campaigns with the town's supply whole hollows are wet or dry, never at the foot of rock.
    let gathers = crate::town_supply::has_town_supply(w);
    let rock = if gathers { distances(&map, |t| t.is("terrain", "hill"), 3) } else { Vec::new() };
    let pooled = |t: &V| {
        let id = t.f("id") as usize; let row = floor(t.f("y") / 4.0);
        rock[id] > 2 && roll(w, "wetland", &V::from(row * 64.0 + floor((t.f("x") + row % 2.0 * 2.0) / 5.0)), 100.0) < if broad[id] <= 2 { 45.0 } else { 15.0 }
    };
    let mut marsh = 0;
    for t in &tiles {
        if water(t) || t.t("building") || t.t("road") || !t.get("estateId").is_undef() { continue; }
        let id = t.f("id") as usize;
        if low(t) && marsh < 160 && if gathers { pooled(t) } else { wet(t) } { t.set("ground", "marsh"); marsh += 1; }
        else if sea[id] == 1 { t.set("ground", "shore"); }
    }
}

/// Build restrictions from the ground; None when the parcel will do.
pub fn ground_issue(w: &V, d: &V, t: &V) -> Option<&'static str> {
    if t.is("ground", "marsh") { return Some("This parcel is marsh. Drain it first."); }
    if d.is("visual", "saltworks") && !near4(&w.get("map"), t).iter().any(|n| n.is("ground", "sea")) { return Some("Salt pans need the open sea beside them."); }
    if d.is("role", "necropolis") && inside_circuit(&w.get("map"), t, 3) { return Some("Romans buried their dead outside the town: choose ground beyond the walls."); }
    None
}
/// Parcels a work covers: its own, plus east, south and south-east for a 2×2 footprint.
pub fn footprint(w: &V, d: &V, t: &V) -> Option<Vec<V>> {
    if d.f_or("footprint", 1.0) == 1.0 { return Some(vec![t.clone()]); }
    let map = w.get("map");
    [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)].iter().map(|&(dx, dy)| at(&map, t.f("x") + dx, t.f("y") + dy)).collect()
}
pub fn footprint_issue(w: &V, d: &V, t: &V) -> Option<&'static str> {
    let Some(cells) = footprint(w, d, t) else { return Some("There is no room for this large work here.") };
    for c in &cells[1..] { if !c.is("owner", "public") || c.is("terrain", "water") || c.t("building") || c.t("road") || c.is("ground", "marsh") { return Some("This large work needs 2×2 open public parcels."); } }
    None
}

// The town circuit: the built town and the yards it encloses, never fields, estates or rural works, reaching out to a
// landing within six parcels; a shore needs no wall (mirror of townMask in settlement-geography.js).
const CORE: [&str; 7] = ["housing", "forum", "temple", "market", "well", "granary", "smithy"];
const DOCKS: [&str; 3] = ["landing", "harbor", "shipyard"];
const RURAL: [&str; 8] = ["farm", "pasture", "quarry", "forester", "mine", "necropolis", "claypit", "saltworks"];
const STEPS8: [(i64, i64); 8] = [(0, -1), (-1, 0), (1, 0), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)];
fn parcel_kind(t: &V) -> u8 {
    let b = t.get("building"); let built = b.truthy() && b.f("progress") == 100.0; let ty = b.get("type"); let ty = ty.as_str();
    if built && CORE.contains(&ty) { 1 } else if built && DOCKS.contains(&ty) { 2 }
    else if !t.is("terrain", "water") && !t.is("terrain", "field") && !t.is("ground", "marsh") && !t.has("estateId") && !(b.truthy() && RURAL.contains(&ty)) { 3 } else { 0 }
}
/// The parcels inside the town circuit (empty when the town has no forum or too few works).
pub fn town_mask(map: &V) -> Vec<bool> {
    let (w, h) = (map.f("width") as i64, map.f("height") as i64); let tiles = map.get("tiles").items(); let n = (w * h) as usize;
    let kinds: Vec<u8> = tiles.iter().map(parcel_kind).collect();
    let mut mask = vec![false; n];
    let near = |i: usize, steps: &[(i64, i64)]| { let (x, y) = (i as i64 % w, i as i64 / w); steps.iter().filter_map(move |&(dx, dy)| { let (u, v) = (x + dx, y + dy); (u >= 0 && v >= 0 && u < w && v < h).then_some((v * w + u) as usize) }).collect::<Vec<_>>() };
    let forum = tiles.iter().position(|t| { let b = t.get("building"); b.truthy() && b.f("progress") == 100.0 && b.is("type", "forum") });
    let Some(forum) = forum else { return mask };
    if kinds.iter().filter(|&&k| k == 1).count() < 3 { return mask; }
    let mut grown = vec![false; n];
    for i in 0..n { if kinds[i] == 1 { grown[i] = true; for j in near(i, &STEPS8) { if kinds[j] >= 2 { grown[j] = true; } } } }
    let mut stack = vec![forum]; mask[forum] = true;
    while let Some(i) = stack.pop() { for j in near(i, &STEPS8) { if grown[j] && !mask[j] { mask[j] = true; stack.push(j); } } }
    // Notches between blocks up to four parcels wide are closed, so the circuit runs straight past them.
    let box2: Vec<(i64, i64)> = (-2..=2).flat_map(|dy| (-2..=2).map(move |dx| (dx, dy))).filter(|&(dx, dy)| dx != 0 || dy != 0).collect();
    let mut wide = mask.clone();
    for i in 0..n { if mask[i] { for j in near(i, &box2) { if kinds[j] >= 2 { wide[j] = true; } } } }
    let shut: Vec<usize> = (0..n).filter(|&i| wide[i] && !mask[i] && near(i, &box2).into_iter().all(|j| wide[j] || tiles[j].is("terrain", "water"))).collect();
    for i in shut { mask[i] = true; }
    for i in 0..n {
        if kinds[i] != 2 || mask[i] { continue; }
        let mut from: std::collections::HashMap<usize, Option<usize>> = std::collections::HashMap::from([(i, None)]); let mut queue = vec![(i, 0)]; let mut q = 0;
        while q < queue.len() {
            let (at, d) = queue[q]; q += 1;
            if mask[at] { let mut p = from[&at]; while let Some(c) = p { mask[c] = true; for j in near(c, &STEPS8[..4]) { if kinds[j] >= 2 { mask[j] = true; } } p = from[&c]; } break; }
            if d < 6 { for j in near(at, &STEPS8[..4]) { if !from.contains_key(&j) && (mask[j] || kinds[j] >= 2) { from.insert(j, Some(at)); queue.push((j, d + 1)); } } }
        }
    }
    let mut outside = vec![false; n]; let mut edge = Vec::new();
    for i in 0..n { let (x, y) = (i as i64 % w, i as i64 / w); if !mask[i] && (x == 0 || y == 0 || x == w - 1 || y == h - 1) { outside[i] = true; edge.push(i); } }
    while let Some(i) = edge.pop() { for j in near(i, &STEPS8[..4]) { if !mask[j] && !outside[j] { outside[j] = true; edge.push(j); } } }
    for i in 0..n { if !outside[i] { mask[i] = true; } }
    mask
}
/// True when a parcel lies inside the circuit or within `margin` parcels of it.
pub fn inside_circuit(map: &V, t: &V, margin: i64) -> bool {
    let mask = town_mask(map); let (w, h) = (map.f("width") as i64, map.f("height") as i64); let (tx, ty) = (t.f("x") as i64, t.f("y") as i64);
    (0.max(ty - margin)..=(h - 1).min(ty + margin)).any(|y| (0.max(tx - margin)..=(w - 1).min(tx + margin)).any(|x| mask[(y * w + x) as usize]))
}

/// Monthly ground effects: summer marsh fever and storm floods (`damage` runs for each flooded building).
pub fn ground_month(w: &V, homes: &[V], damage: impl Fn(&V)) {
    let map = w.get("map"); let tiles = map.get("tiles").items(); let day = w.f("day"); let doy = (day - 1.0 + 360.0) % 360.0 + 1.0;
    // Malaria: rises in Quinctilis, peaks in Sextilis and September; low houses near marsh and, in fever country, all low houses.
    if (181.0..=300.0).contains(&doy) && !homes.is_empty() {
        let marsh: Vec<&V> = tiles.iter().filter(|t| t.is("ground", "marsh")).collect();
        let low: Vec<&V> = homes.iter().filter(|h| h.f("elevation") < 5.0).collect();
        let sick = low.iter().filter(|h| marsh.iter().any(|m| max((m.f("x") - h.f("x")).abs(), (m.f("y") - h.f("y")).abs()) <= 3.0)).count() as f64;
        let place = w.get("geography").sv("placeId"); let country = if &*place == "ostia" { 2.0 } else { crate::towns::by_place(&place).f("fever").max(0.0) };
        let peak = if (240.0..=270.0).contains(&doy) { 2.0 } else { 1.0 }; let n = homes.len() as f64;
        let loss = (ceil(3.0 * sick / n) + ceil(country * low.len() as f64 / n)) * peak;
        if loss > 0.0 {
            publish_health(w, -loss);
            if doy == 240.0 {
                let head = if sick > 0.0 { format!("{} household{} near the marsh fall ill", num_to_string(sick), if sick > 1.0 { "s" } else { "" }) } else { "The fever comes in from the marshes around the town".to_string() };
                let tail = if country > 0.0 && !low.is_empty() { ", and the low-lying quarters suffer as every year here" } else { "" };
                report_s(w, "population", "Late-summer fever", &format!("{head}{tail}. Drain the marsh and build on higher ground."), if w.f("day") < 360.0 || sick > 2.0 { "significant" } else { "info" });
            }
        }
    }
    // Storm floods: low buildings beside the water lose condition; granaries there lose grain.
    let weather = w.sv("weather");
    if &*weather == "storm" || &*weather == "rain" {
        let mut flooded = 0.0;
        for t in &tiles {
            let b = t.get("building");
            if !b.truthy() || b.is("type", "annex") || t.f("elevation") > 1.0 || !near4(&map, t).iter().any(|n| n.is("terrain", "water")) { continue; }
            if roll(w, "flood", &V::from(day * 4096.0 + t.f("id")), 100.0) >= if &*weather == "storm" { 40.0 } else { 15.0 } { continue; }
            b.set("condition", max(0.0, b.f("condition") - 6.0)); flooded += 1.0; damage(t);
        }
        if flooded > 0.0 && doy % 90.0 == 0.0 { report_s(w, "environment", "Low ground floods", &format!("High water damaged {} building{} on the riverbank and shore.", num_to_string(flooded), if flooded > 1.0 { "s" } else { "" }), "significant"); }
    }
}

pub fn validate_ground(w: &V) -> R<()> {
    let defs = w.get("content").get("buildings"); let tiles = w.get("map").get("tiles");
    for t in tiles.items() {
        let g = t.get("ground");
        require_state(int(&t.get("elevation"), 0.0, 9.0) && (!t.has("ground") || ["sea", "marsh", "shore"].contains(&g.as_str()) && g.is_str()), "parcel ground")?;
        require_state(!t.is("ground", "sea") || t.is("terrain", "water"), "sea on dry land")?;
        require_state(!t.is("ground", "marsh") || (!t.is("terrain", "water") && !t.t("building")), "built marsh")?;
        let b = t.get("building");
        if b.is("type", "annex") {
            let ok = int(&b.get("of"), 0.0, tiles.len() as f64 - 1.0) && {
                let main = tiles.at(b.f("of") as usize); let d = defs.get(&main.get("building").sv("type"));
                d.f("footprint") == 2.0 && main.f("x") <= t.f("x") && t.f("x") <= main.f("x") + 1.0 && main.f("y") <= t.f("y") && t.f("y") <= main.f("y") + 1.0 && !main.get("id").same(&t.get("id")) && t.get("owner").same(&main.get("owner"))
            };
            require_state(ok, "annex parcel")?;
        } else { require_state(!b.truthy() || !b.has("of"), "annex reference")?; }
        if b.truthy() && defs.get(&b.sv("type")).f("footprint") == 2.0 {
            let Some(cells) = footprint(w, &defs.get(&b.sv("type")), &t) else { return require_state(false, "large work footprint") };
            for c in &cells[1..] { require_state(c.get("building").is("type", "annex") && c.get("building").get("of").same(&t.get("id")), "large work footprint")?; }
        }
    }
    Ok(())
}
