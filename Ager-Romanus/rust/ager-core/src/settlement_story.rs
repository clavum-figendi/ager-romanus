//! Port of src/settlement-story.js: characters, story arcs, everyday crises and a career
//! (settlementRevision 'settlement-v3'). Wording, costs and arcs are single-sourced from JS data;
//! dynamic texts and special effects are ported here.
use crate::kernel::roll;
use crate::settlement::{buy_cargo, cargo_plan, functioning, sorted_keys};
use crate::sim::{add_decision, report, report_s, require_state, role};
use crate::value::*;
use crate::{arr, obj};

const YEAR: f64 = 360.0;
const OSTIA: [&str; 3] = ["colony", "harbor", "wartime-218"];
const ROLE_IDS: [&str; 4] = ["patron", "rival", "priest", "trader"];
const OFFER_GOODS: [&str; 5] = ["salt", "oil", "wine", "cloth", "tiles"];
const GOAL_IDS: [&str; 8] = ["grow", "chest", "comfort", "concord", "reserve", "patron", "trade", "health"];
const LIRIS: &str = "Frusino";

fn data(k: &str) -> V { crate::data::get("STORY").get(k) }
pub fn petition(kind: &str) -> V { data("PETITIONS").get(kind) }
pub fn is_story_petition(kind: &str) -> bool { data("PETITIONS").has(kind) }

fn story(w: &V) -> V { w.get("settlement").get("story") }
fn working(w: &V, roles: &[&str]) -> f64 { w.get("map").get("tiles").count(|t| functioning(t) && roles.contains(&&*role(w, &t.get("building").sv("type")))) as f64 }
fn exported(w: &V) -> f64 { w.get("settlement").get("exported").values().iter().map(V::n).sum() }
fn bump(w: &V, d: &[f64]) { for (i, &v) in d.iter().enumerate() { if v != 0.0 { let f = w.get("factions").at(i); f.set("support", clamp(f.f("support") + v, 0.0, 100.0)); } } }
fn person(w: &V, role: &str) -> V { story(w).get("people").find(|p| p.is("role", role)) }
fn favour(w: &V, role: &str, d: f64) { let p = person(w, role); p.set("favour", clamp(p.f("favour") + d, 0.0, 100.0)); }
fn roads(w: &V, days: f64) { for r in w.get("routes").items() { if r.is("type", "road") { r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + days)); } } }
fn scenario(w: &V) -> std::rc::Rc<str> { w.get("options").sv("scenario") }

/// Display name of a story character.
pub fn name_of(w: &V, role: &str) -> String {
    let actor_id = data("ROLES").get(role).get("actor");
    if actor_id.truthy() { let a = w.get("society").get("actors").find(|a| a.get("id").same(&actor_id)); if a.truthy() { return a.sv("name").to_string(); } }
    if role == "patron" { let line = data("PATRON_LINES").get(&scenario(w)); return if line.is_nullish() { "Publius Aelius".into() } else { line.at(patron_index(w, w.f("day"))).at(1).as_str().into() }; }
    if &*scenario(w) == "sicily-agyrium" { "Heraclius of Syracuse (composite)".into() } else { "Lucius Ofellius (composite)".into() }
}
/// The patron's place in his town's line on a day (the founder is 0).
pub fn patron_index(w: &V, day: f64) -> usize {
    let line = data("PATRON_LINES").get(&scenario(w)); let year = w.f("startYearBCE") - (day / YEAR).floor();
    let mut at = 0;
    if !line.is_nullish() { while at + 1 < line.len() && line.at(at + 1).at(0).n() >= year { at += 1; } }
    at
}
fn mark_of(w: &V, agenda: &str) -> f64 {
    match agenda {
        "loyalty" => w.get("living").get("served").or_n(0.0) + w.get("stats").f("levied"),
        "works" => working(w, &["temple", "baths", "theatre", "monument"]),
        "exports" => exported(w),
        _ => 0.0,
    }
}
fn agenda_met(w: &V, p: &V) -> bool {
    let agenda = p.sv("agenda");
    match &*agenda {
        "loyalty" | "works" | "exports" => mark_of(w, &agenda) > p.f("mark"),
        "concord" => w.get("factions").every(|f| f.f("support") >= 55.0),
        "revenue" => w.f("treasury") >= 3000.0,
        "lowtax" => w.f("taxRate") <= 4.0,
        "feast" => w.f("lastFestival") > 0.0 && w.f("lastFestival") >= p.f("since"),
        "order" => w.f("health") >= 65.0,
        "temple" => working(w, &["temple"]) > 0.0,
        "burial" => working(w, &["necropolis"]) > 0.0,
        "roads" => w.get("neighbors").some(|n| n.get("memories").some(|m| m.is("action", "road") && m.f("day") >= p.f("since"))),
        "warehouse" => working(w, &["warehouse"]) > 0.0,
        _ => false,
    }
}
fn set_agenda(w: &V, p: &V, agenda: &str) { p.set("agenda", agenda); p.set("since", w.f("day")); p.set("mark", mark_of(w, agenda)); }
fn liris_route(w: &V) -> V { let i = w.get("neighbors").find_index(|n| n.is("name", LIRIS)); w.get("routes").at(if i < 0 { 0 } else { i as usize }) }

