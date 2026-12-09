//! Port of src/frontier-economy.js: the municipal food-and-navigation economy.
use crate::value::*;
use crate::{arr, obj, throw};
pub const ECONOMY_REVISION: &str = "frontier-economy-v1";
pub const GOODS: [&str; 19] = ["emmer", "cleanedEmmer", "barley", "beans", "grapes", "olives", "hay", "milk", "cheese", "fish", "salt", "saltedFish", "meat", "wool", "flour", "bread", "oil", "wine", "manure"];
const FOODS: [&str; 10] = ["beans", "barley", "bread", "cheese", "fish", "saltedFish", "meat", "oil", "wine", "milk"];
struct Crop { id: &'static str, seed: f64, harvest_day: f64, sowing: &'static [(f64, f64)], yld: f64 }
const CROPS: [Crop; 5] = [
    Crop { id: "emmer", seed: 2.0, harvest_day: 120.0, sowing: &[(211.0, 270.0)], yld: 18.0 }, Crop { id: "barley", seed: 2.0, harvest_day: 100.0, sowing: &[(211.0, 270.0)], yld: 16.0 },
    Crop { id: "beans", seed: 2.0, harvest_day: 110.0, sowing: &[(241.0, 270.0), (331.0, 359.0)], yld: 12.0 }, Crop { id: "grapes", seed: 0.0, harvest_day: 215.0, sowing: &[(0.0, 60.0)], yld: 14.0 },
    Crop { id: "olives", seed: 0.0, harvest_day: 275.0, sowing: &[(0.0, 60.0)], yld: 12.0 }];
