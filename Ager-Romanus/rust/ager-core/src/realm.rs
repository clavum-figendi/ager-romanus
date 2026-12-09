//! Port of src/realm.js (settlementRevision 'settlement-v6'): the town's boats and caravans, trade
//! routes, fish, the garrison and the emergency levy, the peoples on its borders, its gods and vows,
//! and its friends at Rome. Same roll keys, order, integer arithmetic and messages as the JS core.
use crate::kernel::roll;
use crate::logistics::{change_public, consume_commodity, produce_commodity, public_stock};
use crate::settlement::{functioning, pay, sorted_keys};
use crate::settlement_world::{bump, raise_raid, working};
use crate::sim::{add_decision, refresh, report, report_s, require_state, role};
use crate::towns::town_of;
use crate::house;
use crate::value::*;
use crate::{arr, obj};

const YEAR: f64 = 360.0;
const MAX_GARRISON: f64 = 200.0;
const TUMULTUS_DAYS: f64 = 30.0;
/// Days a dated petition waits for the council to be free of other business before it is lost.
const SCRIPTED_WINDOW: f64 = 120.0;
/// Condition a building loses to an earthquake, flood or gale.
const DAMAGE: f64 = 40.0;
const CARAVAN_HOLD: f64 = 120.0;
const MAX_VOYAGES: usize = 6;
const SPECIALTIES: [&str; 4] = ["wine", "oil", "salt", "cloth"];
const EVENT_GOODS: [&str; 6] = ["wine", "oil", "salt", "cloth", "garum", "leather"];
const STANCES: [&str; 5] = ["hostile", "truce", "friendly", "tributary", "ally"];
/// Acts open only towards the villages within the town's own territory, in the order of their dues.
const HAMLET_ACTS: [&str; 7] = ["dues-light", "dues-custom", "dues-heavy", "hear", "works", "settle", "hospitium"];
/// Grain a subject village of strength 10 brings in each month at light, customary and heavy dues, and what each does to its temper.
const DUES: [(f64, f64); 3] = [(5.0, 2.0), (10.0, 0.0), (20.0, -3.0)];
const HOSPITIUM: f64 = 150.0;
const SETTLERS: f64 = 10.0;
const SETTLE_COST: f64 = 40.0;
const QUARTERED_DEFENCE: f64 = 40.0;

fn data(k: &str) -> V { crate::data::get("REALM").get(k) }
fn realm(w: &V) -> V { w.get("settlement").get("realm") }
fn world(w: &V) -> V { w.get("settlement").get("world") }
fn vessel(kind: &str) -> V { data("VESSELS").get(kind) }
fn carrier(mode: &str) -> &'static str { match mode { "sea" => "merchant", "river" => "barge", _ => "caravan" } }
pub fn year_of(w: &V) -> f64 { w.f("startYearBCE") - floor(w.f("day") / YEAR) }
fn price(w: &V, good: &str) -> f64 { w.get("logistics").get("market").get("prices").f(good) }
fn fail(code: &str, message: &str) -> Option<V> { Some(obj! {"ok" => false, "code" => code, "message" => message}) }
fn s(n: f64) -> String { num_to_string(n) }
fn health(w: &V, d: f64) { for g in w.get("society").get("groups").items() { g.set("health", clamp(g.f("health") + d, 0.0, 100.0)); } }
fn neighbor_name(w: &V, n: f64) -> std::rc::Rc<str> { w.get("neighbors").at(n as usize).sv("name") }
fn store(w: &V, good: &str, q: f64) -> R<()> { change_public(w, good, q); if q > 0.0 { produce_commodity(w, good, q); Ok(()) } else { consume_commodity(w, good, -q).map(|_| ()) } }

// ── State ─────────────────────────────────────────────────────────────────
pub fn initialize_realm(w: &V) {
    let patron = crate::data::get("STORY").get("PATRONS").get(&w.get("options").sv("scenario"));
    let mut friends = vec![obj! {"name" => if patron.is_nullish() { V::str("Publius Aelius") } else { patron }, "favour" => 40}];
    let romans = data("ROMANS"); let n = romans.len();
    let k = roll(w, "realm-friend", &V::from(0.0), n as f64) as usize;
    let mut i = 0;
    while friends.len() < 3 {
        let name = romans.at((k + i * 3) % n).as_str().to_string();
        if !friends.iter().any(|f| f.is("name", &name)) { let favour = if friends.len() == 1 { 20.0 } else { 10.0 }; friends.push(obj! {"name" => name.as_str(), "favour" => favour}); }
        i += 1;
    }
    let era = crate::towns::era_of(&w.get("options")).get("peoples");
    let peoples = town_of(w).get("peoples").items().iter().enumerate().map(|(i, p)| {
        let e = era.at(i); let (stance, strength) = if e.truthy() { (e.at(0), e.at(1)) } else { (p.get("stance"), p.get("strength")) };
        obj! {"id" => i as f64, "stance" => stance.clone(), "strength" => strength, "truceUntil" => if stance.str_eq("truce") { YEAR } else { 0.0 }, "raided" => -YEAR, "trade" => false, "dues" => 1, "temper" => 50, "heard" => -YEAR, "worked" => -YEAR, "client" => false}
    }).collect();
    w.get("settlement").set("realm", obj! {
        "fleet" => obj! {"fishing" => if landing(w) { 2.0 } else { 0.0 }, "barge" => 0, "merchant" => 0, "warship" => 0},
        "yard" => arr![], "voyages" => arr![], "nextVoyage" => 0, "routes" => arr![], "glut" => V::arr(vec![V::from(0.0); w.get("neighbors").len() + emporia().len()]),
        "garrison" => 0, "auxilia" => 0, "auxiliaUntil" => 0, "tumultusUntil" => 0, "tumultusLast" => -YEAR, "reliefUntil" => 0, "sanctionUntil" => 0, "lent" => obj! {"men" => 0, "until" => 0}, "quartered" => 0, "enrolled" => 0, "municipium" => false, "sacra" => "customary",
        "peoples" => V::arr(peoples),
        "rome" => obj! {"influence" => 20, "friends" => V::arr(friends), "envoy" => -YEAR},
        "houses" => crate::town_houses::create_town_houses(w),
        "inscriptions" => V::arr(vec![]),
        "dedications" => arr![], "vow" => V::Null, "event" => V::Null,
        "tally" => obj! {"catch" => 0, "voyages" => 0, "caravans" => 0, "visitors" => 0, "dues" => 0, "raids" => 0}, "book" => arr![]
    });
    initialize_tenants(w);
    realm(w).set("house", house::create_house(w));
    // From here the town counts by the civil calendar: the first term runs to the same civil date next year.
    for o in w.get("society").get("offices").items() { o.set("nextElection", o.f("termStart") + crate::society::term_of(w, &o, o.f("termStart"))); }
}
/// A people on the town's borders, from the town registry (undefined when there is none).
pub fn people_def(w: &V, i: f64) -> V { town_of(w).get("peoples").at(i as usize) }
/// Days a mounted party needs to a neighbouring town and back: some thirty Roman miles a day on hired mules, and a day of talk.
pub fn riding_days(w: &V, neighbor: f64) -> f64 { ceil(w.get("neighbors").at(neighbor as usize).f("distance") / 15.0) + 1.0 }
/// Days before business done at a distance takes effect: the round trip, or the notice a festival needs.
pub fn errand_days(w: &V, c: &V) -> f64 {
    match &*c.sv("type") {
        "realm.rome" => 2.0 * town_of(w).get("romeDays").or_n(3.0),
        "realm.people" => { let from = people_def(w, c.f("people")).get("from"); if from.is_str() { 12.0 } else { riding_days(w, from.n()) + 2.0 } }
        "festival" => 8.0,
        _ => riding_days(w, c.f("neighbor")),
    }
}
fn idle(w: &V, kind: &str) -> f64 { let r = realm(w); r.get("fleet").f(kind) - r.get("voyages").count(|v| v.is("carrier", kind)) as f64 }
fn mule_busy(w: &V) -> f64 { realm(w).get("voyages").sum(|v| if v.is("carrier", "caravan") { ceil(max(v.f("quantity"), v.f("backQuantity")) / 20.0) } else { 0.0 }) }
fn deity(w: &V, id: &str) -> bool { realm(w).get("dedications").some(|d| d.is("god", id)) }
/// A temple dedicated to the god stands and works.
pub fn favoured(w: &V, id: &str) -> bool { let tiles = w.get("map").get("tiles"); realm(w).get("dedications").some(|d| d.is("god", id) && functioning(&tiles.getv(&d.get("tile")))) }
fn treaty_authority(w: &V) -> bool { town_of(w).t("treaty") || realm(w).f("sanctionUntil") > w.f("day") }
/// Men kept from the fields by the garrison and the emergency levy.
pub fn realm_labor(w: &V) -> f64 {
    let r = realm(w); if !r.truthy() { return 0.0; }
    let lent = r.get("lent"); let day = w.f("day");
    // Hands away from work: the garrison, men lent to Rome, the levy in a tumult, and men sent out against a band.
    r.f("garrison") + if lent.f("until") > day { lent.f("men") } else { 0.0 } + if r.f("tumultusUntil") > day { floor(w.f("baseLabor") / 2.0) } else { 0.0 }
        + w.get("settlement").get("world").get("threats").at(0).get("sally").or_n(0.0)
}
/// Defence the realm adds against a threat: garrison, auxiliaries, arms, walls, relief, levy, Mars, a vow and warships at sea.
pub fn realm_defence(w: &V, t: &V) -> f64 {
    let r = realm(w); if !r.truthy() { return 0.0; }
    let day = w.f("day"); let on = |k: &str, v: f64| if r.f(k) > day { v } else { 0.0 };
    floor(r.f("garrison") / 2.0) + on("auxiliaUntil", r.f("auxilia")) + min(20.0, floor(public_stock(w, "arms") / 10.0)) + 8.0 * min(5.0, working(w, &["wall"]))
        + on("reliefUntil", 40.0) + on("tumultusUntil", 60.0)
        + if t.is("from", "sea") { 15.0 * r.get("fleet").f("warship") } else { 0.0 } + 10.0 * r.get("peoples").count(|p| p.is("stance", "ally")) as f64
        + on("quartered", QUARTERED_DEFENCE) + min(10.0, floor(r.f("enrolled") / 20.0))
        + 5.0 * r.get("peoples").count(|p| p.f("temper") >= 70.0 && !p.is("stance", "hostile") && people_def(w, p.f("id")).t("subject")) as f64
}
fn markets(w: &V) -> f64 { working(w, &["market", "macellum"]) + 2.0 * working(w, &["emporium"]) }
fn landing(w: &V) -> bool { working(w, &["landing", "harbor", "fishery"]) > 0.0 }
fn emporia() -> V { data("EMPORIA") }
fn hired_hold(mode: &str) -> f64 { if mode == "road" { 120.0 } else { 150.0 } }
fn market_name(w: &V, m: f64) -> String { let n = w.get("neighbors"); let i = m as usize; if i < n.len() { n.at(i).sv("name").to_string() } else { emporia().at(i - n.len()).sv("name").to_string() } }
fn market_offers(w: &V, m: f64, good: &str) -> bool { let n = w.get("neighbors").len(); let i = m as usize; if i < n { SPECIALTIES[i % 4] == good } else { emporia().at(i - n).get("offers").includes(&V::str(good)) } }
/// Days one way to a market by this kind of route, or None when no carrier can get there now.
fn passage(w: &V, m: f64, mode: &str) -> Option<f64> {
    let n = w.get("neighbors").len(); let i = m as usize;
    if i < n { let r = route_to(w, m, mode); return if r.truthy() { Some(r.f("travelDays")) } else { None }; }
    let e = emporia().at(i - n); let year = year_of(w); let day = w.f("day");
    if mode == "sea" && w.get("routes").some(|r| r.is("type", "sea") && r.t("open") && r.f("closedUntil") <= day) && !e.get("closed").some(|s| year <= s.at(0).n() && year >= s.at(1).n()) { let days = e.get("days"); Some(days.get(&w.get("options").sv("scenario")).or(days.get("default")).n()) } else { None }
}
/// Coins a cargo fetches: distance, an open route, a buyer who seeks it and Mercury raise the price; a glutted market lowers it.
fn cargo_value(w: &V, m: f64, good: &str, quantity: f64) -> f64 {
    let r = realm(w); let n = w.get("neighbors").len(); let i = m as usize;
    let base = if i < n { 120.0 + min(60.0, floor(w.get("neighbors").at(i).f("distance") / 4.0)) + if r.get("routes").includes(&V::from(m)) { 15.0 } else { 0.0 } } else { 150.0 + if emporia().at(i - n).get("seeks").includes(&V::str(good)) { 40.0 } else { 0.0 } };
    let markup = base + if favoured(w, "mercury") { 10.0 } else { 0.0 } - r.get("glut").at(i).n();
    floor(quantity * price(w, good) * max(40.0, markup) / 100.0)
}
fn import_cost(w: &V, good: &str, quantity: f64) -> f64 { floor(quantity * price(w, good) * 7.0 / 10.0) }
fn carrier_fee(w: &V, m: f64, load: f64) -> f64 { 12.0 + ceil(load * if (m as usize) < w.get("neighbors").len() { 2.0 } else { 3.0 } / 10.0) }
/// The route a carrier of this kind would take to a neighbour, if one is open.
fn route_to(w: &V, neighbor: f64, ty: &str) -> V {
    let day = w.f("day"); let n = V::from(neighbor);
    w.get("routes").find(|r| r.get("from").same(&n) && r.is("type", ty) && r.t("open") && r.f("closedUntil") <= day)
}