// ── Petitions ─────────────────────────────────────────────────────────────
fn title(w: &V, kind: &str) -> String {
    let p = petition(kind); if p.get("title").is_str() { return p.sv("title").to_string(); }
    match kind {
        "merchant-offer" => format!("{} offers a cargo", name_of(w, "trader")),
        "rival-bid" => format!("{} canvasses against you", name_of(w, "rival")),
        _ => format!("{} asks a favour", name_of(w, "patron")),
    }
}
fn text(w: &V, kind: &str) -> String {
    let p = petition(kind); if p.get("text").is_str() { return p.sv("text").to_string(); }
    match kind {
        "cicero" => format!("Cicero is gathering evidence against Verres across Sicily. {}’s family, the island’s old patrons, once gave Halaesa the rules for its senate that Verres has sold to boys of sixteen (Cicero, Verrines 2.2.122). Cicero asks the towns to testify.", name_of(w, "patron")),
        "ritual-dispute" => format!("{} wants the coming nundinae kept as a holy day. {} says the merchants cannot lose it.", name_of(w, "priest"), name_of(w, "trader")),
        "merchant-offer" => { let o = story(w).get("offer"); format!("{} {} at {} coins, carted in from the nearest open road.", num_to_string(o.f("quantity")), o.sv("good"), num_to_string(o.f("price"))) }
        "rival-bid" => format!("{} tells the forum the town is badly run and promises banquets.", name_of(w, "rival")),
        _ => format!("{} writes from Rome: a client of his needs a public contract in the town.", name_of(w, "patron")),
    }
}
fn choice_of(kind: &str, choice: &str) -> V { petition(kind).get("choices").find(|c| c.is("id", choice)) }
fn payable(w: &V, cost: &V) -> Option<String> {
    let (coins, grain, timber, stone) = (cost.f_or("coins", 0.0), cost.f_or("grain", 0.0), cost.f_or("timber", 0.0), cost.f_or("stone", 0.0));
    if coins > 0.0 && (!w.get("authority").t("spend") || w.f("treasury") < coins) { return Some(format!("This needs {} coins and spending authority.", num_to_string(coins))); }
    if grain != 0.0 && w.f("grain") < grain { return Some(format!("This needs {} grain in the public reserve.", num_to_string(grain))); }
    if timber != 0.0 && w.f("timber") < timber { return Some(format!("This needs {} timber.", num_to_string(timber))); }
    if stone != 0.0 && w.f("stone") < stone { return Some(format!("This needs {} stone.", num_to_string(stone))); }
    None
}
/// Validation of a story petition choice; None when allowed.
pub fn story_decision_issue(w: &V, d: &V, choice: &str) -> R<Option<V>> {
    let kind = d.sv("kind"); let x = choice_of(&kind, choice);
    if let Some(m) = payable(w, &x.get("cost")) { return Ok(Some(obj! {"ok" => false, "code" => "RESOURCES", "message" => m})); }
    if &*kind == "merchant-offer" && choice == "buy" && cargo_plan(w, &story(w).get("offer"))?.is_none() { return Ok(Some(obj! {"ok" => false, "code" => "ROUTE", "message" => "No open road can bring the cargo, or the treasury cannot pay for it and the freight."})); }
    Ok(None)
}
fn picked(w: &V, id: &str, choice: &str) -> bool { story(w).get("arcs").find(|a| a.is("id", id)).get("picks").includes_str(choice) }
fn effect(w: &V, kind: &str, choice: &str) -> R<()> {
    match (kind, choice) {
        ("liris-bridge", "rebuild") => { let r = liris_route(w); r.set("capacity", r.f("capacity") * 2.0 + 100.0); r.set("travelDays", max(2.0, r.f("travelDays") - 2.0)); }
        ("latin-revolt", "revolt") => {
            for t in w.get("map").get("tiles").items() { let b = t.get("building"); if b.truthy() && !b.is("type", "annex") { b.set("condition", max(0.0, b.f_or("condition", 100.0) - 60.0)); } }
            w.set("treasury", 0); for f in w.get("factions").items() { f.set("support", min(f.f("support"), 20.0)); } person(w, "patron").set("favour", 0); story(w).get("career").add("points", -10.0);
            report_s(w, "politics", "Fregellae is razed", "Betrayed from within, the town falls to Opimius. Walls and houses are pulled down; Rome founds Fabrateria Nova nearby the next year.", "urgent");
        }
        ("apronius", "pay") => if picked(w, "verres", "refuse") { w.add("treasury", -min(w.f("treasury"), 150.0)); },
        ("apronius", "resist") => roads(w, 60.0),
        ("crop-damage", "relief") => { w.get("cohorts").at(1).add("wealth", 150.0); }
        ("labour-unrest", "wages") => { w.get("cohorts").at(0).add("wealth", 120.0); }
        ("credit-squeeze", "mediate") => { let co = w.get("cohorts"); let p = min(100.0, co.at(0).f("debt")); co.at(0).add("debt", -p); co.at(3).add("wealth", p); co.at(0).add("wealth", 100.0 - p); }
        ("store-damage", "accept") => { let lost = ceil(w.f("grain") / 20.0); w.add("grain", -lost); w.get("stats").add("losses", lost); w.get("stats").get("grainLedger").add("losses", lost); }
        ("merchant-offer", "buy") => buy_cargo(w, &story(w).get("offer"))?,
        ("benefaction", "repair") => {
            let mut worst = V::Null;
            for t in w.get("map").get("tiles").items() { let b = t.get("building"); if b.truthy() && b.f("progress") == 100.0 && !b.t("private") && !b.is("type", "annex") && b.f_or("condition", 100.0) < (if worst.truthy() { worst.f_or("condition", 100.0) } else { 100.0 }) { worst = b; } }
            if worst.truthy() { worst.set("condition", 100); }
        }
        _ => {}
    }
    Ok(())
}
fn apply(w: &V, kind: &str, choice: &str) -> R<()> {
    let x = choice_of(kind, choice); let cost = x.get("cost");
    if cost.f_or("coins", 0.0) != 0.0 { w.add("treasury", -cost.f("coins")); }
    if cost.f_or("grain", 0.0) != 0.0 { let key = cost.get("ledger").or(V::str("aid")).s(); let g = cost.f("grain"); w.add("grain", -g); w.get("stats").get("grainLedger").add(&key, g); if &*key == "aid" { w.get("stats").add("grainExported", g); } }
    if cost.f_or("timber", 0.0) != 0.0 { w.add("timber", -cost.f("timber")); crate::logistics::consume_commodity(w, "timber", cost.f("timber"))?; }
    if cost.f_or("stone", 0.0) != 0.0 { w.add("stone", -cost.f("stone")); crate::logistics::consume_commodity(w, "stone", cost.f("stone"))?; }
    if x.has("support") { bump(w, &x.get("support").items().iter().map(V::n).collect::<Vec<_>>()); }
    for (role, d) in x.get("favour").entries() { favour(w, &role, d.n()); }
    if x.has("points") { story(w).get("career").add("points", x.f("points")); }
    effect(w, kind, choice)?;
    let arc = story(w).get("arcs").find(|a| a.t("pending") && arc_stage(&a.sv("id"), a.f("stage")).is("kind", kind));
    if arc.truthy() { arc.get("picks").push(choice); arc.set("pending", false); arc.add("stage", 1.0); }
    if kind == "merchant-offer" { story(w).set("offer", V::Null); }
    Ok(())
}
/// Applies a council answer to a story petition.
pub fn resolve_story_decision(w: &V, d: &V, choice: &str) -> R<()> { apply(w, &d.sv("kind"), choice) }
fn add_petition(w: &V, kind: &str) -> bool {
    let choices = V::arr(petition(kind).get("choices").items().iter().map(|c| obj! {"id" => c.get("id"), "label" => c.get("label"), "description" => c.get("description")}).collect());
    add_decision(w, kind, &title(w, kind), &text(w, kind), choices, 60.0);
    w.get("decisions").some(|d| d.is("kind", kind))
}

