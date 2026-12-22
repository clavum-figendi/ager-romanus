//! Port of src/sim.js: world creation, commands, the event calendar and the closed save schema.
use crate::value::*;
use crate::{arr, obj, throw};
use crate::json::{canonical_hash, stringify};
use crate::kernel::{compare_events, pop_event, push_event, roll};
use crate::content::{self, building, buildings, get_content, role_of, validate_content, COMMAND_FIELDS, VERSION};
use crate::settlement::{self, settlement_level};
use crate::{settlement_story, settlement_world};
use crate::{agriculture_work as agri, chronicle_evidence as chron, construction_labor as cl, contracts, crop_calendars as crops, fire, frontier_cities, frontier_economy as eco, frontier_maps, immersive_campaign, legal_population as legal, living, logistics, maritime, provincial_scenario as province, regional_aid, republican_governance as gov, society, society_food, transport_graph as tg};
use std::cell::RefCell;
use std::collections::HashMap;

pub type W = V;
// See district.js. An absent scale preserves the economy of earlier openings.
pub fn district_size(w: &W) -> f64 {
    w.get("content").get("scenarios").get(&w.get("options").sv("scenario")).get("initial").f_or("districtHouse", 0.0)
}
pub const ROOT_COMMODITIES: [&str; 6] = ["grain", "timber", "stone", "iron", "ore", "tools"];
pub fn is_root(k: &str) -> bool { ROOT_COMMODITIES.contains(&k) }
pub fn stock(w: &W, key: &str) -> f64 { if is_root(key) { w.f(key) } else { w.get("inventory").f(key) } }
pub fn add_stock(w: &W, key: &str, q: f64) { if is_root(key) { w.add(key, q); } else { w.get("inventory").add(key, q); } }
pub fn role(w: &W, key: &str) -> Rc<str> { role_of(w, key) }
pub fn fail(code: &str, message: &str) -> V { obj! {"ok" => false, "code" => code, "message" => message} }
pub fn ok() -> V { obj! {"ok" => true} }
use std::rc::Rc;

pub fn schedule(w: &W, day: f64, phase: f64, ty: &str, data: V, priority: f64) {
    let seq = w.f("nextSeq"); w.set("nextSeq", seq + 1.0);
    push_event(&w.get("queue"), obj! {"day" => day, "phase" => phase, "priority" => priority, "seq" => seq, "type" => ty, "data" => data});
}
pub fn sched(w: &W, day: f64, phase: f64, ty: &str) { schedule(w, day, phase, ty, V::obj(), 0.0) }
pub fn report_full(w: &W, category: &str, title: &str, text: &str, severity: &str, provenance: Option<&V>) {
    let id = w.f("nextEvent"); w.set("nextEvent", id + 1.0);
    let e = obj! {"id" => id, "day" => w.f("day"), "category" => category, "severity" => severity, "title" => title, "text" => text};
    if let Some(p) = provenance { if !p.is_undef() { e.set("provenance", p.deep_clone()); } }
    let events = w.get("events"); events.unshift(e);
    if events.len() > 150 { events.set("length", 150); }
}
pub fn report(w: &W, category: &str, title: &str, text: &str) { report_full(w, category, title, text, "info", None) }
pub fn report_s(w: &W, category: &str, title: &str, text: &str, severity: &str) { report_full(w, category, title, text, severity, None) }

pub fn adjacent(w: &W, t: &V) -> Vec<V> {
    let map = w.get("map"); let width = map.f("width"); let tiles = map.get("tiles");
    let (x, y) = (t.f("x"), t.f("y"));
    [(1.0, 0.0), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0)].iter().filter_map(|&(dx, dy)| {
        let i = (y + dy) * width + x + dx;
        if i < 0.0 { return None; }
        let n = tiles.at(i as usize);
        (n.is_object_like() && (n.f("x") - x).abs() + (n.f("y") - y).abs() == 1.0).then_some(n)
    }).collect()
}
/// Functioning buildings of one role.
pub fn complete(w: &W, ty: &str) -> f64 {
    content::count_role(w, ty, 100.0)
}

thread_local! {
    static RESERVATIONS: RefCell<HashMap<usize, f64>> = RefCell::new(HashMap::new());
    static INSPECTIONS: RefCell<HashMap<usize, DayCtx>> = RefCell::new(HashMap::new());
}
#[derive(Clone)]
pub struct DayCtx { pub day: f64, pub regional: bool, pub allocation: Option<V>, pub crops_run: bool }

pub fn refresh(w: &W) -> R<()> {
    w.set("population", w.get("cohorts").sum(|c| c.f("count")));
    w.set("housing", if w.has("settlement") { settlement::housing_capacity(w) } else { complete(w, "housing") * 28.0 });
    living::sync_living(w)?;
    w.set("baseLabor", if w.t("living") { living::living_labor(w) } else { floor(w.f("population") * 55.0 / 100.0) });
    let mut sites = 0usize;
    w.get("map").get("tiles").each(|t| { t.with(|t| if let Some(V::Obj(b)) = crate::ic!(t, "building") { let b = b.borrow(); if crate::ic!(b, "progress").map_or(f64::NAN, V::n) < 100.0 { sites += 1; } }); });
    let builders = sites as f64 * 6.0;
    let delta = w.get("society").get("dailyLaborDelta").or_n(0.0);
    w.set("labor", max(0.0, w.f("baseLabor") - builders - w.f("activeLevy") - gov::civic_duty_labor(w) - gov::comitia_labor(w) - crate::realm::realm_labor(w) - if w.f("festivalUntil") > w.f("day") { 12.0 } else { 0.0 } + delta));
    if contracts::new_contracts(w) {
        let reserved = RESERVATIONS.with(|r| r.borrow().get(&w.ptr_id()).copied()).unwrap_or(f64::INFINITY);
        w.set("labor", min(cl::construction_allocation(w).remaining, reserved));
    }
    Ok(())
}

fn make_map(w: &W) {
    let tiles = V::arr(Vec::new());
    for y in 0..28 { for x in 0..28 {
        let (xf, yf) = (x as f64, y as f64);
        let river_x = 22 + (y % 14) / 5 - if y > 17 { 1 } else { 0 };
        let mut terrain = if x >= river_x && x <= river_x + 1 { "water" } else if x < 3 || y < 3 || x == 27 || y == 27 { "forest" } else { "grass" };
        if (4..=7).contains(&x) && (4..=8).contains(&y) { terrain = "hill"; }
        if (3..=8).contains(&x) && (15..=25).contains(&y) { terrain = "field"; }
        let owner = if terrain == "field" || ((8..=18).contains(&x) && (7..=19).contains(&y) && (x + y) % 3 == 0) { "private" } else { "public" };
        let road = terrain != "water" && ((y == 13 && (5..=21).contains(&x)) || (x == 13 && (6..=23).contains(&y)) || (y == 17 && (8..=19).contains(&x)));
        let id = yf * 28.0 + xf;
        tiles.push(obj! {"id" => id, "x" => xf, "y" => yf, "terrain" => terrain, "owner" => owner, "road" => road, "building" => V::Null, "fertility" => 75.0 + roll(w, "soil", &V::from(id), 25.0)});
    } }
    w.set("map", obj! {"width" => 28, "height" => 28, "tiles" => tiles.clone()});
    let put = |x: usize, y: usize, ty: &str, owner: &str| {
        let t = tiles.at(y * 28 + x); t.set("owner", owner); t.set("terrain", if ty == "farm" { "field" } else { "grass" });
        t.set("building", obj! {"type" => ty, "progress" => 100, "level" => 1, "condition" => 100});
    };
    put(12, 13, "forum", "public"); put(14, 10, "temple", "sacred"); put(10, 14, "granary", "public"); put(12, 16, "market", "public"); put(14, 14, "well", "public");
    for (x, y) in [(9, 10), (10, 9), (12, 9), (15, 9), (16, 10), (10, 12), (15, 12), (17, 12), (9, 15), (11, 15), (15, 15), (17, 15), (9, 18), (11, 18), (14, 18), (16, 18), (12, 20), (14, 20)] { put(x, y, "housing", "private"); }
    for i in 0..6 { put(4 + (i % 2) * 3, 16 + (i / 2) * 4, "farm", "private"); }
    let fields: Vec<V> = tiles.items().into_iter().filter(|t| t.is("terrain", "field")).collect();
    for (i, t) in fields.iter().take(20).enumerate() { t.set("estateId", i); }
    for (x, y) in [(11, 11), (12, 11), (11, 12), (12, 12), (14, 11), (16, 13), (18, 13), (19, 13)] {
        let t = tiles.at(y * 28 + x); if !t.t("building") { t.set("owner", "public"); t.set("terrain", "grass"); }
    }
}

const OPTION_KEYS: [&str; 18] = ["fiscalRevision", "era", "founding", "historyMode", "climate", "scenario", "content", "rules", "evidenceProfile", "contractRevision", "populationRevision", "governanceRevision", "economyRevision", "chronicleRevision", "hazardRevision", "settlementRevision", "difficulty", "information"];
pub fn validate_chronicle_options(o: &V) -> R<()> {
    if o.has("chronicleRevision") && (!o.is("chronicleRevision", living::CHRONICLE_REVISION) || !o.is("rules", "living") || !o.is("contractRevision", "contracts-v1")) { throw!("The local chronicle requires Living rules and Contracts v1"); }
    Ok(())
}
fn validate_native_economy_options(o: &V) -> R<()> {
    eco::validate_economy_options(o)?;
    if o.has("economyRevision") && !o.is("contractRevision", "contracts-v1") { throw!("The frontier economy requires Contracts v1"); }
    Ok(())
}
fn validate_option_set(o: &V) -> R<()> {
    if o.has("fiscalRevision") && !((o.is("fiscalRevision", "upkeep-v1") || o.is("fiscalRevision", "upkeep-v2")) && o.is("settlementRevision", "settlement-v6")) {
        throw!("Unknown or incompatible fiscal revision");
    }
    contracts::validate_contract_revision(o)?; legal::validate_population_options(o)?; gov::validate_governance_options(o)?; validate_native_economy_options(o)
}

pub fn create_world(seed: &V, options: &V) -> R<W> {
    if !int(seed, 0.0, 4294967295.0) || !options.is_obj() { throw!("Invalid scenario seed/options"); }
    if options.keys().iter().any(|k| !OPTION_KEYS.contains(&&**k)) { throw!("Unknown scenario option"); }
    contracts::validate_contract_revision(options)?; settlement::validate_settlement_options(options)?; crate::founding::validate_founding(options)?; validate_option_set(options)?;
    let base = options.get("content").or(content::default_content());
    let content = if settlement::options_level(options) > 0.0 { settlement::settlement_content(&base, settlement::options_level(options))? } else { base };
    validate_content(&content)?;
    let scenario: Rc<str> = options.get("scenario").or(V::str("colony")).s();
    let definition = content.get("scenarios").get(&scenario);
    if !definition.truthy() { throw!("Unknown scenario"); }
    let history_mode = options.get("historyMode").or(V::str("grounded")).s();
    let climate = options.get("climate").or(definition.get("climate")).s();
    if !["grounded", "chronology", "counterfactual"].contains(&&*history_mode) || !["normal", "dry", "wet"].contains(&&*climate) { throw!("Unknown scenario mode"); }
    let era = crate::towns::era_of(options);
    if options.has("era") && !(int(&options.get("era"), 1.0, MAX_SAFE) && era.truthy()) { throw!("Unknown era"); }
    if !options.get("rules").is_undef() && !options.is("rules", living::LIVING_RULES) { throw!("Unknown rules profile"); }
    let inventory = V::from_entries(content.get("commodities").entries().into_iter().filter(|(k, _)| !is_root(k)).map(|(k, d)| (k, d.get("initial"))));
    let cohort = |id: i32, name: &str, status: &str, count: i32, wealth: i32, debt: i32, health: i32| obj! {"id" => id, "name" => name, "status" => status, "count" => count, "wealth" => wealth, "debt" => debt, "food" => 100, "health" => health, "inventory" => 0};
    let w = obj! {"version" => VERSION, "contentHash" => content.get("hash"), "content" => content.deep_clone(), "inventory" => inventory, "seed" => seed.clone(), "startYearBCE" => era.get("start").or(definition.get("startYearBCE")),
        "options" => if options.t("era") { obj! {"historyMode" => history_mode.clone(), "climate" => climate, "scenario" => scenario.clone(), "era" => options.get("era")} } else { obj! {"historyMode" => history_mode.clone(), "climate" => climate, "scenario" => scenario.clone()} }, "day" => 0, "treasury" => 3200, "grain" => 4800, "timber" => 240, "stone" => 200, "iron" => 28, "ore" => 0, "tools" => 40,
        "price" => 100, "population" => 480, "housing" => 504, "labor" => 264, "baseLabor" => 264, "weather" => "fair", "harvestForecast" => 100, "taxRate" => 5, "ration" => false, "conserve" => false, "historyMode" => history_mode,
        "health" => 90, "activeLevy" => 0, "levyDue" => 0, "festivalUntil" => 0, "lastFestival" => -360, "climateMemory" => 0, "disruptionUntil" => 0,
        "authority" => obj! {"construct" => true, "spend" => true, "tax" => true, "trade" => true, "ritual" => true, "levy" => true},
        "cohorts" => arr![cohort(0, "Smallholders", "citizen laborers", 250, 600, 0, 90), cohort(1, "Tenant farmers", "Latin tenants", 150, 1500, 100, 90), cohort(2, "Freed artisans", "freed persons", 50, 1600, 0, 92), cohort(3, "Landed families", "propertied citizens", 30, 18000, 0, 95)],
        "estates" => arr![], "neighbors" => arr![], "routes" => arr![], "shipments" => arr![],
        "factions" => arr![obj! {"id" => "people", "name" => "Common households", "support" => 65}, obj! {"id" => "landowners", "name" => "Landed council", "support" => 65}, obj! {"id" => "priests", "name" => "Civic priesthood", "support" => 70}],
        "herds" => arr![obj! {"id" => 0, "species" => "cattle", "count" => 24, "pasture" => 100, "owner" => "private"}, obj! {"id" => 1, "species" => "sheep", "count" => 60, "pasture" => 100, "owner" => "private"}],
        "pasture" => 100, "petitionHistory" => V::obj(), "privateReviews" => 0,
        "deposits" => obj! {"stone" => 2800, "iron" => 1200, "timber" => 2200}, "events" => arr![], "decisions" => arr![], "journal" => arr![], "queue" => arr![], "nextSeq" => 0, "nextEvent" => 0, "nextShipment" => 0, "nextDecision" => 0,
        "stats" => obj! {"harvest" => 0, "lastHarvest" => 0, "consumed" => 0, "produced" => 0, "imported" => 0, "losses" => 0, "regionalProduced" => 0, "regionalConsumed" => 0, "grainExported" => 0, "initialGrain" => 62800, "privateBuildings" => 0, "publicBuildings" => 0, "levied" => 0, "constructionLabor" => 0,
            "grainLedger" => obj! {"initial" => 4800, "harvest" => 0, "imports" => 0, "releases" => 0, "rations" => 0, "festivals" => 0, "aid" => 0, "losses" => 0}, "resourceProduced" => obj! {"stone" => 0, "timber" => 0, "iron" => 0, "tools" => 0},
            "harvestHistory" => arr![], "priceHistory" => arr![], "populationHistory" => arr![], "taxCollected" => 0, "tradePaid" => 0, "householdImports" => 0, "maintenancePaid" => 0, "privateMaterialSales" => 0, "hazards" => 0, "wool" => 0, "meat" => 0}};
    // An estate is named for the family that first held it, as a Roman farm was (fundus Cornelianus).
    let names = ["Aelianus", "Fabianus", "Junianus", "Valerianus", "Terentianus", "Caecilianus", "Cornelianus", "Sempronianus", "Claudianus", "Licinianus", "Mucianus", "Popillianus", "Atilianus", "Manlianus", "Sulpicianus", "Hostilianus", "Furianus", "Marcianus", "Postumianus", "Servilianus"];
    for i in 0..20 { w.get("estates").push(obj! {"id" => i, "name" => format!("Fundus {}", names[i]), "area" => 8 + i % 5, "labor" => 8 + i % 3, "grain" => 700, "owner" => i % 4, "soil" => 80.0 + roll(&w, "estate", &V::from(i), 21.0), "seed" => 20}); }
    for (i, name) in ["Ficulea", "Nomentum", "Tibur", "Ostia"].iter().enumerate() {
        let i = i as i32;
        w.get("neighbors").push(obj! {"id" => i, "name" => *name, "population" => 800 + i * 230, "grain" => 8000 + i * 2000, "trust" => 55, "price" => 95 + i * 9, "distance" => 12 + i * 9, "wealth" => 5000, "memories" => arr![]});
        w.get("routes").push(obj! {"id" => i, "from" => i, "to" => "city", "type" => "road", "open" => true, "travelDays" => 6 + i * 3, "capacity" => 500 + i * 100, "condition" => 100, "closedUntil" => 0});
        w.get("routes").push(obj! {"id" => i + 4, "from" => i, "to" => "city", "type" => "river", "open" => true, "travelDays" => 4 + i * 2, "capacity" => 1800 - i * 150, "condition" => 100, "closedUntil" => 0});
    }
    w.get("routes").sort_by(|a, b| a.f("id") - b.f("id"));
    let init = definition.get("initial");
    let (inv, parcels, routes, levy, atlas) = (init.get("inventory"), init.get("parcels"), init.get("routes"), init.get("levy"), init.get("atlasId"));
    for (k, v) in init.entries() { if !["inventory", "parcels", "routes", "levy", "mapSize", "atlasId", "settling", "deposits", "districtHouse", "townSupply", "purses"].contains(&&*k) { w.set(&k, v); } }
    // What each class brought with it, in percent of the usual purse.
    for (i, p) in init.get("purses").items().iter().enumerate() { let c = w.get("cohorts").at(i); c.set("wealth", floor(c.f("wealth") * p.n() / 100.0)); }
    w.get("inventory").assign(&inv.or(V::obj())); w.get("deposits").assign(&init.get("deposits").or(V::obj()));
    if options.has("founding") { w.get("options").set("founding", options.get("founding").deep_clone()); crate::founding::apply_founding(&w, &options.get("founding")); }
    let stats = w.get("stats");
    stats.get("grainLedger").set("initial", w.f("grain")); stats.set("initialGrain", 58000.0 + w.f("grain")); stats.set("commodityProduced", V::obj());
    let caps = content.get("offices").get(&definition.sv("office")).get("capabilities");
    w.set("authority", V::from_entries(w.get("authority").keys().into_iter().map(|k| { let b = caps.includes_str(&k); (k, V::from(b)) })));
    if atlas.str_eq("ostia-castrum") {
        w.set("geography", obj! {"atlasId" => atlas.clone(), "placeId" => "ostia"}); for (i, name) in ["Laurentum", "Lavinium", "Fregenae", "Roma"].iter().enumerate() { w.get("neighbors").at(i).set("name", *name); }
        for r in w.get("routes").items() { r.set("type", if r.f("id") == 7.0 { "river" } else { "road" }); }
        immersive_campaign::make_ostia_map(&w);
    } else if atlas.truthy() {
        w.set("geography", obj! {"atlasId" => atlas.clone(), "placeId" => frontier_maps::place_of_atlas(atlas.as_str())});
        frontier_maps::make_frontier_map(&w, atlas.as_str())?;
    } else { make_map(&w); }
    { let size = init.f_or("mapSize", 28.0); if size > 64.0 { frontier_maps::enlarge_map(&w, atlas.as_str(), size as i32); } }
    // A surveyed plan may say where the twenty estates stand: then every estate is set by the plan.
    if parcels.items().iter().any(|p| p.has("estate")) { for t in w.get("map").get("tiles").items() { t.delete("estateId"); } }
    for p in parcels.items() {
        let t = w.get("map").get("tiles").getv(&p.get("tile"));
        t.set("terrain", p.get("terrain")); t.set("owner", p.get("owner")); t.set("road", p.get("road"));
        t.set("building", if p.t("building") { obj! {"type" => p.get("building"), "progress" => 100, "level" => 1, "condition" => 100} } else { V::Null });
        if p.has("estate") { t.set("estateId", p.get("estate")); }
    }
    for r in routes.items() { w.get("routes").getv(&r.get("id")).assign(&r); }
    frontier_cities::name_frontier_neighbors(&w);
    if levy.truthy() { w.set("activeLevy", levy.get("workers")); sched(&w, levy.f("days"), 0.0, "returnLevy"); }
    w.set("society", society::create_society(&w, &definition)?);
    province::initialize_province(&w)?;
    w.set("logistics", logistics::create_logistics(&w)?);
    let wo = w.get("options");
    for k in ["contractRevision", "populationRevision", "governanceRevision"] { if options.has(k) { wo.set(k, options.get(k)); } }
    legal::initialize_legal_population(&w)?; gov::initialize_governance(&w)?;
    if options.has("evidenceProfile") { wo.set("evidenceProfile", options.get("evidenceProfile")); }
    let is_living = options.is("rules", living::LIVING_RULES);
    if is_living { wo.set("rules", living::LIVING_RULES); }
    if options.has("chronicleRevision") { wo.set("chronicleRevision", options.get("chronicleRevision")); }
    validate_chronicle_options(&wo)?;
    crops::evidence_profile_of(&w)?;
    agri::initialize_staple_work(&w, &w.get("logistics").get("crops"))?;
    if is_living { refresh(&w)?; w.set("living", living::create_living(&w)?); }
    if options.has("hazardRevision") { if !options.is("hazardRevision", fire::HAZARD_REVISION) { throw!("Unknown hazard revision"); } wo.set("hazardRevision", options.get("hazardRevision")); }
    fire::create_fires(&w); refresh(&w)?;
    sched(&w, 1.0, 1.0, "weather"); sched(&w, 30.0, 4.0, "month"); sched(&w, if wo.is("rules", living::LIVING_RULES) { 120.0 } else { 240.0 }, 2.0, "harvest");
    sched(&w, gov::first_governance_demand_day(&w), 0.0, "boundary"); sched(&w, 90.0, 5.0, "hazard");
    if &*scenario == province::SICILY_ID { report(&w, "administration", "Agyrium’s grain delegation", "Preserve private holdings, fund civic obligations and carry grain to the Syracuse depot."); }
    else { report(&w, "administration", "A colony in your care", "Build on public land, watch the harvest, and keep grain within reach of every household."); }
    if options.get("populationRevision").truthy() { report(&w, "population", "Legal population register opened", "Free foreigners, enslaved people and freed men and women now appear in Households & food access. Status, citizenship and wealth are tracked separately; status limits contracts and office."); }
    if options.has("economyRevision") { wo.set("economyRevision", options.get("economyRevision")); }
    eco::initialize_economy(&w)?;
    for k in ["settlementRevision", "difficulty", "information"] { if options.has(k) { wo.set(k, options.get(k)); } }
    if options.has("fiscalRevision") {
        wo.set("fiscalRevision", options.get("fiscalRevision"));
        w.get("stats").set("emergencyPaid", 0.0);
    }
    settlement::initialize_settlement(&w)?;
    if district_size(&w) > 0.0 && w.t("settlement") { w.set("housing", settlement::housing_capacity(&w)); }
    Ok(w)
}
pub fn state_hash(w: &W) -> R<String> { canonical_hash(w) }

