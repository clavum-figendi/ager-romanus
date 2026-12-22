//! Port of src/living.js: the opt-in "living" rules profile (demography, chronicle, honours).
use crate::chronicle_evidence::chronicle_report_provenance;
use crate::crop_calendars::{calendar_harvest_day, evidence_profile_of};
use crate::data;
use crate::kernel::roll;
use crate::maritime::{closure_days, works_count};
use crate::provincial_scenario::provincial_duty;
use crate::sim::{add_decision, choice, refresh, report_full, require_state};
use crate::value::*;
use crate::{arr, obj};

pub const LIVING_RULES: &str = "living";
pub const CALENDAR_SHIFT: f64 = 120.0;
pub const CHRONICLE_REVISION: &str = "local-v1";
pub const LIVING_PETITIONS: [(&str, [&str; 2]); 4] = [("requisition", ["supply", "plead"]), ("tributum", ["collect", "treasury"]), ("colonists", ["welcome", "decline"]), ("frumentum", ["deliver", "appeal"])];
const YEAR: f64 = 360.0;
const B: f64 = 120000.0;
const DEATH_SEASON: [f64; 12] = [9500.0, 9000.0, 9500.0, 10500.0, 12000.0, 13500.0, 14000.0, 12500.0, 10500.0, 9500.0, 9500.0, 9500.0];

pub fn chronicle() -> Vec<V> { data::get("CHRONICLE").items() }
pub fn local_chronicle_all() -> Vec<V> { data::get("LOCAL_CHRONICLE").items() }
pub fn all_chronicle() -> V { V::arr(chronicle().into_iter().chain(local_chronicle_all()).collect()) }
fn honours_data() -> Vec<V> { data::get("HONOURS").items() }
fn deeds() -> Vec<V> { data::get("DEEDS").items() }
pub fn is_living(w: &V) -> bool { w.path(&["options", "rules"]).str_eq(LIVING_RULES) }
pub fn harvest_day_of_id(w: &V, crop: &V, id: Option<&str>) -> R<f64> {
    let d = calendar_harvest_day(w, crop, id)?;
    Ok(if !d.is_nullish() { d.n() } else if is_living(w) { (crop.f("harvestDay") - 1.0 - CALENDAR_SHIFT + 360.0) % 360.0 + 1.0 } else { crop.f("harvestDay") })
}
pub fn harvest_day_of(w: &V, crop: &V) -> R<f64> { harvest_day_of_id(w, crop, None) }
fn has_local(w: &V) -> bool { w.get("options").is("chronicleRevision", CHRONICLE_REVISION) }
pub fn local_chronicle(w: &V) -> Vec<V> { let s = w.get("options").get("scenario"); local_chronicle_all().into_iter().filter(|e| e.get("places").includes(&s)).collect() }
pub fn deeds_for(w: &V) -> Vec<V> { if has_local(w) { deeds().into_iter().filter(|d| d.get("place").same(&w.get("options").get("scenario"))).collect() } else { Vec::new() } }
pub fn honours_for(w: &V) -> Vec<V> { honours_data().into_iter().chain(deeds_for(w)).collect() }
fn day_of(w: &V, e: &V) -> f64 { (w.f("startYearBCE") - e.f("yearBCE")) * YEAR + e.f("at") }
fn int_(v: &V) -> bool { v.int_in(0.0, MAX_SAFE) }