// ── Arcs ──────────────────────────────────────────────────────────────────
fn arc_def(id: &str) -> V { data("ARCS").find(|a| a.is("id", id)) }
fn arc_stage(id: &str, stage: f64) -> V { arc_def(id).get("stages").at(stage as usize) }
fn arcs_for(w: &V) -> Vec<V> { let s = w.get("options").get("scenario"); data("ARCS").items().into_iter().filter(|a| a.get("places").includes(&s)).collect() }
fn due_day(w: &V, s: &V) -> f64 { if s.get("day").is_nullish() { (w.f("startYearBCE") - s.f("yearBCE")) * YEAR + s.f("at") } else { s.f("day") } }
fn outcome(w: &V, which: &str) -> R<()> {
    match which {
        "verdict" => if picked(w, "verres", "testify") { w.add("treasury", 500.0); bump(w, &[3.0, 3.0, 3.0]); story(w).get("career").add("points", 3.0); report_s(w, "politics", "Verres condemned", "Verres flees into exile. Agyrium’s testimony earns it 500 coins in restitution and the thanks of the island.", "significant"); }
            else { report(w, "politics", "Verres goes into exile", "The governor is ruined, but Agyrium gave no evidence and recovers nothing."); },
        "estates" => if picked(w, "henna", "guard") { bump(w, &[0.0, -2.0, 0.0]); report(w, "agriculture", "Runaways from the estates", "Harshly guarded workers slip away in the night. The owners count their losses."); }
            else { bump(w, &[0.0, 2.0, 0.0]); report(w, "agriculture", "The estates stay quiet", "Better-fed workers stay at their tasks. The owners concede the point."); },
        _ => {
            if !picked(w, "cosa", "send") || person(w, "patron").f("favour") < 60.0 { report(w, "politics", "No extra settlers", "Rome enrols colonists for Cosa without any special help from its patrons."); return Ok(()); }
            let d = obj! {"kind" => "colonists"};
            if crate::living::living_decision_issue(w, &d, "welcome")?.is_some() { report_s(w, "politics", "Settlers turned away", "Your envoys won forty extra settlers, but there is no housing for them.", "significant"); return Ok(()); }
            crate::living::resolve_living_decision(w, &d, "welcome")?;
            report_s(w, "population", "Your envoys’ settlers arrive", "Thanks to your patron, forty more families join the thousand Rome enrolled.", "significant");
        }
    }
    Ok(())
}