fn daily_society(w: &W) -> R<()> {
    let s = w.get("society"); let r = s.get("religion"); let day = w.f("day");
    let agg = s.get("aggregate");
    let changed = w.get("cohorts").items().iter().enumerate().any(|(i, c)| ["count", "wealth", "debt", "inventory", "food", "health"].iter().any(|k| !c.get(k).same(&agg.at(i).get(k))));
    let year = floor((day - 1.0) / 360.0); let cal_day = (day - 1.0) % 360.0 + 1.0;
    let due = changed || day % 120.0 == 0.0 || s.get("offices").some(|o| o.f("nextElection") <= day) || s.get("tenures").some(|t| t.t("tenant") && t.f("nextRent") <= day)
        || s.get("loans").some(|l| l.is("status", "active") && l.f("nextDue") <= day) || s.get("enquiries").some(|e| e.f("due") <= day) || r.get("visitors").some(|v| v.f("depart") <= day)
        || r.get("workUntil").same(&V::from(day)) || r.get("calendar").some(|e| e.t("enabled") && e.f("day") == cal_day && !e.get("lastYear").same(&V::from(year)))
        || s.get("relations").some(|rel| !rel.get("trust").same(&w.get("neighbors").getv(&rel.get("neighbor")).get("trust")));
    if due { society::advance_society(w)?; logistics::sync_products(w)?; } else { s.set("lastDay", day); }
    Ok(())
}