// ── Commands ──────────────────────────────────────────────────────────────
pub fn realm_syntax(c: &V, w: &V) -> bool {
    let keys = sorted_keys(c); let n = w.get("neighbors").len() as f64; let peoples = realm(w).get("peoples").len() as f64;
    let list = |k: &str, table: &str| data(table).includes(&c.get(k));
    match c.get("type").as_str() {
        "realm.vessel" => keys == "kind,type" && c.get("kind").is_str() && data("VESSELS").has(&c.sv("kind")),
        "realm.voyage" => {
            let (mode, good, back, q, bq) = (c.get("mode"), c.get("good"), c.get("back"), c.get("quantity"), c.get("backQuantity"));
            keys == "back,backQuantity,good,hired,market,mode,quantity,type" && mode.is_str() && ["sea", "river", "road"].contains(&mode.as_str()) && int(&c.get("market"), 0.0, n + emporia().len() as f64 - 1.0) && c.get("hired").is_bool()
                && (if good.is_str() && good.as_str().is_empty() { int(&q, 0.0, 0.0) } else { list("good", "CARGO") && int(&q, 10.0, 200.0) })
                && (if back.is_str() && back.as_str().is_empty() { int(&bq, 0.0, 0.0) } else { list("back", "IMPORTS") && int(&bq, 10.0, 200.0) }) && q.n() + bq.n() > 0.0
        }
        "realm.route" => keys == "neighbor,type" && int(&c.get("neighbor"), 0.0, n - 1.0),
        "realm.garrison" => keys == "size,type" && int(&c.get("size"), 0.0, MAX_GARRISON),
        "realm.tumultus" => keys == "type",
        "realm.people" => keys == "act,people,type" && int(&c.get("people"), 0.0, peoples - 1.0) && list("act", "PEOPLE_ACTS"),
        "realm.dedicate" => keys == "god,tile,type" && c.get("god").is_str() && data("GODS").has(&c.sv("god")) && int(&c.get("tile"), 0.0, w.get("map").get("tiles").len() as f64 - 1.0),
        "realm.vow" => keys == "act,type" && (c.is("act", "make") || c.is("act", "fulfil")),
        "realm.rome" => keys == "act,friend,type" && (c.is("act", "gift") || c.is("act", "envoy") || (c.get("act").is_str() && data("REQUESTS").has(&c.sv("act")))) && int(&c.get("friend"), 0.0, 2.0),
        "realm.house" => keys == "act,house,member,type" && c.get("act").is_str() && house::HOUSE_ACTS.contains(&c.get("act").as_str()) && c.get("member").is_safe_int() && c.f("member") >= -1.0 && c.f("member") < 100000.0 && c.get("house").is_str() && js_len(c.get("house").as_str()) <= 40,
        "realm.sacra" => keys == "plan,type" && c.get("plan").is_str() && house::SACRA.contains(&c.get("plan").as_str()),
        "realm.enrol" => keys == "count,type" && int(&c.get("count"), 5.0, 200.0) && c.f("count") % 5.0 == 0.0,
        _ => false,
    }
}
pub fn realm_issue(w: &V, c: &V) -> Option<V> {
    let r = realm(w); let a = w.get("authority"); let day = w.f("day");
    match c.get("type").as_str() {
        "realm.vessel" => {
            let kind = c.sv("kind"); let v = vessel(&kind); let shipyard = v.is("yard", "shipyard");
            if !a.t("construct") || !a.t("spend") { return fail("AUTHORITY", "Your office cannot commission boats."); }
            if &*kind == "warship" && !a.t("levy") { return fail("AUTHORITY", "Only an office that can levy men may fit out a warship."); }
            if working(w, if shipyard { &["shipyard"] } else { &["landing", "harbor", "shipyard", "fishery"] }) == 0.0 { return fail("YARD", if shipyard { "Sea-going ships need a working shipyard." } else { "Boats are built at a landing, quay or shipyard." }); }
            if &*kind == "barge" && !w.get("routes").some(|x| x.is("type", "river")) { return fail("WATER", "Barges need a river route."); }
            if (&*kind == "merchant" || &*kind == "warship") && !w.get("routes").some(|x| x.is("type", "sea")) { return fail("WATER", "This town has no sea route."); }
            if r.get("fleet").f(&kind) + r.get("yard").count(|y| y.is("kind", &kind)) as f64 >= v.f("cap") { return fail("LIMIT", &format!("The town can keep at most {} of these.", s(v.f("cap")))); }
            if r.get("yard").len() >= 2 { return fail("YARD", "Two hulls are already on the slipways."); }
            if w.f("treasury") < v.f("coins") || w.f("timber") < v.f("timber") { fail("RESOURCES", &format!("{}: {} coins and {} timber.", v.sv("name"), s(v.f("coins")), s(v.f("timber")))) } else { None }
        }
        "realm.voyage" => {
            let mode = c.sv("mode"); let carrier = carrier(&mode); let m = c.f("market"); let q = c.f("quantity"); let bq = c.f("backQuantity"); let good = c.sv("good"); let back = c.sv("back"); let hired = c.t("hired");
            let name = market_name(w, m); let load = max(q, bq); let water = &*mode != "road";
            if !a.t("trade") { return fail("AUTHORITY", "Your office cannot send out trade."); }
            if passage(w, m, &mode).is_none() { return fail("ROUTE", &if (m as usize) >= w.get("neighbors").len() { format!("No ship can reach {name} now: it needs an open sea route and peace with that port.") } else { format!("No open {mode} route to {name}.") }); }
            if hired {
                if if water { !landing(w) } else { markets(w) == 0.0 } { return fail(if water { "LANDING" } else { "MARKET" }, if water { "Shipmasters for hire put in only at a working landing or harbour." } else { "Muleteers for hire gather at a working market." }); }
                if load > hired_hold(&mode) { return fail("LIMIT", &format!("A hired carrier takes at most {}.", s(hired_hold(&mode)))); }
            } else if carrier == "caravan" {
                if markets(w) == 0.0 { return fail("MARKET", "A caravan is made up at a working market."); }
                if load > CARAVAN_HOLD { return fail("LIMIT", &format!("A caravan carries at most {}.", s(CARAVAN_HOLD))); }
                if world(w).get("mules").or_n(0.0) - mule_busy(w) < ceil(load / 20.0) { return fail("MULES", &format!("{} free public mules are needed (one for every 20 units).", s(ceil(load / 20.0)))); }
            } else {
                let v = vessel(carrier); let vname = v.sv("name").to_lowercase();
                if idle(w, carrier) < 1.0 { return fail("VESSEL", &format!("No {vname} is free in port.")); }
                if load > v.f("hold") { return fail("LIMIT", &format!("A {vname} carries at most {}.", s(v.f("hold")))); }
            }
            if r.get("voyages").len() >= MAX_VOYAGES { return fail("LIMIT", &format!("{MAX_VOYAGES} ventures are already under way.")); }
            if !back.is_empty() && !market_offers(w, m, &back) { return fail("OFFER", &format!("{name} does not sell {back}.")); }
            if q != 0.0 { let have = public_stock(w, &good); if have < q { return fail("STOCK", &format!("The public stores hold only {} {good}.", s(have))); } }
            let coins = if hired { carrier_fee(w, m, q + bq) } else { 0.0 } + if back.is_empty() { 0.0 } else { import_cost(w, &back, bq) };
            if coins != 0.0 && (!a.t("spend") || w.f("treasury") < coins) { fail("FUNDS", &format!("This venture needs {} coins on departure and spending authority.", s(coins))) } else { None }
        }
        "realm.route" => {
            let n = c.get("neighbor"); let rel = world(w).get("relations").getv(&n);
            if !a.t("trade") || !a.t("spend") { return fail("AUTHORITY", "Your office cannot conclude trade agreements."); }
            if r.get("routes").includes(&n) { return fail("OPEN", "A trade route to this town is already open."); }
            if !w.get("routes").some(|x| x.get("from").same(&n) && x.t("open")) { return fail("ROUTE", "No road, river or sea route reaches this town."); }
            if rel.truthy() && rel.f("trust") < 45.0 { return fail("TRUST", &format!("{} does not trust you enough (45 needed, {} now).", neighbor_name(w, n.n()), s(rel.f("trust")))); }
            if w.f("treasury") < 150.0 { fail("FUNDS", "Guest-gifts for the agreement cost 150 coins.") } else { None }
        }
        "realm.garrison" => {
            if !a.t("levy") { return fail("AUTHORITY", "Your office cannot raise a garrison."); }
            if c.f("size") > r.f("garrison") && c.f("size") - r.f("garrison") > w.f("labor") { fail("LABOR", &format!("Only {} free hands can be called up.", s(w.f("labor")))) } else { None }
        }
        "realm.tumultus" => {
            if !a.t("levy") { return fail("AUTHORITY", "Your office cannot call a dilectus."); }
            if world(w).get("threats").len() == 0 && !w.get("living").get("war").truthy() { return fail("PEACE", "A tumultus is declared only when an enemy is near or at war."); }
            if day < r.f("tumultusLast") + YEAR { fail("RECENT", "The men were called out within the year; another call would empty the fields.") } else { None }
        }
        "realm.people" => people_issue(w, c),
        "realm.dedicate" => {
            let t = w.get("map").get("tiles").getv(&c.get("tile")); let god = c.sv("god"); let g = data("GODS").get(&god); let b = t.get("building");
            if !a.t("ritual") { return fail("AUTHORITY", "Your office cannot dedicate temples."); }
            if !b.truthy() || &*role(w, &b.sv("type")) != "temple" || !functioning(&t) { return fail("TEMPLE", "Choose a standing temple."); }
            if r.get("dedications").some(|d| d.get("tile").same(&c.get("tile"))) { return fail("DEDICATED", "This temple is already dedicated."); }
            if deity(w, &god) { return fail("DEDICATED", &format!("{} already has a temple here.", g.sv("name"))); }
            if g.f_or("fromYearBCE", 0.0) != 0.0 && year_of(w) > g.f("fromYearBCE") { fail("ERA", &format!("The cult of {} reaches Rome only in {} BCE.", g.sv("name"), s(g.f("fromYearBCE")))) } else { None }
        }
        "realm.vow" => {
            if !a.t("ritual") { return fail("AUTHORITY", "Your office cannot vow for the town."); }
            if c.is("act", "make") {
                return if r.get("vow").truthy() { fail("VOW", "A vow is already owed.") }
                else if world(w).get("threats").len() == 0 && !world(w).get("epidemic").truthy() && !w.get("living").get("war").truthy() { fail("PEACE", "Vows are made in danger: war, raiders or pestilence.") } else { None };
            }
            if !r.get("vow").truthy() { fail("VOW", "No vow is owed.") } else if !a.t("spend") || w.f("treasury") < 300.0 { fail("FUNDS", "Games and a dedication cost 300 coins.") } else { None }
        }
        "realm.rome" => {
            let act = c.sv("act"); let rome = r.get("rome"); let f = rome.get("friends").getv(&c.get("friend"));
            if &*act == "gift" { return if !a.t("spend") || w.f("treasury") < 100.0 { fail("FUNDS", "A worthy gift costs 100 coins.") } else { None }; }
            if &*act == "envoy" { return if day < rome.f("envoy") + 180.0 { fail("RECENT", "An embassy went within the half-year.") } else if w.f("treasury") < 60.0 { fail("FUNDS", "An embassy costs 60 coins.") } else { None }; }
            if f.f("favour") < 30.0 { return fail("FAVOUR", &format!("{} will not speak for you (favour 30 needed).", f.sv("name"))); }
            if &*act == "sanction" && town_of(w).t("treaty") { return fail("AUTHORITY", "Your commission already empowers you to treat."); }
            if &*act == "sanction" && r.get("peoples").len() == 0 { return fail("PEOPLES", "No independent peoples border this town."); }
            let cost = data("REQUESTS").get(&act).f("cost");
            if rome.f("influence") < cost { fail("INFLUENCE", &format!("This needs {} influence (you have {}).", s(cost), s(rome.f("influence")))) } else { None }
        }
        "realm.house" => house::house_issue(w, c),
        "realm.sacra" => house::sacra_issue(w),
        "realm.enrol" => house::enrol_issue(w, c),
        _ => fail("MALFORMED", "Unknown realm command."),
    }
}
fn people_issue(w: &V, c: &V) -> Option<V> {
    let r = realm(w); let p = r.get("peoples").getv(&c.get("people")); let name = people_def(w, c.f("people")).sv("name"); let a = w.get("authority");
    let stance = p.sv("stance"); let strength = p.f("strength"); let recent = w.f("day") - p.f("raided") < YEAR; let hostile = &*stance == "hostile";
    let at_odds = || fail("STANCE", &format!("The {name} are not at war with you."));
    let act = c.sv("act"); let subject = people_def(w, c.f("people")).t("subject"); let day = w.f("day");
    if HAMLET_ACTS.contains(&&*act) {
        if !subject { return fail("SUBJECT", &format!("The {name} are a people of their own, outside your territory.")); }
        if hostile { return fail("STANCE", &format!("The {name} have taken to the hills against you.")); }
    }
    match &*act {
        "dues-light" | "dues-custom" | "dues-heavy" => if !a.t("tax") { fail("AUTHORITY", "Only the sitting magistrate sets what the villages owe.") } else if p.f("dues") == HAMLET_ACTS.iter().position(|x| *x == &*act).unwrap_or(0) as f64 { fail("SET", "That is what they pay now.") } else { None },
        "hear" => if !a.t("tax") { fail("AUTHORITY", "Only the sitting magistrate gives judgment.") } else if day - p.f("heard") < YEAR / 2.0 { fail("RECENT", "You sat in judgment there within the half-year.") } else { None },
        "works" => if !a.t("construct") { fail("AUTHORITY", "Only the sitting magistrate calls out labour for the town’s works.") } else if day - p.f("worked") < YEAR { fail("RECENT", "They have given their days of labour this year.") } else if p.f("temper") < 30.0 { fail("TEMPER", &format!("The {name} will not come: they are too sore against the town.")) } else { None },
        "settle" => if !house::incolae(w).truthy() { fail("REGISTER", "The town keeps no register of resident foreigners.") } else if !a.t("spend") || w.f("treasury") < SETTLE_COST { fail("FUNDS", &format!("House-plots and seed for {} households cost {} coins.", s(SETTLERS), s(SETTLE_COST))) }
            else if w.f("housing") - w.f("population") < SETTLERS + 2.0 { fail("HOUSING", &format!("There are not houses for {} more households.", s(SETTLERS))) } else if strength < 10.0 { fail("STRENGTH", "Their villages are too thin to spare anyone.") } else { None },
        "hospitium" => if p.t("client") { fail("CLIENT", "They are already your family’s guest-friends.") } else if house::purse(w).f("wealth") < HOSPITIUM { fail("FUNDS", &format!("Gifts and a bronze token of guest-friendship cost {} coins from the family purse.", s(HOSPITIUM))) } else { None },
        "gifts" => if !hostile { at_odds() } else if !a.t("spend") || w.f("treasury") < 100.0 + strength * 3.0 { fail("FUNDS", &format!("Gifts to buy a truce cost {} coins.", s(100.0 + strength * 3.0))) } else { None },
        "parley" => if !hostile { at_odds() } else { None },
        "raid" => {
            if !a.t("levy") { return fail("AUTHORITY", "Your office cannot lead men out."); }
            if !hostile { return at_odds(); }
            if !recent && !treaty_authority(w) { return fail("LAW", "Without the senate’s sanction a raid may only answer a raid made within the year."); }
            if r.f("garrison") < 40.0 && r.f("tumultusUntil") <= w.f("day") { fail("MEN", "A raid needs a garrison of 40 or a tumultus.") } else { None }
        }
        "demand" => if !hostile && &*stance != "truce" { fail("STANCE", "Only a beaten enemy pays tribute.") } else if strength >= 25.0 { fail("STRENGTH", &format!("The {name} are too strong to submit (strength {}; under 25 needed).", s(strength))) } else if !treaty_authority(w) { fail("LAW", "Imposing tribute needs the senate’s sanction or a prefect’s commission.") } else { None },
        "trade" => if p.t("trade") { fail("OPEN", "Trade is already open.") } else if !["friendly", "tributary", "ally"].contains(&&*stance) { fail("STANCE", &format!("The {name} will not trade while at odds with you.")) } else if !a.t("trade") { fail("AUTHORITY", "Your office cannot open trade.") } else { None },
        "enlist" => if !["friendly", "ally"].contains(&&*stance) { fail("STANCE", &format!("The {name} will not serve you.")) } else if r.f("auxiliaUntil") > w.f("day") { fail("SERVING", "Auxiliaries are already serving.") } else if !a.t("levy") || !a.t("spend") || w.f("treasury") < 150.0 { fail("FUNDS", "Pay for 30 auxiliaries for half a year: 150 coins.") } else { None },
        "alliance" => if &*stance != "friendly" { fail("STANCE", "Only a friendly people can become allies.") } else if !treaty_authority(w) { fail("LAW", "An alliance needs the senate’s sanction or a prefect’s commission.") } else { None },
        "war" => if hostile { fail("STANCE", "You are already at war.") } else if !treaty_authority(w) { fail("LAW", "Only the senate, or a prefect with its commission, declares war.") } else { None },
        "peace" => if !hostile && &*stance != "truce" { fail("STANCE", "You are not at war.") } else if !treaty_authority(w) { fail("LAW", "Peace needs the senate’s sanction or a prefect’s commission; buy a truce instead.") } else { None },
        _ => fail("MALFORMED", "Unknown act."),
    }
}
pub fn execute_realm(w: &V, c: &V) -> R<()> {
    let r = realm(w); let day = w.f("day");
    match c.get("type").as_str() {
        "realm.vessel" => {
            let kind = c.sv("kind"); let v = vessel(&kind);
            w.add("treasury", -v.f("coins")); w.add("timber", -v.f("timber")); consume_commodity(w, "timber", v.f("timber"))?;
            r.get("yard").push(obj! {"kind" => &*kind, "ready" => day + v.f("days")});
            report(w, "economy", &format!("{} laid down", v.sv("name")), &format!("The hull will be ready in {} days.", s(v.f("days"))));
        }
        "realm.voyage" => {
            let mode = c.sv("mode"); let m = c.f("market"); let q = c.f("quantity"); let bq = c.f("backQuantity"); let good = c.sv("good"); let back = c.sv("back"); let hired = c.t("hired");
            let name = market_name(w, m); let days = 2.0 * passage(w, m, &mode).unwrap_or(0.0) + 2.0; let value = if q != 0.0 { cargo_value(w, m, &good, q) } else { 0.0 };
            let fee = if hired { carrier_fee(w, m, q + bq) } else { 0.0 }; let cost = if back.is_empty() { 0.0 } else { import_cost(w, &back, bq) };
            if q != 0.0 { store(w, &good, -q)?; r.set("glut", V::arr(r.get("glut").items().iter().enumerate().map(|(i, g)| if i == m as usize { V::from(min(60.0, g.n() + ceil(q / 10.0))) } else { g.clone() }).collect())); }
            w.add("treasury", -(fee + cost));
            let id = r.f("nextVoyage"); r.set("nextVoyage", id + 1.0);
            r.get("voyages").push(obj! {"id" => id, "carrier" => if hired { "hired" } else { carrier(&mode) }, "mode" => &*mode, "market" => m, "good" => &*good, "quantity" => q, "value" => value, "back" => &*back, "backQuantity" => bq, "returns" => day + days});
            let out = if q != 0.0 { format!("{} {good} for {name}, expected to fetch {} coins", s(q), s(value)) } else { format!("In ballast for {name}") };
            let home = if back.is_empty() { String::new() } else { format!("; {} {back} to come home ({} coins)", s(bq), s(cost)) };
            let fee_text = if fee != 0.0 { format!("; carrier’s fee {}", s(fee)) } else { String::new() };
            report(w, "economy", if &*mode == "road" { "A caravan sets out" } else { "A cargo sails" }, &format!("{out}{home}{fee_text}. Back in {} days.", s(days)));
        }
        "realm.route" => {
            let n = c.f("neighbor"); w.add("treasury", -150.0); r.get("routes").push(n); r.get("routes").sort_by(|a, b| a.n() - b.n());
            let rel = world(w).get("relations").at(n as usize); if rel.truthy() { rel.set("trust", clamp(rel.f("trust") + 5.0, 0.0, 100.0)); }
            report_s(w, "economy", &format!("Trade route to {}", neighbor_name(w, n)), &format!("Merchants will come and go each month, paying dues at the market and bringing {}.", SPECIALTIES[n as usize % 4]), "significant");
        }
        "realm.garrison" => {
            let before = r.f("garrison"); let size = c.f("size"); r.set("garrison", size); refresh(w)?;
            report(w, "administration", if size > before { "The garrison is reinforced" } else { "Men stood down" }, &format!("{} men now stand guard. They eat {} grain a month and do no farm work.", s(size), s(ceil(size / 2.0))));
        }
        "realm.tumultus" => {
            r.set("tumultusUntil", day + TUMULTUS_DAYS); r.set("tumultusLast", day); if !favoured(w, "mars") { bump(w, &[-4.0, -2.0, 0.0]); } refresh(w)?;
            report_s(w, "administration", "Tumultus declared", &format!("Every man able to bear arms is called out for {} days, without exemptions: defence +60, and half the town’s labour stands idle.", s(TUMULTUS_DAYS)), "urgent");
        }
        "realm.people" => execute_people(w, c)?,
        "realm.dedicate" => {
            let god = c.sv("god"); let g = data(if house::greek_city(w) { "GREEK_GODS" } else { "GODS" }).get(&god);
            r.get("dedications").push(obj! {"tile" => c.get("tile"), "god" => &*god}); r.get("dedications").sort_by(|a, b| a.f("tile") - b.f("tile")); bump(w, &[0.0, 0.0, 4.0]);
            report_s(w, "religion", &format!("Temple dedicated to {}", g.sv("name")), &g.sv("gift"), "significant");
        }
        "realm.vow" => if c.is("act", "make") {
            r.set("vow", obj! {"due" => day + YEAR}); bump(w, &[2.0, 0.0, 3.0]);
            report_s(w, "religion", "A vow for the town", "Before the assembled people the magistrate vows games and a gift to the gods if the town comes through. The town takes heart. Pay 300 coins within the year.", "significant");
        } else {
            w.add("treasury", -300.0); r.set("vow", V::Null); bump(w, &[3.0, 0.0, 6.0]);
            report(w, "religion", "The vow is paid", "Games are held and a gift set up in the temple. The priests are content.");
        },
        "realm.rome" => execute_rome(w, c)?,
        "realm.house" => house::execute_house(w, c)?,
        "realm.sacra" => house::execute_sacra(w, c),
        "realm.enrol" => house::execute_enrol(w, c)?,
        _ => {}
    }
    Ok(())
}
fn execute_people(w: &V, c: &V) -> R<()> {
    let r = realm(w); let i = c.f("people"); let p = r.get("peoples").at(i as usize); let name = people_def(w, i).sv("name"); let day = w.f("day");
    match c.get("act").as_str() {
        "gifts" => { w.add("treasury", -(100.0 + p.f("strength") * 3.0)); p.set("stance", "truce"); p.set("truceUntil", day + 2.0 * YEAR); report_s(w, "region", &format!("Truce with the {name}"), "Gifts and hostages buy two years of peace.", "significant"); }
        "parley" => {
            let defence = 10.0 + realm_defence(w, &V::Undef);
            if defence >= p.f("strength") { p.set("stance", "truce"); p.set("truceUntil", day + YEAR); report_s(w, "region", &format!("The {name} agree a truce"), "Seeing the town armed, their elders accept a year’s truce.", "significant"); }
            else { p.set("strength", min(90.0, p.f("strength") + 5.0)); report_s(w, "region", &format!("The {name} send the envoys back"), &format!("They judge the town weak (defence {} against their {}).", s(defence), s(p.f("strength"))), "significant"); }
        }
        "raid" => {
            let force = floor(r.f("garrison") / 2.0) + if r.f("tumultusUntil") > day { 40.0 } else { 0.0 } + min(20.0, floor(public_stock(w, "arms") / 10.0)) + roll(w, "realm-raid", &V::from(day * 8.0 + i), 31.0);
            r.get("tally").add("raids", 1.0);
            if force > p.f("strength") {
                let plunder = p.f("strength") * 4.0; w.add("treasury", plunder); p.set("strength", max(5.0, p.f("strength") - 15.0)); bump(w, &[3.0, 2.0, 0.0]);
                report_s(w, "region", &format!("Raid on the {name}"), &format!("The column burns their villages and drives off cattle: {} coins of plunder. Their strength falls to {}.", s(plunder), s(p.f("strength"))), "significant");
            } else {
                r.add("garrison", -floor(r.f("garrison") / 4.0)); p.set("strength", min(90.0, p.f("strength") + 5.0)); bump(w, &[-3.0, -1.0, 0.0]); refresh(w)?;
                report_s(w, "region", &format!("The raid on the {name} fails"), "Ambushed in the hills, the column comes home with dead and wounded.", "urgent");
            }
        }
        "demand" => { p.set("stance", "tributary"); report_s(w, "region", &format!("The {name} submit"), &format!("They will pay {} coins a year.", s(60.0 + p.f("strength") * 3.0)), "significant"); }
        "trade" => { p.set("trade", true); report(w, "economy", &format!("Trade with the {name}"), "Their hides and wool reach the market: 8 leather and 6 coins of dues a month."); }
        "enlist" => { w.add("treasury", -150.0); r.set("auxilia", 30.0); r.set("auxiliaUntil", day + YEAR / 2.0); report(w, "administration", &format!("Auxiliaries from the {name}"), "Thirty warriors serve the town for half a year: defence +30."); }
        "alliance" => { p.set("stance", "ally"); report_s(w, "region", &format!("Alliance with the {name}"), "They will fight beside the town: defence +10, and no raids.", "significant"); }
        "war" => { p.set("stance", "hostile"); p.set("trade", false); report_s(w, "region", &format!("War with the {name}"), "The town declares war.", "urgent"); }
        "peace" => { p.set("stance", "friendly"); p.set("truceUntil", 0.0); report_s(w, "region", &format!("Peace with the {name}"), "A treaty ends the war.", "significant"); }
        act @ ("dues-light" | "dues-custom" | "dues-heavy") => {
            let level = HAMLET_ACTS.iter().position(|x| *x == act).unwrap_or(0); p.set("dues", level as f64);
            report(w, "region", &format!("Dues of the {name}"), &format!("For the ager publicus they hold they will bring {} grain a month{}.", s(floor(p.f("strength") * DUES[level].0 / 10.0)), match level { 2 => ". They say it is more than the land bears", 1 => ", as is customary", _ => ", a token of whose land it is" }));
        }
        "hear" => { p.set("heard", day); p.set("temper", min(100.0, p.f("temper") + 10.0)); bump(w, &[1.0, 0.0, 0.0]); report(w, "region", &format!("Judgment among the {name}"), "You sit for two days under their oak: boundary stones, a debt, a stolen ox. Those the town had in chains for small wrongs are let go."); }
        "works" => {
            p.set("worked", day); p.add("temper", -8.0); w.add("timber", 30.0); w.add("stone", 20.0); produce_commodity(w, "timber", 30.0); produce_commodity(w, "stone", 20.0);
            report(w, "administration", &format!("The {name} give their days of labour"), "Five days a man and three a yoke of oxen, as those who hold land in the territory owe: they cut and cart 30 timber and 20 stone for the town’s works.");
        }
        "settle" => {
            w.add("treasury", -SETTLE_COST); p.add("strength", -2.0); p.set("temper", min(100.0, p.f("temper") + 5.0));
            for x in [house::incolae(w), w.get("society").get("aggregate").find(|g| g.f("id") == 0.0), w.get("cohorts").at(0)] { x.add("count", SETTLERS); x.add("wealth", SETTLERS * 30.0); }
            let living = w.get("living"); if living.truthy() { let ages = living.get("ages"); ages.set("1", ages.at(1).n() + SETTLERS - 2.0); ages.set("0", ages.at(0).n() + 2.0); living.get("tally").add("arrivals", SETTLERS); }
            refresh(w)?; report(w, "population", &format!("{} households of the {name} move into the town", s(SETTLERS)), "They are entered as resident foreigners: free, taxed and liable for the town’s works, but without the vote until they are enrolled.");
        }
        "hospitium" => { house::pay(w, HOSPITIUM)?; p.set("client", true); p.set("temper", min(100.0, p.f("temper") + 15.0)); report_s(w, "region", &format!("Guest-friendship with the {name}"), "Your house and their elders exchange tokens. They will bring your family a gift each year, and look to it against any magistrate who presses them too hard.", "significant"); }
        _ => {}
    }
    Ok(())
}
fn execute_rome(w: &V, c: &V) -> R<()> {
    let r = realm(w); let rome = r.get("rome"); let f = rome.get("friends").getv(&c.get("friend")); let act = c.sv("act"); let fname = f.sv("name");
    if &*act == "gift" {
        w.add("treasury", -100.0); f.set("favour", min(100.0, f.f("favour") + 8.0)); rome.set("influence", min(100.0, rome.f("influence") + 2.0));
        report(w, "politics", &format!("A gift for {fname}"), &format!("Favour {}.", s(f.f("favour")))); return Ok(());
    }
    if &*act == "envoy" {
        w.add("treasury", -60.0); rome.set("envoy", w.f("day")); rome.set("influence", min(100.0, rome.f("influence") + 5.0));
        for x in rome.get("friends").items() { x.set("favour", min(100.0, x.f("favour") + 2.0)); }
        report(w, "politics", "Envoys to the senate", "Your envoys are heard and your friends greet them."); return Ok(());
    }
    let q = data("REQUESTS").get(&act); rome.add("influence", -q.f("cost")); f.set("favour", max(0.0, f.f("favour") - 5.0));
    match &*act {
        "relief" => r.set("reliefUntil", w.f("day") + 60.0),
        "grain" => { w.add("grain", 600.0); w.get("stats").get("grainLedger").add("imports", 600.0); }
        "colonists" => { let co = w.get("cohorts"); co.at(1).add("count", 25.0); co.at(1).add("wealth", 25.0 * 80.0); co.at(0).add("count", 15.0); co.at(0).add("wealth", 15.0 * 30.0); refresh(w)?; }
        "funds" => { w.add("treasury", 500.0); }
        _ => r.set("sanctionUntil", w.f("day") + 2.0 * YEAR),
    }
    report_s(w, "politics", &format!("{fname} wins your request"), &q.sv("text"), "significant");
    Ok(())
}