// ── Everyday troubles ─────────────────────────────────────────────────────
const EVENT_KINDS: [&str; 11] = ["crop-damage", "labour-unrest", "credit-squeeze", "ritual-dispute", "sanctuary", "store-damage", "merchant-offer", "quaestor", "rival-bid", "benefaction", "patron-favour"];
fn event_open(w: &V, kind: &str) -> bool {
    let (day, doy, co) = (w.f("day"), w.f("day") % YEAR, w.get("cohorts"));
    match kind {
        "crop-damage" => (60.0..=210.0).contains(&doy) && co.at(1).f("wealth") > 0.0,
        "labour-unrest" => co.at(0).f("food") < 75.0 || w.f("taxRate") >= 8.0,
        "credit-squeeze" => co.at(0).f("debt") > 60.0,
        "ritual-dispute" => working(w, &["temple"]) > 0.0,
        "sanctuary" => day >= 180.0,
        "store-damage" => w.f("grain") > 500.0 && working(w, &["granary", "warehouse"]) > 0.0,
        "merchant-offer" => person(w, "trader").f("favour") > 25.0,
        "quaestor" => OSTIA.contains(&&*scenario(w)) && (150.0..=210.0).contains(&doy),
        "rival-bid" => day >= YEAR && person(w, "rival").f("favour") <= 30.0,
        "benefaction" => day >= YEAR && w.get("factions").at(1).f("support") >= 55.0,
        _ => day >= YEAR && (60.0..=150.0).contains(&doy),
    }
}
fn set_offer(w: &V) {
    let good = OFFER_GOODS[roll(w, "story-offer", &w.get("day"), OFFER_GOODS.len() as f64) as usize]; let unit = w.get("logistics").get("market").get("prices").f(good);
    let pct = if person(w, "trader").f("favour") >= 60.0 { 75.0 } else { 90.0 };
    story(w).set("offer", obj! {"good" => good, "quantity" => 60, "price" => max(1.0, floor(60.0 * unit * pct / 100.0))});
}