pub fn create_living(w: &V) -> R<V> {
    evidence_profile_of(w)?;
    let p = w.f("population"); let children = floor(p * 35.0 / 100.0); let elders = floor(p * 7.0 / 100.0);
    let ch = chronicle(); let mut news = 0;
    while news < ch.len() && day_of(w, &ch[news]) < 0.0 { news += 1; }
    let l = obj! {"ages" => arr![children, p - children - elders, elders], "acc" => obj! {"birth" => arr![0, 0, 0, 0], "death" => arr![0, 0, 0, 0], "age" => arr![0, 0]},
        "tally" => obj! {"births" => 0, "deaths" => 0, "arrivals" => 0, "departures" => 0, "minFood" => 100, "startPopulation" => p, "startTreasury" => w.f("treasury")},
        "years" => arr![], "war" => V::Null, "warStart" => 0, "wars" => 0, "served" => 0, "tributum" => true, "news" => news, "honours" => arr![]};
    if has_local(w) { let list = local_chronicle(w); let mut i = 0; while i < list.len() && day_of(w, &list[i]) < 0.0 { i += 1; } l.set("local", i); }
    Ok(l)
}
pub fn living_labor(w: &V) -> f64 { let a = w.get("living").get("ages"); floor(a.at(1).n() * 90.0 / 100.0 + a.at(0).n() * 12.0 / 100.0) }
fn reconcile_ages(l: &V, population: f64) {
    let a = l.get("ages"); let mut diff = population - (a.at(0).n() + a.at(1).n() + a.at(2).n());
    if diff > 0.0 { a.set_at(1, a.at(1).n() + diff); return; }
    for i in [1, 0, 2] { let take = min(a.at(i).n(), -diff); a.set_at(i, a.at(i).n() - take); diff += take; if diff == 0.0 { return; } }
}
fn demography(w: &V) -> R<()> {
    let l = w.get("living"); let month = floor((w.f("day") % YEAR) / 30.0) as usize; let season = DEATH_SEASON[month];
    let (mut births, mut deaths) = (0.0, 0.0);
    let acc = l.get("acc"); let (ab, ad) = (acc.get("birth"), acc.get("death"));
    for c in w.get("cohorts").items() {
        if c.f("count") <= 0.0 { continue; }
        let (food, health) = (c.f("food"), c.f("health"));
        let mut birth = 400.0;
        if food < 85.0 { birth = floor(birth * max(20.0, food) / 85.0); }
        if health < 60.0 { birth = floor(birth * 8.0 / 10.0); }
        if w.f("activeLevy") > 0.0 { birth = floor(birth * 93.0 / 100.0); }
        let mut death = if c.f("id") == 3.0 { 280.0 } else { 325.0 };
        death = floor(death * season / 10000.0);
        if food < 85.0 { death = floor(death * (60.0 + 85.0 - food) / 60.0); }
        if health < 70.0 { death = floor(death * (70.0 + 70.0 - health) / 70.0); }
        let id = c.f("id") as usize;
        ab.set_at(id, ab.at(id).n() + c.f("count") * birth); ad.set_at(id, ad.at(id).n() + c.f("count") * death);
        let b = floor(ab.at(id).n() / B); let d = min(c.f("count") - 1.0, floor(ad.at(id).n() / B));
        ab.set_at(id, ab.at(id).n() - b * B);
        ad.set_at(id, max(0.0, ad.at(id).n() - floor(ad.at(id).n() / B) * B));
        c.add("count", b - max(0.0, d)); births += b; deaths += max(0.0, d);
    }
    let a = l.get("ages"); let g = |i: usize| a.at(i).n();
    a.set_at(0, g(0) + births);
    let risk = [g(0) * 14.0, g(1) * 7.0, g(2) * 30.0]; let total = risk[0] + risk[1] + risk[2];
    let mut remaining = deaths;
    for i in [2, 0] { let n = minn(&[g(i), remaining, if total != 0.0 { round(deaths * risk[i] / total) } else { 0.0 }]); a.set_at(i, g(i) - n); remaining -= n; }
    for i in [1, 0, 2] { let n = min(g(i), remaining); a.set_at(i, g(i) - n); remaining -= n; }
    let age = acc.get("age");
    age.set_at(0, age.at(0).n() + g(0)); age.set_at(1, age.at(1).n() + g(1));
    let grow = min(g(0), floor(age.at(0).n() / 180.0)); let old = min(g(1), floor(age.at(1).n() / 540.0));
    age.set_at(0, age.at(0).n() - floor(age.at(0).n() / 180.0) * 180.0); age.set_at(1, age.at(1).n() - floor(age.at(1).n() / 540.0) * 540.0);
    a.set_at(0, g(0) - grow); a.set_at(1, g(1) + grow - old); a.set_at(2, g(2) + old);
    let t = l.get("tally"); t.add("births", births); t.add("deaths", deaths);
    refresh(w)
}
/// Coins a newcomer brings, by cohort.
const BROUGHT: [f64; 3] = [30.0, 60.0, 90.0];
fn migration(w: &V) -> R<()> {
    let l = w.get("living"); let food = minn(&w.get("cohorts").items().iter().map(|c| c.f("food")).collect::<Vec<_>>());
    let room = w.f("housing") - w.f("population");
    // Newcomers follow bread: they come while the granaries and farms hold half a year's grain for the town.
    let stored = w.f("grain") + w.get("estates").sum(|e| e.f("grain"));
    let harvest = w.get("stats").get("lastHarvest"); let harvest = if harvest.truthy() { harvest.n() } else { 0.0 };
    let district = crate::sim::district_size(w) > 0.0;
    let needed = if district { max(w.f("population") * 18.0, w.f("population") * 54.0 - stored) } else { w.f("population") * 40.0 };
    // They come in parties, once a season.
    if floor(w.f("day") / 30.0) % 3.0 == 0.0 && room > 4.0 && food >= 80.0 && w.f("health") >= 60.0 && stored >= w.f("population") * 18.0 && harvest >= needed {
        // Word of a well-run town travels: every ten points of goodwill above or below the middle moves the rate a point.
        let factions = w.get("factions"); let repute = floor((factions.sum(|f| f.f("support")) / factions.len() as f64 - 50.0) / 10.0);
        let rate = max(0.0, 1.0 + roll(w, "living-migration", &w.get("day"), 3.0) + if l.t("war") { 2.0 } else { 0.0 } + repute);
        let arrivals = min(room - 2.0, max(1.0, floor(w.f("population") * rate * (if district { 8.0 } else { 3.0 }) / 1000.0)));
        let s0 = ceil(arrivals * 60.0 / 100.0); let s1 = floor(arrivals * 20.0 / 100.0); let shares = [s0, s1, arrivals - s0 - s1];
        for (i, n) in shares.iter().enumerate() {
            // Half the working and trading newcomers are outsiders who settle as resident foreigners (incolae), not citizens.
            let incolae = if crate::legal_population::legal_populations(w) && i != 1 { w.get("society").get("groups").find(|g| g.f("cohort") == i as f64 && g.is("citizenship", "peregrine")) } else { V::Undef };
            let foreign = if incolae.truthy() { floor(n / 2.0) } else { 0.0 };
            if foreign != 0.0 { for x in [incolae, w.get("society").get("aggregate").find(|a| a.f("id") == i as f64)] { x.add("count", foreign); x.add("wealth", foreign * BROUGHT[i]); } }
            let c = w.get("cohorts").at(i); c.add("count", *n); c.add("wealth", n * BROUGHT[i]);
        }
        let a = l.get("ages"); a.set_at(1, a.at(1).n() + arrivals - floor(arrivals / 4.0)); a.set_at(0, a.at(0).n() + floor(arrivals / 4.0));
        l.get("tally").add("arrivals", arrivals);
        refresh(w)?;
    }
    Ok(())
}
fn apply_effects(w: &V, effects: &V) {
    if effects.is_undef() { return; }
    if effects.t("support") { for (i, d) in effects.get("support").items().iter().enumerate() { let f = w.get("factions").at(i); if f.truthy() { f.set("support", clamp(f.f("support") + d.n(), 0.0, 100.0)); } } }
    if effects.t("closeRoutes") {
        let works = works_count(w); let cr = effects.f("closeRoutes");
        let days = if works.t("tower") { closure_days(cr, &works) } else { cr };
        for r in w.get("routes").items() { if r.is("type", "road") && roll(w, "living-route", &V::from(w.f("day") * 8.0 + r.f("id")), 3.0) == 0.0 { r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + days)); } }
    }
    if effects.t("roads") { for r in w.get("routes").items() { if r.is("type", "road") { r.add("capacity", 60.0); } } }
    if effects.t("endTributum") { w.get("living").set("tributum", false); }
    if effects.t("seas") { for r in w.get("routes").items() { if r.is("type", "sea") || r.is("type", "river") { r.add("capacity", 100.0); } } }
}
fn chronicle_step(w: &V, e: &V, jitter: f64) -> R<()> {
    let l = w.get("living");
    if e.has("war") {
        let war = e.get("war");
        if war.truthy() && !l.t("war") { l.set("war", war); l.set("warStart", w.f("day")); }
        else if war.is_null() && l.t("war") { l.set("war", V::Null); l.add("wars", 1.0); }
    }
    apply_effects(w, &e.get("effects"));
    let provenance = chronicle_report_provenance(w, e, day_of(w, e), jitter)?;
    let severity = if e.is("kind", "war") { "significant" } else { "info" };
    report_full(w, "politics", &e.sv("title"), &e.sv("text"), severity, if provenance.truthy() { Some(&provenance) } else { None });
    if e.t("petition") { offer(w, e.get("petition").as_str()); }
    Ok(())
}
fn chronicle_month(w: &V) -> R<()> {
    let l = w.get("living");
    if w.is("historyMode", "counterfactual") { return Ok(()); }
    let grounded = w.is("historyMode", "grounded");
    let ch = chronicle();
    while (l.f("news") as usize) < ch.len() {
        let e = &ch[l.f("news") as usize];
        let jitter = if grounded { roll(w, "living-news", &l.get("news"), 41.0) - 20.0 } else { 0.0 };
        if day_of(w, e) + jitter > w.f("day") { break; }
        l.add("news", 1.0); chronicle_step(w, e, jitter)?;
    }
    if !has_local(w) { return Ok(()); }
    let list = local_chronicle(w);
    while (l.f("local") as usize) < list.len() {
        let e = &list[l.f("local") as usize];
        let jitter = if grounded { roll(w, "living-local-news", &l.get("local"), 41.0) - 20.0 } else { 0.0 };
        if day_of(w, e) + jitter > w.f("day") { break; }
        l.add("local", 1.0); chronicle_step(w, e, jitter)?;
    }
    Ok(())
}
fn offer(w: &V, kind: &str) {
    let l = w.get("living");
    match kind {
        "requisition" => {
            let war = if l.t("war") { format!(" for the {}", l.sv("war")) } else { String::new() };
            add_decision(w, "requisition", "The legions need grain", &format!("Commissaries ask the town for grain{war}. Supply is not compulsory, but loyalty is remembered in Rome."), arr![
                choice("supply", "Send grain · 300", "The public reserve ships 300 grain to the army. Landed families and Rome approve."),
                choice("plead", "Plead poverty", "Keep the grain. Landed families think the town shirks its duty.")], 60.0);
        }
        "tributum" if l.t("tributum") => add_decision(w, "tributum", "The tributum is due", "Rome levies its war tax on citizens according to their census rating.", arr![
            choice("collect", "Collect from households", "Each household group pays a twentieth of its wealth. Common households resent it."),
            choice("treasury", "Pay from the treasury · 250", "The town pays on its citizens’ behalf. Popular, but expensive.")], 60.0),
        "frumentum" => add_decision(w, "frumentum", "The governor orders grain", "The praetor buys grain from the town at the official price, below what the market pays.", arr![
            choice("deliver", "Deliver 250 grain", "The reserve ships 250 grain to Syracuse and the town receives 150 coins. Landholders and Rome approve."),
            choice("appeal", "Appeal to patrons in Rome", "Keep the grain and seek protection. Landholders fear the governor; common households approve.")], 60.0),
        "colonists" => add_decision(w, "colonists", "Settlers ask for a place", "Families with a land grant and a little money ask to join the town.", arr![
            choice("welcome", "Welcome forty settlers", "Needs room for them in the town’s housing. More hands, more mouths."),
            choice("decline", "Send them on", "No change.")], 60.0),
        _ => {}
    }
}
pub fn living_decision_issue(w: &V, d: &V, c: &str) -> R<Option<V>> {
    let f = |code: &str, m: &str| Some(obj! {"ok" => false, "code" => code, "message" => m});
    Ok(match (d.get("kind").as_str(), c) {
        ("requisition", "supply") if w.f("grain") < 300.0 => f("GRAIN", "Sending grain requires 300 in the public reserve."),
        ("tributum", "treasury") if !w.get("authority").t("spend") || w.f("treasury") < 250.0 => f("FUNDS", "Paying the tributum requires 250 coins and spending authority."),
        ("frumentum", "deliver") if w.f("grain") < 250.0 => f("GRAIN", "Delivering grain requires 250 in the public reserve."),
        ("colonists", "welcome") if w.f("population") + 40.0 > w.f("housing") + 10.0 => f("HOUSING", "There is no room for forty more residents. Build roads so owners can add housing."),
        _ => None,
    })
}
fn bump(w: &V, i: usize, d: f64) { let f = w.get("factions").at(i); f.set("support", clamp(f.f("support") + d, 0.0, 100.0)); }
pub fn resolve_living_decision(w: &V, d: &V, c: &str) -> R<()> {
    let l = w.get("living"); let st = w.get("stats");
    match d.get("kind").as_str() {
        "requisition" => if c == "supply" { w.add("grain", -300.0); st.get("grainLedger").add("aid", 300.0); st.add("grainExported", 300.0); bump(w, 1, 4.0); if l.truthy() { l.add("served", 1.0); } } else { bump(w, 1, -6.0) },
        "tributum" => if c == "collect" { for g in w.get("cohorts").items() { g.add("wealth", -floor(g.f("wealth") / 20.0)); } bump(w, 0, -6.0); } else { w.add("treasury", -250.0); bump(w, 0, 2.0); },
        "frumentum" => if c == "deliver" { w.add("grain", -250.0); st.get("grainLedger").add("aid", 250.0); st.add("grainExported", 250.0); w.add("treasury", 150.0); bump(w, 1, 3.0); } else { bump(w, 1, -3.0); bump(w, 0, 2.0); },
        "colonists" if c == "welcome" => {
            let co = w.get("cohorts"); co.at(1).add("count", 25.0); co.at(1).add("wealth", 25.0 * 80.0); co.at(0).add("count", 15.0); co.at(0).add("wealth", 15.0 * 30.0);
            if l.truthy() { let a = l.get("ages"); a.set_at(1, a.at(1).n() + 30.0); a.set_at(0, a.at(0).n() + 10.0); l.get("tally").add("arrivals", 40.0); }
            refresh(w)?;
        }
        _ => {}
    }
    Ok(())
}
fn working_type<'a>(_w: &'a V, ty: &'a str) -> impl Fn(&V) -> bool + 'a { move |t: &V| { let b = t.get("building"); b.is("type", ty) && b.f("progress") == 100.0 && b.f_or("condition", 100.0) >= 25.0 } }
/// A deed's measures as (value, goal) pairs: residents, grain, coins, days, deliveries, imports, works and support.
fn deed_measures(w: &V, test: &V) -> Vec<(f64, f64)> {
    test.entries().into_iter().map(|(k, v)| {
        if v.is_arr() {
            let first = v.at(0);
            if first.is_str() { let ty = first.s(); (w.get("map").get("tiles").count(working_type(w, &ty)) as f64, v.at(1).n()) } else { (w.get("factions").at(first.u()).f("support"), v.at(1).n()) }
        } else {
            let value = match &*k { "served" => { let s = w.get("living").get("served"); if s.is_nullish() { 0.0 } else { s.n() } }, "imported" => w.get("stats").f("imported"), "population" => w.f("population"), "grain" => w.f("grain"), "treasury" => w.f("treasury"), _ => w.f("day") };
            (value, v.n())
        }
    }).collect()
}
/// Magistracies the men of your house have won (and decorations counted with them); where no house is kept the office is yours throughout.
fn terms_held(w: &V) -> f64 { let h = w.get("settlement").get("realm").get("house"); if h.truthy() { h.get("members").items().iter().map(|m| m.f("terms")).sum() } else { f64::INFINITY } }
fn earned(w: &V, id: &str) -> bool {
    if let Some(d) = deeds().into_iter().find(|d| d.is("id", id) && d.get("test").is_obj()) { return deed_measures(w, &d.get("test")).iter().all(|(v, goal)| v >= goal); }
    let l = w.get("living"); let st = w.get("stats"); let tiles = w.get("map").get("tiles");
    match id {
        "benefactor" => w.get("journal").some(|j| j.get("command").is("type", "build") && tiles.getv(&j.get("command").get("tile")).get("building").f("progress") == 100.0),
        "harvest" => st.get("harvestHistory").len() > 0,
        "year" => w.f("day") >= YEAR && terms_held(w) >= 1.0,
        "water" => tiles.count(working_type(w, "well")) >= 2,
        "trade" => st.f("imported") > 0.0,
        "plenty" => l.get("years").some(|y| y.f("minFood") >= 85.0),
        "growing" => w.f("population") >= 600.0,
        "builders" => st.f("privateBuildings") >= 5.0,
        "feast" => w.f("lastFestival") > 0.0,
        "loyal" => l.f("served") > 0.0,
        "concord" => w.get("factions").every(|f| f.f("support") >= 70.0),
        "treasury" => w.f("treasury") >= 10000.0,
        "survivor" => l.f("wars") > 0.0,
        "thriving" => w.f("population") >= 1000.0,
        "decade" => w.f("day") >= YEAR * 10.0 && terms_held(w) >= 5.0,
        "agy-ploughmen" => w.f("day") >= YEAR * 3.0 && w.get("cohorts").at(1).f("count") >= 150.0,
        "agy-heracles" => w.get("factions").at(2).f("support") >= 75.0 && tiles.some(working_type(w, "temple")),
        "agy-frumentum" => { let d = provincial_duty(w); d.f("delivered") >= d.f("required") }
        _ => false,
    }
}
fn honours(w: &V) {
    let l = w.get("living");
    for h in honours_for(w) {
        if !l.get("honours").some(|x| x.get("id").same(&h.get("id"))) && earned(w, h.get("id").as_str()) {
            l.get("honours").push(obj! {"id" => h.get("id"), "day" => w.f("day")});
            report_full(w, "administration", &format!("{}: {}", if h.t("place") { "Deed" } else { "Honour" }, h.sv("title")), &h.sv("text"), "significant", None);
        }
    }
}
fn census(w: &V) {
    let l = w.get("living"); let t = l.get("tally");
    let mut foods = vec![t.f("minFood")]; foods.extend(w.get("cohorts").items().iter().map(|c| c.f("food")));
    t.set("minFood", minn(&foods));
    let day = w.f("day");
    if day % YEAR != 0.0 || day == 0.0 { return; }
    let harvest = w.get("stats").get("harvestHistory").last();
    l.get("years").push(obj! {"year" => day / YEAR, "births" => t.get("births"), "deaths" => t.get("deaths"), "arrivals" => t.get("arrivals"),
        "departures" => max(0.0, t.f("startPopulation") + t.f("births") + t.f("arrivals") - t.f("deaths") - w.f("population")),
        "population" => w.f("population"), "startPopulation" => t.get("startPopulation"), "treasury" => w.f("treasury"), "startTreasury" => t.get("startTreasury"),
        "harvest" => if harvest.truthy() && harvest.f("day") > day - YEAR { harvest.f("quantity") } else { 0.0 }, "minFood" => t.get("minFood"), "war" => l.get("war")});
    if l.get("years").len() > 60 { l.get("years").shift(); }
    report_full(w, "population", "The year’s reckoning", &format!("{} born, {} died, {} settled. {} residents.", num_to_string(t.f("births")), num_to_string(t.f("deaths")), num_to_string(t.f("arrivals")), num_to_string(w.f("population"))), "info", None);
    l.set("tally", obj! {"births" => 0, "deaths" => 0, "arrivals" => 0, "departures" => 0, "minFood" => 100, "startPopulation" => w.f("population"), "startTreasury" => w.f("treasury")});
}
fn wartime(w: &V) {
    if !w.get("living").t("war") { return; }
    let day = w.get("day");
    if roll(w, "living-war", &day, 8.0) == 0.0 {
        let kind = if roll(w, "living-war-kind", &day, 2.0) != 0.0 { "requisition" } else if has_local(w) && w.get("options").is("scenario", "sicily-agyrium") { "frumentum" } else { "tributum" };
        offer(w, kind);
    }
}
pub fn monthly_living(w: &V) -> R<()> {
    demography(w)?; migration(w)?; reconcile_ages(&w.get("living"), w.f("population"));
    chronicle_month(w)?; wartime(w); census(w); honours(w);
    reconcile_ages(&w.get("living"), w.f("population"));
    Ok(())
}
pub fn sync_living(w: &V) -> R<()> { if w.t("living") { reconcile_ages(&w.get("living"), w.f("population")); } Ok(()) }
pub fn validate_living(w: &V) -> R<()> {
    evidence_profile_of(w)?;
    let l = w.get("living");
    if !w.get("options").is("rules", LIVING_RULES) { return require_state(l.is_undef(), "living state without living rules"); }
    let mut keys: Vec<&str> = "ages acc tally years war warStart wars served tributum news honours".split(' ').collect(); if has_local(w) { keys.push("local"); }
    keys.sort_by(|a, b| utf16_cmp(a, b));
    let mut lk: Vec<String> = l.keys().iter().map(|k| k.to_string()).collect(); lk.sort_by(|a, b| utf16_cmp(a, b));
    require_state(l.is_obj() && lk.join(" ") == keys.join(" "), "living record")?;
    let a = l.get("ages");
    require_state(a.is_arr() && a.len() == 3 && a.every(int_) && a.at(0).n() + a.at(1).n() + a.at(2).n() == w.f("population"), "living age structure")?;
    let acc = l.get("acc"); let bounded = |v: &V| v.int_in(0.0, B * 1000.0);
    require_state(acc.is_object_like() && acc.get("birth").is_arr() && acc.get("birth").len() == 4 && acc.get("birth").every(bounded) && acc.get("death").is_arr() && acc.get("death").len() == 4 && acc.get("death").every(bounded) && acc.get("age").is_arr() && acc.get("age").len() == 2 && acc.get("age").every(int_), "living accumulators")?;
    let t = l.get("tally");
    require_state(t.truthy() && ["births", "deaths", "arrivals", "departures", "minFood", "startPopulation", "startTreasury"].iter().all(|k| int_(&t.get(k))) && t.len() == 7, "living tally")?;
    require_state(l.get("years").is_arr() && l.get("years").len() <= 60 && l.get("years").every(|y| y.truthy() && y.get("year").int_in(1.0, MAX_SAFE) && int_(&y.get("population")) && int_(&y.get("births")) && int_(&y.get("deaths"))), "living census years")?;
    require_state((l.get("war").is_null() || l.get("war").is_str()) && int_(&l.get("warStart")) && int_(&l.get("wars")) && int_(&l.get("served")) && l.get("tributum").is_bool() && l.get("news").int_in(0.0, chronicle().len() as f64), "living war state")?;
    if has_local(w) { require_state(l.get("local").int_in(0.0, local_chronicle(w).len() as f64), "living local chronicle")?; }
    let ids: Vec<V> = honours_data().into_iter().chain(deeds()).map(|h| h.get("id")).collect(); let dfor = deeds_for(w); let all_deeds = deeds();
    let hs = l.get("honours"); let hi = hs.items();
    require_state(hs.is_arr() && hi.iter().all(|h| ids.iter().any(|i| i.same(&h.get("id"))) && (!all_deeds.iter().any(|d| d.get("id").same(&h.get("id"))) || dfor.iter().any(|d| d.get("id").same(&h.get("id")))) && h.get("day").int_in(0.0, w.f("day")))
        && hi.iter().enumerate().all(|(i, h)| !hi[..i].iter().any(|x| x.get("id").same_zero(&h.get("id")))), "living honours")
}