// ── Petitions ─────────────────────────────────────────────────────────────
pub fn is_realm_petition(kind: &str) -> bool { data("PETITIONS").has(kind) }
pub fn petition(kind: &str) -> V { data("PETITIONS").get(kind) }
fn fill(text: &str, w: &V, e: &V) -> String {
    let n = if e.get("neighbor").is_null() { String::new() } else { neighbor_name(w, e.f("neighbor")).to_string() };
    let g = if e.get("good").is_null() { String::new() } else { e.sv("good").to_string() };
    let p = if e.get("people").is_null() { String::new() } else { people_def(w, e.f("people")).sv("name").to_string() };
    text.replace("{n}", &n).replacen("{g}", &g, 1).replacen("{p}", &p, 1)
}
fn tribute_of(w: &V, e: &V) -> f64 { 100.0 + realm(w).get("peoples").getv(&e.get("people")).f("strength") * 2.0 }
fn choice_of(kind: &str, choice: &str) -> V { petition(kind).get("choices").find(|o| o.is("id", choice)) }
pub fn realm_decision_issue(w: &V, d: &V, choice: &str) -> Option<V> {
    let r = realm(w); let e = r.get("event"); let kind = d.sv("kind"); let x = choice_of(&kind, choice);
    if !e.truthy() || !e.is("kind", &kind) { return fail("DECISION", "This petition has lapsed."); }
    let coins = max(0.0, x.f_or("coins", 0.0)) + if x.t("truce") { tribute_of(w, &e) } else { 0.0 } + if x.has("buy") { floor(x.f("buy") * price(w, &e.sv("good")) * 4.0 / 5.0) } else { 0.0 };
    if coins != 0.0 && (!w.get("authority").t("spend") || w.f("treasury") < coins) { return fail("FUNDS", &format!("This needs {} coins and spending authority.", s(coins))); }
    if x.has("grain") && w.f("grain") < x.f("grain") { return fail("GRAIN", &format!("This needs {} grain.", s(x.f("grain")))); }
    if x.has("men") && w.f("labor") < x.f("men") { return fail("LABOR", &format!("{} free hands are needed.", s(x.f("men")))); }
    if x.f_or("influence", 0.0) < 0.0 && r.get("rome").f("influence") < -x.f("influence") { return fail("INFLUENCE", &format!("This needs {} influence.", s(-x.f("influence")))); }
    None
}
pub fn resolve_realm_decision(w: &V, d: &V, choice: &str) -> R<()> {
    let r = realm(w); let e = r.get("event"); let x = choice_of(&d.sv("kind"), choice);
    let rel = if e.get("neighbor").is_null() { V::Undef } else { world(w).get("relations").getv(&e.get("neighbor")) };
    let num = |k: &str| x.f_or(k, 0.0);
    if num("coins") != 0.0 { w.add("treasury", -num("coins")); }
    if num("grain") != 0.0 { let g = num("grain"); w.add("grain", -g); w.get("stats").get("grainLedger").add("aid", g); w.get("stats").add("grainExported", g); }
    if num("buy") != 0.0 { let good = e.sv("good"); let q = num("buy"); w.add("treasury", -floor(q * price(w, &good) * 4.0 / 5.0)); store(w, &good, q)?; }
    if x.t("truce") { let p = r.get("peoples").getv(&e.get("people")); w.add("treasury", -tribute_of(w, &e)); p.set("stance", "truce"); p.set("truceUntil", w.f("day") + YEAR); }
    if num("strength") != 0.0 { let p = r.get("peoples").getv(&e.get("people")); p.set("strength", clamp(p.f("strength") + num("strength"), 5.0, 90.0)); }
    if num("men") != 0.0 { r.set("lent", obj! {"men" => num("men"), "until" => w.f("day") + 30.0}); refresh(w)?; }
    if num("influence") != 0.0 { let rome = r.get("rome"); rome.set("influence", clamp(rome.f("influence") + num("influence"), 0.0, 100.0)); }
    if rel.truthy() && num("trust") != 0.0 { rel.set("trust", clamp(rel.f("trust") + num("trust"), 0.0, 100.0)); }
    if rel.truthy() && num("resentment") != 0.0 { rel.set("resentment", clamp(rel.f("resentment") + num("resentment"), 0.0, 100.0)); }
    if num("damage") != 0.0 {
        let built: Vec<V> = w.get("map").get("tiles").items().into_iter().filter(|t| { let b = t.get("building"); b.f_or("progress", 0.0) == 100.0 && !b.is("type", "annex") }).collect();
        if !built.is_empty() { for i in 0..num("damage") as usize { let b = built[roll(w, "realm-damage", &V::from(w.f("day") * 8.0 + i as f64), built.len() as f64) as usize].get("building"); b.set("condition", max(0.0, b.f("condition") - DAMAGE)); } }
        refresh(w)?;
    }
    if num("spoil") != 0.0 { let lost = floor(w.f("grain") * num("spoil") / 100.0); w.add("grain", -lost); w.get("stats").add("losses", lost); w.get("stats").get("grainLedger").add("losses", lost); }
    if num("blight") != 0.0 { for estate in w.get("estates").items() { estate.add("grain", -floor(estate.f("grain") * num("blight") / 100.0)); } }
    if x.t("wreck") { if let Some(kind) = ["fishing", "barge", "merchant"].into_iter().find(|k| idle(w, k) > 0.0) { r.get("fleet").add(kind, -1.0); } }
    if num("quarter") != 0.0 { r.set("quartered", w.f("day") + num("quarter")); }
    if x.t("enfranchise") { house::enfranchise(w); }
    if x.get("landCap").truthy() { let cap = x.f("landCap"); for h in crate::town_houses::houses(w).items() { h.set("land", min(h.f("land"), cap)); } }
    if x.get("support").truthy() { bump(w, &x.get("support").items().iter().map(V::n).collect::<Vec<_>>()); }
    r.set("event", V::Null);
    Ok(())
}
fn offer(w: &V, kind: &str, neighbor: V, people: V, good: V) {
    let p = petition(kind); let ev = obj! {"kind" => kind, "neighbor" => neighbor, "people" => people, "good" => good};
    let choices = V::arr(p.get("choices").items().iter().map(|c| obj! {"id" => c.get("id"), "label" => c.get("label"), "description" => c.get("description")}).collect());
    add_decision(w, kind, &fill(&p.sv("title"), w, &ev), &fill(&p.sv("text"), w, &ev), choices, 30.0);
    if w.get("decisions").some(|d| d.is("kind", kind)) { realm(w).set("event", ev); }
}