// ── Goals and career ──────────────────────────────────────────────────────
fn goal_value(w: &V, id: &str) -> f64 {
    match id {
        "grow" => w.f("population"), "chest" => w.f("treasury"), "comfort" => w.get("settlement").f("best"),
        "concord" => w.get("factions").items().iter().fold(f64::INFINITY, |m, f| min(m, f.f("support"))),
        "reserve" => w.f("grain"), "patron" => person(w, "patron").f("favour"), "trade" => exported(w), _ => w.f("health"),
    }
}
fn goal_target(w: &V, id: &str) -> f64 {
    match id {
        "grow" => w.f("population") + max(20.0, floor(w.f("population") / 20.0)), "chest" => w.f("treasury") + 500.0, "comfort" => min(4.0, w.get("settlement").f("best") + 1.0),
        "concord" => 55.0, "reserve" => max(w.f("grain"), 1000.0) + 500.0, "patron" => 65.0, "trade" => exported(w) + 200.0, _ => 70.0,
    }
}
fn goal_text(id: &str, t: f64) -> String {
    // toLocaleString('en-US') for the whole-number targets.
    let digits = num_to_string(t);
    let t = digits.char_indices().fold(String::new(), |mut out, (i, c)| { if i > 0 && (digits.len() - i) % 3 == 0 { out.push(','); } out.push(c); out });
    match id {
        "grow" => format!("Reach {t} residents"), "chest" => format!("Hold {t} coins in the treasury"), "comfort" => format!("Raise a house to comfort step {t}"),
        "concord" => format!("Every faction’s support at {t}"), "reserve" => format!("Store {t} grain"), "patron" => format!("Your patron’s favour at {t}"),
        "trade" => format!("Export {t} units of goods in all"), _ => format!("Town health at {t}"),
    }
}
/// Honour points already earned (living rules' dignitas).
fn dignitas(w: &V) -> f64 {
    let (honours, deeds) = (crate::data::get("HONOURS"), crate::data::get("DEEDS"));
    w.get("living").get("honours").items().iter().map(|h| { let id = h.get("id"); let x = honours.find(|x| x.get("id").same(&id)); let x = if x.truthy() { x } else { deeds.find(|x| x.get("id").same(&id)) }; let p = x.get("points"); if p.truthy() { p.n() } else { 0.0 } }).sum()
}
pub fn career_score(w: &V) -> f64 { story(w).get("career").f("points") + dignitas(w) }
fn rank_of(score: f64) -> f64 { data("RANKS").items().iter().enumerate().fold(0.0, |r, (i, x)| if score >= x.at(0).n() { i as f64 } else { r }) }
fn new_goals(w: &V) -> V {
    let mut open: Vec<&str> = GOAL_IDS.iter().copied().filter(|id| goal_value(w, id) < goal_target(w, id)).collect(); let list = arr![];
    for i in 0..3 {
        if open.is_empty() { break; }
        let id = open.remove(roll(w, "story-goal", &V::from(w.f("day") * 4.0 + i as f64), open.len() as f64) as usize);
        list.push(obj! {"id" => id, "base" => goal_value(w, id), "target" => goal_target(w, id), "done" => false});
    }
    list
}