fn crop(id: &str) -> Option<&'static Crop> { CROPS.iter().find(|c| c.id == id) }
type Goods = &'static [(&'static str, f64)];
struct Recipe { id: &'static str, input: Goods, output: Goods, days: f64 }
const RECIPES: [Recipe; 8] = [
    Recipe { id: "thresh", input: &[("emmer", 4.0)], output: &[("cleanedEmmer", 3.0), ("hay", 1.0)], days: 2.0 }, Recipe { id: "mill", input: &[("cleanedEmmer", 3.0)], output: &[("flour", 3.0)], days: 1.0 },
    Recipe { id: "millBarley", input: &[("barley", 4.0)], output: &[("flour", 3.0)], days: 1.0 }, Recipe { id: "bake", input: &[("flour", 3.0)], output: &[("bread", 4.0)], days: 1.0 },
    Recipe { id: "cheese", input: &[("milk", 4.0), ("salt", 1.0)], output: &[("cheese", 3.0)], days: 2.0 }, Recipe { id: "saltFish", input: &[("fish", 3.0), ("salt", 1.0)], output: &[("saltedFish", 3.0)], days: 2.0 },
    Recipe { id: "press", input: &[("olives", 4.0)], output: &[("oil", 2.0)], days: 3.0 }, Recipe { id: "ferment", input: &[("grapes", 4.0)], output: &[("wine", 3.0)], days: 10.0 }];
fn recipe(id: &str) -> Option<&'static Recipe> { RECIPES.iter().find(|r| r.id == id) }
fn price(k: &str) -> f64 { if ["oil", "wine", "wool", "cheese"].contains(&k) { 4.0 } else { 2.0 } }
fn zeros() -> V { V::from_entries(GOODS.iter().map(|k| (*k, V::from(0)))) }
fn plot_due(sown: f64, c: &str) -> f64 { let t = floor(sown / 360.0) * 360.0 + crop(c).unwrap().harvest_day; if t > sown { t } else { t + 360.0 } }
pub fn economy_navigation_profile(w: &V) -> &'static str {
    match crate::towns::town_of(w).get("navigation").as_str() { "coastal" => "coastal", "fluvial" => "fluvial", "inland" => "inland", _ => if w.get("geography").is("atlasId", "ostia-castrum") { "fluvial" } else { "inland" } }
}
fn allowed_mode(w: &V, mode: &str) -> bool { economy_navigation_profile(w) == if mode == "coast" { "coastal" } else { "fluvial" } }
pub fn validate_economy_options(o: &V) -> R<()> { if o.has("economyRevision") && !o.is("economyRevision", ECONOMY_REVISION) { throw!("Unsupported economy revision"); } Ok(()) }
pub fn initialize_economy(w: &V) -> R<()> {
    validate_economy_options(&w.get("options"))?; if !w.get("options").t("economyRevision") { return Ok(()); }
    if w.t("economy") || w.f("day") != 0.0 || w.f("treasury") < 600.0 { throw!("Economy requires a funded new campaign"); }
    w.add("treasury", -600.0);
    let home = zeros().assign(&obj! {"emmer" => 12, "barley" => 24, "beans" => 12, "hay" => 80, "salt" => 12, "manure" => 8});
    let river = zeros().assign(&obj! {"barley" => 80, "beans" => 40, "hay" => 100, "salt" => 8});
    let coast = zeros().assign(&obj! {"salt" => 100, "oil" => 30, "wine" => 30});
    let plot = |id: i32, c: &str| obj! {"id" => id, "crop" => c, "stage" => "fallow", "sown" => 0, "due" => 0, "tended" => false, "lastYear" => -1};
    let animals = || obj! {"sheep" => 8, "goats" => 4, "pigs" => 3, "cattle" => 2};
    let e = obj! {"revision" => ECONOMY_REVISION, "day" => w.f("day"), "stores" => obj! {"home" => home.clone(), "river" => river.clone(), "coast" => coast.clone()}, "cash" => obj! {"home" => 600, "river" => 900, "coast" => 1200, "carriers" => 0}, "initialCash" => 2700,
        "initial" => zeros(), "produced" => zeros(), "used" => zeros(), "eaten" => zeros(), "meals" => 0,
        "plots" => arr![plot(0, "emmer"), plot(1, "barley"), plot(2, "beans"), plot(3, "grapes"), plot(4, "olives")],
        "animals" => animals(), "initialAnimals" => animals(), "slaughtered" => obj! {"sheep" => 0, "goats" => 0, "pigs" => 0, "cattle" => 0}, "lastShear" => -1, "husbandryDue" => 0, "fishRemaining" => 180, "fishCaught" => 0,
        "boats" => arr![obj! {"id" => "riverboat", "mode" => "river", "capacity" => 40, "mission" => V::Null}, obj! {"id" => "coaster", "mode" => "coast", "capacity" => 80, "mission" => V::Null}], "jobs" => arr![], "voyages" => arr![], "nextId" => 0, "ration" => V::Null};
    for k in GOODS { e.get("initial").set(k, home.f(k) + river.f(k) + coast.f(k)); }
    w.set("economy", e); Ok(())
}
fn fail(m: &str) -> V { obj! {"ok" => false, "code" => "ECONOMY", "message" => m} }
fn integer(v: &V, min: f64, max: f64) -> bool { v.int_in(min, max) }
fn shape(o: &V, keys: &[&str]) -> bool { o.is_obj() && o.len() == keys.len() && keys.iter().all(|k| o.has(k)) }
fn sufficient(stock: &V, input: Goods, n: f64) -> bool { input.iter().all(|(k, q)| stock.f(k) >= q * n) }
fn exchange(e: &V, input: &[(&str, f64)], output: Goods, n: f64) -> V {
    for (k, q) in input { e.get("stores").get("home").add(k, -(q * n)); e.get("used").add(k, q * n); }
    V::from_entries(output.iter().map(|(k, q)| (*k, V::from(q * n))))
}
fn put(e: &V, goods: &V) { for (k, q) in goods.entries() { e.get("stores").get("home").add(&k, q.n()); e.get("produced").add(&k, q.n()); } }
fn year(w: &V) -> f64 { floor(w.f("day") / 360.0) }
fn season(w: &V) -> f64 { w.f("day") % 360.0 }
pub fn navigable_economy_leg(w: &V, mode: &str) -> bool {
    let defs = w.path(&["content", "buildings"]);
    let landing = w.path(&["map", "tiles"]).some(|t| { let b = t.get("building"); b.f("progress") == 100.0 && b.f("condition") > 0.0 && (["landing", "harbor"].contains(&defs.get(&b.sv("type")).get("role").as_str()) || b.is("type", "landing")) });
    let route = w.get("routes").find(|r| r.f("id") == 7.0); let rt = if mode == "coast" { "sea" } else { "river" };
    landing && route.truthy() && route.is("type", rt) && route.t("open") && route.f("condition") > 0.0 && route.f("closedUntil") <= w.f("day") && !w.is("weather", "storm") && (mode != "coast" || (season(w) >= 30.0 && season(w) <= 300.0)) && (mode != "river" || !w.is("weather", "dry"))
}
fn command_fields(a: &str) -> Option<&'static [&'static str]> {
    Some(match a { "sow" | "tend" | "harvest" => &["type", "plot"], "process" => &["type", "recipe", "batches"], "husbandry" | "shear" => &["type"], "slaughter" => &["type", "species", "quantity"], "fish" => &["type", "boat", "quantity"],
        "sail" => &["type", "boat", "direction", "commodity", "quantity"], "eat" | "ration" => &["type", "commodity", "quantity"], _ => return None })
}
fn ident(v: &V) -> bool { let s = v.as_str(); v.is_str() && (1..=32).contains(&s.len()) && s.as_bytes()[0].is_ascii_lowercase() && s.bytes().all(|b| b.is_ascii_alphabetic() || b == b'-') }
pub fn economy_syntax(c: &V) -> bool {
    let ty = c.get("type"); let a = if ty.is_str() && ty.as_str().starts_with("economy.") { &ty.as_str()[8..] } else { "" };
    let Some(fields) = command_fields(a) else { return false };
    if !shape(c, fields) { return false; }
    if (c.has("plot") && !integer(&c.get("plot"), 0.0, 4.0)) || (c.has("batches") && !integer(&c.get("batches"), 1.0, 20.0)) || (c.has("quantity") && !integer(&c.get("quantity"), if a == "ration" { 0.0 } else { 1.0 }, 100000.0)) { return false; }
    ["recipe", "species", "boat", "direction", "commodity"].iter().all(|k| !c.has(k) || ident(&c.get(k)))
}
pub fn validate_economy_command(w: &V, c: &V) -> R<V> {
    let e = w.get("economy"); let ty = c.get("type"); let action = if ty.is_str() { ty.as_str().get(8..).unwrap_or("") } else { "" };
    if !w.path(&["options", "economyRevision"]).str_eq(ECONOMY_REVISION) || !e.truthy() { return Ok(fail("This campaign was started without the food and navigation economy.")); }
    let Some(fields) = command_fields(action) else { return Ok(fail("Invalid economy command fields.")) };
    if !ty.str_eq(&format!("economy.{action}")) || !shape(c, fields) { return Ok(fail("Invalid economy command fields.")); }
    if !w.get("authority").t("spend") { return Ok(fail("Public provisioning requires spending authority.")); }
    let h = e.get("stores").get("home"); let p = e.get("plots").getv(&c.get("plot")); let n = e.get("animals");
    if ["sow", "tend", "harvest"].contains(&action) {
        if !integer(&c.get("plot"), 0.0, 4.0) || !p.truthy() { return Ok(fail("Choose a plot.")); }
        let cr = crop(p.get("crop").as_str()).unwrap();
        if action == "sow" {
            if !p.is("stage", "fallow") || p.f("lastYear") == year(w) { return Ok(fail("This plot has already been planted this year.")); }
            if !cr.sowing.iter().any(|&(lo, hi)| season(w) >= lo && season(w) <= hi) { return Ok(fail("Use this crop’s seasonal window: cereals 211–270, beans 241–270 or 331–359, perennial tending 0–60 (March-year calendar).")); }
            if h.f(cr.id) < cr.seed { return Ok(fail("Reserve physical seed first.")); }
        }
        if action == "tend" && (!p.is("stage", "growing") || p.t("tended") || h.f("manure") < 1.0 || w.f("day") >= p.f("due")) { return Ok(fail("Tend a growing plot once using manure, before maturity.")); }
        if action == "harvest" && (!p.is("stage", "growing") || w.f("day") < p.f("due")) { return Ok(fail("This crop has not matured.")); }
    }
    if action == "process" { let r = recipe(c.get("recipe").as_str()); if r.is_none() || !c.get("recipe").is_str() || !integer(&c.get("batches"), 1.0, 20.0) || e.get("jobs").len() >= 32 || !sufficient(&h, r.map_or(&[][..], |r| r.input), c.f("batches")) { return Ok(fail("Processing requires finite inputs and an available work slot.")); } }
    if action == "husbandry" {
        let hay = ceil((n.f("sheep") + n.f("goats") + n.f("cattle")) / 2.0);
        if e.t("husbandryDue") || e.get("jobs").len() >= 32 || h.f("hay") < hay || h.f("barley") < n.f("pigs") || !n.values().iter().any(|x| x.truthy()) { return Ok(fail("Feed the surviving herd with hay and barley; wait for the current cycle.")); }
    }
    if action == "shear" && (e.f("lastShear") == year(w) || !n.t("sheep") || season(w) < 120.0 || season(w) > 210.0) { return Ok(fail("Shear surviving sheep once a year in late spring/summer (days 120–210).")); }
    if action == "slaughter" && (e.t("husbandryDue") || !n.has(c.get("species").as_str()) || !c.get("species").is_str() || !integer(&c.get("quantity"), 1.0, 10.0) || c.f("quantity") > n.f(c.get("species").as_str())) { return Ok(fail("Choose animals from the surviving herd.")); }
    if action == "fish" || action == "sail" {
        let boat = e.get("boats").find(|b| b.get("id").same(&c.get("boat")));
        if !boat.truthy() || !allowed_mode(w, boat.get("mode").as_str()) || !boat.get("mission").is_null() || !integer(&c.get("quantity"), 1.0, boat.f("capacity")) || !navigable_economy_leg(w, boat.get("mode").as_str()) || e.get("voyages").len() >= 32 { return Ok(fail("Choose an idle vessel, navigable season and cargo within its capacity.")); }
        let cash = e.get("cash");
        if action == "fish" && (c.f("quantity") > e.f("fishRemaining") || cash.f("home") < 4.0) { return Ok(fail("The finite fishing ground or operating purse cannot supply this expedition.")); }
        if action == "sail" {
            let k = c.get("commodity");
            if !w.get("authority").t("trade") || !["buy", "sell"].contains(&c.get("direction").as_str()) || !GOODS.contains(&k.as_str()) || !k.is_str() { return Ok(fail("Trade authority, direction and a known good are required.")); }
            let remote = boat.sv("mode"); let buy = c.is("direction", "buy");
            let (source, buyer) = if buy { (&*remote, "home") } else { ("home", &*remote) };
            let pr = price(k.as_str()) * c.f("quantity"); let freight = if &*remote == "coast" { 8.0 } else { 5.0 };
            if e.get("stores").get(source).f(k.as_str()) < c.f("quantity") || cash.f(buyer) < pr + if buyer == "home" { freight } else { 0.0 } || cash.f("home") < freight { return Ok(fail("Finite seller stock, buyer cash or freight is insufficient.")); }
        }
    }
    if (action == "eat" || action == "ration") && (!FOODS.contains(&c.get("commodity").as_str()) || !c.get("commodity").is_str() || !integer(&c.get("quantity"), if action == "ration" { 0.0 } else { 1.0 }, 100.0) || h.f(c.get("commodity").as_str()) < c.f("quantity")) { return Ok(fail("Select a food actually held at the home store (zero suspends a ration).")); }
    Ok(obj! {"ok" => true})
}
fn delivery_leg(v: &V) -> f64 { if v.is("kind", "fish") { 1.0 } else if v.is("boat", "coaster") { 3.0 } else { 2.0 } }
fn voyage_node(v: &V) -> &'static str {
    if v.is("kind", "fish") { return "fishing-ground"; }
    let coaster = v.is("boat", "coaster"); let end = if coaster { "coast" } else { "river" }; let n = delivery_leg(v); let leg = v.f("leg");
    if leg == 0.0 { return if v.is("direction", "buy") { end } else { "home" }; }
    if leg == n { return if v.is("direction", "sell") { end } else { "home" }; }
    if leg > n { return "return-passage"; }
    if leg == 1.0 { if coaster { "roadstead" } else { "towpath-junction" } } else { "coastal-call" }
}
pub fn execute_economy_command(w: &V, c: &V) -> R<V> {
    let valid = validate_economy_command(w, c)?; if !valid.t("ok") { return Ok(valid); }
    let e = w.get("economy"); let a = &c.sv("type")[8..]; let p = e.get("plots").getv(&c.get("plot")); let day = w.f("day");
    match a {
        "sow" => { let cr = crop(p.get("crop").as_str()).unwrap(); exchange(&e, &[(cr.id, cr.seed)], &[], 1.0); p.set("stage", "growing"); p.set("sown", day); p.set("due", plot_due(day, cr.id)); p.set("tended", false); p.set("lastYear", year(w)); }
        "tend" => { exchange(&e, &[("manure", 1.0)], &[], 1.0); p.set("tended", true); }
        "harvest" => {
            let cr = crop(p.get("crop").as_str()).unwrap(); let g = obj!(); g.set(cr.id, cr.yld + if p.t("tended") { 4.0 } else { 0.0 });
            if ["emmer", "barley"].contains(&cr.id) { g.set("hay", 6); }
            put(&e, &g); p.set("stage", "fallow");
        }
        "process" => { let r = recipe(c.get("recipe").as_str()).unwrap(); let goods = exchange(&e, r.input, r.output, c.f("batches")); let id = e.f("nextId"); e.set("nextId", id + 1.0); e.get("jobs").push(obj! {"id" => id, "kind" => r.id, "due" => day + r.days, "goods" => goods}); }
        "husbandry" => {
            let n = e.get("animals"); let hay = ceil((n.f("sheep") + n.f("goats") + n.f("cattle")) / 2.0);
            exchange(&e, &[("hay", hay), ("barley", n.f("pigs"))], &[], 1.0); e.set("husbandryDue", day + 10.0);
            let id = e.f("nextId"); e.set("nextId", id + 1.0);
            e.get("jobs").push(obj! {"id" => id, "kind" => "husbandry", "due" => e.get("husbandryDue"), "goods" => obj! {"milk" => n.f("goats") * 2.0 + n.f("cattle"), "manure" => ceil((n.f("sheep") + n.f("goats") + n.f("pigs") + n.f("cattle")) / 2.0)}});
        }
        "shear" => { put(&e, &obj! {"wool" => e.get("animals").get("sheep")}); e.set("lastShear", year(w)); }
        "slaughter" => {
            let sp = c.sv("species"); let q = c.f("quantity"); e.get("animals").add(&sp, -q); e.get("slaughtered").add(&sp, q);
            let per = match &*sp { "sheep" => 4.0, "goats" => 3.0, "pigs" => 8.0, _ => 16.0 }; put(&e, &obj! {"meat" => q * per});
        }
        "fish" | "sail" => {
            let fish = a == "fish"; let b = e.get("boats").find(|x| x.get("id").same(&c.get("boat"))); let id = e.f("nextId"); e.set("nextId", id + 1.0);
            let remote = b.sv("mode"); let freight = if fish { 4.0 } else if &*remote == "coast" { 8.0 } else { 5.0 };
            let cash = e.get("cash"); cash.add("home", -freight); cash.add("carriers", freight); b.set("mission", id);
            let due = day + if fish { 2.0 } else if &*remote == "river" { if c.is("direction", "buy") { 2.0 } else { 4.0 } } else { 3.0 };
            let v = obj! {"id" => id, "boat" => b.get("id"), "kind" => a, "commodity" => if fish { V::str("fish") } else { c.get("commodity") }, "quantity" => c.get("quantity"), "direction" => if fish { V::str("catch") } else { c.get("direction") }, "leg" => 0, "node" => "home", "due" => due, "status" => "moving", "payment" => 0, "delivered" => false};
            v.set("node", voyage_node(&v));
            if fish { e.add("fishRemaining", -c.f("quantity")); e.add("fishCaught", c.f("quantity")); e.get("produced").add("fish", c.f("quantity")); }
            else {
                let buy = c.is("direction", "buy"); let (source, buyer) = if buy { (&*remote, "home") } else { ("home", &*remote) };
                e.get("stores").get(source).add(c.get("commodity").as_str(), -c.f("quantity")); v.set("payment", price(c.get("commodity").as_str()) * c.f("quantity")); cash.add(buyer, -v.f("payment"));
            }
            e.get("voyages").push(v);
        }
        "eat" => consume(&e, c.get("commodity").as_str(), c.f("quantity")),
        "ration" => e.set("ration", if c.t("quantity") { obj! {"commodity" => c.get("commodity"), "quantity" => c.get("quantity")} } else { V::Null }),
        _ => {}
    }
    Ok(obj! {"ok" => true})
}
fn consume(e: &V, k: &str, q: f64) { e.get("stores").get("home").add(k, -q); e.get("eaten").add(k, q); e.add("meals", q); }
pub fn advance_economy(w: &V) -> R<()> {
    let e = w.get("economy"); if !e.truthy() { return Ok(()); }
    let day = w.f("day");
    if day != e.f("day") + 1.0 { throw!("Economy must advance exactly one authoritative day"); }
    e.set("day", day);
    for j in e.get("jobs").items().into_iter().filter(|j| j.f("due") <= day) { put(&e, &j.get("goods")); if j.is("kind", "husbandry") { e.set("husbandryDue", 0); } }
    e.set("jobs", e.get("jobs").filter(|j| j.f("due") > day));
    let mut finished: Vec<f64> = Vec::new();
    for v in e.get("voyages").items() {
        if v.f("due") > day { continue; }
        let b = e.get("boats").find(|b| b.get("id").same(&v.get("boat"))); let mode = b.sv("mode");
        if !navigable_economy_leg(w, &mode) { v.set("status", "held"); continue; }
        let stages = delivery_leg(&v);
        v.add("leg", 1.0); v.set("status", "moving"); v.set("node", voyage_node(&v));
        if v.f("leg") == stages {
            let dest = if v.is("direction", "sell") { &*mode } else { "home" }; e.get("stores").get(dest).add(v.get("commodity").as_str(), v.f("quantity"));
            if v.t("payment") { e.get("cash").add(if v.is("direction", "buy") { &*mode } else { "home" }, v.f("payment")); }
            v.set("delivered", true); v.set("payment", 0);
        }
        if v.f("leg") < if v.is("kind", "fish") { 1.0 } else { stages * 2.0 } {
            v.set("due", day + if &*mode == "coast" { 3.0 } else if v.is("direction", "buy") == (v.f("leg") < stages) { 2.0 } else { 4.0 }); continue;
        }
        b.set("mission", V::Null); finished.push(v.f("id"));
    }
    e.set("voyages", e.get("voyages").filter(|v| !finished.contains(&v.f("id"))));
    let r = e.get("ration");
    if r.truthy() { let k = r.sv("commodity"); consume(&e, &k, min(r.f("quantity"), e.get("stores").get("home").f(&k))); }
    Ok(())
}
fn req(ok: bool, why: &str) -> R<()> { if ok { Ok(()) } else { Err(Error(format!("Invalid frontier economy: {why}"))) } }
fn record(o: &V, keys: &str) -> R<()> { req(shape(o, &keys.split(' ').collect::<Vec<_>>()), &format!("closed record {keys}")) }
fn counts(o: &V) -> R<()> { record(o, &GOODS.join(" "))?; for q in o.values() { req(integer(&q, 0.0, 1e9), "stock quantity")?; } Ok(()) }
pub fn validate_economy(w: &V) -> R<()> {
    validate_economy_options(&w.get("options"))?;
    if !w.get("options").t("economyRevision") { return req(!w.has("economy"), "unselected state"); }
    let e = w.get("economy"); let day = w.f("day"); let i = |v: &V| integer(v, 0.0, 1e9);
    record(&e, "revision day stores cash initialCash initial produced used eaten meals plots animals initialAnimals slaughtered lastShear husbandryDue fishRemaining fishCaught boats jobs voyages nextId ration")?;
    req(e.is("revision", ECONOMY_REVISION) && e.f("day") == day, "revision/day")?;
    record(&e.get("stores"), "home river coast")?; for s in e.get("stores").values() { counts(&s)?; } for k in ["initial", "produced", "used", "eaten"] { counts(&e.get(k))?; }
    record(&e.get("cash"), "home river coast carriers")?; for q in e.get("cash").values() { req(i(&q), "cash")?; }
    req(e.f("initialCash") == 2700.0 && i(&e.get("nextId")) && i(&e.get("meals")) && i(&e.get("husbandryDue")) && integer(&e.get("lastShear"), -1.0, floor(day / 360.0)), "counters")?;
    req(e.get("jobs").is_arr() && e.get("jobs").len() <= 32 && e.get("voyages").is_arr() && e.get("voyages").len() <= 32, "bounded work")?;
    let mut ids: Vec<f64> = Vec::new(); let animals = e.get("animals");
    for j in e.get("jobs").items() {
        record(&j, "id kind due goods")?; req(integer(&j.get("id"), 0.0, e.f("nextId") - 1.0) && !ids.contains(&j.f("id")), "job id")?; ids.push(j.f("id"));
        let kind = j.sv("kind"); req(recipe(&kind).is_some() || &*kind == "husbandry", "job kind")?; req(integer(&j.get("due"), day + 1.0, day + 10.0), "job due")?;
        let g = j.get("goods"); req(g.truthy() && g.len() > 0 && g.keys().iter().all(|k| GOODS.contains(&&**k)), "job goods")?; for q in g.values() { req(i(&q), "job quantity")?; }
        if &*kind != "husbandry" {
            let out = recipe(&kind).unwrap().output; let (first, fq) = out[0]; let batches = V::from(g.f(first) / fq);
            req(integer(&batches, 1.0, 20.0) && shape(&g, &out.iter().map(|(k, _)| *k).collect::<Vec<_>>()) && out.iter().all(|(k, q)| g.f(k) == q * batches.n()), "recipe output")?;
        } else { req(shape(&g, &["milk", "manure"]) && g.f("milk") == animals.f("goats") * 2.0 + animals.f("cattle") && g.f("manure") == ceil(animals.values().iter().map(V::n).sum::<f64>() / 2.0), "herd output")?; }
    }
    req(e.get("jobs").count(|j| j.is("kind", "husbandry")) == if e.t("husbandryDue") { 1 } else { 0 } && (!e.t("husbandryDue") || e.get("jobs").some(|j| j.is("kind", "husbandry") && j.f("due") == e.f("husbandryDue"))), "husbandry timer")?;
    req(e.get("boats").is_arr() && e.get("boats").len() == 2, "fleet")?;
    for (idx, b) in e.get("boats").items().iter().enumerate() {
        record(b, "id mode capacity mission")?;
        req(b.is("id", ["riverboat", "coaster"][idx]) && b.is("mode", ["river", "coast"][idx]) && b.f("capacity") == [40.0, 80.0][idx], "boat identity")?;
        req(b.get("mission").is_null() || e.get("voyages").some(|v| v.get("id").same(&b.get("mission")) && v.get("boat").same(&b.get("id"))), "boat reservation")?;
    }
    for v in e.get("voyages").items() {
        record(&v, "id boat kind commodity quantity direction leg node due status payment delivered")?;
        let b = e.get("boats").find(|b| b.get("id").same(&v.get("boat")));
        req(b.truthy() && allowed_mode(w, b.get("mode").as_str()) && b.get("mission").same(&v.get("id")) && integer(&v.get("id"), 0.0, e.f("nextId") - 1.0) && !ids.contains(&v.f("id")), "voyage id/boat")?; ids.push(v.f("id"));
        req((v.is("kind", "fish") || v.is("kind", "sail")) && GOODS.contains(&v.get("commodity").as_str()) && integer(&v.get("quantity"), 1.0, b.f("capacity")) && integer(&v.get("leg"), 0.0, if v.is("kind", "fish") { 0.0 } else { delivery_leg(&v) * 2.0 - 1.0 }), "cargo/leg")?;
        req((v.is("status", "moving") || v.is("status", "held")) && integer(&v.get("due"), 0.0, day + 4.0), "voyage due")?; req(v.is("node", voyage_node(&v)), "voyage node")?;
        req(v.get("delivered").is_bool() && v.t("delivered") == (v.f("leg") >= delivery_leg(&v)), "arrival state")?;
        req(if v.is("kind", "fish") { v.is("direction", "catch") && v.is("commodity", "fish") && v.f("payment") == 0.0 } else { (v.is("direction", "buy") || v.is("direction", "sell")) && v.f("payment") == if v.t("delivered") { 0.0 } else { price(v.get("commodity").as_str()) * v.f("quantity") } }, "sale escrow")?;
    }
    let cash = e.get("cash");
    req(cash.f("home") + cash.f("river") + cash.f("coast") + cash.f("carriers") + e.get("voyages").sum(|v| v.f("payment")) == e.f("initialCash"), "cash conservation")?;
    req(integer(&e.get("fishRemaining"), 0.0, 180.0) && integer(&e.get("fishCaught"), 0.0, 180.0) && e.f("fishRemaining") + e.f("fishCaught") == 180.0 && e.get("produced").f("fish") == e.f("fishCaught"), "finite fishing ground")?;
    for k in GOODS {
        let transit: f64 = e.get("voyages").items().iter().filter(|v| !v.t("delivered") && v.is("commodity", k)).map(|v| v.f("quantity")).sum();
        req(e.get("initial").f(k) + e.get("produced").f(k) == e.get("stores").values().iter().map(|s| s.f(k)).sum::<f64>() + e.get("used").f(k) + e.get("eaten").f(k) + transit, &format!("physical stock balance {k}"))?;
    }
    req(e.f("meals") == e.get("eaten").values().iter().map(V::n).sum::<f64>(), "meal consumption")?;
    req(e.get("plots").is_arr() && e.get("plots").len() == 5, "plots")?;
    for (idx, p) in e.get("plots").items().iter().enumerate() {
        record(p, "id crop stage sown due tended lastYear")?;
        req(p.f("id") == idx as f64 && p.is("crop", CROPS[idx].id) && (p.is("stage", "fallow") || p.is("stage", "growing")) && p.get("tended").is_bool(), "plot identity")?;
        req(integer(&p.get("sown"), 0.0, day) && i(&p.get("due")) && integer(&p.get("lastYear"), -1.0, floor(day / 360.0)), "plot date")?;
        let sown = p.f("sown");
        req(if p.f("lastYear") == -1.0 { sown == 0.0 && p.f("due") == 0.0 && p.is("stage", "fallow") } else { p.f("due") == plot_due(sown, CROPS[idx].id) && CROPS[idx].sowing.iter().any(|&(lo, hi)| sown % 360.0 >= lo && sown % 360.0 <= hi) && p.f("lastYear") == floor(sown / 360.0) }, "crop timing")?;
    }
    for k in ["animals", "initialAnimals", "slaughtered"] { record(&e.get(k), "sheep goats pigs cattle")?; for q in e.get(k).values() { req(integer(&q, 0.0, 20.0), "animals")?; } }
    for (k, q) in [("sheep", 8.0), ("goats", 4.0), ("pigs", 3.0), ("cattle", 2.0)] { req(e.get("initialAnimals").f(k) == q && e.get("animals").f(k) + e.get("slaughtered").f(k) == q, "animal conservation")?; }
    let r = e.get("ration");
    if !r.is_null() { record(&r, "commodity quantity")?; req(FOODS.contains(&r.get("commodity").as_str()) && integer(&r.get("quantity"), 1.0, 100.0), "ration")?; }
    Ok(())
}