// ── Daily and monthly steps ───────────────────────────────────────────────
/// Things that fall due on a day: hulls launched, ventures home, loaned men back, the levy dismissed, a vow broken.
pub fn daily_realm(w: &V) -> R<()> {
    let r = realm(w); let day = w.f("day");
    let lent = r.get("lent"); if lent.f("until") != 0.0 && day >= lent.f("until") { r.set("lent", obj! {"men" => 0, "until" => 0}); refresh(w)?; }
    if r.f("quartered") != 0.0 && day >= r.f("quartered") { r.set("quartered", 0.0); report(w, "administration", "The army marches", "The legions break camp. The town counts what they ate and what they bought."); }
    house::house_day(w); house::sacra_day(w);
    if r.f("tumultusUntil") != 0.0 && day >= r.f("tumultusUntil") { r.set("tumultusUntil", 0.0); refresh(w)?; report(w, "administration", "The dilectus is dismissed", "The men go back to their fields."); }
    let vow = r.get("vow");
    if vow.truthy() && day >= vow.f("due") {
        r.set("vow", V::Null); bump(w, &[-2.0, 0.0, -12.0]); health(w, -2.0);
        report_s(w, "religion", "A vow broken", "The year has passed and the games were never held. The priests fear the gods’ anger.", "urgent");
    }
    let fleet = r.get("fleet");
    if r.get("yard").some(|y| y.f("ready") <= day) {
        for y in r.get("yard").items() { if y.f("ready") <= day { let kind = y.sv("kind"); fleet.add(&kind, 1.0); report(w, "economy", &format!("{} launched", vessel(&kind).sv("name")), &format!("The town now has {}.", s(fleet.f(&kind)))); } }
        r.set("yard", r.get("yard").filter(|y| y.f("ready") > day));
    }
    if !r.get("voyages").some(|v| day >= v.f("returns")) { return Ok(()); }
    let pirates = world(w).get("threats").some(|t| t.is("kind", "pirates"));
    for v in r.get("voyages").items() {
        if day < v.f("returns") { continue; }
        let m = v.f("market"); let name = market_name(w, m); let own = v.is("carrier", "merchant"); let road = v.is("mode", "road");
        if v.is("mode", "sea") && pirates && fleet.f("warship") == 0.0 && roll(w, "realm-voyage-loss", &v.get("id"), 3.0) == 0.0 {
            if own && fleet.f("merchant") != 0.0 { fleet.add("merchant", -1.0); }
            report_s(w, "economy", "A ship lost to pirates", &format!("The venture to {name} never comes home{}.", if own { ", and the town’s ship with it" } else { "" }), "urgent"); continue;
        }
        w.add("treasury", v.f("value")); r.get("tally").add(if road { "caravans" } else { "voyages" }, 1.0);
        let back = v.sv("back"); if !back.is_empty() { store(w, &back, v.f("backQuantity"))?; }
        let rel = world(w).get("relations").at(m as usize); if rel.truthy() { rel.set("dependence", clamp(rel.f("dependence") + 2.0, 0.0, 100.0)); }
        let sold = if v.f("quantity") != 0.0 { format!("{} {} sold at {name} for {} coins", s(v.f("quantity")), v.sv("good"), s(v.f("value"))) } else { format!("Back from {name}") };
        let unloaded = if back.is_empty() { String::new() } else { format!("; {} {back} unloaded", s(v.f("backQuantity"))) };
        report(w, "economy", if road { "The caravan returns" } else { "A ship comes home" }, &format!("{sold}{unloaded}."));
    }
    r.set("voyages", r.get("voyages").filter(|v| day < v.f("returns")));
    Ok(())
}
pub fn monthly_realm(w: &V) -> R<()> {
    let r = realm(w); let day = w.f("day"); let doy = day % YEAR; let month = floor(doy / 30.0); let dv = V::from(day);
    let pirates = world(w).get("threats").some(|t| t.is("kind", "pirates"));
    // A petition that lapsed: a disaster takes its course whether or not the council met.
    let event = r.get("event");
    if event.truthy() && !w.get("decisions").some(|d| d.get("kind").same(&event.get("kind"))) { let lapsed = data("PETITIONS").get(&event.sv("kind")).get("unanswered"); if lapsed.is_str() { resolve_realm_decision(w, &event, lapsed.as_str())?; } r.set("event", V::Null); }
    r.set("glut", V::arr(r.get("glut").items().iter().map(|g| V::from(max(0.0, g.n() - 4.0))).collect()));
    let fleet = r.get("fleet");
    // Fishing: a smaller catch in the winter months, half when pirates are about.
    if fleet.f("fishing") != 0.0 && landing(w) {
        let mut fish = fleet.f("fishing") * (if month >= 9.0 { 6.0 } else { 14.0 } + if favoured(w, "neptune") { 4.0 } else { 0.0 });
        if pirates { fish = floor(fish / 2.0); }
        store(w, "fish", fish)?; r.get("tally").add("catch", fish);
    }
    // Households buy fish from the public stalls; a full table is a healthier one.
    let want = ceil(w.f("population") / 25.0); let fp = price(w, "fish"); let wealth = w.get("cohorts").sum(|c| floor(c.f("wealth") / 2.0));
    let sold = min(min(want, public_stock(w, "fish")), floor(wealth / fp));
    if sold > 0.0 {
        pay(w, sold * fp)?; store(w, "fish", -sold)?; w.add("treasury", sold * fp); w.get("settlement").add("revenue", sold * fp);
        if sold == want { health(w, 1.0); }
    }
    // Fresh fish keeps only a few days: what the stalls and the vats cannot take rots.
    let rotten = public_stock(w, "fish") - 150.0; if rotten > 0.0 { store(w, "fish", -rotten)?; }
    // Open routes: dues at the market and the neighbour's goods.
    let mut dues = 0.0;
    for n in r.get("routes").items() {
        if !w.get("routes").some(|x| x.get("from").same(&n) && x.t("open") && x.f("closedUntil") <= day) { continue; }
        dues += min(30.0, 5.0 + 4.0 * markets(w)) + if favoured(w, "mercury") { 2.0 } else { 0.0 } + if favoured(w, "hercules") { 3.0 } else { 0.0 }; r.get("tally").add("visitors", 1.0);
        let good = SPECIALTIES[n.n() as usize % 4]; let cost = 20.0 * price(w, good);
        if public_stock(w, good) < 80.0 && w.f("treasury") >= cost + 600.0 { w.add("treasury", -cost); store(w, good, 20.0)?; }
    }
    for p in r.get("peoples").items() { if p.t("trade") { dues += 6.0; store(w, "leather", 8.0)?; } }
    w.add("treasury", dues); r.get("tally").add("dues", dues);
    // Gods.
    let rome = r.get("rome");
    if favoured(w, "jupiter") { rome.set("influence", min(100.0, rome.f("influence") + 1.0)); }
    if favoured(w, "juno") && w.f("health") < 90.0 { health(w, 1.0); }
    if favoured(w, "minerva") { w.add("treasury", 6.0 * working(w, &["producer"])); }
    if favoured(w, "ceres") && w.get("factions").at(0).f("support") < 70.0 { w.get("factions").at(0).add("support", 1.0); }
    if favoured(w, "diana") { for rel in world(w).get("relations").items() { if rel.f("trust") < 80.0 { rel.add("trust", 1.0); } } }
    let epidemic = world(w).get("epidemic"); if favoured(w, "aesculapius") && epidemic.truthy() { epidemic.set("severity", max(1.0, epidemic.f("severity") - 1.0)); }
    // The garrison eats; unfed men go home.
    if r.f("garrison") != 0.0 {
        let ration = ceil(r.f("garrison") / 2.0);
        if w.f("grain") >= ration { w.add("grain", -ration); w.get("stats").get("grainLedger").add("rations", ration); }
        else { r.set("garrison", floor(r.f("garrison") / 2.0)); refresh(w)?; report_s(w, "administration", "Unfed soldiers desert", &format!("Without rations half the garrison goes home: {} remain.", s(r.f("garrison"))), "urgent"); }
    }
    // Rome: friends in favour keep the town's name before the senate; a curia keeps its records.
    rome.set("influence", min(100.0, rome.f("influence") + if rome.get("friends").some(|f| f.f("favour") >= 50.0) { 1.0 } else { 0.0 } + working(w, &["curia"])));
    // The peoples: truces lapse, tribute is paid, strength returns, the hostile raid.
    for p in r.get("peoples").items() {
        let d = people_def(w, p.f("id"));
        let name = d.sv("name"); let subject = d.t("subject");
        if p.is("stance", "truce") && day >= p.f("truceUntil") {
            if subject { p.set("stance", "tributary"); p.set("temper", 40.0); p.set("dues", min(p.f("dues"), 1.0)); report_s(w, "region", &format!("The {name} come down from the hills"), "The truce has held. They take up their land again and its dues, and watch how the town uses them.", "significant"); }
            else { p.set("stance", "hostile"); report_s(w, "region", &format!("The truce with the {name} ends"), "Their young men may raid again.", "significant"); }
        }
        if p.is("stance", "tributary") && !subject && doy == 0.0 && day != 0.0 { w.add("treasury", 60.0 + p.f("strength") * 3.0); }
        if p.f("strength") < d.f("strength") { p.add("strength", 1.0); }
        if !subject || p.is("stance", "hostile") { continue; }
        // A village of the territory: its dues in kind, and how it bears them.
        let (grain, temper) = DUES[p.f("dues") as usize]; let due = floor(p.f("strength") * grain / 10.0); w.add("grain", due); w.get("stats").get("grainLedger").add("imports", due);
        p.set("temper", clamp(p.f("temper") + temper + if p.f("dues") == 1.0 && p.f("temper") < 50.0 { 1.0 } else { 0.0 }, if p.t("client") { 30.0 } else { 0.0 }, 100.0));
        if p.t("client") && doy == 0.0 && day != 0.0 { house::pay(w, -p.f("strength"))?; }
        if p.f("temper") < 20.0 { p.set("stance", "hostile"); p.set("trade", false); p.set("raided", day); report_s(w, "region", &format!("The {name} rise"), "Pressed past bearing, their young men drive the herds into the hills and stop the road. Gifts or a parley may bring them back; so may the sword.", "urgent"); }
    }
    if doy == 0.0 && day != 0.0 { house::house_year(w); }
    let s_world = world(w); let hostile = r.get("peoples").filter(|p| p.is("stance", "hostile")).items();
    if s_world.truthy() && s_world.get("threats").len() == 0 && !hostile.is_empty() && day >= 60.0 && roll(w, "realm-people-raid", &dv, 8.0) == 0.0 {
        let p = &hostile[roll(w, "realm-raider", &dv, hostile.len() as f64) as usize]; let d = people_def(w, p.f("id")); let sea = d.is("from", "sea");
        p.set("raided", day);
        let strength = min(80.0, p.f("strength") + roll(w, "realm-raid-strength", &dv, 16.0));
        raise_raid(w, if sea { "pirates" } else { "raiders" }, if sea { V::str("sea") } else { d.get("from") }, strength);
    }
    // Scripted petitions come first: a town's opening dilemma, and Rome's decrees in the month they fall.
    if !r.get("event").truthy() {
        let table = data("PETITIONS"); let scenario = w.get("options").sv("scenario");
        let due = table.keys().into_iter().map(|k| k.to_string()).find(|k| {
            let p = table.get(k); let town = p.get("town").is_str();
            let at = if town { p.f("day") } else { (w.f("startYearBCE") - p.f("yearBCE")) * YEAR + p.f("at") };
            (if town { *p.sv("town") == *scenario && !w.get("options").t("era") } else { p.has("yearBCE") && (!p.has("places") || p.get("places").includes(&V::str(&scenario))) }) && day >= at && day < at + SCRIPTED_WINDOW && !w.get("petitionHistory").has(k)
        });
        if let Some(k) = due { let people = table.get(&k).get("people"); offer(w, &k, V::Null, if people.is_num() { people } else { V::Null }, V::Null); }
    }
    // Neighbours and strangers: one realm petition at a time.
    if !r.get("event").truthy() && day >= 90.0 && w.get("decisions").len() < 3 && roll(w, "realm-event", &dv, 4.0) == 0.0 {
        let table = data("PETITIONS");
        let hazards = town_of(w).get("hazards");
        let open = |p: &V| !p.has("town") && !p.has("yearBCE") && (!p.has("hazard") || hazards.includes(&p.get("hazard"))) && match p.get("needs").as_str() { "" => true, "road" => markets(w) != 0.0 && w.get("routes").some(|x| x.is("type", "road")), "landing" => landing(w) && w.get("routes").some(|x| x.is("type", "sea") || x.is("type", "river")), "war" => w.get("living").t("war") && r.f("quartered") == 0.0, _ => !hostile.is_empty() };
        let kinds: Vec<String> = table.keys().into_iter().map(|k| k.to_string()).filter(|k| open(&table.get(k))).collect();
        let kind = &kinds[roll(w, "realm-event-kind", &dv, kinds.len() as f64) as usize]; let p = table.get(kind);
        let neighbor = roll(w, "realm-event-neighbor", &dv, w.get("neighbors").len() as f64);
        let good = EVENT_GOODS[roll(w, "realm-event-good", &dv, 6.0) as usize];
        let nb = w.get("neighbors").at(neighbor as usize);
        if kind != "neighbour-famine" || nb.f("grain") < nb.f("population") * 2.0 {
            let n = if p.t("neighbour") { V::from(neighbor) } else { V::Null };
            let people = if p.is("needs", "hostile") { hostile[0].get("id") } else { V::Null };
            let g = if p.t("good") { V::str(good) } else { V::Null };
            offer(w, kind, n, people, g);
        }
    }
    Ok(())
}