// ── Lifecycle ─────────────────────────────────────────────────────────────
pub fn initialize_story(w: &V) -> R<()> {
    let arcs = arr![];
    for a in arcs_for(w) { let stage = a.get("stages").find_index(|s| due_day(w, s) >= 0.0); if stage >= 0 { arcs.push(obj! {"id" => a.get("id"), "stage" => stage as f64, "pending" => false, "picks" => arr![]}); } }
    let roles = data("ROLES"); let people = arr![];
    for (i, role) in ROLE_IDS.iter().enumerate() {
        let def = roles.get(role); let pool = def.get("agendas"); let agenda = pool.at(roll(w, "story-agenda", &V::from(i as f64), pool.len() as f64) as usize);
        people.push(obj! {"role" => *role, "favour" => def.get("start"), "agenda" => agenda.clone(), "since" => 0, "mark" => mark_of(w, agenda.as_str())});
    }
    w.get("settlement").set("story", obj! {"people" => people, "arcs" => arcs.clone(), "goals" => arr![], "career" => obj! {"rank" => 0, "points" => 0}, "offer" => V::Null});
    story(w).set("goals", new_goals(w));
    // Until it is rebuilt, the cut Liris bridge halves the road to Frusino and adds two days.
    if arcs.some(|a| a.is("id", "liris") && a.f("stage") == 0.0) { let r = liris_route(w); r.set("capacity", floor(r.f("capacity") / 2.0)); r.add("travelDays", 2.0); }
    Ok(())
}

