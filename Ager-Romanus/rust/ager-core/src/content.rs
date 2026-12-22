//! Port of src/content.js: declarative catalogue validation and pack resolution.
use crate::data;
use crate::json::canonical_hash;
use crate::frontier_maps::is_atlas;
use crate::maritime::WORKS_ROLES;
use crate::scenario_contracts::validate_scenario_contracts;
use crate::value::*;
use crate::{arr, obj};
use std::rc::Rc;

pub const VERSION: i32 = 3;
pub const COMMAND_FIELDS: [(&str, &[&str]); 11] = [("build", &["building", "tile"]), ("purchase", &["tile"]), ("import", &["neighbor", "quantity"]), ("release", &["quantity"]), ("tax", &["rate"]), ("ration", &["enabled"]), ("festival", &[]), ("diplomacy", &["neighbor", "action"]), ("conserve", &["enabled"]), ("levy", &["accept"]), ("decide", &["id", "choice"])];
pub const TABLES: [&str; 7] = ["buildings", "commodities", "crops", "offices", "scenarios", "history", "assets"];
pub const CAPABILITIES: [&str; 6] = ["construct", "spend", "tax", "trade", "ritual", "levy"];
pub const BASE_BUILDINGS: [&str; 16] = ["road", "well", "granary", "market", "temple", "quarry", "forester", "mine", "smithy", "pasture", "landing", "clinic", "firewatch", "housing", "farm", "forum"];
fn roles() -> impl Iterator<Item = &'static str> { BASE_BUILDINGS.iter().copied().chain(std::iter::once("producer")).chain(WORKS_ROLES.iter().copied()) }
/// Towns & trades roles and visuals (single-sourced from src/settlement-catalog.js).
fn settlement_list(key: &str) -> V { crate::data::get("SETTLEMENT").get(key) }

/// The released catalogue (`resolveContent()` with no packs).
pub fn default_content() -> V { data::get("DEFAULT_CONTENT") }
/// The pre-hash base catalogue that packs extend.
pub fn base_content() -> V { data::get("BASE_CONTENT") }
pub fn content_hash() -> V { default_content().get("hash") }
pub fn get_content(w: &V) -> V { w.get("content").or(default_content()) }
pub fn buildings(w: &V) -> V { get_content(w).get("buildings") }
pub fn building(w: &V, key: &str) -> V { buildings(w).get(key) }
thread_local! {
    /// Role table for the most recent (immutable) building catalogue; holding the catalogue keeps its address unique.
    static ROLES: std::cell::RefCell<Option<(V, crate::value::FxMap<Rc<str>, Rc<str>>)>> = const { std::cell::RefCell::new(None) };
}
fn with_roles<T>(w: &V, f: impl FnOnce(&crate::value::FxMap<Rc<str>, Rc<str>>) -> T) -> T {
    let defs = buildings(w);
    ROLES.with(|c| {
        let mut c = c.borrow_mut();
        if !c.as_ref().is_some_and(|(b, _)| b.same(&defs)) { *c = Some((defs.clone(), defs.entries().into_iter().map(|(k, d)| (k, d.sv("role"))).collect::<crate::value::FxMap<_, _>>())); }
        f(&c.as_ref().unwrap().1)
    })
}
pub fn role_of(w: &V, key: &str) -> Rc<str> { with_roles(w, |m| m.get(key).cloned().unwrap_or_else(|| "".into())) }
/// Count parcels whose functioning building has `role` (`complete`), scanning tiles in place.
pub fn count_role(w: &V, role: &str, cond_default: f64) -> f64 {
    let tiles = w.get("map").get("tiles");
    with_roles(w, |roles| {
        let mut n = 0.0;
        tiles.each(|t| { t.with(|t| if let Some(V::Obj(b)) = crate::ic!(t, "building") { let b = b.borrow();
            if crate::ic!(b, "progress").map_or(f64::NAN, V::n) == 100.0 && crate::ic!(b, "condition").map_or(cond_default, |c| c.or_n(cond_default)) >= 25.0 {
                if let Some(V::Str(ty)) = crate::ic!(b, "type") { if roles.get(&**ty).is_some_and(|r| &**r == role) { n += 1.0; } }
            }
        }); });
        n
    })
}