// ── Tenant households ─────────────────────────────────────────────────────
/// Three named households take five-year leases when the campaign opens, split from the tenant farmers.
fn initialize_tenants(w: &V) {
    let s = w.get("society"); if !s.truthy() { return; }
    let families = data("TENANT_FAMILIES"); let place = w.get("geography").get("placeId");
    let names = if place.is_str() && families.has(place.as_str()) { families.get(place.as_str()) } else { families.get("default") };
    for (i, name) in names.items().iter().enumerate() {
        let lease = s.get("tenures").find(|t| t.f("estate") == 3.0 + i as f64); let parent = s.get("groups").find(|g| g.is("id", "g1"));
        if !lease.truthy() || !parent.truthy() || parent.f("count") < 8.0 { continue; }
        let family = format!("g{}", num_to_string(s.f("nextGroup")));
        crate::society::split(w, &obj! {"group" => "g1", "name" => name.clone(), "count" => (4 + i) as f64});
        s.get("groups").find(|g| g.is("id", &family)).set("tenure", "tenant");
        lease.set("tenant", family.as_str()); lease.set("rent", (3 + i) as f64); lease.set("expires", 5.0 * YEAR); lease.set("nextRent", 30);
        record_tenant(w, &lease, "lease", lease.f("rent"), 0.0);
    }
}
/// Enters a line in the holdings ledger: lease, harvest, rent, mediation or eviction. The last 240 lines are kept.
pub fn record_tenant(w: &V, t: &V, kind: &str, amount: f64, share: f64) {
    let r = realm(w); if !r.truthy() || !t.t("tenant") { return; }
    let g = w.get("society").get("groups").find(|g| g.get("id").same(&t.get("tenant"))); if !g.truthy() { return; }
    let book = r.get("book");
    book.push(obj! {"day" => w.get("day"), "estate" => t.get("estate"), "tenant" => g.get("id"), "name" => g.get("name"), "kind" => kind, "amount" => amount, "share" => share, "debt" => g.get("debt")});
    if book.len() > 240 { book.shift(); }
}
/// A tenant household keeps a quarter of the grain its holding yields after the tithe.
pub fn tenant_harvest(w: &V, e: &V, quantity: f64, net: f64) {
    if !realm(w).truthy() { return; }
    let society = w.get("society"); let t = society.get("tenures").find(|t| t.get("estate").same(&e.get("id")));
    let g = society.get("groups").find(|g| g.get("id").same(&t.get("tenant"))); if !g.truthy() || !t.t("tenant") { return; }
    let share = floor(net / 4.0);
    e.add("grain", -share); g.add("inventory", share); w.get("cohorts").getv(&g.get("cohort")).add("inventory", share); society.get("aggregate").getv(&g.get("cohort")).add("inventory", share);
    record_tenant(w, &t, "harvest", quantity, share);
}