/// Monthly step.
pub fn monthly_story(w: &V) -> R<()> {
    let st = story(w); let day = w.f("day");
    let has_decision = |kind: &str| w.get("decisions").some(|d| d.is("kind", kind));
    // An unanswered arc petition counts as its second answer; a lapsed offer is withdrawn.
    for a in st.get("arcs").items() { if a.t("pending") { let kind = arc_stage(&a.sv("id"), a.f("stage")).sv("kind"); if !has_decision(&kind) { let second = petition(&kind).get("choices").at(1).sv("id"); apply(w, &kind, &second)?; } } }
    if st.get("offer").truthy() && !has_decision("merchant-offer") { st.set("offer", V::Null); }
    for a in st.get("arcs").items() {
        let stages = arc_def(&a.sv("id")).get("stages");
        while !a.t("pending") && (a.f("stage") as usize) < stages.len() && day >= due_day(w, &stages.at(a.f("stage") as usize)) {
            let s = stages.at(a.f("stage") as usize);
            if s.get("outcome").truthy() { outcome(w, s.get("outcome").as_str())?; a.add("stage", 1.0); }
            else if add_petition(w, s.get("kind").as_str()) { a.set("pending", true); }
            else { break; }
        }
    }
    let roles = data("ROLES"); let agendas = data("AGENDAS");
    // A patron dies: his heir inherits the town, but not all of the regard its magistrate had earned.
    let heir = patron_index(w, day);
    if day >= 30.0 && heir != patron_index(w, day - 30.0) {
        let line = data("PATRON_LINES").get(&scenario(w)); let p = person(w, "patron"); let name = line.at(heir).at(1); let name = name.as_str(); let old = line.at(heir - 1).at(1);
        p.set("favour", ((p.f("favour") + roles.get("patron").f("start")) / 2.0 + 0.5).floor());
        set_agenda(w, &p, roles.get("patron").get("agendas").at(0).as_str());
        let realm = w.get("settlement").get("realm");
        if realm.truthy() { let friend = realm.get("rome").get("friends").find(|f| f.get("name").same(&old)); if friend.truthy() { friend.set("name", name); friend.set("favour", (friend.f("favour") / 2.0 + 0.5).floor()); } }
        report_s(w, "politics", &format!("{name} is the town’s patron"), line.at(heir).at(2).as_str(), "significant");
    }
    // People: a satisfied wish earns favour and gives way to a new one; a year's neglect costs favour.
    for p in st.get("people").items() {
        let role = p.sv("role"); let name = name_of(w, &role); let pool = roles.get(&role).get("agendas");
        if agenda_met(w, &p) {
            p.set("favour", clamp(p.f("favour") + 10.0, 0.0, 100.0));
            report(w, "politics", &format!("{name} is pleased"), &format!("{name} {}, and has it.", agendas.sv(&p.sv("agenda"))));
            let idx = pool.index_of(&p.get("agenda")) as f64; let n = pool.len() as f64;
            let next = pool.at(((idx + 1.0 + roll(w, "story-agenda", &V::from(day * 4.0 + ROLE_IDS.iter().position(|r| *r == &*role).unwrap_or(0) as f64), n - 1.0)) % n) as usize);
            set_agenda(w, &p, next.as_str());
        } else if day - p.f("since") >= YEAR {
            p.set("favour", clamp(p.f("favour") - 5.0, 0.0, 100.0));
            report(w, "politics", &format!("{name} grows impatient"), &format!("{name} {}, and has waited a year.", agendas.sv(&p.sv("agenda"))));
            set_agenda(w, &p, &p.sv("agenda"));
        }
        // Memories fade: every season favour drifts one point back toward indifference.
        if day % 90.0 == 0.0 && p.f("favour") != 50.0 { p.add("favour", if p.f("favour") < 50.0 { 1.0 } else { -1.0 }); }
    }
    let priest = person(w, "priest").f("favour"); let priests = w.get("factions").at(2);
    if priest >= 70.0 && priests.f("support") < 80.0 { priests.add("support", 1.0); }
    else if priest <= 30.0 && priests.f("support") > 35.0 { priests.add("support", -1.0); }
    if person(w, "rival").f("favour") <= 30.0 && roll(w, "story-rival", &w.get("day"), 6.0) == 0.0 {
        bump(w, &[-2.0, 0.0, 0.0]);
        report(w, "politics", &format!("{} stirs the forum", name_of(w, "rival")), "Your rival blames the council for every hardship. Common households listen.");
    }
    if day % YEAR == 180.0 {
        let p = person(w, "patron"); let name = name_of(w, "patron");
        if p.f("favour") >= 70.0 { w.add("treasury", 250.0); st.get("career").add("points", 1.0); report_s(w, "politics", &format!("A letter from {name}"), "Your patron sends 250 coins for public works and speaks well of you in Rome.", "significant"); }
        else if p.f("favour") <= 30.0 { bump(w, &[0.0, -3.0, 0.0]); st.get("career").add("points", -1.0); report_s(w, "politics", &format!("{name} is cold"), "Your patron no longer answers your letters. The landed council notices.", "significant"); }
    }
    if day % (5.0 * YEAR) == 4.0 * YEAR + 240.0 { add_petition(w, "census"); }
    // At most one everyday trouble a month: about one month in five, or as the difficulty sets (v4).
    let open: Vec<&str> = EVENT_KINDS.iter().copied().filter(|k| event_open(w, k) && !has_decision(k)).collect();
    let odds = if w.get("settlement").has("world") { crate::settlement_world::difficulty_of(w).f("troubles") } else { 5.0 };
    if !open.is_empty() && roll(w, "story-event", &w.get("day"), odds) == 0.0 {
        let kind = open[roll(w, "story-event-kind", &w.get("day"), open.len() as f64) as usize];
        // The merchant's terms are set first, because the petition quotes them.
        if kind == "merchant-offer" { set_offer(w); if !add_petition(w, kind) { st.set("offer", V::Null); } }
        else if add_petition(w, kind) && kind == "crop-damage" { let c = w.get("cohorts").at(1); c.add("wealth", -floor(c.f("wealth") / 10.0)); }
    }
    // Goals: met at any time in the year; the review at the new year scores them.
    for g in st.get("goals").items() { let id = g.sv("id"); if !g.t("done") && goal_value(w, &id) >= g.f("target") { g.set("done", true); report(w, "administration", "Goal met", &format!("{}.", goal_text(&id, g.f("target")))); } }
    if day % YEAR == 0.0 && day > 0.0 {
        let met = st.get("goals").count(|g| g.t("done")) as f64;
        st.get("career").add("points", 2.0 * met);
        report_s(w, "administration", "The year in review", &format!("{} of {} goals met: {} career points. New goals are set for the year ahead.", num_to_string(met), st.get("goals").len(), num_to_string(2.0 * met)), "significant");
        st.set("goals", new_goals(w));
    }
    // A name once made is not lost for a point or two: a rank is given up only when the score falls three below its mark.
    let score = career_score(w); let current = st.get("career").f("rank"); let rank = max(rank_of(score), min(current, rank_of(score + 3.0)));
    if rank != current {
        let label = data("RANKS").at(rank as usize).at(1).as_str().to_string();
        if rank > current { report_s(w, "administration", &format!("Career: {label}"), "Your standing in the town and in Rome has grown.", "significant"); }
        else { report_s(w, "administration", &format!("Career: back to {}", label.to_lowercase()), "Your standing has slipped.", "significant"); }
        st.get("career").set("rank", rank);
    }
    Ok(())
}