const SOCIETY_FIELDS: [(&str, &str); 15] = [("platform", "candidate policy"), ("patronage", "candidate faction amount"), ("split", "group count name"), ("merge", "from into"), ("landSale", "estate buyer offer"), ("purchaseLand", "tile offer"), ("lease", "estate tenant rent days"), ("credit", "lender borrower amount interest estate"), ("repay", "loan amount"), ("resolveDispute", "dispute choice"), ("charity", "source group quantity"), ("ritual", "network source"), ("calendar", "network enabled source"), ("enquire", "neighbor source subject"), ("negotiate", "neighbor policy amount")];
pub fn str_ok(v: &V, max: usize) -> bool { v.is_str() && !v.as_str().is_empty() && js_len(v.as_str()) <= max }
fn society_syntax(c: &V) -> bool {
    if !c.is_obj() { return false; }
    let ty = c.get("type"); if !ty.is_str() { return false; }
    let suffix = js_slice(ty.as_str(), 8);
    let Some((_, fields)) = SOCIETY_FIELDS.iter().find(|(k, _)| *k == suffix) else { return false };
    let keys: Vec<&str> = fields.split(' ').collect();
    if c.len() != keys.len() + 1 || !keys.iter().all(|k| c.has(k)) { return false; }
    const NUMERIC: [&str; 10] = ["amount", "count", "estate", "offer", "tile", "rent", "days", "interest", "quantity", "neighbor"];
    keys.iter().all(|&k| if NUMERIC.contains(&k) { int(&c.get(k), if ["interest", "neighbor", "estate", "tile"].contains(&k) { 0.0 } else { 1.0 }, 1e9) } else if k == "enabled" { c.get(k).is_bool() } else { str_ok(&c.get(k), 80) })
}
/// `s.slice(n)` on UTF-16 indices (ASCII command identifiers).
pub fn js_slice(s: &str, n: usize) -> &str { s.get(n..).unwrap_or("") }
fn shape(c: &V) -> bool {
    let Some(fields) = COMMAND_FIELDS.iter().find(|(k, _)| c.is("type", k)).map(|(_, f)| *f) else { return false };
    c.len() == fields.len() + 1 && fields.iter().all(|k| c.has(k)) && c.keys().iter().all(|k| &**k == "type" || fields.contains(&&**k))
}
pub fn safe_command_type(c: &V) -> Option<Rc<str>> { if c.is_obj() && c.get("type").is_str() { Some(c.sv("type")) } else { None } }
fn tile_max(w: &W) -> f64 { let t = w.path(&["map", "tiles"]); (if t.is_undef() { 784.0 } else { t.len() as f64 }) - 1.0 }
pub fn syntax(c: &V, w: &W) -> bool {
    let Some(ty) = safe_command_type(c) else { return false };
    if ty.starts_with("economy.") { return w.get("options").t("economyRevision") && eco::economy_syntax(c); }
    if &*ty == "fire.fight" { return fire::has_spatial_fire(w) && c.len() == 2 && int(&c.get("tile"), 0.0, tile_max(w)); }
    if matches!(&*ty, "demolish" | "relocate") {
        return int(&c.get("tile"), 0.0, tile_max(w)) && if &*ty == "demolish" { c.len() == 2 } else { c.len() == 3 && int(&c.get("to"), 0.0, tile_max(w)) };
    }
    if &*ty == "construction.cancel" { return c.len() == 2 && int(&c.get("tile"), 0.0, tile_max(w)); }
    if &*ty == "construction.set" { return contracts::new_contracts(w) && c.len() == 4 && ["tile", "priority", "crew"].iter().all(|k| c.has(k)) && int(&c.get("tile"), 0.0, tile_max(w)) && int(&c.get("priority"), 0.0, 10.0) && int(&c.get("crew"), 0.0, 24.0); }
    if ty.starts_with("governance.") { return gov::republican_governance(w) && gov::governance_syntax(c); }
    if ty.starts_with("logistics.") { return logistics::logistics_syntax(c, w); }
    if ty.starts_with("settlement.") || ty.starts_with("realm.") { return settlement::settlement_syntax(c, w); }
    if ty.starts_with("society.") { return society_syntax(c); }
    if &*ty == "errand" { let inner = c.get("command"); return settlement_level(w) >= 6.0 && c.len() == 2 && safe_command_type(&inner).is_some_and(|t| ERRANDS.contains(&&*t)) && syntax(&inner, w); }
    if !shape(c) { return false; }
    match &*ty {
        "build" => { let b = c.get("building"); b.is_str() && buildings(w).has(b.as_str()) && building(w, b.as_str()).t("placeable") && int(&c.get("tile"), 0.0, tile_max(w)) }
        "purchase" => int(&c.get("tile"), 0.0, tile_max(w)),
        "tax" => int(&c.get("rate"), 0.0, 20.0),
        "ration" | "conserve" => c.get("enabled").is_bool(),
        "import" => int(&c.get("neighbor"), 0.0, 3.0) && int(&c.get("quantity"), 1.0, 10000.0),
        "release" => int(&c.get("quantity"), 1.0, 1e9),
        "levy" => c.get("accept").is_bool(),
        "diplomacy" => int(&c.get("neighbor"), 0.0, 3.0) && ["gift", "road", "aid"].contains(&c.get("action").as_str()) && c.get("action").is_str(),
        "decide" => (c.get("id").is_str() || int0(&c.get("id"))) && c.get("choice").is_str(),
        "festival" => true,
        _ => false,
    }
}
/// A water parcel can carry a span where, along one axis, the water through it is at most three parcels wide with land at both ends.
fn crossing(w: &W, t: &V) -> bool {
    let map = w.get("map"); let (width, height) = (map.f("width"), map.f("height")); let tiles = map.get("tiles");
    let at = |x: f64, y: f64| if x >= 0.0 && y >= 0.0 && x < width && y < height { Some(tiles.at((y * width + x) as usize)) } else { None };
    [(1.0, 0.0), (0.0, 1.0)].iter().any(|&(dx, dy)| {
        let (mut run, mut ends) = (1, 0);
        for s in [1.0, -1.0] {
            let mut k = 1.0;
            loop {
                match at(t.f("x") + dx * s * k, t.f("y") + dy * s * k) {
                    Some(o) if o.is("terrain", "water") => { run += 1; if run > 3 { return false; } }
                    Some(_) => { ends += 1; break; }
                    None => break,
                }
                k += 1.0;
            }
        }
        ends == 2
    })
}
/// Out of office in a settlement campaign, the family may still build for the town at its own cost (euergetism).
pub fn benefaction(w: &W) -> bool { let a = w.get("authority"); w.t("settlement") && w.t("society") && !(a.t("construct") && a.t("spend")) }
/// Coins a benefactor pays: the work itself and the town's price for its timber and stone.
pub fn benefaction_cost(d: &V) -> f64 { d.f("cost") + MATERIAL_PRICE * (d.f("timber") + d.f("stone")) }
const MATERIAL_PRICE: f64 = 2.0;
const BENEFACTION_CREDIT: f64 = 3.0;
/// Business done at a distance or needing preparation: an envoy, herald or messenger carries it and it takes effect on arrival.
pub const ERRANDS: [&str; 5] = ["realm.people", "realm.rome", "society.negotiate", "diplomacy", "festival"];
pub const MAX_ERRANDS: usize = 6;
fn errand_title(ty: &str) -> (&'static str, &'static str) {
    match ty {
        "realm.people" => ("Envoys set out", "Mounted envoys ride for the border with the town’s words."),
        "realm.rome" => ("A legate leaves for Rome", "He carries the council’s letter to the town’s friends in the city."),
        "society.negotiate" => ("A delegation sets out", "Two councillors ride to the neighbouring town with the draft of an agreement."),
        "diplomacy" => ("A delegation sets out", "Councillors ride to the neighbouring town."),
        _ => ("A festival is proclaimed", "Heralds cry the day in the forum; victims are bought and the tables hired."),
    }
}
/// A messenger arrives. If things have changed since he left (the money spent, the office lost), he comes home with nothing done.
fn errand(w: &W, e: &V) -> R<()> {
    let c = e.get("data").get("command");
    match validate(w, &c)? { Some(issue) => report_s(w, "region", "An errand comes to nothing", &issue.sv("message"), "significant"), None => { apply(w, &c)?; } }
    Ok(())
}
fn removable_work(w: &W, t: &V) -> Option<String> {
    if !t.is("owner", "public") { return None; }
    let b = t.get("building");
    if !b.truthy() {
        return t.t("road").then(|| (if t.is("terrain", "water") { "bridge" } else { "road" }).to_owned());
    }
    let d = building(w, &b.sv("type"));
    (b.f("progress") == 100.0 && !b.t("private") && d.t("placeable") && !matches!(&*d.sv("role"), "forum" | "housing" | "annex" | "necropolis")).then(|| b.sv("type").to_string())
}
fn build_issue(w: &W, c: &V) -> Option<V> {
    let d = building(w, c.get("building").as_str()); let t = w.get("map").get("tiles").getv(&c.get("tile"));
    let auth = w.get("authority"); let own = benefaction(w);
    if !own && (!auth.t("construct") || !auth.t("spend")) { return Some(fail("AUTHORITY", "Your office cannot commission public works.")); }
    if !d.t("placeable") || !int(&d.get("days"), 1.0, 1000.0) || !buildings(w).has(c.get("building").as_str()) || !int(&c.get("tile"), 0.0, tile_max(w)) || !t.truthy() { return Some(fail("BUILDING", "Choose a valid public work and parcel.")); }
    if !t.is("owner", "public") { return Some(fail("OWNERSHIP", if t.is("owner", "sacred") { "Sacred ground cannot be appropriated." } else { "Purchase private land before building." })); }
    let r = d.sv("role");
    if &*r == "bridge" { if !t.is("terrain", "water") || t.t("building") || t.t("road") || !crossing(w, &t) { return Some(fail("TERRAIN", "A bridge spans open water no more than three parcels across, from bank to bank.")); } }
    else if t.is("terrain", "water") || t.t("building") || (&*r == "road" && t.t("road")) { return Some(fail("OCCUPIED", "This parcel is water, occupied, or already has a road.")); }
    if ["quarry", "mine"].contains(&&*r) && !t.is("terrain", "hill") { return Some(fail("TERRAIN", "Extraction works require a hill parcel.")); }
    if &*r == "forester" && !t.is("terrain", "forest") && !adjacent(w, &t).iter().any(|n| n.is("terrain", "forest")) { return Some(fail("TERRAIN", "Woodcutters need woodland.")); }
    if &*r == "landing" && !adjacent(w, &t).iter().any(|n| n.is("terrain", "water")) { return Some(fail("TERRAIN", "A landing needs an adjacent river parcel.")); }
    if (d.t("terrain") && !t.get("terrain").same(&d.get("terrain"))) || (d.t("adjacentTerrain") && !adjacent(w, &t).iter().any(|n| n.get("terrain").same(&d.get("adjacentTerrain")))) { return Some(fail("TERRAIN", "This work requires its declared terrain.")); }
    if let Some((code, message)) = settlement::settlement_build_issue(w, &d, &t) { return Some(fail(code, &message)); }
    if materials_short(w, &d) { return Some(fail("RESOURCES", "Additional commodity stores cannot cover this work.")); }
    if own && society::player_group(w).f("wealth") < benefaction_cost(&d) { return Some(fail("FUNDS", &format!("Out of office you build at your own cost: {} coins from the family purse, materials bought from the town.", num_to_string(benefaction_cost(&d))))); }
    if (!own && w.f("treasury") < d.f("cost")) || w.f("timber") < d.f("timber") || w.f("stone") < d.f("stone") { return Some(fail("RESOURCES", if own { "The town’s yards do not hold the timber and stone to sell you." } else { "The treasury or material stores cannot cover this work." })); }
    if w.f("labor") < 12.0 { return Some(fail("LABOR", "Not enough available labor for another work crew.")); }
    None
}
fn materials_short(w: &W, d: &V) -> bool {
    d.get("materials").or(V::obj()).entries().iter().any(|(k, q)| stock(w, k) < q.n() + if &**k == "timber" { d.f("timber") } else if &**k == "stone" { d.f("stone") } else { 0.0 })
}
fn res_to_issue(r: V) -> Option<V> { if r.t("ok") { None } else { Some(r) } }
pub fn validate(w: &W, c: &V) -> R<Option<V>> {
    let Some(ty) = safe_command_type(c) else { return Ok(Some(fail("MALFORMED", "Commands must be plain data records."))) };
    if ty.starts_with("economy.") { if !eco::economy_syntax(c) { return Ok(Some(fail("MALFORMED", "Invalid frontier economy command."))); } return Ok(res_to_issue(eco::validate_economy_command(w, c)?)); }
    if &*ty == "fire.fight" { if !syntax(c, w) { return Ok(Some(fail("MALFORMED", "Choose a burning parcel."))); } return Ok(fire::fight_issue(w, c).map(|i| fail("FIRE", &i))); }
    if ty.starts_with("governance.") { return Ok(res_to_issue(gov::validate_governance_command(w, c)?)); }
    if ty.starts_with("logistics.") { return Ok(res_to_issue(logistics::validate_logistics_command(w, c)?)); }
    if ty.starts_with("settlement.") || ty.starts_with("realm.") { return Ok(settlement::settlement_issue(w, c)); }
    if ty.starts_with("society.") { return Ok(res_to_issue(society::validate_society_command(w, c)?)); }
    if &*ty == "errand" {
        if !syntax(c, w) { return Ok(Some(fail("MALFORMED", "Only envoys, heralds and messengers carry an errand."))); }
        let inner = c.get("command"); let hash = canonical_hash(&inner)?;
        let sent: Vec<V> = w.get("queue").items().into_iter().filter(|e| e.is("type", "errand")).collect();
        if sent.len() >= MAX_ERRANDS { return Ok(Some(fail("ERRANDS", &format!("{MAX_ERRANDS} messengers are already on the road.")))); }
        for e in &sent { if canonical_hash(&e.get("data").get("command"))? == hash { return Ok(Some(fail("ERRANDS", "A messenger is already on the road with that errand."))); } }
        return validate(w, &inner);
    }
    if !syntax(c, w) { return Ok(Some(fail("MALFORMED", "The command contains an invalid value, is incomplete, or has unexpected fields."))); }
    let auth = w.get("authority");
    Ok(match &*ty {
        "demolish" | "relocate" => {
            if !auth.t("construct") || !auth.t("spend") { return Ok(Some(fail("AUTHORITY", "Only the magistrate may remove public works."))); }
            let id = c.get("tile");
            let Some(key) = removable_work(w, &w.get("map").get("tiles").getv(&id)) else { return Ok(Some(fail("PROJECT", "Choose a completed public work or road."))); };
            if w.get("fires").items().iter().any(|f| f.f("tile") == id.n()) || w.get("queue").items().iter().any(|e| matches!(&*e.sv("type"), "quarter" | "water" | "signal") && e.get("data").f("tile") == id.n()) {
                Some(fail("BUSY", "Wait until the fire or duty here ends."))
            } else if &*ty == "relocate" { build_issue(w, &obj! {"type" => "build", "tile" => c.get("to"), "building" => key}) } else { None }
        }
        "construction.cancel" => {
            if !auth.t("construct") { return Ok(Some(fail("AUTHORITY", "Your current office cannot direct public works."))); }
            let t = w.get("map").get("tiles").getv(&c.get("tile")); let b = t.get("building");
            if !b.truthy() || b.t("private") || b.is("type", "annex") || !t.is("owner", "public") || b.f("progress") == 100.0 { Some(fail("PROJECT", "Choose an unfinished municipal project.")) } else { None }
        }
        "construction.set" => {
            if !auth.t("construct") || !auth.t("spend") { return Ok(Some(fail("AUTHORITY", "Your current office cannot direct public works."))); }
            let t = w.get("map").get("tiles").getv(&c.get("tile")); let b = t.get("building");
            if !b.truthy() || b.t("private") || !t.is("owner", "public") || b.f("progress") == 100.0 { Some(fail("PROJECT", "Choose an unfinished municipal project.")) } else { None }
        }
        "build" => build_issue(w, c),
        "purchase" => {
            let t = w.get("map").get("tiles").getv(&c.get("tile"));
            if !auth.t("spend") || !int(&c.get("tile"), 0.0, tile_max(w)) || !t.truthy() || !t.is("owner", "private") || t.t("building") || t.is("terrain", "field") { Some(fail("OWNERSHIP", "Only vacant private urban parcels offered for sale can be purchased.")) }
            else if w.f("treasury") < 120.0 { Some(fail("FUNDS", "A private parcel costs 120 coins.")) } else { None }
        }
        "tax" => if !auth.t("tax") { Some(fail("AUTHORITY", "Only the sitting magistrate sets the tax.")) } else if !int(&c.get("rate"), 0.0, 20.0) { Some(fail("TAX", "Tax rate must be a whole number between 0 and 20.")) } else { let veto = crate::house::colleague_veto(w, c.f("rate")); if veto.truthy() { Some(fail("VETO", &format!("{}, your colleague in office, forbids so steep a rise. Raise the assessment two points at a time, or bind his house to yours by marriage.", veto.sv("name")))) } else { None } },
        "ration" | "conserve" => if !auth.t("spend") { Some(fail("AUTHORITY", "Your office cannot set public resource policy.")) } else if !c.get("enabled").is_bool() { Some(fail("MALFORMED", "This policy requires true or false.")) } else { None },
        "release" => if !auth.t("spend") || !int(&c.get("quantity"), 1.0, 1e9) || c.f("quantity") > w.f("grain") { Some(fail("GRAIN", "Release a positive quantity actually held in the public granary.")) } else { None },
        "import" => {
            if !auth.t("trade") || !auth.t("spend") || !int(&c.get("neighbor"), 0.0, 3.0) || !int(&c.get("quantity"), 1.0, 10000.0) { return Ok(Some(fail("TRADE", "Choose a community and positive whole grain quantity."))); }
            let n = w.get("neighbors").getv(&c.get("neighbor")); let route = choose_route(w, c.f("neighbor"), c.f("quantity"))?;
            match route {
                None => Some(fail("CAPACITY", "No open route has enough free transport capacity. Build a landing for larger cargoes.")),
                Some(_) if n.f("grain") < c.f("quantity") => Some(fail("STOCK", "The neighboring community does not have that grain.")),
                Some(r) if w.f("treasury") < trade_cost(&n, &r, c.f("quantity")) => Some(fail("FUNDS", "The treasury cannot cover grain and freight.")),
                _ => None,
            }
        }
        "decide" => {
            if (!c.get("id").is_str() && !int0(&c.get("id"))) || !c.get("choice").is_str() { return Ok(Some(fail("DECISION", "Choose an existing petition and response."))); }
            let d = w.get("decisions").find(|d| d.get("id").same(&c.get("id")) && d.f("expires") > w.f("day"));
            if !d.truthy() || !d.get("choices").some(|x| x.get("id").same(&c.get("choice"))) { return Ok(Some(fail("DECISION", "That petition or response is no longer available."))); }
            decision_issue(w, &d, c.get("choice").as_str())?
        }
        "levy" => if !c.get("accept").is_bool() || !auth.t("levy") || w.f("levyDue") <= w.f("day") { Some(fail("LEVY", "There is no pending recruitment demand.")) } else { levy_issue(w, c.t("accept")) },
        "diplomacy" => {
            let a = c.sv("action");
            if !auth.t("spend") || !auth.t("trade") || !int(&c.get("neighbor"), 0.0, 3.0) || !["gift", "road", "aid"].contains(&&*a) { return Ok(Some(fail("DIPLOMACY", "Choose a neighboring community and a valid diplomatic action."))); }
            if &*a == "gift" && w.f("treasury") < 100.0 { Some(fail("FUNDS", "A delegation gift costs 100 coins.")) }
            else if &*a == "road" && (w.f("treasury") < 120.0 || w.f("timber") < 8.0 || w.f("stone") < 12.0) { Some(fail("RESOURCES", "Joint road works need 120 coins, 8 timber and 12 stone.")) }
            else if &*a == "aid" && contracts::new_contracts(w) { regional_aid::regional_aid_issue(w, c.f("neighbor"))? }
            else if &*a == "aid" && w.f("grain") < 200.0 { Some(fail("GRAIN", "Aid requires 200 grain from the public reserve.")) } else { None }
        }
        "festival" => if !auth.t("ritual") || !auth.t("spend") || complete(w, "temple") == 0.0 || w.f("treasury") < 100.0 || w.f("grain") < 120.0 || w.f("day") - w.f("lastFestival") < 90.0 { Some(fail("FESTIVAL", "A festival needs a functioning sanctuary, 100 coins, 120 grain and 90 days between celebrations.")) } else { None },
        _ => Some(fail("UNAVAILABLE", "This action is not currently available.")),
    })
}
pub fn validate_command(w: &W, c: &V) -> R<V> {
    Ok(validate(w, c)?.unwrap_or_else(ok))
}
fn journal(w: &W, c: &V) { w.get("journal").push(obj! {"day" => w.f("day"), "command" => c.clone()}); }
pub fn command(w: &W, c: &V) -> R<V> {
    if inspection_pending(w) { return Ok(fail("inspection", "Finish the inspected day before issuing commands")); }
    if let Some(issue) = validate(w, c)? { return Ok(issue); }
    let c = c.deep_clone();
    let r = apply(w, &c)?; if r.t("ok") { journal(w, &c); } Ok(r)
}
/// Carries out a validated command. The journal is the caller's business: an errand is journalled when sent, not when it lands.
fn apply(w: &W, c: &V) -> R<V> {
    let ty = c.sv("type");
    if ty.starts_with("economy.") { return eco::execute_economy_command(w, c); }
    if &*ty == "fire.fight" { fire::fight_fire(w, c.f("tile")); refresh(w)?; return Ok(ok()); }
    if ty.starts_with("governance.") { return gov::execute_governance_command(w, c); }
    if ty.starts_with("logistics.") { return logistics::execute_logistics_command(w, c); }
    if ty.starts_with("settlement.") || ty.starts_with("realm.") { settlement::execute_settlement_command(w, c)?; refresh(w)?; return Ok(ok()); }
    if ty.starts_with("society.") { let r = society::execute_society_command(w, c)?; if r.t("ok") { logistics::sync_products(w)?; } return Ok(r); }
    match &*ty {
        "errand" => {
            let inner = c.get("command"); let days = crate::realm::errand_days(w, &inner); let (title, text) = errand_title(&inner.sv("type"));
            schedule(w, w.f("day") + days, 2.0, "errand", obj! {"command" => inner, "sent" => w.f("day")}, 0.0);
            report(w, "region", title, &format!("{text} The business will be done in {} days.", num_to_string(days)));
        }
        "demolish" | "relocate" => {
            let tiles = w.get("map").get("tiles");
            let t = tiles.getv(&c.get("tile"));
            let key = removable_work(w, &t).unwrap();
            if t.t("building") {
                for o in tiles.items() { let b = o.get("building"); if b.is("type", "annex") && b.f("of") == t.f("id") { o.set("building", V::Null); } }
                t.set("building", V::Null);
            } else { t.set("road", false); }
            report(w, "construction", "Public work removed", &format!("Parcel {} cleared. No materials were recovered.", num_to_string(t.f("id") + 1.0)));
            refresh(w)?;
            if &*ty == "relocate" { return apply(w, &obj! {"type" => "build", "tile" => c.get("to"), "building" => key}); }
        }
        "construction.cancel" => {
            let t = w.get("map").get("tiles").getv(&c.get("tile")); let d = building(w, &t.get("building").sv("type")); let share = (100.0 - t.get("building").f("progress")) / 100.0;
            let back = |q: f64| (q * share).floor(); let (coin, timber, stone) = (back(d.f_or("cost", 0.0)), back(d.f_or("timber", 0.0)), back(d.f_or("stone", 0.0)));
            w.add("treasury", coin); w.add("timber", timber); w.add("stone", stone);
            logistics::consume_commodity(w, "timber", -timber)?; logistics::consume_commodity(w, "stone", -stone)?;
            for (k, q) in d.get("materials").or(V::obj()).entries() { let q = back(q.n()); add_stock(w, &k, q); logistics::consume_commodity(w, &k, -q)?; }
            let id = t.get("id"); for o in w.get("map").get("tiles").items() { let b = o.get("building"); if b.is("type", "annex") && b.get("of").n() == id.n() { o.set("building", V::Null); } }
            t.set("building", V::Null);
            let mut queue = w.get("queue").filter(|e| !(e.is("type", "construction") && e.get("data").get("tile").n() == id.n())).items();
            queue.sort_by(|a, b| compare_events(a, b).partial_cmp(&0.0).unwrap());
            w.set("queue", V::arr(queue));
            report(w, "construction", &format!("{} cancelled", d.sv("name")), &format!("The unspent share returns: {} coins, {} timber and {} stone.", num_to_string(coin), num_to_string(timber), num_to_string(stone))); refresh(w)?;
        }
        "construction.set" => { let b = w.get("map").get("tiles").getv(&c.get("tile")).get("building"); b.set("priority", c.get("priority")); b.set("crew", c.get("crew")); b.set("funding", "municipal"); refresh(w)?; }
        "build" => {
            let d = building(w, c.get("building").as_str()); let t = w.get("map").get("tiles").getv(&c.get("tile"));
            let own = benefaction(w); let cost = benefaction_cost(&d);
            // A benefactor pays the work from the family purse and buys the materials from the town's yards.
            if own { let a = society::actor(w, &w.get("society").get("player")); society::change_group_wealth(w, &a.get("group"), -cost)?; w.add("treasury", cost - d.f("cost")); a.set("legitimacy", min(100.0, a.f("legitimacy") + BENEFACTION_CREDIT)); }
            else { w.add("treasury", -d.f("cost")); }
            w.add("timber", -d.f("timber")); w.add("stone", -d.f("stone"));
            logistics::consume_commodity(w, "timber", d.f("timber"))?; logistics::consume_commodity(w, "stone", d.f("stone"))?;
            for (k, q) in d.get("materials").or(V::obj()).entries() { add_stock(w, &k, -q.n()); logistics::consume_commodity(w, &k, q.n())?; }
            t.set("building", obj! {"type" => c.get("building"), "progress" => 0, "level" => 1, "condition" => 100, "work" => 0, "required" => d.f("days") * 6.0, "started" => w.f("day"), "private" => false});
            if contracts::new_contracts(w) { let b = t.get("building"); b.set("priority", 0); b.set("crew", 6); b.set("funding", if own { "benefaction" } else { "municipal" }); }
            settlement::place_annexes(w, &d, &t);
            schedule(w, w.f("day") + 1.0, 2.0, "construction", obj! {"tile" => t.get("id")}, 0.0);
            report(w, "construction", &format!("{} commissioned", d.sv("name")), &if own { format!("Your family pays for it: {} coins, pecunia sua. The town will remember the name on the inscription.", num_to_string(cost)) } else { "Materials are committed; a six-person crew begins work.".to_string() }); refresh(w)?;
        }
        "purchase" => { w.add("treasury", -120.0); w.get("cohorts").at(3).add("wealth", 120.0); w.get("map").get("tiles").getv(&c.get("tile")).set("owner", "public"); report(w, "administration", "Land purchased", "A negotiated sale transfers this vacant parcel to the community."); }
        "tax" => w.set("taxRate", c.get("rate")),
        "ration" => { w.set("ration", c.get("enabled")); report(w, "economy", if c.t("enabled") { "Public ration opened" } else { "Public ration suspended" }, "Rations transfer real reserve grain to households at the monthly distribution."); }
        "conserve" => w.set("conserve", c.get("enabled")),
        "release" => release(w, c.f("quantity"), "releases"),
        "festival" => festival(w)?,
        "import" => { depart(w, c.f("neighbor"), c.f("quantity"), "city", None)?; }
        "diplomacy" => diplomacy(w, c.f("neighbor"), c.get("action").as_str())?,
        "levy" => levy(w, c.t("accept"))?,
        "decide" => {
            let d = w.get("decisions").find(|d| d.get("id").same(&c.get("id")));
            resolve_decision(w, &d, c.get("choice").as_str())?;
            let id = d.get("id"); w.set("decisions", w.get("decisions").filter(|x| !x.get("id").same(&id)));
            refresh(w)?;
        }
        _ => {}
    }
    Ok(ok())
}
pub fn release(w: &W, q: f64, key: &str) {
    w.add("grain", -q); w.get("stats").get("grainLedger").add(key, q);
    let cohorts = w.get("cohorts");
    let recipients: Vec<V> = if key == "rations" { cohorts.items().into_iter().filter(|c| c.f("wealth") < c.f("count") * 20.0).collect() } else { cohorts.items() };
    let eligible = if recipients.is_empty() { cohorts.items() } else { recipients };
    let total: f64 = eligible.iter().map(|c| c.f("count")).sum();
    let mut left = q;
    for (i, c) in eligible.iter().enumerate() {
        let share = if i == eligible.len() - 1 { left } else { floor(q * c.f("count") / max(1.0, total)) };
        c.add("inventory", share); left -= share;
    }
    report(w, "economy", "Grain reaches households", &format!("{} units transferred from the public reserve.", num_to_string(q)));
}
fn festival(w: &W) -> R<()> {
    w.add("treasury", -100.0); w.set("lastFestival", w.f("day")); w.set("festivalUntil", w.f("day") + 3.0); release(w, 120.0, "festivals");
    let f = w.get("factions");
    f.at(0).set("support", clamp(f.at(0).f("support") + 6.0, 0.0, 100.0)); f.at(2).set("support", clamp(f.at(2).f("support") + 10.0, 0.0, 100.0));
    for n in w.get("neighbors").items() { n.set("trust", clamp(n.f("trust") + 2.0, 0.0, 100.0)); }
    sched(w, w.f("day") + 3.0, 7.0, "festivalEnd"); refresh(w)?;
    report_s(w, "religion", "The civic feast", "Work pauses for three days. Shared food and visiting delegations strengthen civic ties; no divine favor is measured.", "significant");
    Ok(())
}
fn construction(w: &W, e: &V, allocation: &Option<V>) -> R<()> {
    let tile = e.get("data").get("tile");
    let t = w.get("map").get("tiles").getv(&tile); let b = t.get("building");
    if !b.truthy() || b.f("progress") == 100.0 { return Ok(()); }
    let work = if contracts::new_contracts(w) { allocation.as_ref().map_or(V::Undef, |a| a.getv(&tile)).or_n(0.0) }
        else if w.f("festivalUntil") > w.f("day") { 0.0 }
        else { max(1.0, floor(6.0 * max(0.0, w.f("baseLabor") - w.f("activeLevy") + w.get("society").get("dailyLaborDelta").or_n(0.0)) / max(1.0, w.f("baseLabor")))) };
    b.add("work", work); w.get("stats").add("constructionLabor", work); b.set("progress", min(100.0, floor(b.f("work") * 100.0 / b.f("required"))));
    if b.f("progress") < 100.0 { schedule(w, w.f("day") + 1.0, 2.0, "construction", e.get("data"), 0.0); }
    else {
        let ty = b.sv("type"); let is_road = &*role(w, &ty) == "road";
        if is_road || &*role(w, &ty) == "bridge" { t.set("road", true); t.set("building", V::Null); }
        if !b.t("private") { crate::inscriptions::inscribe(w, &ty, &role(w, &ty), t.f("id")); }
        w.get("stats").add(if b.t("private") { "privateBuildings" } else { "publicBuildings" }, 1.0);
        report(w, "construction", &format!("{} completed", building(w, &ty).sv("name")), "This improvement now serves the community."); refresh(w)?;
        if is_road { private_investment(w)?; }
    }
    Ok(())
}
pub fn choose_route(w: &W, neighbor: f64, q: f64) -> R<Option<V>> {
    if q < 1.0 { return Ok(None); }
    let plan = logistics::regional_plan(w, neighbor, q)?; if !plan.truthy() { return Ok(None); }
    let edge = plan.get("edges").at(0).s();
    let id: f64 = edge[1..edge.find(':').unwrap_or(1)].parse().unwrap_or(f64::NAN);
    let r = w.get("routes").at(id as usize).shallow();
    r.set("travelDays", plan.get("days")); r.set("freight", plan.get("cost")); r.set("plan", plan);
    Ok(Some(r))
}
pub fn trade_cost(n: &V, r: &V, q: f64) -> f64 {
    ceil(q * n.f("price") / 100.0) + r.get("freight").or_n(ceil(q * if r.is("type", "road") { 18.0 } else { 8.0 } / 100.0))
}
fn tenure_owner(w: &W, estate_id: &V) -> V { w.get("society").get("tenures").find(|t| t.get("estate").same(estate_id)).get("owner") }
pub fn visitor_trade(w: &W, neighbor: f64, q: f64, buyer: &V) -> R<V> {
    let estate = w.get("estates").find(|e| tenure_owner(w, &e.get("id")).same(&buyer.get("id")));
    let r = choose_route(w, neighbor, q)?;
    let (true, Some(r)) = (estate.truthy(), r) else { return Ok(V::Null) };
    let cost = trade_cost(&w.get("neighbors").at(neighbor as usize), &r, q); if buyer.f("wealth") < cost { return Ok(V::Null); }
    depart(w, neighbor, q, "market", Some(estate))?;
    Ok(obj! {"quantity" => q, "cost" => cost})
}
fn depart(w: &W, neighbor: f64, q: f64, to: &str, recipient: Option<V>) -> R<bool> {
    let n = w.get("neighbors").at(neighbor as usize);
    let r = choose_route(w, neighbor, q)?.unwrap_or_default();
    let cost = trade_cost(&n, &r, q);
    let estate = if to == "market" {
        recipient.unwrap_or_else(|| { let groups = w.get("society").get("groups"); w.get("estates").find(|e| e.f("owner") == 3.0 && groups.find(|g| g.get("id").same(&tenure_owner(w, &e.get("id")))).f("wealth") > cost + 1000.0) })
    } else { V::Null };
    if to == "market" && !estate.truthy() { return Ok(false); }
    if to == "city" { w.add("treasury", -cost); } else { society::change_group_wealth(w, &tenure_owner(w, &estate.get("id")), -cost)?; }
    n.add("wealth", cost); n.add("grain", -q); w.get("stats").add("tradePaid", cost);
    let id = w.f("nextShipment"); w.set("nextShipment", id + 1.0);
    let s = obj! {"id" => id, "from" => neighbor, "to" => to, "quantity" => q, "arrival" => w.f("day") + r.f("travelDays"), "depart" => w.f("day"), "route" => r.get("id"), "status" => "transit", "commodity" => "grain"};
    if estate.truthy() { s.set("estate", estate.get("id")); }
    w.get("shipments").push(s.clone()); logistics::launch_legacy(w, &s, &r.get("plan"))?;
    schedule(w, s.f("arrival"), 3.0, "arrival", obj! {"id" => id}, 0.0);
    report(w, "region", "Grain contracted", &format!("{} grain leaves {} by {}; arrival in {} days.", num_to_string(q), n.sv("name"), r.sv("type"), num_to_string(r.f("travelDays"))));
    Ok(true)
}
fn arrival(w: &W, e: &V) -> R<()> {
    let id = e.get("data").get("id");
    let s = w.get("shipments").find(|s| s.get("id").same(&id)); if !s.truthy() || !s.is("status", "transit") { return Ok(()); }
    if !logistics::step_legacy(w, &s)? { s.set("arrival", logistics::legacy_next_day(w, &s)); schedule(w, s.f("arrival"), 3.0, "arrival", obj! {"id" => s.get("id")}, 0.0); return Ok(()); }
    if !w.get("logistics").get("legacy").get(&s.s_id()).truthy() && w.is("weather", "storm") && w.get("routes").getv(&s.get("route")).is("type", "river") && !s.t("delayed") {
        s.set("delayed", true); s.set("arrival", w.f("day") + 5.0); schedule(w, s.f("arrival"), 3.0, "arrival", obj! {"id" => s.get("id")}, 0.0);
        report(w, "region", "River convoy delayed", "Storm conditions force a convoy to shelter for five days."); return Ok(());
    }
    s.set("status", "arrived"); w.get("stats").add("imported", s.f("quantity"));
    if s.is("to", "city") { w.add("grain", s.f("quantity")); w.get("stats").get("grainLedger").add("imports", s.f("quantity")); }
    else { w.get("estates").at(s.f_or("estate", 0.0) as usize).add("grain", s.f("quantity")); }
    report(w, "region", "Convoy safely arrived", &format!("{} grain delivered to {}", num_to_string(s.f("quantity")), if s.is("to", "city") { "the public granary." } else { "private market stores." }));
    Ok(())
}
impl V { pub fn s_id(&self) -> Rc<str> { self.get("id").s() } }
fn weather(w: &W) {
    let year = floor(w.f("day") / 360.0); let anomaly = roll(w, "climate", &V::from(year), 61.0) - 30.0;
    w.set("climateMemory", clamp(trunc((w.f("climateMemory") * 2.0 + anomaly) / 3.0), -25.0, 25.0));
    let climate = w.get("options").sv("climate");
    let bias = match &*climate { "dry" => -38.0, "wet" => 12.0, _ => 0.0 };
    // A drought or a wet year is a departure from what the country is used to: dry country has them oftener, not every year.
    // Rules before settlement-v6 keep their reckoning, where a dry climate was a drought every year.
    let memory = w.f("climateMemory");
    if crate::settlement::settlement_level(w) >= 6.0 {
        let lean = if bias < 0.0 { 4.0 } else if bias > 0.0 { -4.0 } else { 0.0 };
        w.set("weather", if memory <= lean - 10.0 { "dry" } else if memory >= lean + 10.0 { "rain" } else { "fair" });
        w.set("harvestForecast", clamp(100.0 + memory + bias - if w.is("weather", "dry") { 12.0 } else { 0.0 }, 40.0, 125.0));
    } else {
        w.set("harvestForecast", clamp(100.0 + memory + bias, 40.0, 125.0));
        w.set("weather", if w.f("harvestForecast") < 82.0 { "dry" } else if w.f("harvestForecast") > 112.0 { "rain" } else { "fair" });
    }
    let hf = w.f("harvestForecast");
    if roll(w, "storm", &V::from(year), 11.0) == 0.0 && !w.is("weather", "dry") { w.set("weather", "storm"); }
    let dry = w.is("weather", "dry");
    report_s(w, "agriculture", if dry { "A dry growing season" } else { "The growing season" }, &format!("Farmers estimate a {}% harvest. This is a regional outlook and may change.", num_to_string(hf)), if dry { "significant" } else { "info" });
    sched(w, (year + 1.0) * 360.0 + 1.0, 1.0, "weather");
}
fn harvest(w: &W, regional: bool) -> R<()> {
    let h = logistics::harvest_crops(w)?; let (total, tax, labor) = (h.f("total"), h.f("tax"), h.f("labor"));
    let hh = w.get("stats").get("harvestHistory");
    hh.push(obj! {"day" => w.f("day"), "quantity" => total, "forecast" => w.f("harvestForecast"), "labor" => labor}); if hh.len() > 120 { hh.shift(); }
    if regional { for n in w.get("neighbors").items() {
        let q = floor(n.f("population") * 9.0 * w.f("harvestForecast") / 100.0); n.add("grain", q); w.get("stats").add("regionalProduced", q); n.set("price", clamp(180.0 - floor(n.f("grain") / 150.0), 75.0, 240.0));
    } }
    let (larder, short) = crate::town_supply::larder_note(w);
    report_s(w, "agriculture", "Harvest gathered", &format!("{} grain from twenty estates; {} paid into the civic reserve. Labor available: {}%.{larder}", num_to_string(total), num_to_string(tax), num_to_string(labor)), if short { "urgent" } else if total < 15000.0 { "significant" } else { "info" });
    sched(w, w.f("day") + 360.0, 2.0, "harvest");
    Ok(())
}
pub fn private_stock(w: &W) -> f64 { w.get("estates").sum(|e| e.f("grain")) }
pub fn buy_food(w: &W, c: &V, q: f64, settlements: &V) -> R<f64> {
    if q == 0.0 { return Ok(0.0); }
    let estates = w.get("estates").items();
    let keep = crate::contracts::new_contracts(w); let quantities = society::allocate(q, &estates.iter().map(|e| if keep { max(0.0, e.f("grain") - e.f("seed")) } else { e.f("grain") }).collect::<Vec<_>>());
    let mut sales: Vec<(V, f64)> = Vec::new();
    for (i, e) in estates.iter().enumerate() { let n = quantities[i]; e.add("grain", -n); if n != 0.0 { sales.push((tenure_owner(w, &e.get("id")), n)); } }
    let cost = ceil(q * w.f("price") / 100.0); c.add("wealth", -cost);
    if cost != 0.0 { let shares = society::allocate(cost, &sales.iter().map(|s| s.1).collect::<Vec<_>>()); for (i, s) in sales.iter().enumerate() { settlements.push(obj! {"owner" => s.0.clone(), "cost" => shares[i]}); } }
    Ok(q)
}
fn households(w: &W) -> R<()> {
    let markets = complete(w, "market"); let settlements = arr![];
    society::reconcile_society(w)?;
    let groups = w.get("society").get("groups");
    let artisan = groups.find(|g| g.f("cohort") == 2.0);
    for e in w.get("estates").items() {
        let owner = groups.find(|g| g.get("id").same(&tenure_owner(w, &e.get("id"))));
        let paid = if owner.same(&artisan) { 0.0 } else { min(owner.f("wealth"), e.f("labor") * 2.0) };
        if paid != 0.0 { society::change_group_wealth(w, &owner.get("id"), -paid)?; society::change_group_wealth(w, &artisan.get("id"), paid)?; w.get("society").get("ledger").add("fees", paid); }
    }
    if contracts::new_contracts(w) { return society_food::household_food_market(w, markets, complete(w, "well")); }
    if w.t("ration") && w.f("grain") > 0.0 { release(w, min(w.f("grain"), w.f("population") * 2.0), "rations"); }
    let mut cohorts = w.get("cohorts").items(); cohorts.reverse();
    for c in cohorts {
        let count = c.f("count"); let id = c.f("id");
        let need = count * 3.0;
        let wage = if id == 0.0 { floor(count * if markets != 0.0 { 204.0 } else { 180.0 } / 100.0) } else if id == 1.0 { count } else if id == 2.0 { count * 5.0 } else { count * 15.0 };
        c.add("wealth", floor(wage * max(50.0, 100.0 - floor(w.f("activeLevy") * 100.0 / max(1.0, w.f("baseLabor")))) / 100.0));
        let due = floor(count * w.f("taxRate") / 20.0); let tax = min(c.f("wealth"), due); c.add("wealth", -tax); w.add("treasury", tax); w.get("stats").add("taxCollected", tax);
        let mut fed = min(need, c.f("inventory")); c.add("inventory", -fed);
        let missing = need - fed; let afford = floor(c.f("wealth") * 100.0 / w.f("price"));
        let mut purchase = minn(&[missing, afford, private_stock(w)]);
        if purchase < missing && private_stock(w) > purchase {
            let borrowed = min(ceil((missing - purchase) * w.f("price") / 100.0), max(0.0, count * 8.0 - c.f("debt")));
            c.add("debt", borrowed); c.add("wealth", borrowed);
            purchase = minn(&[missing, floor(c.f("wealth") * 100.0 / w.f("price")), private_stock(w)]);
        }
        fed += buy_food(w, &c, purchase, &settlements)?; w.get("stats").add("consumed", fed);
        let access = if need != 0.0 { floor(fed * 100.0 / need) } else { 100.0 };
        c.set("food", floor((c.f("food") + access * 2.0) / 3.0));
        if c.f("debt") != 0.0 && c.f("wealth") > count * 5.0 { let pay = min(c.f("debt"), floor(c.f("wealth") / 10.0)); c.add("wealth", -pay); c.add("debt", -pay); w.get("cohorts").at(3).add("wealth", pay); }
        if c.f("debt") != 0.0 { c.add("debt", min(floor(c.f("debt") / 100.0), max(0.0, count * 32.0 - c.f("debt")))); }
        c.set("health", clamp(c.f("health") + if c.f("food") >= 85.0 { 1.0 } else { -3.0 } + if complete(w, "well") != 0.0 { 1.0 } else { -2.0 }, 10.0, 100.0));
        if c.f("food") < 35.0 && c.f("count") > 5.0 { let leaving = max(1.0, floor(c.f("count") / 100.0)); c.add("count", -leaving); report_s(w, "population", "Households leave", &format!("Persistent hunger drives {} residents away.", num_to_string(leaving)), "urgent"); }
    }
    settle_payments(w, &settlements)?;
    w.set("health", floor(w.get("cohorts").sum(|c| c.f("health") * c.f("count")) / max(1.0, w.f("population"))));
    Ok(())
}
/// Settle market payments grouped by owner in first-seen order (JS `Map` iteration).
pub fn settle_payments(w: &W, settlements: &V) -> R<()> {
    let mut payments: Vec<(V, f64)> = Vec::new();
    for s in settlements.items() { let o = s.get("owner"); match payments.iter_mut().find(|(k, _)| k.same_zero(&o)) { Some(p) => p.1 += s.f("cost"), None => payments.push((o, s.f("cost"))) } }
    for (owner, cost) in payments { society::change_group_wealth(w, &owner, cost)?; }
    Ok(())
}
/// Owners build when the town is crowded. Where its content says that lots were allotted (`settling`, in days), a family
/// with the means also builds on its own lot once in that period, however much room the older houses have.
fn settling_due(w: &W) -> bool {
    let days = w.get("content").get("scenarios").get(&w.get("options").sv("scenario")).get("initial").get("settling").or_n(0.0);
    days > 0.0 && w.f("day") % days == 0.0
}
pub fn private_investment(w: &W) -> R<()> {
    w.add("privateReviews", 1.0);
    let landed = w.get("cohorts").at(3);
    let crowded = w.f("population") * 100.0 >= w.f("housing") * 85.0;
    if !crowded && !settling_due(w) || w.f("labor") < 24.0 || landed.f("wealth") < 400.0 { return Ok(()); }
    let tiles = w.get("map").get("tiles");
    if tiles.some(|t| { let b = t.get("building"); b.t("private") && b.f("progress") < 100.0 }) { return Ok(()); }
    let mut starts = Vec::new();
    for t in tiles.items() { let b = t.get("building"); if b.truthy() && &*role(w, &b.sv("type")) == "forum" && b.f("progress") == 100.0 && b.f("condition") >= 25.0 { starts.push(t.f("id") as usize); starts.extend(adjacent(w, &t).iter().map(|n| n.f("id") as usize)); } }
    let map = w.get("map");
    let reached = tg::connected_roads(&map, &starts);
    let t = tiles.find(|t| t.is("owner", "private") && t.is("terrain", "grass") && !t.t("building") && !t.t("road") && tg::has_road_access(&map, t.f("id") as usize, &reached));
    let d = building(w, "housing"); let auth = w.get("authority");
    if !t.truthy() || !int(&d.get("days"), 1.0, 1000.0) || !auth.t("spend") || !auth.t("trade") || landed.f("wealth") < d.f("cost") || w.f("timber") < d.f("timber") || w.f("stone") < d.f("stone") || materials_short(w, &d)
        || (d.t("terrain") && !d.get("terrain").same(&t.get("terrain"))) || (d.t("adjacentTerrain") && !adjacent(w, &t).iter().any(|n| n.get("terrain").same(&d.get("adjacentTerrain")))) { return Ok(()); }
    w.add("timber", -d.f("timber")); w.add("stone", -d.f("stone")); logistics::consume_commodity(w, "timber", d.f("timber"))?; logistics::consume_commodity(w, "stone", d.f("stone"))?;
    landed.add("wealth", -d.f("cost")); w.add("treasury", d.f("cost")); w.get("stats").add("privateMaterialSales", d.f("cost"));
    for (k, q) in d.get("materials").or(V::obj()).entries() { add_stock(w, &k, -q.n()); logistics::consume_commodity(w, &k, q.n())?; }
    t.set("building", obj! {"type" => "housing", "progress" => 0, "level" => 1, "condition" => 100, "work" => 0, "required" => d.f("days") * 6.0, "started" => w.f("day"), "private" => true});
    schedule(w, w.f("day") + 1.0, 2.0, "construction", obj! {"tile" => t.get("id")}, 0.0); refresh(w)?;
    report(w, "population", "A private courtyard takes shape", if crowded { "Crowding and road access draw private investment. Municipal timber and stone must be bought." } else { "A family builds on the lot allotted to it, now that a street reaches it. It buys timber and stone from the town." });
    Ok(())
}
fn maintenance(w: &W) {
    let tiles = w.get("map").get("tiles");
    let structures = tiles.count(|t| !t.is("owner", "private") && t.get("building").f("progress") == 100.0) as f64;
    let options = w.get("options");
    let wear = if options.has("fiscalRevision") {
        let level = if options.has("difficulty") { options.sv("difficulty") } else { "normal".into() };
        floor(w.f("population") / crate::data::get("CIVIC_COSTS").get("residentsPerCoin").f(&level))
    } else { 0.0 };
    let upkeep = wear + 8.0 + structures * 3.0 + floor(tiles.count(|t| t.t("road")) as f64 / 8.0);
    let paid = w.f("treasury") >= upkeep;
    if paid { w.add("treasury", -upkeep); w.get("stats").add("maintenancePaid", upkeep); }
    for t in tiles.items() { let b = t.get("building"); if b.f("progress") == 100.0 { b.set("condition", clamp(b.f("condition") + if t.is("owner", "private") { 1.0 } else if paid { 2.0 } else { -2.0 }, 0.0, 100.0)); } }
    for r in w.get("routes").items() { r.set("condition", clamp(r.f("condition") + if paid { 1.0 } else { -1.0 }, 10.0, 100.0)); }
    if !paid && w.f("day") % 90.0 == 0.0 { report_s(w, "construction", "Maintenance deferred", "Without coin for repairs public structures and trade roads are deteriorating.", "significant"); }
}
pub fn add_decision(w: &W, kind: &str, title: &str, text: &str, choices: V, days: f64) {
    let decisions = w.get("decisions");
    if decisions.some(|d| d.is("kind", kind)) || (kind != "levy" && decisions.len() >= 4) || w.get("petitionHistory").get(kind).or_n(-1000.0) > w.f("day") - 180.0 { return; }
    let n = w.f("nextDecision"); w.set("nextDecision", n + 1.0);
    let d = obj! {"id" => format!("petition-{}", num_to_string(n)), "kind" => kind, "title" => title, "text" => text, "choices" => choices, "expires" => w.f("day") + days};
    decisions.push(d.clone()); w.get("petitionHistory").set(kind, w.f("day"));
    schedule(w, d.f("expires"), 6.0, "decisionExpire", obj! {"id" => d.get("id")}, 0.0);
    report_s(w, "politics", title, text, "significant");
}
pub fn choice(id: &str, label: &str, description: &str) -> V { obj! {"id" => id, "label" => label, "description" => description} }
fn support(w: &W, i: usize, d: f64) { let f = w.get("factions").at(i); f.set("support", clamp(f.f("support") + d, 0.0, 100.0)); }
fn expire_decision(w: &W, id: &V) -> R<()> {
    let d = w.get("decisions").find(|d| d.get("id").same(id)); if !d.truthy() || d.f("expires") > w.f("day") { return Ok(()); }
    if d.is("kind", "levy") && w.f("levyDue") > 0.0 { levy(w, false)?; }
    else {
        let message = if w.get("options").has("fiscalRevision") {
            let table = crate::data::get("CIVIC_COSTS");
            let row = table.get("petitions").get(&d.sv("kind"));
            let terms = if row.truthy() { row } else { table.get("defaults") };
            let faction = w.get("factions").at(terms.at(0).n() as usize);
            let loss = terms.at(1).n().min(faction.f("support"));
            let cost = terms.at(2).n();
            let paid = cost.min(w.f("treasury"));
            faction.add("support", -loss);
            w.add("treasury", -paid);
            w.get("stats").add("emergencyPaid", paid);
            let mut text = format!("{}. {} lost {} support.", d.sv("title"), faction.sv("name"), loss);
            if cost > 0.0 {
                text.push_str(&format!(" The treasury paid {} of {} coins for {}.", paid, cost, terms.at(3).s()));
            }
            text
        } else {
            support(w, 0, -2.0);
            format!("{} has expired; the petitioners remember.", d.sv("title"))
        };
        report(w, "politics", "A petition goes unanswered", &message);
        if w.get("settlement").has("world") { settlement_world::expire_world_decision(w, &d); }
    }
    let did = d.get("id"); w.set("decisions", w.get("decisions").filter(|x| !x.get("id").same(&did)));
    Ok(())
}
fn petitions(w: &W) -> R<()> {
    let district = district_size(w) > 0.0;
    let late = floor((w.f("day") - 1.0) / 360.0) % 2.0 == 1.0;
    let season = if late { 240.0 } else { 90.0 };
    let feast_due = !district || ((w.f("day") - 1.0) % 360.0 + 1.0 == season && w.f("grain") >= w.f("population") * 3.0);
    let pressure = if district {
        w.get("logistics").get("deposits").items().iter().any(|d| d.is("commodity", "timber") && d.f("capacity") > 0.0 && d.f("remaining") * 4.0 < d.f("capacity"))
    } else { w.get("deposits").f("timber") < 1000.0 };
    for d in w.get("decisions").items() { if d.f("expires") <= w.f("day") { expire_decision(w, &d.get("id"))?; } }
    if w.get("cohorts").at(0).f("debt") > 150.0 { add_decision(w, "debt", "A plea from indebted households", "Laboring families report rising debts. Their grain needs and ability to pay are not the same.", arr![
        choice("relief", "Fund debt relief · 180 coins", "Pay creditors, reduce poor households’ debt by up to 180 and restore common support; landed patrons resent intervention."),
        choice("defer", "Leave contracts untouched", "No public cost; common households lose support and debts continue.")], 90.0); }
    if (!district || !w.t("ration")) && (if crate::settlement::settlement_level(w) >= 6.0 { w.is("weather", "dry") } else { w.f("harvestForecast") < 85.0 }) { add_decision(w, "harvest", "Farmers ask for a reserve policy", "The dry outlook threatens both local farms and neighboring reserves.", arr![
        choice("ration", "Open the civic ration", "Monthly grain distributions use the actual public reserve."), choice("watch", "Watch the stores", "Keep the reserve intact; households must continue to purchase their own grain.")], 90.0); }
    if feast_due && w.f("day") - w.f("lastFestival") >= 180.0 && complete(w, "temple") != 0.0 {
        let (title, body) = if !district { ("A feast for the community", "The priesthood asks for a civic gathering with shared food and visiting neighbors.") }
            else if late { ("The last sheaf", "With the sheaves in, the reapers ask to share a table with the families who hired them.") }
            else { ("A feast before reaping", "The priests ask for bread and three days of games. Can the stores spare it before harvest?") };
        add_decision(w, "festival", title, body, arr![
        choice("fund", "Fund the feast · 100 coins, 120 grain", "Three days away from work, food distributed and improved regional ties."), choice("postpone", "Postpone this season", "Preserve resources; the priesthood loses some confidence.")], 90.0); }
    if (w.f("pasture") < 60.0 || pressure) && (!district || !w.t("conserve")) { add_decision(w, "woodland", "Commons under pressure", "Woodcutters and herders are drawing down the same landscape.", arr![
        choice("protect", "Protect woodland and grazing", "Slower timber extraction, faster woodland and pasture recovery."), choice("work", "Keep existing access", "Protect current output, but do not arrest ecological depletion.")], 90.0); }
    if w.f("population") > w.f("housing") * 95.0 / 100.0 { add_decision(w, "crowding", "Room for new households", "Households are crowded. Private builders need serviced land, materials and capital.", arr![
        choice("credit", "Offer a building credit · 120 coins", "A public grant to prospective private builders; road access remains necessary."), choice("wait", "Let owners invest", "No public expenditure; building remains autonomous.")], 90.0); }
    Ok(())
}
fn decision_issue(w: &W, d: &V, c: &str) -> R<Option<V>> {
    let kind = d.sv("kind"); let auth = w.get("authority");
    if &*kind == "harvest" && c == "ration" { return validate(w, &obj! {"type" => "ration", "enabled" => true}); }
    if &*kind == "woodland" && c == "protect" { return validate(w, &obj! {"type" => "conserve", "enabled" => true}); }
    if &*kind == "levy" { return Ok(if !auth.t("levy") { Some(fail("AUTHORITY", "Your office cannot decide recruitment.")) } else { levy_issue(w, c == "accept") }); }
    if settlement_story::is_story_petition(&kind) { return settlement_story::story_decision_issue(w, d, c); }
    if settlement_world::is_world_petition(&kind) { return settlement_world::world_decision_issue(w, d, c); }
    if crate::realm::is_realm_petition(&kind) { return Ok(crate::realm::realm_decision_issue(w, d, c)); }
    if ["relief", "fund", "credit"].contains(&c) && !auth.t("spend") { return Ok(Some(fail("AUTHORITY", "Your office cannot commit public funds."))); }
    if &*kind == "debt" && c == "relief" && w.f("treasury") < 180.0 { return Ok(Some(fail("FUNDS", "Debt relief requires 180 coins."))); }
    if &*kind == "crowding" && c == "credit" && w.f("treasury") < 120.0 { return Ok(Some(fail("FUNDS", "A building credit requires 120 coins."))); }
    if &*kind == "festival" && c == "fund" { return validate(w, &obj! {"type" => "festival"}); }
    if living::LIVING_PETITIONS.iter().any(|(k, _)| *k == &*kind) { return living::living_decision_issue(w, d, c); }
    Ok(None)
}
fn resolve_decision(w: &W, d: &V, c: &str) -> R<()> {
    match &*d.sv("kind") {
        "levy" => levy(w, c == "accept")?,
        "debt" => if c == "relief" {
            let co = w.get("cohorts"); let p = min(180.0, co.at(0).f("debt"));
            w.add("treasury", -180.0); co.at(0).add("debt", -p); co.at(3).add("wealth", p); co.at(0).add("wealth", 180.0 - p); support(w, 0, 8.0); support(w, 1, -4.0);
        } else { support(w, 0, -5.0) },
        "festival" => if c == "fund" { festival(w)? } else { support(w, 2, -5.0) },
        "harvest" => if c == "ration" { w.set("ration", true) },
        "woodland" => if c == "protect" { w.set("conserve", true) },
        "requisition" | "tributum" | "colonists" | "frumentum" => living::resolve_living_decision(w, d, c)?,
        "crowding" => if c == "credit" { w.add("treasury", -120.0); w.get("cohorts").at(3).add("wealth", 120.0); private_investment(w)?; },
        k if crate::realm::is_realm_petition(k) => crate::realm::resolve_realm_decision(w, d, c)?,
        k if settlement_world::is_world_petition(k) => settlement_world::resolve_world_decision(w, d, c)?,
        k if settlement_story::is_story_petition(k) => settlement_story::resolve_story_decision(w, d, c)?,
        _ => {}
    }
    let label = d.get("choices").find(|x| x.is("id", c)).sv("label");
    report(w, "politics", "The council answers", &format!("{}: {}.", d.sv("title"), label));
    Ok(())
}
fn diplomacy(w: &W, id: f64, action: &str) -> R<()> {
    let n = w.get("neighbors").at(id as usize);
    if action == "aid" && contracts::new_contracts(w) {
        regional_aid::dispatch_regional_aid(w, id)?;
        report(w, "region", &format!("Aid dispatched to {}", n.sv("name")), "Two hundred grain leaves the civic reserve as paid regional cargo. The recipient receives grain and diplomatic credit only on actual arrival.");
        return Ok(());
    }
    if action == "gift" { w.add("treasury", -100.0); n.add("wealth", 100.0); n.set("trust", clamp(n.f("trust") + 10.0, 0.0, 100.0)); }
    if action == "aid" { w.add("grain", -200.0); w.get("stats").get("grainLedger").add("aid", 200.0); n.add("grain", 200.0); n.set("trust", clamp(n.f("trust") + 15.0, 0.0, 100.0)); }
    if action == "road" {
        w.add("treasury", -120.0); w.add("timber", -8.0); w.add("stone", -12.0); logistics::consume_commodity(w, "timber", 8.0)?; logistics::consume_commodity(w, "stone", 12.0)?;
        let r = w.get("routes").at(id as usize); r.add("capacity", 250.0); r.set("travelDays", max(2.0, r.f("travelDays") - 1.0)); r.set("condition", 100); n.set("trust", clamp(n.f("trust") + 5.0, 0.0, 100.0));
    }
    let m = n.get("memories"); m.push(obj! {"day" => w.f("day"), "action" => action}); if m.len() > 20 { m.shift(); }
    report(w, "region", &format!("An agreement with {}", n.sv("name")), match action { "road" => "Joint repair increases road capacity and shortens freight journeys.", "aid" => "Two hundred grain leaves the civic reserve to assist a real neighboring community.", _ => "A delegation brings a gift and improves trust." });
    Ok(())
}
fn levy_issue(w: &W, accept: bool) -> Option<V> {
    if let Some(i) = gov::governance_levy_issue(w, accept) { return Some(i); }
    if accept && w.f("grain") < 200.0 { return Some(fail("GRAIN", "Recruitment requires 200 grain to supply departing men.")); }
    if !accept && w.f("treasury") < 200.0 { return Some(fail("FUNDS", "Refusing recruitment requires a 200-coin negotiated contribution.")); }
    None
}
fn levy(w: &W, accept: bool) -> R<()> {
    if accept && gov::republican_governance(w) { gov::depart_dilectus(w)?; }
    else if accept {
        let works = maritime::works_count(w);
        let mut men = floor(w.f("baseLabor") / 5.0 * w.get("logistics").path(&["strategic", "militaryDemandBp"]).or_n(10000.0) / 10000.0);
        if works.get("barracks").truthy() { men = floor(men * maritime::levy_share_bp(&works) / 10000.0); }
        w.set("activeLevy", min(w.f("baseLabor"), max(12.0, men))); w.get("stats").add("levied", w.f("activeLevy"));
        w.add("grain", -200.0); w.get("stats").get("grainLedger").add("aid", 200.0); w.get("stats").add("grainExported", 200.0);
        sched(w, w.f("day") + 180.0, 0.0, "returnLevy");
        report_s(w, "politics", "Men called away", &format!("{} workers leave for 180 days with 200 grain. Harvest and construction must share the remaining labor.", num_to_string(w.f("activeLevy"))), "urgent");
    } else {
        let contribution = min(w.f("treasury"), 200.0); w.add("treasury", -contribution); support(w, 1, -12.0);
        let r0 = w.get("routes").at(0); r0.set("closedUntil", max(r0.f("closedUntil"), w.f("day") + 120.0));
        for n in w.get("neighbors").items() { n.set("trust", clamp(n.f("trust") - 5.0, 0.0, 100.0)); }
        report_s(w, "politics", "A costly exemption", "The town pays a contribution and loses standing; road access remains restricted.", "significant");
    }
    w.set("levyDue", 0); w.set("decisions", w.get("decisions").filter(|d| !d.is("kind", "levy"))); refresh(w)
}
fn boundary(w: &W) -> R<()> {
    let day = w.f("day");
    let id = roll(w, "boundary-route", &V::from(day), 4.0); let r = w.get("routes").at(id as usize);
    r.set("closedUntil", day + 90.0); w.set("disruptionUntil", day + 90.0);
    let content = get_content(w); let office = content.get("scenarios").get(&w.get("options").sv("scenario")).sv("office");
    let nname = w.get("neighbors").at(id as usize).sv("name");
    if contracts::new_contracts(w) && !content.get("offices").get(&office).get("capabilities").includes_str("levy") {
        report_s(w, "region", "Regional transport disruption", &format!("The {nname} road is restricted for ninety days. The local grain delegation cannot recruit troops or negotiate a colonial exemption. This recurring transport pressure is a gameplay assumption."), "significant");
    } else {
        w.set("levyDue", day + 45.0);
        let recorded = gov::dated_latin_obligation(w) && day == 90.0;
        let title = if recorded { "Fregellae’s recorded pledge, 209 BCE".to_string() } else { "A recruitment demand from Rome".to_string() };
        let text = if recorded { "Livy 27.9–10 places Fregellae among the eighteen Latin colonies continuing support; Marcus Sextilius speaks for them. This campaign lets the community administer that obligation. The request’s 90th game day, 200-grain contribution and 180-day service are authored; choosing exemption creates a local departure from the recorded pledge.".to_string() } else { format!("Regional military preparations restrict the {nname} road. The town must supply men and grain or negotiate an expensive exemption.") };
        add_decision(w, "levy", &title, &text, arr![
            choice("accept", "Supply the dilectus · 200 grain", if gov::republican_governance(w) { "Dispatch a registered eligible contingent; its local labor returns after 180 game days." } else { "Lose one fifth of the available labor force for 180 days." }),
            choice("refuse", "Negotiate exemption · 200 coins", "Avoid labor loss; council confidence and regional trust suffer.")], 45.0);
    }
    sched(w, day + if w.is("historyMode", "chronology") { 720.0 } else { 660.0 + roll(w, "boundary-interval", &V::from(day), 121.0) }, 0.0, "boundary");
    Ok(())
}
fn hazard(w: &W) -> R<()> {
    let day = w.f("day");
    let (water, care, watch) = (complete(w, "well") != 0.0, complete(w, "clinic") != 0.0, complete(w, "firewatch") != 0.0);
    let risk = if w.is("weather", "dry") { 35.0 } else { 18.0 } + if water { 0.0 } else { 30.0 } + if w.f("population") > w.f("housing") { 15.0 } else { 0.0 };
    if roll(w, "hazard", &V::from(day), 100.0) < risk {
        w.get("stats").add("hazards", 1.0);
        let ledger = w.get("stats").get("grainLedger");
        if w.is("weather", "rain") || w.is("weather", "storm") {
            let lost = min(w.f("grain"), floor(w.f("grain") / 30.0)); w.add("grain", -lost); w.get("stats").add("losses", lost); ledger.add("losses", lost);
            for r in w.get("routes").items() { if r.is("type", "river") { r.set("closedUntil", day + 15.0); } }
            report_s(w, "environment", "Flooded stores and swollen water", &format!("{} public grain spoiled. River departures pause for fifteen days.", num_to_string(lost)), "significant");
        } else if roll(w, "hazard-kind", &V::from(day), 2.0) == 0.0 {
            let homes: Vec<V> = w.get("map").get("tiles").items().into_iter().filter(|t| t.get("building").is("type", "housing")).collect();
            if fire::has_spatial_fire(w) { if !homes.is_empty() { fire::ignite(w, homes[roll(w, "fire-home", &V::from(day), homes.len() as f64) as usize].f("id")); } sched(w, day + 90.0, 5.0, "hazard"); return Ok(()); }
            if !homes.is_empty() { let t = &homes[roll(w, "fire-home", &V::from(day), homes.len() as f64) as usize]; let b = t.get("building"); b.set("condition", max(0.0, b.f("condition") - if watch { 8.0 } else if water { 20.0 } else { 40.0 })); }
            let lost = min(w.f("grain"), if watch { 5.0 } else { 25.0 }); w.add("grain", -lost); w.get("stats").add("losses", lost); ledger.add("losses", lost);
            report_s(w, "environment", "Fire in a courtyard", if water { "A nearby well limits the damage, but repairs will be needed." } else { "Dry timber and distant water allow flames to damage a home." }, "significant");
        } else {
            for c in w.get("cohorts").items() { c.set("health", max(10.0, c.f("health") - if care { 3.0 } else if water { 7.0 } else { 14.0 })); }
            report_s(w, "population", "Fever among households", if care { "Charitable care limits illness." } else { "Food stress, crowding and water access shape recovery; a care house could limit harm." }, "significant");
        }
    }
    sched(w, day + 90.0, 5.0, "hazard");
    Ok(())
}
fn month(w: &W, regional: bool) -> R<()> {
    let stock = private_stock(w); let demand = w.f("population") * 36.0;
    let target = clamp(70.0 + floor(demand * 65.0 / max(2000.0, stock + 3500.0)), 85.0, 400.0);
    let old = w.f("price"); w.set("price", floor((w.f("price") + target) / 2.0));
    if w.f("price") > 180.0 && old <= 180.0 { report_s(w, "economy", "Grain is becoming dear", "Stocks and purchasing power are driving prices upward.", "significant"); }
    households(w)?;
    if regional { for n in w.get("neighbors").items() { let meals = min(n.f("grain"), floor(n.f("population") / 3.0)); n.add("grain", -meals); w.get("stats").add("regionalConsumed", meals); n.set("price", clamp(180.0 - floor(n.f("grain") / 150.0), 75.0, 240.0)); } }
    if private_stock(w) < w.f("population") * 12.0 {
        for n in w.get("neighbors").items() {
            let q = min(350.0, n.f("grain")); let r = choose_route(w, n.f("id"), q)?;
            if let Some(r) = r { if q > 0.0 && w.get("cohorts").at(3).f("wealth") > trade_cost(&n, &r, q) + 1000.0 { depart(w, n.f("id"), q, "market", None)?; break; } }
        }
    }
    let crowded = max(0.0, w.f("grain") - crate::town_supply::town_supply(w).map_or(f64::INFINITY, |s| s.room));
    let loss = floor(w.f("grain") / if complete(w, "granary") != 0.0 { 1000.0 } else { 100.0 }) + floor(crowded / 10.0);
    if crowded >= 10.0 && w.f("day") % 90.0 == 0.0 { report_s(w, "economy", "Grain spoils outside the granary", &format!("{} units a month rot under awnings. A granary keeps 6,500 dry.", num_to_string(floor(crowded / 10.0))), "significant"); }
    w.add("grain", -loss); w.get("stats").add("losses", loss); w.get("stats").get("grainLedger").add("losses", loss);
    let stats = w.get("stats");
    stats.get("priceHistory").push(obj! {"day" => w.f("day"), "price" => w.f("price")}); stats.get("populationHistory").push(obj! {"day" => w.f("day"), "count" => w.f("population")});
    if stats.get("priceHistory").len() > 240 { stats.get("priceHistory").shift(); } if stats.get("populationHistory").len() > 240 { stats.get("populationHistory").shift(); }
    logistics::monthly_logistics(w)?; maintenance(w);
    { let works = maritime::works_count(w); if works.get("shipyard").truthy() || works.get("fishery").truthy() { let timber = w.f("timber"); maritime::monthly_works(w, &works); logistics::consume_commodity(w, "timber", timber - w.f("timber"))?; } }
    if w.has("settlement") { settlement::monthly_settlement(w)?; }
    refresh(w)?; private_investment(w)?; petitions(w)?;
    if w.t("living") { living::monthly_living(w)?; }
    else if w.f("day") % 90.0 == 0.0 && w.get("cohorts").at(0).f("food") >= 85.0 && w.f("population") + 3.0 < w.f("housing") && w.f("health") >= 70.0 {
        w.get("cohorts").at(0).add("count", 2.0); w.get("cohorts").at(2).add("count", 1.0); report(w, "population", "New households arrive", "Three residents join a community with room, food and work.");
    }
    refresh(w)?; sched(w, w.f("day") + 30.0, 4.0, "month");
    Ok(())
}
pub fn inspection_pending(w: &W) -> bool { INSPECTIONS.with(|m| m.borrow().contains_key(&w.ptr_id())) }
pub fn inspect_queue(w: &W) -> V { w.get("queue").deep_clone().sort_by(compare_events) }
fn dispatch_event(w: &W, e: &V, ctx: &DayCtx) -> R<()> {
    match &*e.sv("type") {
        "construction" => construction(w, e, &ctx.allocation)?,
        "festivalEnd" => refresh(w)?,
        "weather" => weather(w),
        "harvest" => harvest(w, ctx.regional)?,
        "month" => month(w, ctx.regional)?,
        "arrival" => arrival(w, e)?,
        "errand" => errand(w, e)?,
        "hazard" => hazard(w)?,
        "decisionExpire" => expire_decision(w, &e.get("data").get("id"))?,
        "boundary" => boundary(w)?,
        "returnLevy" => if gov::republican_governance(w) { gov::return_dilectus(w)? } else { w.set("activeLevy", 0); refresh(w)?; report(w, "politics", "The men return", "Returning workers restore the town’s labor supply."); },
        _ => {}
    }
    Ok(())
}
fn open_day(w: &W, regional: bool) -> R<DayCtx> {
    let day = w.f("day") + 1.0; w.set("day", day);
    if contracts::new_contracts(w) { refresh(w)?; }
    let reserved = if contracts::new_contracts(w) { Some(cl::construction_allocation(w)) } else { None };
    if let Some(r) = &reserved { RESERVATIONS.with(|m| m.borrow_mut().insert(w.ptr_id(), r.remaining)); }
    agri::advance_agricultural_work(w)?;
    let cal = (day - 1.0) % 360.0 + 1.0; let crops_def = w.get("content").get("crops");
    let mut crops_run = true;
    for a in w.get("logistics").get("crops").items() { if living::harvest_day_of(w, &crops_def.get(&a.sv("crop")))? == cal { crops_run = false; break; } }
    let ctx = DayCtx { day, regional, allocation: reserved.map(|r| r.allocations), crops_run };
    INSPECTIONS.with(|m| m.borrow_mut().insert(w.ptr_id(), ctx.clone()));
    Ok(ctx)
}
fn run_crops(w: &W, ctx: &mut DayCtx) -> R<()> { if !ctx.crops_run { logistics::harvest_crops(w)?; ctx.crops_run = true; store_ctx(w, ctx); } Ok(()) }
fn store_ctx(w: &W, ctx: &DayCtx) { INSPECTIONS.with(|m| { if let Some(c) = m.borrow_mut().get_mut(&w.ptr_id()) { *c = ctx.clone(); } }) }
/// Nundinae: every eighth day stall-holders pay the town a fee for each working market (at most two).
pub const NUNDINAE: f64 = 8.0;
fn nundinae(w: &W) -> R<()> {
    let markets = min(2.0, complete(w, "market")); if markets == 0.0 { return Ok(()); }
    society::reconcile_society(w)?; let g = w.get("society").get("groups").find(|x| x.f("cohort") == 2.0); if !g.truthy() { return Ok(()); }
    let fee = min(g.f("wealth"), markets * floor(g.f("count") / 10.0)); if fee == 0.0 { return Ok(()); }
    society::change_group_wealth(w, &g.get("id"), -fee)?; w.add("treasury", fee); w.get("settlement").add("fees", fee);
    Ok(())
}
fn close_day(w: &W, ctx: &mut DayCtx) -> R<()> {
    run_crops(w, ctx)?; w.set("day", ctx.day);
    logistics::advance_logistics(w)?; daily_society(w)?; gov::advance_governance(w)?; eco::advance_economy(w)?;
    if w.get("settlement").get("realm").truthy() { crate::realm::daily_realm(w)?; }
    if w.get("settlement").get("world").get("threats").len() > 0 { crate::settlement_world::daily_world(w); refresh(w)?; }
    if w.t("settlement") && w.f("day") % NUNDINAE == 0.0 { nundinae(w)?; }
    if w.t("fires") { fire::daily_fire(w); refresh(w)?; }
    RESERVATIONS.with(|m| m.borrow_mut().remove(&w.ptr_id())); INSPECTIONS.with(|m| m.borrow_mut().remove(&w.ptr_id()));
    Ok(())
}
fn run_event(w: &W, ctx: &mut DayCtx) -> R<V> {
    let e = pop_event(&w.get("queue")); w.set("day", e.f("day"));
    if e.f("phase") > 2.0 { run_crops(w, ctx)?; }
    dispatch_event(w, &e, ctx)?;
    Ok(e.deep_clone())
}
fn queue_due(w: &W, day: f64) -> bool { let q = w.get("queue"); !q.is_empty() && q.at(0).f("day") <= day }
pub fn step_one_event(w: &W) -> R<V> {
    for _ in 0..36000 {
        let mut ctx = match INSPECTIONS.with(|m| m.borrow().get(&w.ptr_id()).cloned()) { Some(c) => c, None => open_day(w, true)? };
        if queue_due(w, ctx.day) {
            let event = run_event(w, &mut ctx)?; let day_complete = !queue_due(w, ctx.day);
            if day_complete { close_day(w, &mut ctx)?; refresh(w)?; }
            return Ok(obj! {"event" => event, "dayComplete" => day_complete});
        }
        close_day(w, &mut ctx)?;
    }
    throw!("No event within inspection horizon")
}
pub fn advance(w: &W, days: f64, regional: bool) -> R<()> {
    if !int(&V::from(days), 0.0, 360000.0) || !int(&V::from(w.f("day") + days), 0.0, 1e9) { throw!("Advance requires a nonnegative whole number of days, at most 360000"); }
    let target = w.f("day") + days;
    if let Some(mut ctx) = INSPECTIONS.with(|m| m.borrow().get(&w.ptr_id()).cloned()) { while queue_due(w, ctx.day) { run_event(w, &mut ctx)?; } close_day(w, &mut ctx)?; }
    while w.f("day") < target { let mut ctx = open_day(w, regional)?; while queue_due(w, ctx.day) { run_event(w, &mut ctx)?; } close_day(w, &mut ctx)?; }
    w.set("day", target); refresh(w)
}