// ── Validation ────────────────────────────────────────────────────────────
pub fn validate_realm(w: &V) -> R<()> {
    let r = realm(w); let day = w.f("day"); let nn = w.get("neighbors").len() as f64; let tiles = w.get("map").get("tiles").len() as f64;
    require_state(r.is_obj() && sorted_keys(&r) == "auxilia,auxiliaUntil,book,dedications,enrolled,event,fleet,garrison,glut,house,houses,inscriptions,lent,municipium,nextVoyage,peoples,quartered,reliefUntil,rome,routes,sacra,sanctionUntil,tally,tumultusLast,tumultusUntil,vow,voyages,yard", "realm record")?;
    let fleet = r.get("fleet");
    require_state(sorted_keys(&fleet) == "barge,fishing,merchant,warship" && fleet.entries().iter().all(|(k, n)| int(n, 0.0, vessel(k).f("cap"))), "realm fleet")?;
    let yard = r.get("yard");
    require_state(yard.is_arr() && yard.len() <= 2 && yard.every(|y| sorted_keys(y) == "kind,ready" && y.get("kind").is_str() && data("VESSELS").has(&y.sv("kind")) && int(&y.get("ready"), day + 1.0, day + 60.0)), "realm yard")?;
    let next = r.get("nextVoyage"); let voyages = r.get("voyages");
    let glut = r.get("glut"); let cargo = |v: &V, g: &str, q: &str, table: &str| if v.get(g).is_str() && v.get(g).as_str().is_empty() { int(&v.get(q), 0.0, 0.0) } else { data(table).includes(&v.get(g)) && int(&v.get(q), 10.0, 200.0) };
    require_state(voyages.is_arr() && voyages.len() <= MAX_VOYAGES && int0(&next) && voyages.every(|v| sorted_keys(v) == "back,backQuantity,carrier,good,id,market,mode,quantity,returns,value" && int(&v.get("id"), 0.0, next.n() - 1.0)
        && v.get("carrier").is_str() && ["caravan", "barge", "merchant", "hired"].contains(&v.get("carrier").as_str()) && v.get("mode").is_str() && ["sea", "river", "road"].contains(&v.get("mode").as_str())
        && cargo(v, "good", "quantity", "CARGO") && cargo(v, "back", "backQuantity", "IMPORTS") && int(&v.get("market"), 0.0, glut.len() as f64 - 1.0) && int0(&v.get("value")) && int(&v.get("returns"), day + 1.0, 1e15)), "realm voyages")?;
    require_state(glut.is_arr() && glut.len() == w.get("neighbors").len() + emporia().len() && glut.every(|g| int(g, 0.0, 60.0)), "realm glut")?;
    let routes = r.get("routes").items();
    require_state(r.get("routes").is_arr() && routes.iter().enumerate().all(|(i, n)| int(n, 0.0, nn - 1.0) && (i == 0 || n.n() > routes[i - 1].n())), "realm routes")?;
    require_state(int(&r.get("garrison"), 0.0, MAX_GARRISON) && int(&r.get("auxilia"), 0.0, 30.0) && ["auxiliaUntil", "tumultusUntil", "reliefUntil", "sanctionUntil"].iter().all(|k| int0(&r.get(k))) && r.get("tumultusLast").is_safe_int(), "realm forces")?;
    let lent = r.get("lent");
    require_state(sorted_keys(&lent) == "men,until" && int(&lent.get("men"), 0.0, 100.0) && int0(&lent.get("until")), "realm loan")?;
    let peoples = r.get("peoples").items();
    require_state(r.get("peoples").is_arr() && peoples.len() == town_of(w).get("peoples").len() && peoples.iter().enumerate().all(|(i, p)| sorted_keys(p) == "client,dues,heard,id,raided,stance,strength,temper,trade,truceUntil,worked" && p.get("id").same(&V::from(i as f64))
        && int(&p.get("dues"), 0.0, 2.0) && int(&p.get("temper"), 0.0, 100.0) && p.get("heard").is_safe_int() && p.get("worked").is_safe_int() && p.get("client").is_bool()
        && STANCES.contains(&p.get("stance").as_str()) && p.get("stance").is_str() && int(&p.get("strength"), 0.0, 90.0) && int0(&p.get("truceUntil")) && p.get("raided").is_safe_int() && p.get("trade").is_bool()), "realm peoples")?;
    let rome = r.get("rome"); let friends = rome.get("friends");
    require_state(sorted_keys(&rome) == "envoy,friends,influence" && int(&rome.get("influence"), 0.0, 100.0) && rome.get("envoy").is_safe_int() && friends.is_arr() && friends.len() == 3
        && friends.every(|f| sorted_keys(f) == "favour,name" && f.get("name").is_str() && int(&f.get("favour"), 0.0, 100.0)), "realm Rome")?;
    let ded = r.get("dedications").items(); let mut gods: Vec<String> = ded.iter().map(|d| d.get("god").to_js_string()).collect(); gods.sort(); gods.dedup();
    require_state(r.get("dedications").is_arr() && ded.iter().enumerate().all(|(i, d)| sorted_keys(d) == "god,tile" && d.get("god").is_str() && data("GODS").has(&d.sv("god")) && int(&d.get("tile"), 0.0, tiles - 1.0) && (i == 0 || d.f("tile") > ded[i - 1].f("tile"))) && gods.len() == ded.len(), "realm dedications")?;
    let vow = r.get("vow");
    require_state(vow.is_null() || (vow.is_obj() && sorted_keys(&vow) == "due" && int0(&vow.get("due"))), "realm vow")?;
    let e = r.get("event");
    require_state(e.is_null() || (e.is_obj() && sorted_keys(&e) == "good,kind,neighbor,people" && e.get("kind").is_str() && is_realm_petition(&e.sv("kind"))), "realm event")?;
    let book = r.get("book");
    require_state(book.is_arr() && book.len() <= 240 && book.every(|b| sorted_keys(b) == "amount,day,debt,estate,kind,name,share,tenant" && int(&b.get("day"), 0.0, day) && int(&b.get("estate"), 0.0, w.get("estates").len() as f64 - 1.0) && b.get("tenant").is_str() && b.get("name").is_str()
        && b.get("kind").is_str() && ["lease", "harvest", "rent", "mediation", "eviction"].contains(&b.get("kind").as_str()) && int0(&b.get("amount")) && int0(&b.get("share")) && int0(&b.get("debt"))), "realm ledger")?;
    let tally = r.get("tally");
    require_state(sorted_keys(&tally) == "caravans,catch,dues,raids,visitors,voyages" && tally.values().iter().all(int0), "realm tally")?;
    crate::house::validate_house(w)?;
    crate::town_houses::validate_town_houses(w)?;
    crate::inscriptions::validate_inscriptions(w)
}