pub fn validate_story(w: &V) -> R<()> {
    let st = story(w); let day = w.f("day");
    require_state(st.is_obj() && sorted_keys(&st) == "arcs,career,goals,offer,people", "story record")?;
    let people = st.get("people"); let roles = data("ROLES");
    require_state(people.is_arr() && people.len() == ROLE_IDS.len() && people.items().iter().enumerate().all(|(i, p)| p.is_obj() && sorted_keys(p) == "agenda,favour,mark,role,since" && p.is("role", ROLE_IDS[i]) && roles.get(ROLE_IDS[i]).get("agendas").includes(&p.get("agenda")) && p.get("agenda").is_str() && int(&p.get("favour"), 0.0, 100.0) && int(&p.get("since"), 0.0, day) && int0(&p.get("mark"))), "story people")?;
    let allowed: Vec<V> = arcs_for(w).iter().map(|a| a.get("id")).collect(); let arcs = st.get("arcs");
    let ids: Vec<String> = arcs.items().iter().map(|a| a.get("id").to_js_string()).collect();
    require_state(arcs.is_arr() && ids.iter().enumerate().all(|(i, id)| !ids[..i].contains(id)), "story arcs")?;
    for a in arcs.items() {
        let def_ok = allowed.iter().any(|x| x.same(&a.get("id")));
        let stages = if def_ok { arc_def(&a.sv("id")).get("stages") } else { arr![] };
        require_state(a.is_obj() && sorted_keys(&a) == "id,pending,picks,stage" && def_ok && int(&a.get("stage"), 0.0, stages.len() as f64) && a.get("pending").is_bool() && (!a.t("pending") || ((a.f("stage") as usize) < stages.len() && stages.at(a.f("stage") as usize).get("kind").truthy())), "story arc")?;
        let picks = a.get("picks");
        require_state(picks.is_arr() && picks.len() as f64 <= a.f("stage") && picks.every(V::is_str), "story arc choices")?;
    }
    let goals = st.get("goals"); let gids: Vec<String> = goals.items().iter().map(|g| g.get("id").to_js_string()).collect();
    require_state(goals.is_arr() && goals.len() <= 3 && gids.iter().enumerate().all(|(i, id)| !gids[..i].contains(id)) && goals.every(|g| g.is_obj() && sorted_keys(g) == "base,done,id,target" && g.get("id").is_str() && GOAL_IDS.contains(&g.get("id").as_str()) && g.get("base").is_safe_int() && g.get("target").is_safe_int() && g.get("done").is_bool()), "story goals")?;
    let career = st.get("career");
    require_state(career.is_obj() && sorted_keys(&career) == "points,rank" && int(&career.get("rank"), 0.0, data("RANKS").len() as f64 - 1.0) && career.get("points").is_safe_int(), "story career")?;
    let o = st.get("offer");
    require_state(o.is_null() || (o.is_obj() && sorted_keys(&o) == "good,price,quantity" && OFFER_GOODS.contains(&o.get("good").as_str()) && o.get("good").is_str() && int(&o.get("quantity"), 1.0, 200.0) && int(&o.get("price"), 1.0, 1e9)), "story offer")?;
    require_state(!w.get("decisions").some(|d| d.is("kind", "merchant-offer")) || !o.is_null(), "merchant offer without terms")
}