// ---------------------------------------------------------------- closed schema
pub fn require_state(cond: bool, message: &str) -> R<()> { if cond { Ok(()) } else { Err(Error(format!("Invalid save: {message}"))) } }
pub fn safe_tree(v: &V, depth: usize, budget: &mut i64) -> R<()> {
    *budget -= 1; require_state(*budget >= 0, "state node budget exceeded")?;
    require_state(depth < 30, "state nesting exceeds limit")?;
    match v {
        V::Num(n) => require_state(v.is_safe_int() && n.abs() <= 1e12, "noninteger, unsafe or out-of-bounds number"),
        V::Str(s) => require_state(js_len(s) <= 500000, "oversized string"),
        V::Arr(_) => { require_state(v.len() <= 100000, "oversized collection")?; for x in v.items() { safe_tree(&x, depth + 1, budget)?; } Ok(()) }
        V::Obj(_) => { for (k, x) in v.entries() { require_state(!["__proto__", "constructor", "prototype"].contains(&&*k), "unsafe object key")?; safe_tree(&x, depth + 1, budget)?; } Ok(()) }
        V::Null | V::Bool(_) => Ok(()),
        V::Undef => require_state(false, "unsupported value"),
    }
}
/// Closed record: all `required` present and nothing outside `required ∪ optional`.
pub fn record(v: &V, required: &str, optional: &str) -> R<()> {
    require_state(v.is_obj(), "expected record")?;
    let req: Vec<&str> = required.split(' ').filter(|s| !s.is_empty()).collect();
    let opt: Vec<&str> = optional.split(' ').filter(|s| !s.is_empty()).collect();
    require_state(req.iter().all(|k| v.has(k)) && v.keys().iter().all(|k| req.contains(&&**k) || opt.contains(&&**k)), "record fields")
}
fn petition_choices(kind: &str) -> Option<Vec<String>> {
    let fixed = match kind { "levy" => Some(["accept", "refuse"]), "debt" => Some(["relief", "defer"]), "harvest" => Some(["ration", "watch"]), "festival" => Some(["fund", "postpone"]), "woodland" => Some(["protect", "work"]), "crowding" => Some(["credit", "wait"]),
        _ => living::LIVING_PETITIONS.iter().find(|(k, _)| *k == kind).map(|(_, c)| *c) };
    if let Some(c) = fixed { return Some(c.iter().map(|x| x.to_string()).collect()); }
    let p = if settlement_story::is_story_petition(kind) { settlement_story::petition(kind) } else if settlement_world::is_world_petition(kind) { settlement_world::petition(kind) } else if crate::realm::is_realm_petition(kind) { crate::realm::petition(kind) } else { return None };
    Some(p.get("choices").items().iter().map(|c| c.sv("id").to_string()).collect())
}
fn petition_id_ok(id: &V, next: f64) -> bool {
    let s = id.as_str();
    id.is_str() && s.len() > 9 && s.starts_with("petition-") && s[9..].bytes().all(|b| b.is_ascii_digit()) && int(&V::Num(s[9..].parse().unwrap_or(f64::NAN)), 0.0, next - 1.0)
}
fn validate_schema(w: &W) -> R<()> {
    record(w, "version contentHash seed startYearBCE options day treasury grain timber stone iron ore tools price population housing labor baseLabor weather harvestForecast taxRate ration conserve historyMode health activeLevy levyDue festivalUntil lastFestival climateMemory disruptionUntil authority cohorts estates neighbors routes shipments factions herds pasture petitionHistory privateReviews deposits events decisions journal queue nextSeq nextEvent nextShipment nextDecision stats map content inventory society logistics", "origin geography living governance economy fires settlement")?;
    let o = w.get("options");
    record(&o, "historyMode climate scenario", "rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era fiscalRevision")?; crate::founding::validate_founding(&o)?;
    validate_option_set(&o)?; validate_chronicle_options(&o)?; crops::evidence_profile_of(w)?; record(&w.get("authority"), "construct spend tax trade ritual levy", "")?;
    let map = w.get("map"); record(&map, "width height tiles", "")?; require_state(map.get("tiles").is_arr(), "tiles")?;
    let nc = contracts::new_contracts(w); let day = w.f("day");
    for t in map.get("tiles").items() {
        record(&t, "id x y terrain owner road building fertility", if settlement_level(w) >= 2.0 { "estateId ground elevation" } else { "estateId" })?;
        if t.has("estateId") { require_state(int(&t.get("estateId"), 0.0, 19.0), "parcel estate")?; }
        let b = t.get("building");
        if !b.is_null() {
            let ground = settlement_level(w) >= 2.0;
            record(&b, "type progress level condition", match (nc, ground) { (true, true) => "work required started private priority crew funding of", (true, false) => "work required started private priority crew funding", (false, true) => "work required started private of", (false, false) => "work required started private" })?;
            let ty = b.sv("type"); require_state(buildings(w).has(&ty), "building definition")?;
            let pk = ["work", "required", "started", "private"];
            let project = pk.iter().any(|k| b.has(k));
            if project {
                require_state(pk.iter().all(|k| b.has(k)), "project fields")?;
                require_state(int(&b.get("required"), 1.0, 10000.0) && b.f("required") == building(w, &ty).f("days") * 6.0 && int(&b.get("work"), 0.0, b.f("required") + 6.0) && int(&b.get("started"), 0.0, day) && b.get("private").is_bool(), "project accounting")?;
                require_state(b.f("progress") == min(100.0, floor(b.f("work") * 100.0 / b.f("required"))), "project progress")?;
                let r = role(w, &ty);
                require_state((b.t("private") && t.is("owner", "private") && ["housing", "producer"].contains(&&*r)) || (!b.t("private") && t.is("owner", "public") && building(w, &ty).t("placeable")), "project ownership")?;
            }
            if ["priority", "crew", "funding"].iter().any(|k| b.has(k)) { require_state(nc && project && !b.t("private") && int(&b.get("priority"), 0.0, 10.0) && int(&b.get("crew"), 0.0, 24.0) && (b.is("funding", "municipal") || b.is("funding", "benefaction")), "project controls/funding")?; }
            let r = role(w, &ty);
            require_state(!t.is("owner", "private") || ["housing", "farm", "producer"].contains(&&*r), "public work on private property")?;
            require_state(!t.is("owner", "sacred") || &*r == "temple", "sacred use")?;
        }
    }
    let estate_tiles: Vec<V> = map.get("tiles").items().into_iter().filter(|t| !t.get("estateId").is_undef()).collect();
    let mut ids: Vec<f64> = estate_tiles.iter().map(|t| t.f("estateId")).collect(); ids.sort_by(|a, b| a.partial_cmp(b).unwrap()); ids.dedup();
    require_state(estate_tiles.len() == 20 && ids.len() == 20, "complete unique estate parcel references")?;
    for k in ["cohorts", "estates", "neighbors", "routes", "herds", "factions", "events", "decisions", "shipments", "queue", "journal"] { require_state(w.get(k).is_arr(), &format!("collection {k}"))?; }
    for c in w.get("cohorts").items() { record(&c, "id name status count wealth debt food health inventory", "")?; require_state(int(&c.get("count"), 0.0, 1e6), "cohort size")?; }
    for e in w.get("estates").items() { record(&e, "id name area labor grain owner soil seed", "")?; require_state(e.get("name").is_str(), "estate name")?; }
    for n in w.get("neighbors").items() {
        record(&n, "id name population grain trust price distance wealth memories", "")?;
        require_state(n.get("name").is_str() && int(&n.get("population"), 0.0, 1e6) && n.get("memories").is_arr() && n.get("memories").len() <= 20, "neighbor metadata")?;
        let mut previous = 0.0;
        for m in n.get("memories").items() { record(&m, "day action", "")?; require_state(int(&m.get("day"), previous, day) && ["gift", "road", "aid"].contains(&m.get("action").as_str()) && m.get("action").is_str(), "diplomatic memory")?; previous = m.f("day"); }
    }
    for r in w.get("routes").items() { record(&r, "id from to type open travelDays capacity condition closedUntil", "")?; }
    for (i, f) in w.get("factions").items().iter().enumerate() { record(f, "id name support", "")?; require_state(i < 3 && f.is("id", ["people", "landowners", "priests"][i]) && f.get("name").is_str(), "faction identity")?; }
    for (i, h) in w.get("herds").items().iter().enumerate() { record(h, "id species count pasture owner", "")?; require_state(i < 2 && h.is("species", ["cattle", "sheep"][i]) && h.is("owner", "private"), "herd identity/owner")?; }
    record(&w.get("deposits"), "stone iron timber", "")?;
    let stats = w.get("stats");
    record(&stats, "harvest lastHarvest consumed produced imported losses regionalProduced regionalConsumed grainExported initialGrain privateBuildings publicBuildings levied constructionLabor grainLedger resourceProduced harvestHistory priceHistory populationHistory taxCollected tradePaid householdImports maintenancePaid privateMaterialSales hazards wool meat commodityProduced", if o.has("fiscalRevision") { "emergencyPaid" } else { "" })?;
    if o.has("fiscalRevision") {
        require_state(int(&stats.get("emergencyPaid"), 0.0, MAX_SAFE), "emergency spending")?;
    }
    record(&stats.get("grainLedger"), "initial harvest imports releases rations festivals aid losses", "")?; record(&stats.get("resourceProduced"), "stone timber iron tools", "")?;
    let living_rules = w.get("options").is("rules", living::LIVING_RULES);
    for (key, fields, period, limit) in [("harvestHistory", "day quantity forecast labor", 360.0, 120), ("priceHistory", "day price", 30.0, 240), ("populationHistory", "day count", 30.0, 240)] {
        let rows = stats.get(key); require_state(rows.is_arr() && rows.len() <= limit, "history collection")?;
        let mut previous = -1.0;
        for row in rows.items() {
            record(&row, fields, "")?;
            let phase = if key == "harvestHistory" { if living_rules { 120.0 } else { 240.0 } } else { 0.0 };
            require_state(int(&row.get("day"), previous + 1.0, day) && row.f("day") % period == phase, "history date")?; previous = row.f("day");
            for field in fields.split(' ').filter(|k| *k != "day") {
                require_state(int(&row.get(field), if field == "price" { 1.0 } else { 0.0 }, match field { "forecast" => 200.0, "labor" => 100.0, _ => 1e12 }), "history value")?;
            }
        }
    }
    let ph = w.get("petitionHistory"); require_state(ph.is_obj(), "petition history")?;
    for (kind, d) in ph.entries() { require_state(petition_choices(&kind).is_some() && int(&d, 0.0, day), "petition history entry")?; }
    let mut report_ids: Vec<f64> = Vec::new();
    let evidence = crops::evidence_profile_of(w)?;
    for e in w.get("events").items() {
        record(&e, "id day category severity title text", "provenance")?;
        if e.has("provenance") { chron::validate_chronicle_provenance(w, &e.get("provenance"), &living::all_chronicle())?; require_state(e.get("day").same(&e.get("provenance").get("reportedDay")), "chronicle report day")?; }
        if evidence.str_eq(crops::EVIDENCE_PROFILE) && e.is("category", "politics") && living::chronicle().iter().any(|c| c.get("title").same(&e.get("title")) && c.get("text").same(&e.get("text"))) { require_state(e.has("provenance"), "missing chronicle provenance")?; }
        require_state(!report_ids.contains(&e.f("id")) && ["administration", "construction", "economy", "region", "agriculture", "population", "politics", "religion", "environment"].contains(&e.get("category").as_str()) && ["info", "significant", "urgent"].contains(&e.get("severity").as_str()), "report metadata")?;
        report_ids.push(e.f("id"));
    }
    let mut kinds: Vec<Rc<str>> = Vec::new();
    let queue = w.get("queue");
    for d in w.get("decisions").items() {
        record(&d, "id kind title text choices expires", "")?;
        let kind = d.sv("kind"); let pc = petition_choices(&kind);
        require_state(pc.as_ref().is_some_and(|c| d.get("choices").is_arr() && d.get("choices").len() == c.len()) && !kinds.contains(&kind) && int(&d.get("expires"), day + 1.0, day + 90.0), "petition lifetime/kind")?; kinds.push(kind.clone());
        require_state(petition_id_ok(&d.get("id"), w.f("nextDecision")), "petition identity")?;
        require_state(ph.has(&kind), "petition history reference")?;
        for (i, c) in d.get("choices").items().iter().enumerate() { record(c, "id label description", "")?; require_state(c.is("id", &pc.as_ref().expect("petition kind")[i]), "petition response")?; }
        require_state(queue.count(|e| e.is("type", "decisionExpire") && e.get("data").get("id").same(&d.get("id")) && e.f("day") == d.f("expires")) == 1, "petition expiration event")?;
    }
    require_state((w.f("levyDue") == 0.0 && !kinds.iter().any(|k| &**k == "levy")) || w.get("decisions").some(|d| d.is("kind", "levy") && d.f("expires") == w.f("levyDue")), "recruitment demand")?;
    for s in w.get("shipments").items() {
        record(&s, "id from to quantity arrival depart route status commodity", "delayed estate")?;
        if s.is("to", "market") { require_state(int(&s.get("estate"), 0.0, 19.0), "private cargo estate destination")?; }
        else { require_state(!s.has("estate"), "public cargo destination")?; }
        if s.has("delayed") { require_state(s.get("delayed").same(&V::Bool(true)) && w.get("routes").getv(&s.get("route")).is("type", "river"), "shipment delay")?; }
        require_state(s.is("status", "transit") || s.f("arrival") <= day, "completed shipment from future")?;
    }
    for e in queue.items() {
        record(&e, "day phase priority seq type data", "")?;
        let ty = e.sv("type");
        record(&e.get("data"), if &*ty == "construction" { "tile" } else if ["arrival", "decisionExpire"].contains(&&*ty) { "id" } else if &*ty == "errand" { "command sent" } else { "" }, "")?;
        if &*ty == "errand" { let d = e.get("data"); require_state(syntax(&obj! {"type" => "errand", "command" => d.get("command")}, w) && int(&d.get("sent"), 0.0, day) && e.f("day") > day && e.f("day") == d.f("sent") + crate::realm::errand_days(w, &d.get("command")), "errand on the road")?; }
        if &*ty == "construction" { require_state(e.f("day") == day + 1.0, "construction schedule")?; }
        if &*ty == "decisionExpire" { require_state(petition_id_ok(&e.get("data").get("id"), w.f("nextDecision")) && e.f("day") <= day + 90.0, "expiration identity")?; }
    }
    for entry in w.get("journal").items() { record(&entry, "day command", "")?; }
    let next = [("weather", floor((day - 1.0) / 360.0) * 360.0 + 361.0), ("harvest", if living_rules { floor((day + 240.0) / 360.0) * 360.0 + 120.0 } else { floor((day + 120.0) / 360.0) * 360.0 + 240.0 }), ("month", floor(day / 30.0) * 30.0 + 30.0), ("hazard", floor(day / 90.0) * 90.0 + 90.0)];
    for (ty, d) in next { require_state(queue.count(|e| e.is("type", ty) && e.f("day") == d) == 1, &format!("next {ty} event"))?; }
    require_state(queue.count(|e| e.is("type", "boundary") && e.f("day") <= day + 780.0) == 1, "next boundary event")?;
    require_state(w.f("activeLevy") <= w.f("baseLabor") && queue.every(|e| !e.is("type", "returnLevy") || e.f("day") <= day + 180.0), "levy bounds")?;
    require_state(queue.count(|e| e.is("type", "festivalEnd")) == if w.f("festivalUntil") > day { 1 } else { 0 } && queue.every(|e| !e.is("type", "festivalEnd") || e.f("day") == w.f("festivalUntil")), "festival end")?;
    for s in w.get("shipments").items() { require_state(queue.count(|e| e.is("type", "arrival") && e.get("data").get("id").same(&s.get("id"))) == if s.is("status", "transit") { 1 } else { 0 }, "shipment event cardinality")?; }
    Ok(())
}
const EVENT_PHASES: [(&str, f64); 11] = [("weather", 1.0), ("month", 4.0), ("harvest", 2.0), ("boundary", 0.0), ("hazard", 5.0), ("construction", 2.0), ("arrival", 3.0), ("festivalEnd", 7.0), ("returnLevy", 0.0), ("decisionExpire", 6.0), ("errand", 2.0)];
pub fn validate_world(w: &W) -> R<()> {
    let mut budget = 1_000_000; safe_tree(w, 0, &mut budget)?; require_state(w.is_obj(), "missing world")?;
    validate_schema(w)?; eco::validate_economy(w)?; fire::validate_fires(w)?; settlement::validate_settlement(w)?;
    let o = w.get("options");
    if o.has("hazardRevision") { require_state(o.is("hazardRevision", fire::HAZARD_REVISION), "hazard revision")?; }
    let content = w.get("content");
    validate_content(&content)?; require_state(w.f("version") == VERSION as f64 && w.get("contentHash").same(&content.get("hash")), "unsupported simulation/content version")?;
    let inv_keys: Vec<String> = content.get("commodities").keys().iter().filter(|k| !is_root(k)).map(|k| k.to_string()).collect();
    record(&w.get("inventory"), &inv_keys.join(" "), "")?; for q in w.get("inventory").values() { require_state(int0(&q), "commodity inventory")?; }
    let scen = content.get("scenarios").get(&o.sv("scenario"));
    require_state(content.get("scenarios").has(&o.sv("scenario")) && (!o.has("era") || int(&o.get("era"), 1.0, MAX_SAFE) && crate::towns::era_of(&o).truthy()) && w.get("startYearBCE").same(&crate::towns::era_of(&o).get("start").or(scen.get("startYearBCE"))), "scenario reference/date")?;
    let stats = w.get("stats"); let cp = stats.get("commodityProduced");
    require_state(cp.is_obj(), "commodity production ledger record")?;
    for (k, q) in cp.entries() { require_state(content.get("commodities").has(&k) && int(&q, 0.0, MAX_SAFE), "commodity production ledger")?; }
    let day = w.f("day");
    require_state(int(&w.get("seed"), 0.0, 4294967295.0) && int(&w.get("day"), 0.0, 1e9), "invalid seed/day")?;
    require_state(["grounded", "chronology", "counterfactual"].contains(&w.get("historyMode").as_str()) && w.get("historyMode").is_str() && o.get("historyMode").same(&w.get("historyMode")) && ["normal", "dry", "wet"].contains(&o.get("climate").as_str()) && o.get("climate").is_str(), "scenario options")?;
    for k in ["treasury", "grain", "timber", "stone", "iron", "ore", "tools", "population", "housing", "labor", "baseLabor", "activeLevy", "nextSeq", "nextEvent", "nextShipment", "nextDecision", "levyDue", "festivalUntil", "disruptionUntil", "privateReviews"] { require_state(int(&w.get(k), 0.0, MAX_SAFE), &format!("{k} must be nonnegative"))?; }
    require_state(int(&w.get("taxRate"), 0.0, 20.0) && int(&w.get("price"), 1.0, 10000.0) && int(&w.get("harvestForecast"), 0.0, 200.0) && int(&w.get("health"), 0.0, 100.0) && int(&w.get("pasture"), 0.0, 100.0), "invalid rate/health/price")?;
    require_state(w.get("ration").is_bool() && w.get("conserve").is_bool() && w.get("weather").is_str() && ["fair", "dry", "rain", "storm"].contains(&w.get("weather").as_str()), "policies/weather")?;
    require_state(int(&w.get("lastFestival"), -360.0, day) && int(&w.get("climateMemory"), -25.0, 25.0), "calendar/climate")?;
    for k in ["construct", "spend", "tax", "trade", "ritual", "levy"] { require_state(w.get("authority").get(k).is_bool(), "authority")?; }
    let map_size = scen.get("initial").get("mapSize").or_n(28.0);
    let map = w.get("map"); let tiles = map.get("tiles");
    require_state(map.f("width") == map_size && map.f("height") == map_size && tiles.len() as f64 == map_size * map_size, "map dimensions")?;
    if map_size >= 64.0 {
        let atlas = scen.get("initial").get("atlasId"); let g = w.get("geography"); record(&g, "atlasId placeId", "")?;
        require_state(g.get("atlasId").same(&atlas) && frontier_maps::is_atlas(atlas.as_str()) && g.get("placeId").same(&frontier_maps::place_of_atlas(atlas.as_str())), "world geography")?;
    } else { require_state(!w.has("geography"), "legacy geography")?; }
    for (i, t) in tiles.items().iter().enumerate() {
        let i = i as f64;
        require_state(t.f("id") == i && t.f("x") == i % map_size && t.f("y") == floor(i / map_size), "parcel identity")?;
        require_state(["public", "private", "sacred"].contains(&t.get("owner").as_str()) && ["grass", "forest", "water", "hill", "field"].contains(&t.get("terrain").as_str()) && t.get("road").is_bool() && int(&t.get("fertility"), 0.0, 100.0), "parcel fields")?;
        require_state(!t.is("terrain", "water") || !t.t("building") || &*role(w, &t.get("building").sv("type")) == "bridge", "work built in water")?;
        let b = t.get("building");
        if b.truthy() {
            require_state(buildings(w).has(&b.sv("type")) && int(&b.get("progress"), 0.0, 100.0) && int(&b.get("level"), 1.0, 100.0) && int(&b.get("condition"), 0.0, 100.0), "building data")?;
            if b.f("progress") < 100.0 { require_state(int0(&b.get("work")) && int(&b.get("required"), 1.0, 1e9) && b.f("work") < b.f("required") && int(&b.get("started"), 0.0, day) && b.get("private").is_bool(), "construction accounting")?; }
        }
    }
    require_state(w.get("cohorts").len() == 4 && w.get("estates").len() == 20 && w.get("neighbors").len() == 4 && w.get("routes").len() == 8 && w.get("herds").len() == 2 && w.get("factions").len() == 3, "entity collections")?;
    for (i, c) in w.get("cohorts").items().iter().enumerate() {
        require_state(c.f("id") == i as f64 && c.get("name").is_str() && c.get("status").is_str(), "cohort identity")?;
        for k in ["count", "wealth", "debt", "inventory"] { require_state(int(&c.get(k), 0.0, MAX_SAFE), &format!("cohort {k}"))?; }
        require_state(int(&c.get("food"), 0.0, 100.0) && int(&c.get("health"), 0.0, 100.0), "cohort access")?;
    }
    let base_labor = if w.t("living") { living::living_labor(w) } else { floor(w.f("population") * 55.0 / 100.0) };
    require_state(w.f("population") == w.get("cohorts").sum(|c| c.f("count")) && w.f("baseLabor") == base_labor && w.f("housing") == if w.has("settlement") { settlement::housing_capacity(w) } else { complete(w, "housing") * 28.0 }, "demographic totals")?;
    let expected = if contracts::new_contracts(w) { cl::construction_allocation(w).remaining } else {
        max(0.0, w.f("baseLabor") - tiles.count(|t| t.t("building") && t.get("building").f("progress") < 100.0) as f64 * 6.0 - w.f("activeLevy") - if w.f("festivalUntil") > day { 12.0 } else { 0.0 } + w.get("society").get("dailyLaborDelta").or_n(0.0))
    };
    require_state(w.f("labor") == expected, "labor accounting")?;
    for (i, e) in w.get("estates").items().iter().enumerate() { require_state(e.f("id") == i as f64 && int(&e.get("area"), 1.0, 1000.0) && int(&e.get("labor"), 0.0, 1000.0) && int(&e.get("grain"), 0.0, MAX_SAFE) && int(&e.get("owner"), 0.0, 3.0) && int(&e.get("soil"), 0.0, 100.0) && int0(&e.get("seed")), "estate")?; }
    for (i, n) in w.get("neighbors").items().iter().enumerate() { require_state(n.f("id") == i as f64 && int0(&n.get("population")) && int(&n.get("grain"), 0.0, MAX_SAFE) && int(&n.get("trust"), 0.0, 100.0) && int(&n.get("price"), 1.0, 10000.0) && int(&n.get("distance"), 1.0, 1e9) && int(&n.get("wealth"), 0.0, MAX_SAFE) && n.get("memories").is_arr(), "neighbor")?; }
    for (i, r) in w.get("routes").items().iter().enumerate() { require_state(r.f("id") == i as f64 && int(&r.get("from"), 0.0, 3.0) && r.is("to", "city") && ["road", "river", "sea"].contains(&r.get("type").as_str()) && r.get("type").is_str() && r.get("open").is_bool() && int(&r.get("travelDays"), 1.0, 360.0) && int(&r.get("capacity"), 1.0, 1e9) && int(&r.get("condition"), 0.0, 100.0) && int0(&r.get("closedUntil")), "route")?; }
    if w.get("geography").is("atlasId", "ostia-castrum") { for r in w.get("routes").items() { require_state(r.f("from") == r.f("id") % 4.0 && if r.f("from") == 3.0 { !r.is("type", "sea") } else { r.is("type", "road") }, "atlas inland access")?; } }
    for f in w.get("factions").items() { require_state(f.get("id").is_str() && int(&f.get("support"), 0.0, 100.0), "faction")?; }
    for (i, h) in w.get("herds").items().iter().enumerate() { require_state(h.f("id") == i as f64 && ["cattle", "sheep"].contains(&h.get("species").as_str()) && int0(&h.get("count")) && int(&h.get("pasture"), 0.0, 100.0), "herd")?; }
    for k in ["stone", "iron", "timber"] { require_state(int0(&w.get("deposits").get(k)), "deposit")?; }
    require_state(stats.is_obj(), "statistics")?;
    for k in ["harvest", "lastHarvest", "consumed", "produced", "imported", "losses", "regionalProduced", "regionalConsumed", "grainExported", "initialGrain", "privateBuildings", "publicBuildings", "levied", "constructionLabor", "taxCollected", "tradePaid", "householdImports", "maintenancePaid", "privateMaterialSales", "hazards", "wool", "meat"] { require_state(int(&stats.get(k), 0.0, MAX_SAFE), &format!("missing or negative statistic {k}"))?; }
    for k in ["stone", "timber", "iron", "tools"] { require_state(int(&stats.get("resourceProduced").get(k), 0.0, MAX_SAFE), "resource production counter")?; }
    for k in ["harvestHistory", "priceHistory", "populationHistory"] { require_state(stats.get(k).is_arr() && stats.get(k).len() <= 240, "statistic history")?; }
    require_state(w.get("petitionHistory").is_obj(), "petition history")?;
    for (k, v) in stats.entries() { if v.is_num() { require_state(int(&v, 0.0, MAX_SAFE), &format!("negative statistic {k}"))?; } }
    let l = stats.get("grainLedger");
    let lk = ["initial", "harvest", "imports", "releases", "rations", "festivals", "aid", "losses"];
    require_state(l.is_obj() && lk.iter().all(|k| int(&l.get(k), 0.0, MAX_SAFE)), "grain ledger fields")?;
    require_state(w.f("grain") == l.f("initial") + l.f("harvest") + l.f("imports") - l.f("releases") - l.f("rations") - l.f("festivals") - l.f("aid") - l.f("losses"), "grain ledger does not reconcile")?;
    let queue = w.get("queue"); require_state(queue.is_arr() && queue.len() < 10000, "event queue")?;
    let mut seqs: Vec<f64> = Vec::new(); let qi = queue.items();
    for (i, e) in qi.iter().enumerate() {
        let ty = e.sv("type"); let phase = EVENT_PHASES.iter().find(|(k, _)| *k == &*ty).map(|p| p.1);
        require_state(phase.is_some() && e.f("phase") == phase.unwrap() && int(&e.get("day"), day + 1.0, 1e9) && int(&e.get("priority"), -100.0, 100.0) && int(&e.get("seq"), 0.0, w.f("nextSeq") - 1.0) && !seqs.contains(&e.f("seq")) && e.get("data").is_obj(), "pending event")?; seqs.push(e.f("seq"));
        if i > 0 { require_state(compare_events(&qi[(i - 1) >> 1], e) <= 0.0, "event heap order")?; }
        if &*ty == "construction" { require_state(int(&e.get("data").get("tile"), 0.0, tiles.len() as f64 - 1.0) && tiles.getv(&e.get("data").get("tile")).get("building").f("progress") < 100.0, "construction target")?; }
        if &*ty == "arrival" { require_state(int(&e.get("data").get("id"), 0.0, w.f("nextShipment") - 1.0) && e.f("day") <= day + 360.0, "shipment reference")?; }
        if &*ty == "decisionExpire" { require_state(e.get("data").get("id").is_str(), "decision expiration")?; }
    }
    for ty in ["weather", "month", "harvest", "boundary", "hazard"] { require_state(queue.count(|e| e.is("type", ty)) == 1, &format!("missing or duplicated recurring event {ty}"))?; }
    let first = |ty: &str| queue.find(|e| e.is("type", ty)).f("day");
    require_state(first("weather") % 360.0 == 1.0 && first("harvest") % 360.0 == if o.is("rules", living::LIVING_RULES) { 120.0 } else { 240.0 } && first("month") % 30.0 == 0.0 && first("hazard") % 90.0 == 0.0, "calendar schedule")?;
    for t in tiles.items() { if t.get("building").f("progress") < 100.0 { require_state(queue.count(|e| e.is("type", "construction") && e.get("data").get("tile").same(&t.get("id"))) == 1, "construction event missing/duplicated")?; } }
    let shipments = w.get("shipments"); require_state(shipments.is_arr(), "shipments")?;
    let edges = logistics::logistics_graph(w)?.get("edges");
    let mut sids: Vec<f64> = Vec::new();
    for (index, s) in shipments.items().iter().enumerate() {
        let prefix = format!("r{}:", s.get("route").to_js_string()); let from = format!("n{}", s.get("from").to_js_string());
        require_state(s.f("id") == index as f64 && int(&s.get("id"), 0.0, w.f("nextShipment") - 1.0) && !sids.contains(&s.f("id")) && int(&s.get("from"), 0.0, 3.0) && ["city", "market"].contains(&s.get("to").as_str()) && int(&s.get("quantity"), 1.0, 1e9) && int(&s.get("route"), 0.0, 7.0)
            && edges.some(|e| e.get("id").as_str().starts_with(&prefix) && e.is("from", &from)) && int(&s.get("depart"), 0.0, day) && int(&s.get("arrival"), s.f("depart") + 1.0, 1e9) && ["transit", "arrived", "lost"].contains(&s.get("status").as_str()) && s.is("commodity", "grain"), "shipment")?;
        sids.push(s.f("id"));
        if s.is("status", "transit") { require_state(s.f("arrival") > day && queue.count(|e| e.is("type", "arrival") && e.get("data").get("id").same(&s.get("id")) && e.f("day") == s.f("arrival")) == 1, "arrival event missing/duplicated")?; }
    }
    require_state(queue.every(|e| !e.is("type", "arrival") || shipments.some(|s| s.get("id").same(&e.get("data").get("id")) && s.is("status", "transit"))), "orphan arrival")?;
    require_state((w.f("activeLevy") == 0.0 && queue.every(|e| !e.is("type", "returnLevy"))) || (w.f("activeLevy") > 0.0 && queue.count(|e| e.is("type", "returnLevy")) == 1), "levy return")?;
    let events = w.get("events"); require_state(events.is_arr() && events.len() <= 150, "reports")?;
    for e in events.items() { require_state(int(&e.get("id"), 0.0, w.f("nextEvent") - 1.0) && int(&e.get("day"), 0.0, day) && e.get("title").is_str() && e.get("text").is_str(), "report")?; }
    let decisions = w.get("decisions"); require_state(decisions.is_arr() && decisions.len() <= 5, "petitions")?;
    let mut dids: Vec<Rc<str>> = Vec::new();
    for d in decisions.items() {
        require_state(d.get("id").is_str() && !dids.contains(&d.sv("id")) && d.get("kind").is_str() && petition_choices(&d.sv("kind")).is_some_and(|c| d.get("choices").is_arr() && d.get("choices").len() == c.len()) && int(&d.get("expires"), 1.0, 1e9) && d.get("title").is_str() && d.get("text").is_str(), "petition")?; dids.push(d.sv("id"));
        require_state(d.get("choices").every(|c| c.get("id").is_str() && c.get("label").is_str() && c.get("description").is_str()), "petition choices")?;
    }
    society::validate_society(w)?; logistics::validate_logistics(w)?; gov::validate_governance(w)?;
    require_state(o.get("rules").is_undef() || o.is("rules", living::LIVING_RULES), "rules profile")?; living::validate_living(w)?;
    let soc = w.get("society");
    require_state(soc.f("lastDay") == day, "society daily clock")?;
    let player = soc.get("player");
    for (cap, v) in w.get("authority").entries() { require_state(v.truthy() == soc.get("offices").some(|o| crate::house::sits_in(w, o, &player) && o.get("capabilities").includes_str(&cap)), "office authority accounting")?; }
    let religion = soc.get("religion");
    let expected_delta = if religion.f("workUntil") > day { -religion.get("activeWork").or_n(0.0) } else { 0.0 } + religion.get("visitors").items().iter().filter(|v| v.f("depart") > day).map(|v| v.f("labor")).sum::<f64>();
    require_state(soc.f("dailyLaborDelta") == expected_delta, "society labor accounting")?;
    validate_journal(&w.get("journal"), day, Some(w))?;
    if w.t("origin") {
        let og = w.get("origin"); record(&og, "state", "")?; let s = og.get("state");
        require_state(!s.t("origin") && s.get("journal").len() == 0 && s.get("journal").is_arr() && s.f("day") <= day && s.get("seed").same(&w.get("seed")) && s.get("contentHash").same(&w.get("contentHash")) && canonical_hash(&s.get("options"))? == canonical_hash(&o)? && canonical_hash(&s.get("migration").or(V::Null))? == canonical_hash(&w.get("migration").or(V::Null))?, "authored origin")?;
        validate_world(&s)?;
    }
    Ok(())
}
fn validate_journal(journal: &V, day: f64, w: Option<&W>) -> R<()> {
    require_state(journal.is_arr() && journal.len() <= 100000, "command journal")?;
    let mut previous = 0.0; let dummy = V::obj();
    for e in journal.items() {
        record(&e, "day command", "")?;
        require_state(int(&e.get("day"), previous, day) && syntax(&e.get("command"), w.unwrap_or(&dummy)), "journal command/timestamp")?; previous = e.f("day");
    }
    Ok(())
}
fn parse_portable(text: &str) -> R<V> {
    if js_len(text) > 16_000_000 { throw!("Save/replay exceeds the portable format size limit"); }
    let data = crate::json::parse(text)?; let mut budget = 1_000_000; safe_tree(&data, 0, &mut budget)?; Ok(data)
}
pub fn save_world(w: &W) -> R<String> {
    if inspection_pending(w) { throw!("Finish the inspected day before saving a snapshot"); }
    validate_world(w)?;
    Ok(stringify(&obj! {"format" => "ager-romanus-save", "version" => VERSION, "checksum" => state_hash(w)?, "state" => w.clone()}))
}
pub fn load_world(text: &str) -> R<W> {
    let e = parse_portable(text)?;
    record(&e, "format version checksum state", "")?;
    require_state(e.is("format", "ager-romanus-save"), "unsupported save format")?;
    require_state(e.f("version") == VERSION as f64, "unsupported save version")?;
    let state = e.get("state");
    validate_world(&state)?; require_state(e.get("checksum").str_eq(&state_hash(&state)?), "integrity checksum mismatch")?;
    Ok(state)
}
pub fn export_replay(w: &W) -> R<String> {
    validate_world(w)?; replay_budget(w.f("day"), &w.get("journal"))?;
    let data = obj! {"format" => "ager-romanus-replay", "version" => VERSION, "contentHash" => w.get("contentHash"), "content" => w.get("content"), "seed" => w.get("seed"), "options" => w.get("options"), "day" => w.f("day"), "journal" => w.get("journal"), "origin" => w.get("origin").or(V::Null), "finalHash" => state_hash(w)?};
    let checksum = canonical_hash(&data)?;
    data.set("checksum", checksum);
    Ok(stringify(&data))
}
pub fn play_replay(text: &str) -> R<W> {
    let e = parse_portable(text)?;
    let data = e.shallow(); let checksum = data.delete("checksum");
    record(&e, "format version contentHash content seed options day journal origin finalHash checksum", "")?;
    let o = e.get("options");
    record(&o, "historyMode climate scenario", "rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era fiscalRevision")?; crate::founding::validate_founding(&o)?;
    validate_option_set(&o)?; validate_chronicle_options(&o)?; replay_budget(e.f("day"), &e.get("journal"))?;
    require_state(e.is("format", "ager-romanus-replay") && e.f("version") == VERSION as f64 && e.get("contentHash").same(&e.get("content").get("hash")) && int(&e.get("day"), 0.0, 1e9), "unsupported replay")?;
    validate_content(&e.get("content"))?; require_state(checksum.str_eq(&canonical_hash(&data)?), "replay checksum")?;
    let w = if e.t("origin") {
        let og = e.get("origin"); record(&og, "state", "")?;
        require_state(!og.get("state").t("origin") && og.get("state").get("journal").len() == 0 && og.get("state").get("journal").is_arr(), "recursive/nonempty replay origin")?;
        validate_world(&og.get("state"))?;
        let w = og.get("state").deep_clone();
        require_state(w.get("seed").same(&e.get("seed")) && w.get("contentHash").same(&e.get("contentHash")) && canonical_hash(&w.get("options"))? == canonical_hash(&o)? && w.f("day") <= e.f("day"), "replay origin mismatch")?;
        w.set("origin", og.deep_clone()); w
    } else { create_world(&e.get("seed"), &o.merged(&obj! {"content" => e.get("content")}))? };
    validate_journal(&e.get("journal"), e.f("day"), Some(&w))?;
    let until = |day: f64| -> R<()> { require_state(day >= w.f("day"), "replay before authored origin")?; while w.f("day") < day { advance(&w, min(360000.0, day - w.f("day")), true)?; } Ok(()) };
    for entry in e.get("journal").items() {
        until(entry.f("day"))?;
        let r = command(&w, &entry.get("command"))?;
        require_state(r.t("ok"), &format!("replayed command rejected: {}", r.get("message").to_js_string()))?;
    }
    until(e.f("day"))?; require_state(e.get("finalHash").str_eq(&state_hash(&w)?), "replay final state mismatch")?;
    Ok(w)
}
fn replay_budget(day: f64, journal: &V) -> R<()> { require_state(int(&V::from(day), 0.0, 36000.0) && journal.is_arr() && journal.len() <= 10000, "replay work budget exceeded (100 years / 10000 commands)") }