fn check(ok: bool, message: &str) -> R<()> { if ok { Ok(()) } else { Err(Error(format!("Invalid content: {message}"))) } }
fn id_pattern(k: &str) -> bool { let b = k.as_bytes(); !b.is_empty() && b.len() <= 80 && b[0].is_ascii_lowercase() && b[1..].iter().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || b"_.-".contains(c)) }
fn fields(v: &V, required: &[&str], optional: &[&str]) -> R<()> {
    check(v.is_obj(), "expected record")?;
    check(required.iter().all(|k| v.has(k)) && v.keys().iter().all(|k| required.contains(&&**k) || optional.contains(&&**k)), "unknown/missing fields")
}
fn text(v: &V, max: usize) -> R<()> { check(v.is_str() && !v.as_str().is_empty() && js_len(v.as_str()) <= max, "text") }
pub fn safe_content_tree(v: &V, depth: usize, budget: &mut i64) -> R<()> {
    *budget -= 1; check(depth < 24 && *budget >= 0, "complexity limit")?;
    match v {
        V::Num(_) => check(v.int_in(-1e12, 1e12), "safe integer required"),
        V::Str(s) => check(js_len(s) <= 500000, "string too long"),
        V::Arr(_) => { check(v.len() <= 10000, "collection too long")?; for x in v.items() { safe_content_tree(&x, depth + 1, budget)?; } Ok(()) }
        V::Obj(_) => { for (k, x) in v.entries() { check(!["__proto__", "constructor", "prototype"].contains(&&*k), "unsafe key")?; safe_content_tree(&x, depth + 1, budget)?; } Ok(()) }
        V::Null | V::Bool(_) => Ok(()),
        V::Undef => check(false, "JSON values only"),
    }
}
fn dictionary(v: &V) -> R<()> { check(v.is_obj(), "table record")?; check(v.len() <= 2000, "table size")?; for k in v.keys() { check(id_pattern(&k), "identifier")?; } Ok(()) }
fn quantities(v: &V, db: &V, allow_grain: bool, positive: bool) -> R<()> {
    dictionary(v)?;
    for (k, q) in v.entries() {
        check(db.get("commodities").has(&k), &format!("unknown commodity {k}"))?;
        check(allow_grain || &*k != "grain", "grain recipes/costs are reserved for the reconciled food ledger")?;
        check(int(&q, if positive { 1.0 } else { 0.0 }, 1e6), "commodity quantity")?;
    }
    Ok(())
}
fn is_base64(s: &str) -> bool {
    let b = s.as_bytes();
    if b.len() % 4 != 0 { return false; }
    let ok = |c: &u8| c.is_ascii_alphanumeric() || *c == b'+' || *c == b'/';
    let pad = b.iter().rev().take_while(|c| **c == b'=').count();
    pad <= 2 && b[..b.len() - pad].iter().all(ok) && (pad == 0 || b.len() >= 4)
}
fn semver(s: &V) -> bool { let t = s.as_str(); s.is_str() && { let p: Vec<&str> = t.split('.').collect(); p.len() == 3 && p.iter().all(|x| !x.is_empty() && x.bytes().all(|b| b.is_ascii_digit())) } }
pub fn validate_content(db: &V) -> R<()> {
    let mut budget = 150000; safe_content_tree(db, 0, &mut budget)?;
    let mut req = vec!["schemaVersion"]; req.extend(TABLES); req.extend(["packs", "hash"]);
    fields(db, &req, &["scenarioContracts"])?; check(db.f("schemaVersion") == 1.0, "schema version")?;
    for t in TABLES { dictionary(&db.get(t))?; }
    for k in BASE_BUILDINGS { check(db.get("buildings").has(k), &format!("missing base building {k}"))?; }
    let base = base_content();
    for k in base.get("commodities").keys() { check(db.get("commodities").has(&k), &format!("missing base commodity {k}"))?; }
    for (k, d) in db.get("commodities").entries() {
        fields(&d, &["name", "unit", "initial"], &[])?; text(&d.get("name"), 100)?; text(&d.get("unit"), 80)?; check(int(&d.get("initial"), 0.0, 1e6), "initial stock")?;
        if base.get("commodities").has(&k) { check(d.f("initial") == 0.0, "base stock is scenario controlled")?; }
    }
    let base_b = base.get("buildings");
    for (key, d) in db.get("buildings").entries() {
        fields(&d, &["name", "cost", "timber", "stone", "days", "description", "history", "placeable", "role", "visual"], &["production", "materials", "terrain", "adjacentTerrain", "asset", "fromYearBCE", "footprint", "reach"])?;
        text(&d.get("name"), 100)?; text(&d.get("description"), 4000)?; text(&d.get("history"), 4000)?;
        let role = d.sv("role"); let visual = d.sv("visual");
        check(d.get("role").is_str() && (roles().any(|r| r == &*role) || settlement_list("SETTLEMENT_ROLES").includes_str(&role)) && d.get("visual").is_str() && (BASE_BUILDINGS.contains(&&*visual) || WORKS_ROLES.contains(&&*visual) || settlement_list("SETTLEMENT_VISUALS").includes_str(&visual)), "unsupported role/visual")?;
        if d.has("fromYearBCE") { check(int(&d.get("fromYearBCE"), -500.0, 1000.0), "building era")?; }
        if d.has("footprint") { check(int(&d.get("footprint"), 1.0, 2.0) && d.t("placeable"), "building footprint")?; }
        if d.has("reach") { check(int(&d.get("reach"), 1.0, 40.0), "building reach")?; }
        for k in ["cost", "timber", "stone"] { check(int(&d.get(k), 0.0, 1e6), &format!("building {k}"))?; }
        check(d.get("placeable").is_bool() && int(&d.get("days"), if d.t("placeable") || ["housing", "producer"].contains(&&*role) { 1.0 } else { 0.0 }, 1000.0), "building time/placeable")?;
        if BASE_BUILDINGS.contains(&&*key) { check(*role == *key && d.get("placeable").same(&base_b.get(&key).get("placeable")), "base semantic identity")?; }
        if d.has("materials") { quantities(&d.get("materials"), db, false, true)?; }
        for k in ["terrain", "adjacentTerrain"] { if d.has(k) { let t = d.get(k); check(t.is_str() && (["grass", "forest", "hill", "field"].contains(&t.as_str()) || (k == "adjacentTerrain" && t.str_eq("water"))), "terrain requirement")?; } }
        if d.has("asset") { check(d.get("asset").is_str() && db.get("assets").has(d.get("asset").as_str()), "building asset reference")?; }
        if &*role == "producer" { check(d.t("production"), "producer needs a recipe")?; }
        if d.has("production") {
            check(&*role == "producer", "only producer role accepts a recipe")?;
            let p = d.get("production"); fields(&p, &["inputs", "outputs", "labor"], &[])?;
            quantities(&p.get("inputs"), db, false, true)?; quantities(&p.get("outputs"), db, false, true)?;
            check(p.get("outputs").len() > 0 && int(&p.get("labor"), 1.0, 1000.0), "production labor/output")?;
        }
    }
    for d in db.get("crops").values() {
        fields(&d, &["name", "commodity", "harvestDay", "yield"], &[])?; text(&d.get("name"), 100)?;
        check(d.get("commodity").is_str() && db.get("commodities").has(d.get("commodity").as_str()) && int(&d.get("harvestDay"), 1.0, 360.0) && int(&d.get("yield"), 1.0, 10000.0), "crop definition")?;
    }
    for d in db.get("offices").values() {
        fields(&d, &["name", "capabilities", "termDays"], &[])?; text(&d.get("name"), 100)?;
        let caps = d.get("capabilities"); let items = caps.items();
        check(caps.is_arr() && items.iter().enumerate().all(|(i, c)| !items[..i].iter().any(|x| x.same_zero(c))) && items.iter().all(|c| c.is_str() && CAPABILITIES.contains(&c.as_str())) && int(&d.get("termDays"), 1.0, 3600.0), "office capabilities/term")?;
    }
    for d in db.get("history").values() {
        fields(&d, &["title", "text", "classification", "sources"], &["yearBCE", "geography"])?; text(&d.get("title"), 200)?; text(&d.get("text"), 10000)?;
        check(d.get("classification").is_str() && ["attested", "inferred", "disputed", "abstraction", "fictional"].contains(&d.get("classification").as_str()), "historical evidence classification")?;
        let s = d.get("sources");
        check(s.is_arr() && s.len() <= 20 && s.every(|x| x.is_str() && !x.as_str().is_empty() && js_len(x.as_str()) <= 2000), "historical sources")?;
        if d.is("classification", "attested") { check(s.len() > 0, "attested claims need sources")?; }
        if !d.get("yearBCE").is_undef() { check(int(&d.get("yearBCE"), -500.0, 1000.0), "history year")?; }
        if d.t("geography") { text(&d.get("geography"), 200)?; }
    }
    for (id, d) in db.get("scenarios").entries() {
        fields(&d, &["id", "name", "startYearBCE", "geography", "office", "history", "initial", "climate"], &[])?;
        check(d.get("id").str_eq(&id) && int(&d.get("startYearBCE"), -500.0, 1000.0), "scenario identity/date")?; text(&d.get("name"), 100)?; text(&d.get("geography"), 200)?;
        check(d.get("office").is_str() && db.get("offices").has(d.get("office").as_str()) && d.get("climate").is_str() && ["normal", "dry", "wet"].contains(&d.get("climate").as_str()), "scenario office/climate")?;
        let h = d.get("history"); let hi = h.items();
        check(h.is_arr() && hi.iter().enumerate().all(|(i, x)| !hi[..i].iter().any(|y| y.same_zero(x))) && hi.iter().all(|k| k.is_str() && db.get("history").has(k.as_str())), "scenario history")?;
        let init = d.get("initial");
        fields(&init, &[], &["treasury", "grain", "timber", "stone", "iron", "ore", "tools", "taxRate", "inventory", "parcels", "routes", "levy", "mapSize", "atlasId", "deposits", "settling", "districtHouse", "townSupply", "purses"])?;
        let map_size = init.get("mapSize").or_n(28.0);
        check([28.0, 64.0, 80.0, 96.0].contains(&map_size), "scenario map size")?;
        if init.has("atlasId") { check(is_atlas(init.get("atlasId").as_str()) && init.get("atlasId").is_str() && map_size >= 64.0, "scenario atlas/map pairing")?; }
        check(map_size < 64.0 || (init.get("atlasId").is_str() && is_atlas(init.get("atlasId").as_str())), "expanded map requires atlas")?;
        for (k, v) in init.entries() {
            match &*k {
                "mapSize" | "atlasId" => {}
                "inventory" => { quantities(&v, db, true, false)?; check(v.keys().iter().all(|id| !base.get("commodities").has(id)), "base stocks use root fields")?; }
                "parcels" => {
                    check(v.is_arr() && v.len() as f64 <= if map_size == 28.0 { 128.0 } else { map_size * map_size }, "initial parcels")?;
                    let mut ids: std::collections::HashSet<u64> = std::collections::HashSet::new();
                    let mut estates: Vec<f64> = Vec::new();
                    for p in v.items() {
                        fields(&p, &["tile", "terrain", "owner", "road", "building"], &["estate"])?;
                        check(int(&p.get("tile"), 0.0, map_size * map_size - 1.0) && !ids.contains(&(p.f("tile") as u64)), "initial parcel id")?; ids.insert(p.f("tile") as u64);
                        if p.has("estate") {
                            check(int(&p.get("estate"), 0.0, 19.0) && !estates.contains(&p.f("estate")) && p.is("terrain", "field") && p.is("owner", "private") && p.get("road").is_bool() && !p.t("road") && p.get("building").is_null(), "initial parcel estate")?;
                            estates.push(p.f("estate"));
                        }
                        check(p.get("terrain").is_str() && ["grass", "forest", "hill", "field", "water"].contains(&p.get("terrain").as_str()) && p.get("owner").is_str() && ["public", "private", "sacred"].contains(&p.get("owner").as_str()) && p.get("road").is_bool(), "initial parcel")?;
                        let b = p.get("building");
                        check(b.is_null() || (b.is_str() && db.get("buildings").has(b.as_str())), "initial building reference")?;
                        check(!p.is("terrain", "water") || (!p.t("road") && b.is_null()), "water parcel")?;
                        if b.truthy() { let role = db.get("buildings").get(b.as_str()).sv("role"); check((!p.is("owner", "private") || ["housing", "farm"].contains(&&*role)) && (!p.is("owner", "sacred") || &*role == "temple") && &*role != "road", "initial building ownership")?; }
                    }
                    check(estates.is_empty() || estates.len() == 20, "initial parcel estates")?;
                }
                "routes" => {
                    check(v.is_arr() && v.len() <= 8, "initial routes")?;
                    let mut ids: Vec<f64> = Vec::new();
                    for r in v.items() {
                        fields(&r, &["id", "type", "capacity", "travelDays", "closedUntil"], &[])?;
                        check(int(&r.get("id"), 0.0, 7.0) && !ids.contains(&r.f("id")), "initial route id")?; ids.push(r.f("id"));
                        check(r.get("type").is_str() && ["road", "river", "sea"].contains(&r.get("type").as_str()) && int(&r.get("capacity"), 1.0, 1e6) && int(&r.get("travelDays"), 1.0, 360.0) && int(&r.get("closedUntil"), 0.0, 360.0), "initial route settings")?;
                        if init.is("atlasId", "ostia-castrum") { check(if r.f("id") % 4.0 == 3.0 { !r.is("type", "sea") } else { r.is("type", "road") }, "atlas inland access")?; }
                    }
                }
                "deposits" => { fields(&v, &["stone", "iron", "timber"], &[])?; check(v.values().iter().all(|q| int(q, 0.0, 1e6)), "initial deposits")?; }
                "townSupply" => check(v.is_num() && v.n() == 1.0, "initial townSupply")?,
                "purses" => check(v.is_arr() && v.len() == 4 && v.items().iter().all(|p| int(p, 25.0, 300.0)), "initial purses")?,
                "districtHouse" => check(int(&v, 1.0, 28.0), "initial districtHouse")?,
                "settling" => check(int(&v, 30.0, 360.0) && v.n() % 30.0 == 0.0, "initial settling")?,
                "levy" => { fields(&v, &["workers", "days"], &[])?; check(int(&v.get("workers"), 1.0, 264.0) && int(&v.get("days"), 1.0, 180.0), "initial levy")?; }
                _ => check(int(&v, 0.0, if &*k == "taxRate" { 20.0 } else { 1e6 }), &format!("initial {k}"))?,
            }
        }
    }
    check(db.get("scenarios").has("colony"), "default scenario")?;
    for d in db.get("assets").values() {
        fields(&d, &["name", "mediaType", "data", "license"], &[])?; text(&d.get("name"), 100)?; text(&d.get("license"), 500)?;
        check(d.get("mediaType").is_str() && ["image/png", "image/webp", "audio/ogg", "audio/wav"].contains(&d.get("mediaType").as_str()), "asset media type")?;
        check(d.get("data").is_str() && js_len(d.get("data").as_str()) <= 500000 && is_base64(d.get("data").as_str()), "asset base64")?;
    }
    let packs = db.get("packs");
    check(packs.is_arr() && packs.len() <= 64, "pack manifest list")?;
    let mut seen: Vec<Rc<str>> = Vec::new();
    for m in packs.items() {
        fields(&m, &["id", "version", "dependencies", "contentHash"], &[])?;
        validate_manifest(&obj! {"id" => m.get("id"), "version" => m.get("version"), "dependencies" => m.get("dependencies")})?;
        let h = m.get("contentHash");
        check(!seen.contains(&m.sv("id")) && h.is_str() && h.as_str().len() == 16 && h.as_str().bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)), "manifest hash/duplicate")?; seen.push(m.sv("id"));
    }
    let mut applied: Vec<(Rc<str>, Rc<str>)> = Vec::new();
    for m in packs.items() {
        for (id, range) in m.get("dependencies").entries() { check(applied.iter().any(|(k, v)| *k == id && compatible(v, range.as_str())), &format!("resolved dependency order/version {id}"))?; }
        applied.push((m.sv("id"), m.sv("version")));
    }
    validate_scenario_contracts(db, &base)?;
    let payload = db.shallow(); let hash = payload.delete("hash");
    check(hash.str_eq(&canonical_hash(&payload)?), "content hash mismatch")
}
pub fn validate_manifest(m: &V) -> R<()> {
    fields(m, &["id", "version", "dependencies"], &[])?;
    check(m.get("id").is_str() && id_pattern(m.get("id").as_str()), "pack id")?;
    check(semver(&m.get("version")), "semantic version")?;
    dictionary(&m.get("dependencies"))?;
    for (id, range) in m.get("dependencies").entries() {
        let r = range.as_str(); let core = r.strip_prefix('^').unwrap_or(r);
        check(!m.get("id").str_eq(&id) && range.is_str() && semver(&V::str(core)), "dependency version")?;
    }
    Ok(())
}
fn alpha_ident(s: &str) -> bool { let b = s.as_bytes(); !b.is_empty() && b[0].is_ascii_alphabetic() && b.iter().all(u8::is_ascii_alphanumeric) }
pub fn validate_pack(pack: &V) -> R<()> {
    let mut budget = 150000; safe_content_tree(pack, 0, &mut budget)?;
    fields(pack, &["manifest", "content"], &[])?; validate_manifest(&pack.get("manifest"))?;
    let mut opt: Vec<&str> = TABLES.to_vec(); opt.push("patches");
    let c = pack.get("content"); fields(&c, &[], &opt)?;
    for t in TABLES { if c.t(t) { dictionary(&c.get(t))?; } }
    if c.t("patches") {
        let p = c.get("patches"); check(p.is_arr() && p.len() <= 2000, "patch list")?;
        for x in p.items() {
            fields(&x, &["table", "id", "field", "expect", "value"], &[])?;
            check(x.get("table").is_str() && TABLES.contains(&x.get("table").as_str()) && x.get("id").is_str() && id_pattern(x.get("id").as_str()) && x.get("field").is_str() && alpha_ident(x.get("field").as_str()), "patch path")?;
        }
    }
    Ok(())
}
fn compatible(version: &str, range: &str) -> bool {
    let v: Vec<f64> = version.split('.').map(|x| x.parse().unwrap_or(f64::NAN)).collect();
    let r: Vec<f64> = range.trim_start_matches('^').split('.').map(|x| x.parse().unwrap_or(f64::NAN)).collect();
    if !range.starts_with('^') { return version == range; }
    let g = |a: &Vec<f64>, i: usize| a.get(i).copied().unwrap_or(f64::NAN);
    let cmp = { let d0 = g(&v, 0) - g(&r, 0); if d0 != 0.0 { d0 } else { let d1 = g(&v, 1) - g(&r, 1); if d1 != 0.0 { d1 } else { g(&v, 2) - g(&r, 2) } } };
    cmp >= 0.0 && if g(&r, 0) > 0.0 { g(&v, 0) == g(&r, 0) } else if g(&r, 1) > 0.0 { g(&v, 0) == 0.0 && g(&v, 1) == g(&r, 1) } else { g(&v, 0) == 0.0 && g(&v, 1) == 0.0 && g(&v, 2) == g(&r, 2) }
}
/// Resolve packs over the base catalogue in deterministic dependency order.
pub fn resolve_content(packs: &V) -> R<V> {
    check(packs.is_arr() && packs.len() <= 64, "pack count")?;
    let mut by_id: Vec<(Rc<str>, V)> = Vec::new();
    for p in packs.items() { validate_pack(&p)?; let id = p.get("manifest").sv("id"); check(!by_id.iter().any(|(k, _)| *k == id), &format!("duplicate pack {id}"))?; by_id.push((id, p.deep_clone())); }
    let get = |id: &str| by_id.iter().find(|(k, _)| &**k == id).map(|(_, v)| v.clone());
    let mut ordered: Vec<V> = Vec::new(); let mut visited: Vec<Rc<str>> = Vec::new(); let mut active: Vec<Rc<str>> = Vec::new(); let mut ancestors: Vec<(Rc<str>, Vec<Rc<str>>)> = Vec::new();
    fn visit(id: &Rc<str>, get: &dyn Fn(&str) -> Option<V>, ordered: &mut Vec<V>, visited: &mut Vec<Rc<str>>, active: &mut Vec<Rc<str>>, ancestors: &mut Vec<(Rc<str>, Vec<Rc<str>>)>) -> R<()> {
        if visited.contains(id) { return Ok(()); }
        check(!active.contains(id), "dependency cycle")?; active.push(id.clone());
        let p = get(id).unwrap(); let mut a: Vec<Rc<str>> = Vec::new();
        let deps = p.get("manifest").get("dependencies"); let mut keys = deps.keys(); keys.sort_by(|x, y| utf16_cmp(x, y));
        for dep in keys {
            let d = get(&dep); check(d.is_some(), &format!("missing dependency {dep}"))?;
            check(compatible(d.unwrap().get("manifest").get("version").as_str(), deps.get(&dep).as_str()), &format!("dependency version {dep}"))?;
            visit(&dep, get, ordered, visited, active, ancestors)?;
            if !a.contains(&dep) { a.push(dep.clone()); }
            for x in ancestors.iter().find(|(k, _)| *k == dep).map(|(_, v)| v.clone()).unwrap_or_default() { if !a.contains(&x) { a.push(x); } }
        }
        active.retain(|x| x != id); visited.push(id.clone()); ancestors.push((id.clone(), a)); ordered.push(p);
        Ok(())
    }
    let mut ids: Vec<Rc<str>> = by_id.iter().map(|(k, _)| k.clone()).collect(); ids.sort_by(|a, b| utf16_cmp(a, b));
    for id in &ids { visit(id, &get, &mut ordered, &mut visited, &mut active, &mut ancestors)?; }
    let db = base_content().deep_clone(); let mut writers: Vec<(String, Rc<str>)> = Vec::new();
    for p in ordered {
        let id = p.get("manifest").sv("id"); let c = p.get("content");
        for table in TABLES { for (key, d) in c.get(table).or(V::obj()).entries() {
            check(!db.get(table).has(&key), &format!("duplicate definition {table}.{key}"))?;
            db.get(table).set(&key, d); writers.push((format!("{table}.{key}"), id.clone()));
        } }
        for patch in c.get("patches").or(arr![]).items() {
            let (table, key, field) = (patch.sv("table"), patch.sv("id"), patch.sv("field"));
            let target = db.get(&table).get(&key); let path = format!("{table}.{key}.{field}");
            check(target.truthy() && target.has(&field), &format!("patch target {path}"))?;
            let tk = format!("{table}.{key}");
            let owner = writers.iter().rev().find(|(k, _)| *k == path).or_else(|| writers.iter().rev().find(|(k, _)| *k == tk)).map(|(_, v)| v.clone());
            let anc = ancestors.iter().find(|(k, _)| *k == id).map(|(_, v)| v.clone()).unwrap_or_default();
            check(owner.as_ref().is_none_or(|o| anc.contains(o)), &format!("patch conflict {path} (declare dependency)"))?;
            check(canonical_hash(&target.get(&field))? == canonical_hash(&patch.get("expect"))?, &format!("patch expectation conflict {path}"))?;
            target.set(&field, patch.get("value")); writers.retain(|(k, _)| *k != path); writers.push((path, id.clone()));
        }
        let m = p.get("manifest").shallow(); m.set("contentHash", canonical_hash(&c)?); db.get("packs").push(m);
    }
    db.delete("hash");
    let h = canonical_hash(&db)?; db.set("hash", h); validate_content(&db)?;
    Ok(db)
}
