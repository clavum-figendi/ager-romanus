//! Port of src/society.js: households, offices, elections, title and tenure.
use crate::contracts::new_contracts;
use crate::kernel::keyed;
use crate::legal_population::{legal_populations, population_rights};
use crate::republican_governance as gov;
use crate::sim::report_s;
use crate::house;
use crate::value::*;
use crate::{arr, obj, society_credit as credit, society_information as info, society_religion as religion, throw};
use std::rc::Rc;

const CAPABILITIES: [&str; 8] = ["construct", "spend", "tax", "trade", "ritual", "levy", "adjudicate", "lease"];
const EXTENSIVE: [&str; 4] = ["count", "wealth", "debt", "inventory"];
fn platform(p: &str) -> [(&'static str, f64); 3] {
    match p { "tenants" => [("people", 15.0), ("landowners", -15.0), ("priests", 0.0)], "owners" => [("people", -10.0), ("landowners", 12.0), ("priests", -3.0)], _ => [("people", 2.0), ("landowners", -3.0), ("priests", 10.0)] }
}
pub fn failure(code: &str, message: &str) -> V { obj! {"ok" => false, "code" => code, "message" => message} }
pub fn ok() -> V { obj! {"ok" => true} }
pub fn actor(w: &V, id: &V) -> V { w.get("society").get("actors").find(|a| a.get("id").same(id)) }
pub fn group(w: &V, id: &V) -> V { w.get("society").get("groups").find(|g| g.get("id").same(id)) }
pub fn player_group(w: &V) -> V { group(w, &actor(w, &w.get("society").get("player")).get("group")) }
/// Record a society memory (`remember` callback in the JS modules).
pub fn memory(w: &V, kind: &str, text: &str, parties: &[V]) {
    let s = w.get("society");
    let id = s.f("nextMemory"); s.set("nextMemory", id + 1.0);
    let m = obj! {"id" => id, "day" => w.f("day"), "kind" => kind, "text" => text, "parties" => V::arr(parties.to_vec())};
    s.get("memories").push(m);
    for a in s.get("actors").items() {
        if parties.iter().any(|p| p.same(&a.get("id")) || p.same(&a.get("group"))) { let mem = a.get("memories"); mem.push(id); if mem.len() > 32 { mem.shift(); } }
    }
    if s.get("memories").len() > 160 { s.get("memories").shift(); }
}
fn refresh_society(w: &V) -> R<()> { crate::sim::refresh(w) }
/// The six root powers the player's offices give: the compatibility record legal registries extend without widening.
fn powers(w: &V) -> [bool; 6] {
    let s = w.get("society"); let lp = legal_populations(w); let mut held = [false; 6];
    for office in s.get("offices").items() {
        if house::sits_in(w, &office, &s.get("player")) && (!lp || office_eligible(w, &actor(w, &s.get("player")))) {
            for cap in office.get("capabilities").items() { if let Some(i) = CAPABILITIES[..6].iter().position(|c| *c == cap.as_str()) { held[i] = true; } }
        }
    }
    held
}
fn authority(w: &V) {
    let a = w.get("authority");
    for (cap, on) in CAPABILITIES[..6].iter().zip(powers(w)) { a.set(cap, on); }
}
fn legal_power(w: &V, cap: &str) -> bool {
    let s = w.get("society"); let lp = legal_populations(w);
    if s.get("offices").some(|o| house::sits_in(w, o, &s.get("player")) && o.get("capabilities").includes_str(cap) && (!lp || office_eligible(w, &actor(w, &s.get("player"))))) { return true; }
    let a = w.get("authority");
    if cap == "lease" { a.t("trade") && a.t("construct") } else { a.t("tax") && a.t("construct") }
}
pub fn offices_for(w: &V, selected: Option<V>) -> R<Vec<V>> {
    let raw = w.path(&["content", "offices"]);
    let defs: Vec<V> = if raw.truthy() {
        if raw.is_arr() { raw.items() } else { raw.entries().into_iter().map(|(id, d)| obj! {"id" => id}.assign(&d)).collect() }
    } else { vec![obj! {"id" => "duumvir", "name" => "Colonial magistrate", "capabilities" => arr!["construct", "spend", "tax", "trade", "ritual", "levy"], "termDays" => 360}] };
    if defs.is_empty() || defs.len() > 32 { throw!("Society office definitions are empty or too large"); }
    let scen = { let s = w.path(&["options", "scenario"]); if s.truthy() { s.s() } else { "colony".into() } };
    let primary = selected.filter(|v| !v.is_nullish()).unwrap_or_else(|| w.path(&["content", "scenarios"]).get(&scen).get("office").or(w.path(&["society", "primaryOffice"])).or(defs[0].get("id")));
    let mut out = Vec::new();
    for d in defs.iter().filter(|d| d.get("id").same(&primary)) {
        let caps = d.get("capabilities");
        if !d.get("id").is_str() || !caps.is_arr() || caps.some(|c| !CAPABILITIES.contains(&c.as_str()) || !c.is_str()) || !int(&d.get("termDays"), 1.0, 36000.0) { throw!("Invalid society office definition"); }
        out.push(obj! {"id" => d.get("id"), "name" => d.get("name").or(d.get("id")), "capabilities" => V::arr(caps.items()), "termDays" => d.get("termDays")});
    }
    Ok(out)
}
fn aggregate_of(w: &V) -> V {
    V::arr(w.get("cohorts").items().iter().map(|c| { let o = obj!(); for k in ["id", "count", "wealth", "debt", "inventory", "food", "health"] { o.set(k, c.get(k)); } o }).collect())
}
pub fn create_society(w: &V, scenario: &V) -> R<V> {
    let defs = offices_for(w, Some(scenario.get("office")))?;
    let primary = scenario.get("office").or(defs.first().map(|d| d.get("id")).unwrap_or_default());
    if !defs.iter().any(|d| d.get("id").same(&primary)) { throw!("Unknown society scenario office"); }
    let mk = |id: &str, name: &str, kind: &str, cohort: i32, legitimacy: i32, p: i32, l: i32, pr: i32| obj! {"id" => id, "name" => name, "kind" => kind, "cohort" => cohort, "legitimacy" => legitimacy, "appeal" => obj! {"people" => p, "landowners" => l, "priests" => pr},
        "platform" => V::Null, "group" => format!("g{cohort}"), "patronage" => obj! {"people" => 0, "landowners" => 0, "priests" => 0}, "memories" => arr![], "eligible" => true};
    let actors = arr![mk("aelia", "Marcus Aelius Secundus", "candidate", 3, 65, 45, 70, 50), mk("fabia", "Quintus Fabius Primus", "candidate", 3, 55, 70, 35, 55), mk("junius", "Lucius Junius", "candidate", 0, 45, 80, 20, 35),
        mk("terentia", "Publius Terentius", "elite", 3, 60, 30, 85, 60), mk("valeria", "Valeria Sacra", "priest", 2, 70, 50, 55, 90), mk("marcius", "Gaius Marcius", "sanctuary", 1, 55, 65, 40, 75)];
    // Each town has its own rival houses (towns.js).
    let houses = crate::towns::town_of(w).get("houses");
    if houses.is_arr() { for (i, id) in ["fabia", "junius", "terentia"].iter().enumerate() { actors.items().into_iter().find(|a| a.is("id", id)).unwrap().set("name", houses.at(i).at(0).clone()); } }
    let groups = V::arr(w.get("cohorts").items().iter().map(|c| { let id = c.f("id");
        obj! {"id" => format!("g{}", num_to_string(id)), "cohort" => id, "name" => c.get("name"), "count" => c.get("count"), "wealth" => c.get("wealth"), "debt" => c.get("debt"), "inventory" => c.get("inventory"), "food" => c.get("food"), "health" => c.get("health"),
            "tenure" => if id == 1.0 { "tenant" } else if w.get("estates").items().iter().any(|e| e.f("owner") == id) { "owner" } else { "landless" }, "networks" => arr!["domestic", if id == 2.0 { "association" } else { "civic" }], "patron" => V::Null} }).collect());
    let day = w.f("day");
    let offices = V::arr(defs.iter().map(|d| { let o = d.shallow(); o.set("holder", if d.get("id").same(&primary) { "aelia" } else if d.is("id", "priest") { "valeria" } else { "terentia" }); o.set("termStart", day); o.set("nextElection", day + term_of(w, d, day)); o }).collect());
    let s = obj! {"version" => 1, "player" => "aelia", "primaryOffice" => primary, "lastDay" => day, "nextGroup" => 4, "nextMemory" => 0, "actors" => actors, "groups" => groups.clone(), "offices" => offices,
        "aggregate" => aggregate_of(w), "memories" => arr![], "elections" => arr![], "loans" => arr![], "nextLoan" => 0,
        "tenures" => V::arr(w.get("estates").items().iter().map(|e| obj! {"estate" => e.get("id"), "owner" => format!("g{}", num_to_string(e.f("owner"))), "tenant" => V::Null, "rent" => 0, "arrears" => 0, "expires" => 0, "nextRent" => 0}).collect()),
        "disputes" => arr![], "nextDispute" => 0, "observations" => info::initial_observations(w), "nextObservation" => w.get("neighbors").len(), "enquiries" => arr![], "nextEnquiry" => 0,
        "relations" => V::arr(w.get("neighbors").items().iter().map(|n| obj! {"neighbor" => n.get("id"), "trust" => n.get("trust"), "commerce" => 50, "ritual" => 40, "boundary" => 50, "memories" => arr![]}).collect()),
        "religion" => religion::create_religion(&groups, day), "dailyLaborDelta" => 0,
        "ledger" => obj! {"charity" => 0, "ritualFood" => 0, "ritualMoney" => 0, "visitorGrain" => 0, "visitorMoney" => 0, "rent" => 0, "purchases" => 0, "interest" => 0, "fees" => 0}};
    let previous = w.get("society"); let had = w.has("society");
    w.set("society", s.clone()); authority(w);
    if had { w.set("society", previous); } else { w.delete("society"); }
    Ok(s)
}
/// Largest-remainder apportionment with exact integer arithmetic.
pub fn allocate(total: f64, weights: &[f64]) -> Vec<f64> {
    let t = total as i128;
    let sum: f64 = weights.iter().sum();
    let divisor = if sum != 0.0 { sum } else { weights.len() as f64 } as i128;
    let ws: Vec<i128> = if weights.iter().any(|&x| x > 0.0) { weights.iter().map(|&x| x as i128).collect() } else { vec![1; weights.len()] };
    if divisor == 0 { return vec![0.0; weights.len()]; }
    let mut shares: Vec<i128> = ws.iter().map(|&n| t * n / divisor).collect();
    let left = t - shares.iter().sum::<i128>();
    let mut order: Vec<(usize, i128)> = ws.iter().enumerate().map(|(i, &n)| (i, t * n % divisor)).collect();
    order.sort_by(|a, b| if a.1 == b.1 { a.0.cmp(&b.0) } else { b.1.cmp(&a.1) });
    for i in 0..left.max(0) as usize { shares[order[i].0] += 1; }
    shares.into_iter().map(|x| x as f64).collect()
}
pub fn publish_society(w: &V) {
    let groups = w.get("society").get("groups").items();
    for c in w.get("cohorts").items() {
        let gs: Vec<&V> = groups.iter().filter(|g| g.get("cohort").same(&c.get("id"))).collect();
        for k in EXTENSIVE { c.set(k, gs.iter().map(|g| g.f(k)).sum::<f64>()); }
        for k in ["food", "health"] { c.set(k, if c.t("count") { floor(gs.iter().map(|g| g.f(k) * g.f("count")).sum::<f64>() / c.f("count")) } else { 0.0 }); }
    }
    w.set("population", w.get("cohorts").sum(|c| c.f("count")));
    w.get("society").set("aggregate", aggregate_of(w));
}
pub fn reconcile_society(w: &V) -> R<()> {
    let s = w.get("society"); let lp = legal_populations(w);
    if new_contracts(w) {
        let label = if w.get("options").is("scenario", "sicily-agyrium") { "resident" } else { "citizen" };
        for g in s.get("groups").items() { if !lp && g.get("legalStatus").is_nullish() { g.set("legalStatus", label); } if g.get("hungryMonths").is_nullish() { g.set("hungryMonths", 0); } }
    }
    let groups = s.get("groups").items(); let agg = s.get("aggregate");
    for c in w.get("cohorts").items() {
        let gs: Vec<&V> = groups.iter().filter(|g| g.get("cohort").same(&c.get("id"))).collect();
        let old = agg.find(|x| x.get("id").same(&c.get("id")));
        if !old.truthy() || gs.is_empty() { throw!("Missing society aggregate"); }
        for k in ["wealth", "debt", "inventory", "count"] {
            let delta = c.f(k) - old.f(k); if delta == 0.0 { continue; }
            let weights: Vec<f64> = gs.iter().map(|g| if delta < 0.0 { g.f(k) } else if lp && k == "debt" && g.is("legalCondition", "enslaved") { 0.0 } else { g.f("count") }).collect();
            let shares = allocate(delta.abs(), &weights);
            for (i, g) in gs.iter().enumerate() { g.add(k, if delta < 0.0 { -shares[i] } else { shares[i] }); }
        }
        for k in ["food", "health"] { if c.f(k) != old.f(k) { for g in &gs { g.set(k, clamp(g.f(k) + c.f(k) - old.f(k), 0.0, 100.0)); } } }
    }
    publish_society(w); Ok(())
}
pub fn change_group_wealth(w: &V, id: &V, delta: f64) -> R<()> {
    reconcile_society(w)?; let g = group(w, id);
    if !g.truthy() || !V::from(delta).is_safe_int() || g.f("wealth") + delta < 0.0 { throw!("Invalid owner payment"); }
    g.add("wealth", delta); w.get("cohorts").getv(&g.get("cohort")).add("wealth", delta); w.get("society").get("aggregate").getv(&g.get("cohort")).add("wealth", delta);
    Ok(())
}
/// Hypothetical world with the society published, for read-only validation.
/// A cohort's totals and averages by its groups: count, wealth, debt, inventory, food, health.
fn tally(groups: &[V], c: &V) -> ([f64; 6], bool) {
    let gs: Vec<&V> = groups.iter().filter(|g| g.get("cohort").same(&c.get("id"))).collect();
    let mut t = [0.0; 6];
    for (i, k) in EXTENSIVE.iter().enumerate() { t[i] = gs.iter().map(|g| g.f(k)).sum(); }
    for (i, k) in ["food", "health"].iter().enumerate() { t[4 + i] = if t[0] != 0.0 { floor(gs.iter().map(|g| g.f(k) * g.f("count")).sum::<f64>() / t[0]) } else { 0.0 }; }
    (t, !gs.is_empty())
}
/// A world is its own projection when reconciling would change nothing: groups carry their defaults, every cohort and its
/// published aggregate equal its groups' tally, and the powers match the offices.
fn settled(w: &V) -> bool {
    let s = w.get("society"); let groups = s.get("groups").items(); let lp = legal_populations(w);
    if new_contracts(w) && groups.iter().any(|g| g.get("hungryMonths").is_nullish() || (!lp && g.get("legalStatus").is_nullish())) { return false; }
    let a = w.get("authority");
    if w.f("population") != w.get("cohorts").sum(|c| c.f("count")) || CAPABILITIES[..6].iter().zip(powers(w)).any(|(cap, on)| !a.get(cap).same(&V::Bool(on))) { return false; }
    let agg = s.get("aggregate");
    w.get("cohorts").items().iter().all(|c| {
        let old = agg.find(|x| x.get("id").same(&c.get("id"))); let (t, any) = tally(&groups, c);
        old.truthy() && any && ["count", "wealth", "debt", "inventory", "food", "health"].iter().zip(t).all(|(k, v)| c.f(k) == v && old.f(k) == v)
    })
}
pub fn projection(w: &V) -> R<V> {
    if settled(w) { return Ok(w.clone()); }
    let p = w.shallow();
    p.set("authority", w.get("authority").deep_clone()); p.set("cohorts", w.get("cohorts").deep_clone()); p.set("society", w.get("society").deep_clone());
    reconcile_society(&p)?; authority(&p); Ok(p)
}
fn tenure(w: &V, id: &V) -> V { w.get("society").get("tenures").find(|t| t.get("estate").same(id)) }
pub(crate) fn split(w: &V, c: &V) {
    let s = w.get("society"); let g = group(w, &c.get("group"));
    let n = s.f("nextGroup"); s.set("nextGroup", n + 1.0);
    let child = g.deep_clone(); child.set("id", format!("g{}", num_to_string(n))); child.set("name", c.get("name")); child.set("count", c.get("count"));
    for k in ["wealth", "debt", "inventory"] { let q = ((g.f(k) as i128 * c.f("count") as i128) / g.f("count") as i128) as f64; child.set(k, q); g.add(k, -q); }
    if new_contracts(w) { g.delete("lastMarket"); child.delete("lastMarket"); }
    g.add("count", -c.f("count")); s.get("groups").push(child.clone());
    for net in s.get("religion").get("networks").items() { if net.get("members").includes(&g.get("id")) { net.get("members").push(child.get("id")); } }
    memory(w, "groupSplit", &format!("{} separates {}", g.sv("name"), child.sv("name")), &[g.get("id"), child.get("id")]);
}
fn merge(w: &V, c: &V) {
    let s = w.get("society"); let a = group(w, &c.get("from")); let b = group(w, &c.get("into")); let n = a.f("count") + b.f("count");
    for k in ["food", "health"] { b.set(k, if n != 0.0 { floor((a.f(k) * a.f("count") + b.f(k) * b.f("count")) / n) } else { 0.0 }); }
    if new_contracts(w) { b.set("hungryMonths", if n != 0.0 { ceil((a.f("hungryMonths") * a.f("count") + b.f("hungryMonths") * b.f("count")) / n) } else { 0.0 }); b.delete("lastMarket"); }
    for k in EXTENSIVE { b.add(k, a.f(k)); }
    let (aid, bid) = (a.get("id"), b.get("id"));
    let swap = |o: &V, k: &str| if o.get(k).same(&aid) { o.set(k, bid.clone()); };
    for t in s.get("tenures").items() { swap(&t, "owner"); swap(&t, "tenant"); }
    for t in s.get("disputes").items() { swap(&t, "claimant"); swap(&t, "respondent"); }
    if legal_populations(w) { for d in s.get("groups").items() { swap(&d, "controller"); } }
    for x in s.get("actors").items() { swap(&x, "group"); }
    for l in s.get("loans").items() { swap(&l, "lender"); swap(&l, "borrower"); }
    for net in s.get("religion").get("networks").items() {
        let mut members: Vec<V> = Vec::new();
        for id in net.get("members").items() { let id = if id.same(&aid) { bid.clone() } else { id }; if !members.iter().any(|m| m.same_zero(&id)) { members.push(id); } }
        net.set("members", V::arr(members));
    }
    s.set("groups", s.get("groups").filter(|g| !g.get("id").same(&aid)));
    memory(w, "groupMerge", &format!("{} joins {}", a.sv("name"), b.sv("name")), &[aid, bid]);
}
fn advance_tenures(w: &V, d: f64) {
    let s = w.get("society");
    for t in s.get("tenures").items() {
        if !t.t("tenant") || d < t.f("nextRent") { continue; }
        if d > t.f("expires") { t.set("tenant", V::Null); t.set("rent", 0); continue; }
        let tenant = group(w, &t.get("tenant")); let owner = group(w, &t.get("owner"));
        let paid = min(tenant.f("wealth"), t.f("rent")); let unpaid = t.f("rent") - paid;
        tenant.add("wealth", -paid); owner.add("wealth", paid); s.get("ledger").add("rent", paid);
        tenant.add("debt", unpaid); t.add("arrears", unpaid); t.add("nextRent", 30.0); crate::realm::record_tenant(w, &t, "rent", paid, unpaid);
        if t.f("arrears") >= t.f("rent") * 3.0 && !s.get("disputes").some(|x| x.get("estate").same(&t.get("estate")) && x.is("status", "open")) {
            let n = s.f("nextDispute"); s.set("nextDispute", n + 1.0);
            s.get("disputes").push(obj! {"id" => format!("dispute-{}", num_to_string(n)), "kind" => "rent", "estate" => t.get("estate"), "claimant" => t.get("owner"), "respondent" => t.get("tenant"), "amount" => t.get("arrears"), "status" => "open", "day" => d});
            memory(w, "institutionConflict", "Owner seeks eviction; tenants invoke customary tenure.", &[t.get("owner"), t.get("tenant")]);
            report_s(w, "politics", "A tenure dispute", &format!("{} cannot meet the agreed rent. An adjudication can protect tenure or enforce title.", tenant.sv("name")), "significant");
        }
    }
}
pub fn office_eligible(w: &V, a: &V) -> bool {
    if gov::republican_governance(w) { return gov::governance_office_eligible(w, a); }
    if legal_populations(w) { return a.truthy() && population_rights(w, &group(w, &a.get("group"))).t("office"); }
    if !new_contracts(w) { return true; }
    let sicily = w.get("options").is("scenario", "sicily-agyrium");
    let status = group(w, &a.get("group")).get("legalStatus").or(V::str(if sicily { "resident" } else { "citizen" }));
    if sicily { status.str_eq("resident") || status.str_eq("citizen") } else { status.str_eq("citizen") }
}
const INCUMBENCY: f64 = 25.0;
/// Days a vote may be put off before the presiding magistrate holds it regardless.
const AUSPICE_DAYS: f64 = 3.0;
const AUSPICE_SIGNS: [&str; 4] = ["thunder was heard", "lightning was seen in a clear sky", "the sacred chickens would not feed", "a man fell in a fit among the voters"];
/// Percent chance that the dawn auspices forbid an assembly on a given day (see society.js).
fn auspice_risk(w: &V) -> f64 {
    let realm = w.get("settlement").get("realm"); if !realm.truthy() { return 0.0; }
    20.0 - if w.f("day") - w.get("society").get("religion").f("lastRitual") <= 90.0 { 10.0 } else { 0.0 } - if realm.get("dedications").some(|d| d.is("god", "jupiter")) { 6.0 } else { 0.0 }
}
fn auspices_forbid(w: &V, office: &V, d: f64) -> bool { d < office.f("nextElection") + AUSPICE_DAYS && keyed(&[w.get("seed"), V::from("auspices"), office.get("id"), V::from(d)]) % 100.0 < auspice_risk(w) }
fn postpone(w: &V, office: &V, d: f64) {
    let sign = AUSPICE_SIGNS[(keyed(&[w.get("seed"), V::from("auspice-sign"), office.get("id"), V::from(d)]) % AUSPICE_SIGNS.len() as f64) as usize];
    memory(w, "auspices", &format!("{}: vote put off, {}", office.sv("name"), sign), &[office.get("holder")]);
    report_s(w, "religion", "The auspices forbid the vote", &format!("At dawn the augur announced that {sign}. The comitia for {} are put off to another day.", office.sv("name")), "significant");
}
/// Days a term of office lasts when it begins on a day: a year's office runs to the same civil date.
pub fn term_of(w: &V, office: &V, day: f64) -> f64 { if office.f("termDays") == 360.0 && w.get("settlement").get("realm").truthy() { crate::civil_calendar::civil_year_days(day, w.f("startYearBCE")) } else { office.f("termDays") } }
fn election(w: &V, office: &V) {
    let s = w.get("society"); let lp = legal_populations(w);
    let h = if office.get("id").same(&s.get("primaryOffice")) { w.get("settlement").get("realm").get("house") } else { V::Undef };
    let runner = if h.truthy() { house::house_runner(w) } else { V::Undef }; let me = s.get("player");
    let priest = office.is("id", "priest");
    let candidates: Vec<V> = s.get("actors").items().into_iter().filter(|a| a.t("eligible") && office_eligible(w, a)
        && (if priest { a.is("kind", "priest") || a.is("kind", "sanctuary") } else { a.is("kind", "candidate") || a.is("kind", "elite") }) && (a.f("cohort") == 3.0 || a.f("legitimacy") >= 40.0)
        && (!h.truthy() || if a.get("id").same(&me) { runner.truthy() } else { !house::house_allied(w, &a.get("id")) })).collect();
    let ballots = V::arr(candidates.iter().map(|a| {
        let mut votes = 0.0; let factions = obj!();
        for f in w.get("factions").items() {
            let fid = f.sv("id");
            let preference = a.get("appeal").get(&fid).or_n(40.0) + floor(a.get("patronage").get(&fid).or_n(0.0) / 2.0) + floor(a.f("legitimacy") / 3.0) + if a.get("id").same(&s.get("player")) { floor((f.f("support") - 50.0) / 2.0) } else { 0.0 };
            let mut weight = match &*fid { "landowners" => 3.0, "people" => 4.0, _ => 2.0 };
            if lp {
                let gs: Vec<V> = s.get("groups").items().into_iter().filter(|g| match &*fid { "landowners" => g.f("cohort") == 3.0, "people" => g.f("cohort") < 2.0, _ => g.f("cohort") == 2.0 }).collect();
                let all: f64 = gs.iter().map(|g| g.f("count")).sum(); let enf: f64 = gs.iter().filter(|g| population_rights(w, g).t("ballot")).map(|g| g.f("count")).sum();
                weight = if all != 0.0 { floor(weight * 100.0 * enf / all) } else { 0.0 };
            }
            let v = if lp { floor(max(0.0, preference) * weight / 100.0) } else { max(0.0, preference) * weight };
            factions.set(&fid, v); votes += v;
        }
        // A man of the governing house who seeks to follow himself forfeits that margin; another of his house keeps it.
        let own = h.truthy() && a.get("id").same(&me);
        if w.get("settlement").truthy() && a.get("id").same(&office.get("holder")) && !(own && runner.get("id").same(&h.get("last"))) { votes += INCUMBENCY; }
        if own { votes += house::standing(&h, &runner); }
        if h.truthy() { votes += crate::town_houses::house_votes(w, &a.get("id")); }
        if own && crate::sim::district_size(w) > 0.0 && !w.get("options").is("difficulty", "easy") {
            let support = w.get("factions").find(|f| f.is("id", "people")).f("support");
            let weight = if w.get("options").is("difficulty", "hard") { 6.0 } else { 4.0 };
            votes -= minn(&[votes, 120.0, max(0.0, 60.0 - support) * weight]);
        }
        votes += keyed(&[w.get("seed"), V::from("election"), office.get("id"), office.get("nextElection"), a.get("id")]) % 31.0;
        obj! {"actor" => a.get("id"), "votes" => votes, "factions" => factions}
    }).collect());
    ballots.sort_by(|a, b| { let d = b.f("votes") - a.f("votes"); if d != 0.0 { d } else { locale_cmp(&a.sv("actor"), &b.sv("actor")) } });
    if !ballots.is_empty() {
        let old = office.get("holder"); let served = house::sits_in(w, office, &s.get("player")); office.set("holder", ballots.at(0).get("actor"));
        let el = s.get("elections"); el.push(obj! {"day" => office.get("nextElection"), "office" => office.get("id"), "winner" => office.get("holder"), "ballots" => ballots}); if el.len() > 40 { el.shift(); }
        if h.truthy() { house::house_election(w, office, served, &runner); }
        memory(w, "election", &format!("{}: {} → {}", office.sv("name"), old.to_js_string(), office.get("holder").to_js_string()), &[old, office.get("holder")]);
        report_s(w, "politics", "Office transferred", &format!("{} holds {}{}", actor(w, &office.get("holder")).sv("name"), office.sv("name"), if h.truthy() { "; the runner-up at the poll sits beside him as colleague." } else { "; civic powers follow the holder." }), "significant");
    }
    office.set("termStart", office.get("nextElection")); office.add("nextElection", term_of(w, office, office.f("termStart"))); authority(w);
}
pub fn advance_society(w: &V) -> R<()> {
    let s = w.get("society"); if !s.truthy() { return Ok(()); }
    if !int(&w.get("day"), s.f("lastDay"), 1e9) { throw!("Society clock cannot move backward"); }
    reconcile_society(w)?;
    let target = w.f("day");
    let run = || -> R<()> {
        let mut d = s.f("lastDay") + 1.0;
        while d <= target {
            w.set("day", d); advance_tenures(w, d); credit::advance_credit(w, d); religion::advance_religion(w, d)?; info::advance_information(w, d);
            for office in s.get("offices").items() { if d >= office.f("nextElection") && house::comitial(w, d) { if auspices_forbid(w, &office, d) { postpone(w, &office, d); } else { election(w, &office); } } }
            d += 1.0;
        }
        Ok(())
    };
    let r = run(); w.set("day", target); r?;
    s.set("lastDay", w.f("day"));
    while s.get("disputes").len() > 256 {
        let i = s.get("disputes").find_index(|d| !d.is("status", "open"));
        if i < 0 { throw!("Too many simultaneous society disputes"); }
        s.get("disputes").splice(i, 1, vec![]);
    }
    publish_society(w); authority(w); refresh_society(w)
}
const FIELDS: [(&str, &[&str]); 15] = [("society.platform", &["candidate", "policy"]), ("society.patronage", &["candidate", "faction", "amount"]), ("society.credit", &["lender", "borrower", "amount", "interest", "estate"]), ("society.repay", &["loan", "amount"]),
    ("society.enquire", &["neighbor", "source", "subject"]), ("society.negotiate", &["neighbor", "policy", "amount"]), ("society.charity", &["source", "group", "quantity"]), ("society.ritual", &["network", "source"]), ("society.calendar", &["network", "enabled", "source"]),
    ("society.split", &["group", "count", "name"]), ("society.merge", &["from", "into"]), ("society.landSale", &["estate", "buyer", "offer"]), ("society.purchaseLand", &["tile", "offer"]), ("society.lease", &["estate", "tenant", "rent", "days"]), ("society.resolveDispute", &["dispute", "choice"])];
fn shape(c: &V) -> bool {
    if !c.is_obj() || !c.get("type").is_str() { return false; }
    let Some((_, fields)) = FIELDS.iter().find(|(k, _)| c.is("type", k)) else { return false };
    if c.values().iter().any(|v| !(v.is_str() || v.is_bool() || (v.is_num() && v.is_safe_int()))) { return false; }
    c.len() == fields.len() + 1 && c.keys().iter().all(|k| &**k == "type" || fields.contains(&&**k)) && fields.iter().all(|k| c.has(k))
}
fn name_ok(v: &V) -> bool { v.is_str() && !v.as_str().trim().is_empty() && js_len(v.as_str()) <= 80 }
pub fn validate_society_command(w0: &V, c: &V) -> R<V> {
    if !shape(c) { return Ok(failure("MALFORMED", "Unexpected society command shape.")); }
    if !w0.t("society") { return Ok(failure("UNAVAILABLE", "No society state.")); }
    let ty = c.sv("type");
    if (&*ty == "society.split" && gov::service_group_locked(w0, &c.get("group"))) || (&*ty == "society.merge" && (gov::service_group_locked(w0, &c.get("from")) || gov::service_group_locked(w0, &c.get("into")))) {
        return Ok(failure("SERVICE", "Household records with an absent service contingent remain together until its registered return."));
    }
    let w = &projection(w0)?; let s = w.get("society");
    if legal_populations(w) {
        let ids: Vec<V> = match &*ty { "society.landSale" => vec![c.get("buyer"), tenure(w, &c.get("estate")).get("owner")], "society.lease" => vec![c.get("tenant")], "society.credit" => vec![c.get("lender"), c.get("borrower")], _ => vec![] };
        if ids.iter().any(|id| { let g = group(w, id); g.truthy() && !population_rights(w, &g).t("contract") }) { return Ok(failure("LEGAL_CONDITION", "Enslaved people cannot independently hold title, lease land or enter credit contracts. Relief remains available.")); }
        if &*ty == "society.patronage" && !office_eligible(w, &actor(w, &c.get("candidate"))) { return Ok(failure("ELIGIBILITY", "This household cannot sponsor a candidate excluded from office.")); }
    }
    let loans = s.get("loans");
    Ok(match &*ty {
        "society.split" => {
            let g = group(w, &c.get("group"));
            if !g.truthy() || !int(&c.get("count"), 1.0, g.f("count") - 1.0) || !name_ok(&c.get("name")) || s.get("groups").len() >= 128 { failure("GROUP", "Choose a proper subset of a group and a bounded name.") }
            else if loans.some(|l| !l.is("status", "paid") && (l.get("borrower").same(&g.get("id")) || l.get("lender").same(&g.get("id")))) || s.get("tenures").some(|t| t.get("tenant").same(&g.get("id")) && t.f("arrears") > 0.0) { failure("CREDIT", "Contractual claims must be settled before this group can divide.") }
            else { ok() }
        }
        "society.merge" => {
            let a = group(w, &c.get("from")); let b = group(w, &c.get("into"));
            let lp = legal_populations(w);
            if !a.truthy() || !b.truthy() || a.same(&b) || !a.get("cohort").same(&b.get("cohort")) || !a.get("tenure").same(&b.get("tenure")) || (new_contracts(w) && !a.get("legalStatus").same(&b.get("legalStatus")))
                || (lp && (!a.get("legalCondition").same(&b.get("legalCondition")) || !a.get("citizenship").same(&b.get("citizenship")) || !a.get("controller").same(&b.get("controller")))) || !a.get("patron").same(&b.get("patron")) || a.get("networks").join("|") != b.get("networks").join("|") {
                failure("GROUP", "Only compatible groups of the same stratum can merge.")
            } else if loans.some(|l| (l.get("borrower").same(&a.get("id")) && l.get("lender").same(&b.get("id"))) || (l.get("borrower").same(&b.get("id")) && l.get("lender").same(&a.get("id")))) { failure("CREDIT", "A merger cannot erase a creditor–debtor relationship.") }
            else if s.get("tenures").some(|t| (t.get("owner").same(&a.get("id")) && t.get("tenant").same(&b.get("id"))) || (t.get("owner").same(&b.get("id")) && t.get("tenant").same(&a.get("id")))) { failure("GROUP", "Merge cannot erase a lease between these groups.") }
            else if s.get("disputes").some(|d| (d.get("claimant").same(&a.get("id")) && d.get("respondent").same(&b.get("id"))) || (d.get("claimant").same(&b.get("id")) && d.get("respondent").same(&a.get("id")))) { failure("GROUP", "A merger cannot erase a dispute recorded between these groups.") }
            else { ok() }
        }
        "society.landSale" => {
            let t = tenure(w, &c.get("estate")); let buyer = group(w, &c.get("buyer")); let e = w.get("estates").find(|e| e.get("id").same(&c.get("estate")));
            if !int0(&c.get("estate")) || !t.truthy() || !buyer.truthy() || buyer.get("id").same(&t.get("owner")) || !int(&c.get("offer"), 1.0, 1e9) || !e.truthy() { return Ok(failure("PROPERTY", "Choose a real seller, buyer and whole price.")); }
            if t.get("tenant").same(&buyer.get("id")) { return Ok(failure("TENURE", "The current tenant cannot acquire this title while its lease remains registered; settle the lease and its claims first.")); }
            let seller = group(w, &t.get("owner"));
            let minimum = max(20.0, e.f("area") * 12.0 + floor(e.f("grain") / 20.0) - min(e.f("area") * 6.0, floor(seller.f("debt") / 10.0)));
            if c.f("offer") < minimum { failure("CONSENT", "The owner refuses this price.") }
            else if loans.some(|l| l.get("estate").same(&c.get("estate")) && l.is("status", "active")) { failure("CREDIT", "Pledged land cannot be sold out of creditor reach.") }
            else if buyer.f("wealth") < c.f("offer") { failure("FUNDS", "The private buyer cannot afford the negotiated price.") }
            else if s.get("disputes").some(|d| d.get("estate").same(&e.get("id")) && d.is("status", "open")) { failure("DISPUTE", "Resolve the title dispute first.") }
            else { ok() }
        }
        "society.purchaseLand" => {
            let t = w.get("map").get("tiles").find(|t| t.get("id").same(&c.get("tile"))); let a = w.get("authority");
            if !a.t("spend") || !a.t("construct") { failure("AUTHORITY", "Public land acquisition needs spending and works powers.") }
            else if !int0(&c.get("tile")) || !t.truthy() || !t.is("owner", "private") || t.t("building") || !t.is("terrain", "grass") || !t.get("estateId").is_undef() || !int(&c.get("offer"), 120.0, 1e9) { failure("OWNERSHIP", "Only a consenting vacant private urban parcel is offered; sacred ground is excluded.") }
            else if w.f("treasury") < c.f("offer") { failure("FUNDS", "The treasury cannot meet the offer.") } else { ok() }
        }
        "society.lease" => {
            let t = tenure(w, &c.get("estate")); let g = group(w, &c.get("tenant"));
            if !legal_power(w, "lease") { return Ok(failure("AUTHORITY", "Your office cannot register leases.")); }
            if !int0(&c.get("estate")) || !t.truthy() || !g.truthy() || t.get("owner").same(&g.get("id")) || t.t("tenant") || !int(&c.get("rent"), 1.0, 10000.0) || !int(&c.get("days"), 30.0, 3600.0) || c.f("days") % 30.0 != 0.0 { return Ok(failure("TENURE", "Choose an available estate and a whole-month lease.")); }
            let e = w.get("estates").find(|e| e.get("id").same(&t.get("estate")));
            if loans.some(|l| l.get("estate").same(&c.get("estate")) && l.is("status", "active")) { failure("CREDIT", "The creditor must release pledged land before a lease can encumber it.") }
            else if c.f("rent") < e.f("area") || c.f("rent") > g.f("count") * 2.0 + floor(g.f("wealth") / 12.0) { failure("CONSENT", "Rent must satisfy both the owner and tenant budget.") } else { ok() }
        }
        "society.resolveDispute" => {
            if !legal_power(w, "adjudicate") { return Ok(failure("AUTHORITY", "Your office cannot adjudicate private tenure.")); }
            let d = s.get("disputes").find(|d| d.get("id").same(&c.get("dispute")) && d.is("status", "open"));
            let ch = c.get("choice"); let choice = ch.as_str();
            if !d.truthy() || !ch.is_str() || (if d.is("kind", "debt") { !["mediate", "foreclose"].contains(&choice) } else { !["mediate", "evict"].contains(&choice) }) { return Ok(failure("DISPUTE", "Choose an open dispute and a lawful remedy.")); }
            if d.is("kind", "debt") {
                let loan = loans.find(|l| l.get("id").same(&d.get("loan")));
                if !loan.truthy() || !loan.is("status", "active") || loan.f("principal") <= 0.0 || group(w, &loan.get("borrower")).f("debt") <= 0.0 { return Ok(failure("CREDIT", "No enforceable pledged claim remains.")); }
                if choice == "foreclose" && tenure(w, &loan.get("estate")).get("tenant").same(&loan.get("lender")) { return Ok(failure("TENURE", "Foreclosure cannot make the creditor its own tenant; settle the lease and its claims first.")); }
            }
            ok()
        }
        "society.platform" => {
            if !office_eligible(w, &actor(w, &s.get("player"))) { failure("ELIGIBILITY", "Legal status excludes this household from candidacy in this scenario.") }
            else if !c.get("candidate").same(&s.get("player")) || !["tenants", "owners", "civic"].contains(&c.get("policy").as_str()) || !c.get("policy").is_str() { failure("ELIGIBILITY", "Only your candidate can adopt a recognized platform.") }
            else if actor(w, &c.get("candidate")).get("platform").same(&c.get("policy")) { failure("POLICY", "That platform is already adopted.") } else { ok() }
        }
        "society.credit" | "society.repay" | "society.patronage" => credit::validate_credit(w, c),
        "society.enquire" | "society.negotiate" => info::validate_information(w, c),
        "society.charity" | "society.ritual" | "society.calendar" => religion::validate_religious(w, c)?,
        _ => failure("UNAVAILABLE", "Unknown society command."),
    })
}
pub fn execute_society_command(w: &V, c: &V) -> R<V> {
    let valid = validate_society_command(w, c)?; if !valid.t("ok") { return Ok(valid); }
    reconcile_society(w)?;
    let s = w.get("society");
    match &*c.sv("type") {
        "society.credit" | "society.repay" | "society.patronage" => credit::execute_credit(w, c),
        "society.enquire" | "society.negotiate" => info::execute_information(w, c),
        "society.charity" | "society.ritual" | "society.calendar" => religion::execute_religious(w, c)?,
        "society.split" => split(w, c),
        "society.merge" => merge(w, c),
        "society.landSale" => {
            let t = tenure(w, &c.get("estate")); let buyer = group(w, &c.get("buyer")); let seller = group(w, &t.get("owner"));
            buyer.add("wealth", -c.f("offer")); seller.add("wealth", c.f("offer")); t.set("owner", buyer.get("id"));
            w.get("estates").find(|e| e.get("id").same(&c.get("estate"))).set("owner", buyer.get("cohort")); buyer.set("tenure", "owner"); s.get("ledger").add("purchases", c.f("offer"));
            memory(w, "landSale", &format!("Negotiated title transfer for {}", num_to_string(c.f("offer"))), &[seller.get("id"), buyer.get("id")]);
        }
        "society.purchaseLand" => {
            w.add("treasury", -c.f("offer")); w.get("map").get("tiles").find(|t| t.get("id").same(&c.get("tile"))).set("owner", "public");
            let seller = s.get("groups").find(|g| g.f("cohort") == 3.0); seller.add("wealth", c.f("offer")); s.get("ledger").add("purchases", c.f("offer"));
            memory(w, "publicPurchase", &format!("Public acquisition by consent, parcel {}", num_to_string(c.f("tile"))), &[seller.get("id")]);
        }
        "society.lease" => {
            let t = tenure(w, &c.get("estate"));
            t.set("tenant", c.get("tenant")); t.set("rent", c.get("rent")); t.set("arrears", 0); t.set("expires", w.f("day") + c.f("days")); t.set("nextRent", w.f("day") + 30.0);
            group(w, &c.get("tenant")).set("tenure", "tenant"); crate::realm::record_tenant(w, &t, "lease", t.f("rent"), 0.0);
            memory(w, "lease", &format!("A registered private lease at {} per month", num_to_string(c.f("rent"))), &[t.get("owner"), t.get("tenant")]);
        }
        "society.resolveDispute" => {
            let d = s.get("disputes").find(|x| x.get("id").same(&c.get("dispute"))); let t = tenure(w, &d.get("estate"));
            if d.is("kind", "debt") { credit::resolve_debt(w, &d, c.get("choice").as_str()); }
            else {
                if c.is("choice", "mediate") {
                    let debtor = group(w, &d.get("respondent")); let forgiven = minn(&[debtor.f("debt"), t.f("arrears"), floor(t.f("arrears") / 2.0)]);
                    debtor.add("debt", -forgiven); t.add("arrears", -forgiven); t.set("rent", max(1.0, floor(t.f("rent") * 3.0 / 4.0))); d.set("status", "mediated"); crate::realm::record_tenant(w, &t, "mediation", forgiven, t.f("rent"));
                    let f = w.get("factions"); let p = f.find(|f| f.is("id", "people")); p.set("support", clamp(p.f("support") + 4.0, 0.0, 100.0));
                    let l = f.find(|f| f.is("id", "landowners")); l.set("support", clamp(l.f("support") - 4.0, 0.0, 100.0));
                } else { crate::realm::record_tenant(w, &t, "eviction", t.f("arrears"), 0.0); t.set("tenant", V::Null); t.set("rent", 0); d.set("status", "evicted"); }
                memory(w, "institutionConflict", &format!("Adjudication {} changes contractual rights.", c.sv("choice")), &[d.get("claimant"), d.get("respondent")]);
            }
        }
        _ => {}
    }
    if c.is("type", "society.platform") {
        let a = actor(w, &c.get("candidate")); let delta = platform(c.get("policy").as_str());
        let previous: Option<[(&str, f64); 3]> = if a.get("platform").is_null() { None } else { Some(platform(a.get("platform").as_str())) };
        for (f, dv) in delta { let prev = previous.map_or(0.0, |p| p.iter().find(|(k, _)| *k == f).map_or(0.0, |x| x.1)); a.get("appeal").set(f, clamp(a.get("appeal").f(f) - prev + dv, 0.0, 100.0)); }
        if !a.get("platform").is_null() { a.set("legitimacy", max(0.0, a.f("legitimacy") - 2.0)); }
        a.set("platform", c.get("policy"));
        memory(w, "platform", &format!("{} adopts {}", a.sv("name"), c.sv("policy")), &[a.get("id")]);
    }
    publish_society(w); authority(w); refresh_society(w)?;
    Ok(ok())
}
pub fn validate_society(w: &V) -> R<()> { let defs = offices_for(w, None)?; crate::society_validation::validate_society_state(w, &defs) }
pub fn key(k: &str) -> Rc<str> { k.into() }
