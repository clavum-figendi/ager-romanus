//! Port of src/settlement-world.js: the wider world (settlementRevision 'settlement-v4'): threats
//! without battles, neighbours' memories, epidemics, Etna and murrain, livestock and transhumance,
//! enslaved labour, Latin contingents and veterans, difficulty and strict information.
use crate::kernel::roll;
use crate::realm::{people_def, realm_defence};
use crate::settlement::{functioning, publish_health, sorted_keys};
use crate::sim::{add_decision, report, report_s, require_state, role};
use crate::value::*;
use crate::{arr, obj, throw};

const YEAR: f64 = 360.0;
const OSTIA_OR_GENERATED: [&str; 4] = ["colony", "harbor", "wartime-218", "generated-colony"];
fn italy(s: &str) -> bool { OSTIA_OR_GENERATED.contains(&s) || crate::towns::town(s).t("italy") }
fn latin(s: &str) -> bool { crate::towns::town(s).is("profile", "latin-colony") }
fn coastal(s: &str) -> bool { OSTIA_OR_GENERATED.contains(&s) || crate::towns::town(s).t("coastal") }
const ETNA: f64 = 44.0;
const MAX_THREAT: f64 = 80.0;
const KINDS: [(&str, &str, f64); 4] = [("brigands", "Brigands in the hills", 20.0), ("pirates", "Pirate ships off the coast", 30.0), ("foragers", "Enemy foragers on the roads", 40.0), ("raiders", "War bands on the border", 0.0)];

fn data(k: &str) -> V { crate::data::get("WORLD").get(k) }
fn world(w: &V) -> V { w.get("settlement").get("world") }
fn year_of(w: &V) -> f64 { w.f("startYearBCE") - floor(w.f("day") / YEAR) }
fn scenario(w: &V) -> std::rc::Rc<str> { w.get("options").sv("scenario") }
pub(crate) fn working(w: &V, roles: &[&str]) -> f64 { w.get("map").get("tiles").count(|t| functioning(t) && roles.contains(&&*role(w, &t.get("building").sv("type")))) as f64 }
pub(crate) fn bump(w: &V, d: &[f64]) { for (i, &v) in d.iter().enumerate() { if v != 0.0 { let f = w.get("factions").at(i); f.set("support", clamp(f.f("support") + v, 0.0, 100.0)); } } }
fn threat_name(kind: &str) -> &'static str { KINDS.iter().find(|k| k.0 == kind).map_or("", |k| k.1) }
pub fn is_world_petition(kind: &str) -> bool { data("PETITIONS").has(kind) }
pub fn petition(kind: &str) -> V { data("PETITIONS").get(kind) }

// ── Options ───────────────────────────────────────────────────────────────
pub fn difficulty_of(w: &V) -> V { data("DIFFICULTIES").get(w.get("options").get("difficulty").or(V::str("normal")).as_str()) }
/// Throws for difficulty or information options outside settlement-v4.
pub fn validate_world_options(o: &V, level: f64) -> R<()> {
    for key in ["difficulty", "information"] {
        if !o.has(key) { continue; }
        if level < 4.0 { throw!("The {key} option needs Towns & trades v4"); }
        let v = o.get(key);
        let ok = v.is_str() && if key == "difficulty" { data("DIFFICULTIES").has(v.as_str()) } else { ["full", "strict"].contains(&v.as_str()) };
        if !ok { throw!("Unknown {key}"); }
    }
    Ok(())
}

// ── Petitions ─────────────────────────────────────────────────────────────
fn threat(w: &V) -> V { world(w).get("threats").at(0) }
fn tribute_of(t: &V) -> f64 { 100.0 + t.f("strength") * 3.0 }
fn contingent(w: &V) -> (f64, f64) { let k = if world(w).f("arrears") != 0.0 { 2.0 } else { 1.0 }; (ceil(w.f("population") / 4.0) * k, ceil(w.f("population") / 3.0) * k) }
fn captive_text(w: &V) -> String { data("CAPTIVES").find(|e| e.f("yearBCE") == year_of(w)).sv("text").to_string() }
fn title(w: &V, kind: &str) -> String { let p = petition(kind); if p.get("title").is_str() { p.sv("title").to_string() } else { threat_name(&threat(w).sv("kind")).to_string() } }
fn text(w: &V, kind: &str) -> String {
    let p = petition(kind); if p.get("text").is_str() { return p.sv("text").to_string(); }
    match kind {
        "threat" => {
            let t = threat(w); let who = match t.get("kind").as_str() { "pirates" => "pirate ships".to_string(), "brigands" => "an armed band".to_string(), "raiders" => format!("a war band of the {}", raiders_of(w, &t)), _ => "enemy foragers".to_string() };
            let place = if t.is("from", "sea") { "at sea".to_string() } else { format!("near {}", w.get("neighbors").getv(&t.get("from")).sv("name")) };
            format!("Scouts report {who} {place}, perhaps {} strong, making for {}. They may strike within {} days.", num_to_string(t.f("strength")), target_of(w, &t), num_to_string(t.f("arrives") - w.f("day")))
        }
        "pestilence" => { let src = world(w).get("epidemic").get("source"); if src.truthy() { format!("Sickness spreads through town and country, as the annals record ({}).", src.as_str()) } else { "Fever spreads from house to house in the crowded quarters.".into() } }
        "contingent" => { let (g, c) = contingent(w); format!("As a Latin colony we must raise, pay and feed our own soldiers each year under the formula (Livy 27.10). Rome asks for {} grain and {} coins for this year’s men{}.", num_to_string(g), num_to_string(c), if world(w).f("arrears") != 0.0 { ", doubled for the year we fell behind" } else { "" }) }
        _ => format!("{} Dealers offer the landowners workers for their estates at low prices.", captive_text(w)),
    }
}
/// The people whose war band comes from a threat's direction.
fn raiders_of(w: &V, t: &V) -> String {
    let id = w.get("settlement").get("realm").get("peoples").find(|p| people_def(w, p.f("id")).get("from").same(&t.get("from"))).get("id").or_n(0.0);
    let name = people_def(w, id).get("name"); if name.is_nullish() { "hill peoples".into() } else { name.as_str().into() }
}
fn choice_of(kind: &str, choice: &str) -> V { petition(kind).get("choices").find(|c| c.is("id", choice)) }
fn colonists() -> V { obj! {"kind" => "colonists"} }
/// Validation of a world petition choice; None when allowed.
pub fn world_decision_issue(w: &V, d: &V, choice: &str) -> R<Option<V>> {
    let x = choice_of(&d.sv("kind"), choice); let cost = x.get("cost");
    let coins = cost.f_or("coins", 0.0) + if x.t("tribute") { tribute_of(&threat(w)) } else { 0.0 } + if x.t("contingent") { contingent(w).1 } else { 0.0 };
    let grain = cost.f_or("grain", 0.0) + if x.t("contingent") { contingent(w).0 } else { 0.0 };
    if coins != 0.0 && (!w.get("authority").t("spend") || w.f("treasury") < coins) { return Ok(Some(obj! {"ok" => false, "code" => "RESOURCES", "message" => format!("This needs {} coins and spending authority.", num_to_string(coins))})); }
    if grain != 0.0 && w.f("grain") < grain { return Ok(Some(obj! {"ok" => false, "code" => "GRAIN", "message" => format!("This needs {} grain in the public reserve.", num_to_string(grain))})); }
    if d.is("kind", "threat") && choice == "shelter" && threat(w).is("from", "sea") { return Ok(Some(obj! {"ok" => false, "code" => "SEA", "message" => "Pirates come for ships and captives. Muster or pay."})); }
    if d.is("kind", "threat") && choice == "allies" && !friend(w).truthy() { return Ok(Some(obj! {"ok" => false, "code" => "FRIENDS", "message" => "No neighbouring town trusts yours enough (60) to send men."})); }
    if d.is("kind", "veterans") && choice == "allot" { return crate::living::living_decision_issue(w, &colonists(), "welcome"); }
    Ok(None)
}
fn defer_contingent(w: &V) {
    let s = world(w); s.set("arrears", min(3.0, s.f("arrears") + 1.0));
    let story = w.get("settlement").get("story");
    if story.truthy() { let p = story.get("people").at(0); p.set("favour", clamp(p.f("favour") - 8.0, 0.0, 100.0)); }
    if s.f("arrears") >= 2.0 { bump(w, &[0.0, -4.0, 0.0]); report_s(w, "politics", "Rome threatens the colony", "The senate lists the colony among the defaulters. The landed council fears punishment.", "significant"); }
}
/// Applies a council answer to a world petition.
pub fn resolve_world_decision(w: &V, d: &V, choice: &str) -> R<()> {
    let kind = d.sv("kind"); let x = choice_of(&kind, choice); let cost = x.get("cost");
    if cost.f_or("coins", 0.0) != 0.0 { w.add("treasury", -cost.f("coins")); }
    if cost.f_or("grain", 0.0) != 0.0 { w.add("grain", -cost.f("grain")); w.get("stats").get("grainLedger").add(&cost.sv("ledger"), cost.f("grain")); }
    if x.has("support") { bump(w, &x.get("support").items().iter().map(V::n).collect::<Vec<_>>()); }
    let s = world(w);
    match (&*kind, choice) {
        ("threat", "muster") => threat(w).set("prepared", "muster"),
        ("threat", "shelter") => threat(w).set("prepared", "shelter"),
        ("threat", "allies") => { let r = friend(w); threat(w).set("prepared", "allies"); r.set("dependence", clamp(r.f("dependence") + 10.0, 0.0, 100.0)); }
        ("threat", "tribute") => { let t = threat(w); w.add("treasury", -tribute_of(&t)); t.set("prepared", "tribute"); }
        ("pestilence", "supplicatio") => { let e = s.get("epidemic"); if e.truthy() { e.set("severity", max(1.0, e.f("severity") - 1.0)); } }
        ("pestilence", "isolate") => { let e = s.get("epidemic"); if e.truthy() { e.set("until", max(w.f("day") + 30.0, e.f("until") - 30.0)); } let c = w.get("cohorts").at(0); c.add("wealth", -floor(c.f("wealth") / 20.0)); }
        ("murrain", "wait") => s.set("murrain", true),
        ("contingent", "supply") => {
            let (g, c) = contingent(w); w.add("grain", -g); w.get("stats").get("grainLedger").add("aid", g); w.get("stats").add("grainExported", g); w.add("treasury", -c); s.set("arrears", 0);
            let story = w.get("settlement").get("story");
            if story.truthy() { let p = story.get("people").at(0); p.set("favour", clamp(p.f("favour") + 5.0, 0.0, 100.0)); story.get("career").add("points", 1.0); }
            bump(w, &[-1.0, 2.0, 0.0]); report(w, "politics", "The contingent marches", &format!("{} grain and {} coins leave with the colony’s soldiers.", num_to_string(g), num_to_string(c)));
        }
        ("contingent", "defer") => defer_contingent(w),
        ("veterans", "allot") => crate::living::resolve_living_decision(w, &colonists(), "welcome")?,
        ("captives", "allow") => { s.set("enslaved", s.f("enslaved") + max(5.0, floor(s.f("enslaved") * 15.0 / 100.0))); }
        _ => {}
    }
    Ok(())
}
/// An unanswered contingent counts as pleading hardship.
pub fn expire_world_decision(w: &V, d: &V) { if d.is("kind", "contingent") { defer_contingent(w); } }
fn add_petition(w: &V, kind: &str) -> bool {
    let choices = V::arr(petition(kind).get("choices").items().iter().map(|c| obj! {"id" => c.get("id"), "label" => c.get("label"), "description" => c.get("description")}).collect());
    add_decision(w, kind, &title(w, kind), &text(w, kind), choices, 30.0);
    w.get("decisions").some(|d| d.is("kind", kind))
}

// ── Lifecycle ─────────────────────────────────────────────────────────────
pub fn initialize_world(w: &V) -> R<()> {
    let herds = data("HERDS").get(&scenario(w)); let h = |i: usize, d: f64| if herds.truthy() { herds.at(i).n() } else { d };
    let legal = w.get("society").get("groups").find(|g| g.is("legalCondition", "enslaved"));
    let enslaved = if legal.truthy() && !legal.get("count").is_nullish() { legal.f("count") } else { floor(w.f("population") * 8.0 / 100.0) };
    w.set("treasury", max(0.0, w.f("treasury") + difficulty_of(w).f("treasury")));
    let relations = V::arr(w.get("neighbors").items().iter().map(|n| obj! {"neighbor" => n.get("id"), "fear" => 20, "dependence" => 20, "resentment" => 10, "trust" => n.get("trust"), "seen" => 0}).collect());
    w.get("settlement").set("world", obj! {"threats" => arr![], "nextThreat" => 0, "repelled" => 0, "repute" => REPUTE_START, "relations" => relations,
        "owed" => obj! {"contingent" => -1, "captives" => -1, "veterans" => false}, "epidemic" => V::Null, "murrain" => false,
        "livestock" => obj! {"pigs" => h(0, 35.0), "goats" => h(1, 20.0), "poultry" => h(2, 180.0)}, "mules" => 0, "transhumance" => false,
        "enslaved" => enslaved, "arrears" => 0, "war" => w.get("living").get("war")});
    Ok(())
}

const REPUTE_START: f64 = 30.0;
const MAX_SALLY: f64 = 200.0;
/// Where a band means to strike: pirates the coast; others an outlying estate (half the time), a village of the town's
/// subject people (one time in five, if it has one) or the town itself. `site` is the estate's id or the people's index.
fn aim(w: &V, kind: &str) -> (&'static str, f64) {
    if kind == "pirates" { return ("coast", 0.0); }
    let day = w.get("day"); let r = roll(w, "world-threat-aim", &day, 10.0);
    let villages: Vec<f64> = w.get("settlement").get("realm").get("peoples").items().iter().filter(|p| people_def(w, p.f("id")).t("subject") && !p.is("stance", "hostile")).map(|p| p.f("id")).collect();
    if r < 2.0 && !villages.is_empty() { return ("village", villages[roll(w, "world-threat-village", &day, villages.len() as f64) as usize]); }
    let estates = w.get("estates").len() as f64;
    if r < 7.0 && estates > 0.0 { return ("estate", roll(w, "world-threat-estate", &day, estates)); }
    ("town", 0.0)
}
fn new_threat(w: &V, kind: &str, from: V, strength: f64, arrives: f64) {
    let s = world(w); let id = s.f("nextThreat"); s.set("nextThreat", id + 1.0); let (target, site) = aim(w, kind);
    s.get("threats").push(obj! {"id" => id, "kind" => kind, "from" => from, "strength" => strength, "arrives" => arrives, "prepared" => "none", "target" => target, "site" => site, "sally" => 0});
}
/// What a band can see of the town's strength from the hills: towers, barracks, walls and the garrison.
pub fn visible_defence(w: &V) -> f64 { clamp(10.0 + working(w, &["tower"]) * 8.0 + working(w, &["barracks"]) * 6.0 + working(w, &["wall"]) * 6.0 + floor(w.get("settlement").get("realm").get("garrison").or_n(0.0) / 5.0), 0.0, 90.0) }
/// Men the magistrate can send out against a band: the garrison and a quarter of the town's working hands.
pub fn sally_cap(w: &V) -> f64 { min(MAX_SALLY, w.get("settlement").get("realm").get("garrison").or_n(0.0) + floor(w.f("baseLabor") / 4.0)) }
/// Where a threat will strike, in words.
pub fn target_of(w: &V, t: &V) -> String {
    match t.get("target").as_str() {
        "estate" => { let e = w.get("estates").at(t.f("site") as usize); if e.truthy() { e.sv("name").trim_end_matches(" (schematic)").to_string() } else { "an estate".into() } }
        "village" => { let n = people_def(w, t.f("site")).get("name"); format!("the villages of the {}", if n.is_nullish() { "subject people" } else { n.as_str() }) }
        "coast" => "the coast".into(),
        _ => "the town".into(),
    }
}
fn shift(s: &V, n: f64) { s.set("repute", clamp(s.f("repute") + n, 0.0, 100.0)); }
fn raise_threat(w: &V) {
    let s = world(w); let year = year_of(w); let day = w.get("day");
    // A band that has heard of the town's soldiers, or seen its towers, looks for easier prey.
    if roll(w, "world-deterred", &day, 100.0) < floor(s.f("repute") * 3.0 / 5.0) { return; }
    let mut kinds = vec!["brigands"]; if w.get("living").get("war").truthy() { kinds.push("foragers"); }
    if (coastal(&scenario(w)) || w.get("routes").some(|r| r.is("type", "sea"))) && (year > 67.0 || (year <= 42.0 && year >= 36.0)) { kinds.push("pirates"); }
    let kind = kinds[roll(w, "world-threat-kind", &day, kinds.len() as f64) as usize];
    // Raiders come by way of the neighbour that most resents the town.
    let rel = s.get("relations").items(); let angry = rel.iter().skip(1).fold(rel[0].clone(), |a, b| if b.f("resentment") > a.f("resentment") { b.clone() } else { a });
    let from = if kind == "pirates" { V::str("sea") } else if angry.f("resentment") >= 50.0 { angry.get("neighbor") } else { V::from(roll(w, "world-threat-from", &day, w.get("neighbors").len() as f64)) };
    let base = KINDS.iter().find(|k| k.0 == kind).map_or(0.0, |k| k.2);
    let bonus = if !from.str_eq("sea") && s.get("relations").getv(&from).f("resentment") >= 70.0 { 15.0 } else { 0.0 };
    let strength = min(MAX_THREAT, base + roll(w, "world-threat-strength", &day, 31.0) + bonus);
    let arrives = w.f("day") + 30.0 + roll(w, "world-threat-eta", &day, 3.0) * 15.0; new_threat(w, kind, from, strength, arrives);
    if !add_petition(w, "threat") { report_s(w, "region", threat_name(kind), "Scouts report raiders, but the council is too busy to answer. Towers and barracks will have to do.", "significant"); }
}
/// Defence against a threat: towers, barracks, the town circuit and a mustered militia.
pub fn defence_of(w: &V, t: &V) -> f64 { 10.0 + working(w, &["tower"]) * 15.0 + working(w, &["barracks"]) * 10.0 + if t.is("prepared", "muster") { 25.0 } else if t.is("prepared", "allies") { 20.0 } else { 0.0 } + realm_defence(w, t) }
/// The neighbour most willing to send men against the present threat: the most trusting town, not the one the raiders come by.
fn friend(w: &V) -> V {
    let from = threat(w).get("from"); let mut best = V::Undef;
    for r in world(w).get("relations").items() { if r.f("trust") >= 60.0 && !r.get("neighbor").same(&from) && (!best.truthy() || r.f("trust") > best.f("trust")) { best = r; } }
    best
}
/// A raid by a people on the town's borders (the realm): a threat from their direction, answered by petition.
pub fn raise_raid(w: &V, kind: &str, from: V, strength: f64) {
    let arrives = w.f("day") + 30.0; new_threat(w, kind, from, strength, arrives);
    if !add_petition(w, "threat") { report_s(w, "region", threat_name(kind), "Scouts report raiders, but the council is too busy to answer.", "significant"); }
}
/// A band strikes. At the town or on the coast the town's works, garrison and muster stand against it, with any men sent
/// out; at an estate or a village only the men sent out, a mustered militia and any allies do. Men sent out fall: a third of them in a defeat,
/// one for every twelve of the enemy's strength in a victory.
fn strike(w: &V, t: &V) {
    let s = world(w); let tribute = t.is("prepared", "tribute"); let field = t.is("target", "estate") || t.is("target", "village");
    let sally = t.f("sally");
    let defence = if field { sally + if t.is("prepared", "muster") { 25.0 } else if t.is("prepared", "allies") { 20.0 } else { 0.0 } } else { defence_of(w, t) + sally };
    let d = if tribute { 0.0 } else { max(0.0, t.f("strength") - defence) };
    let kind = t.sv("kind"); let sea = t.is("from", "sea");
    let place = if sea { "the coast".to_string() } else { w.get("neighbors").getv(&t.get("from")).sv("name").to_string() };
    let fallen = if sally == 0.0 || tribute { 0.0 } else { min(sally, if d > 0.0 { ceil(sally / 3.0) } else { ceil(t.f("strength") / 12.0) }) };
    let lost = if fallen > 0.0 { format!(" {} of the {} men sent out are killed.", num_to_string(fallen), num_to_string(sally)) } else { String::new() };
    if fallen > 0.0 { let c = w.get("cohorts").at(0); c.set("count", max(1.0, c.f("count") - fallen)); }
    let at = target_of(w, t);
    // With the country brought inside, a quarter as much can be carried off.
    let spared = t.is("prepared", "shelter"); let k = if spared { 4.0 } else { 1.0 };
    if tribute { shift(&s, -12.0); report(w, "region", "The raiders take their price", &format!("Paid off, the {kind} leave {place} alone this time. Word gets round that the town pays.")); }
    else if d == 0.0 {
        s.add("repelled", 1.0); shift(&s, if field { 10.0 } else { 8.0 }); let story = w.get("settlement").get("story"); if story.truthy() { story.get("career").add("points", 1.0); }
        if &*kind == "raiders" { for p in w.get("settlement").get("realm").get("peoples").items() { if p.is("stance", "hostile") && people_def(w, p.f("id")).get("from").same(&t.get("from")) { p.set("strength", max(5.0, p.f("strength") - 10.0)); } } }
        for r in s.get("relations").items() { r.set("fear", clamp(r.f("fear") + 5.0, 0.0, 100.0)); }
        if field { report_s(w, "region", "The band is caught in the fields", &format!("The town’s men meet the {kind} at {at} and drive them off.{lost} Neighbours take note."), "significant"); }
        else { report_s(w, "region", "Raiders driven off", &format!("The {kind} find the town ready and turn away.{lost} Neighbours take note."), "significant"); }
    } else if field {
        shift(&s, -8.0);
        if t.is("target", "estate") {
            let e = w.get("estates").at(t.f("site") as usize); let taken = min(e.f("grain"), floor(e.f("grain") * d / 150.0)); e.add("grain", -taken); w.get("stats").add("losses", taken);
            let c = w.get("cohorts").at(e.f("owner") as usize); c.add("wealth", -floor(c.f("wealth") * d / 800.0));
            let r = w.get("routes").at(if sea { 0 } else { t.f("from") as usize }); r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + 15.0));
            report_s(w, "region", "An estate is plundered", &format!("The {kind} fall on {at}: {} grain carried off, the farmstead burned.{lost}", num_to_string(taken)), "urgent");
        } else {
            let p = w.get("settlement").get("realm").get("peoples").at(t.f("site") as usize); p.set("temper", clamp(p.f("temper") - 15.0, 0.0, 100.0)); p.set("strength", max(5.0, p.f("strength") - ceil(d / 4.0)));
            report_s(w, "region", "A village burns", &format!("The {kind} fall on {at}. Their men are killed or carried off, and they ask what the town’s protection is worth.{lost}"), "urgent");
        }
    } else if &*kind == "brigands" || &*kind == "raiders" {
        shift(&s, -8.0);
        let c = w.get("cohorts").at(1); c.add("wealth", -floor(c.f("wealth") * d / (400.0 * k)));
        for h in w.get("herds").items() { h.add("count", -floor(h.f("count") * d / (400.0 * k))); }
        let r = w.get("routes").getv(&t.get("from")); r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + 20.0 + floor(d / 2.0)));
        bump(w, &[0.0, -ceil(d / 10.0), 0.0]);
        let text = if spared { format!("Empty farmsteads near {place} are burned. Families and herds were inside the walls and little is taken. The road is unsafe for a while.") } else { format!("Farmsteads near {place} are plundered and animals driven off. The road is unsafe for a while.") };
        report_s(w, "region", if &*kind == "raiders" { "War bands burn the farms" } else { "Brigands raid the farms" }, &(text + &lost), "urgent");
    } else if &*kind == "pirates" {
        shift(&s, -8.0);
        for r in w.get("routes").items() { if r.is("type", "sea") || r.is("type", "river") { r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + 30.0 + d)); } }
        w.add("treasury", -min(w.f("treasury"), d * 5.0));
        bump(w, &[-ceil(d / 10.0), 0.0, 0.0]);
        report_s(w, "region", "Pirates strike", &format!("Ships are taken and citizens seized for ransom: {} coins. No ship sails for {} days.{lost}", num_to_string(d * 5.0), num_to_string(30.0 + d)), "urgent");
    } else {
        shift(&s, -8.0);
        let taken = min(w.f("grain"), floor(w.f("grain") * d / (300.0 * k))); w.add("grain", -taken); w.get("stats").add("losses", taken); w.get("stats").get("grainLedger").add("losses", taken);
        let c = w.get("cohorts").at(1); c.add("wealth", -floor(c.f("wealth") * d / (300.0 * k)));
        for r in w.get("routes").items() { if r.is("type", "road") { r.set("closedUntil", max(r.f("closedUntil"), w.f("day") + 30.0)); } }
        let text = if spared { format!("{} grain is lost from the outlying barns; the rest was carried inside. The roads are closed for a month.", num_to_string(taken)) } else { format!("{} grain is lost and the tenants’ stores are emptied. The roads are closed for a month.", num_to_string(taken)) };
        report_s(w, "region", "Foragers strip the countryside", &(text + &lost), "urgent");
    }
    if tribute && !sea { let r = s.get("relations").getv(&t.get("from")); r.set("fear", clamp(r.f("fear") - 10.0, 0.0, 100.0)); }
    let id = t.get("id"); s.set("threats", s.get("threats").filter(|x| !x.get("id").same(&id)));
}

fn relations(w: &V) {
    let s = world(w); let towers = working(w, &["tower"]); let barracks = working(w, &["barracks"]); let day = w.f("day");
    for r in s.get("relations").items() {
        let n = w.get("neighbors").getv(&r.get("neighbor"));
        for m in n.get("memories").items() {
            if m.f("day") < r.f("seen") { continue; }
            match m.get("action").as_str() {
                "aid" => { r.set("dependence", clamp(r.f("dependence") + 10.0, 0.0, 100.0)); r.set("resentment", clamp(r.f("resentment") - 3.0, 0.0, 100.0)); }
                "gift" => r.set("resentment", clamp(r.f("resentment") - 6.0, 0.0, 100.0)),
                "road" => r.set("dependence", clamp(r.f("dependence") + 5.0, 0.0, 100.0)),
                _ => {}
            }
        }
        r.set("seen", n.get("memories").items().iter().fold(r.f("seen"), |a, m| max(a, m.f("day") + 1.0)));
        // A slighted neighbour remembers: lost trust becomes resentment, halved when it fears the town.
        if n.f("trust") <= r.f("trust") - 5.0 { r.set("resentment", clamp(r.f("resentment") + ceil((r.f("trust") - n.f("trust")) / if r.f("fear") >= 60.0 { 2.0 } else { 1.0 }), 0.0, 100.0)); }
        let target = clamp(floor(w.f("population") * 30.0 / max(1.0, n.f("population"))) + towers * 10.0 + barracks * 10.0, 0.0, 90.0);
        r.set("fear", r.f("fear") + sign(target - r.f("fear")) * min(2.0, (target - r.f("fear")).abs()));
        if day % 90.0 == 0.0 { r.set("resentment", max(0.0, r.f("resentment") - 2.0)); r.set("dependence", max(0.0, r.f("dependence") - 1.0)); if n.f("trust") != 50.0 { n.add("trust", if n.f("trust") < 50.0 { 1.0 } else { -1.0 }); } }
        r.set("trust", n.get("trust"));
        let name = n.sv("name");
        if day % YEAR == 240.0 && r.f("dependence") >= 60.0 && n.f("wealth") >= 100.0 { n.add("wealth", -100.0); w.add("treasury", 100.0); report(w, "region", &format!("A gift from {name}"), &format!("{name} relies on the town and sends 100 coins in thanks.")); }
        if r.f("resentment") >= 70.0 && day % 90.0 == 0.0 { report_s(w, "region", &format!("{name} is hostile"), &format!("Old grievances fester in {name}. Raiders may find shelter there."), "significant"); }
    }
}

fn livestock(w: &V) {
    let s = world(w); let l = s.get("livestock"); let caps = data("LIVESTOCK_CAPS"); let doy = w.f("day") % YEAR;
    let grow = |k: &str, pct: f64| l.set(k, min(caps.f(k), l.f(k) + max(1.0, floor(l.f(k) * pct / 100.0))));
    grow("pigs", if w.get("deposits").f("timber") > 1000.0 { 4.0 } else { 1.0 }); grow("goats", 3.0); grow("poultry", 5.0);
    w.get("cohorts").at(1).add("wealth", floor(l.f("pigs") / 4.0 + l.f("goats") / 6.0 + l.f("poultry") / 20.0));
    let upkeep = min(w.f("treasury"), floor(s.f("mules") / 4.0)); w.add("treasury", -upkeep);
    if s.t("murrain") {
        s.set("murrain", false);
        for h in w.get("herds").items() { h.add("count", -floor(h.f("count") / 10.0)); }
        report_s(w, "agriculture", "The murrain spreads", "Another tenth of the cattle and sheep die.", "significant");
    }
    // Transhumance: the sheep spend summer on the mountain pastures along the drove roads.
    let g = w.get("logistics").get("grazing").at(1);
    if s.t("transhumance") && g.truthy() {
        let sheep = w.get("herds").at(1);
        if doy == 150.0 { report(w, "agriculture", "The flocks go up to the mountains", "Shepherds drive the sheep along the drove roads to summer pastures. The home pasture rests."); }
        if (150.0..270.0).contains(&doy) {
            let grass = min(100.0, g.f("grass") + 5.0); g.set("grass", grass); sheep.set("pasture", grass);
            if roll(w, "world-drove", &w.get("day"), 12.0) == 0.0 { let lost = floor(sheep.f("count") / 20.0); sheep.add("count", -lost); report(w, "agriculture", "Rustlers on the drove road", &format!("{} sheep are lost on the way to the summer pastures.", num_to_string(lost))); }
        }
        if doy == 270.0 { sheep.add("count", floor(sheep.f("count") * 8.0 / 100.0)); report(w, "agriculture", "The flocks come home", "Fattened on mountain grass, the sheep return with lambs."); }
    }
}

fn enslavement(w: &V) {
    let s = world(w); let ratio = floor(s.f("enslaved") * 100.0 / max(1.0, w.f("population")));
    w.get("cohorts").at(3).add("wealth", s.f("enslaved"));
    if ratio > 12.0 { bump(w, &[-1.0, 0.0, 0.0]); if w.f("day") % YEAR == 0.0 { report(w, "population", "Free labourers undercut", "Owners work their estates with enslaved hands; free day labourers find less work and lower wages."); } }
    let kinder = w.get("settlement").get("story").get("arcs").find(|a| a.is("id", "henna")).get("picks").includes_str("rations");
    if s.f("enslaved") >= 10.0 && roll(w, "world-runaways", &w.get("day"), 200.0) < ratio * if kinder { 1.0 } else { 2.0 } {
        let fled = max(1.0, floor(s.f("enslaved") / 20.0)); s.add("enslaved", -fled); bump(w, &[0.0, -2.0, 0.0]);
        report(w, "population", "Runaways from the estates", &format!("{} enslaved workers escape into the hills. Owners demand that the roads be watched.", num_to_string(fled)));
    }
}

/// Daily step: a threat strikes on the day it arrives, not at the next month's reckoning.
pub fn daily_world(w: &V) { let day = w.f("day"); for t in world(w).get("threats").items() { if day >= t.f("arrives") { strike(w, &t); } } }

/// Monthly step.
pub fn monthly_world(w: &V) -> R<()> {
    let s = world(w); let odds = difficulty_of(w); let year = year_of(w); let day = w.f("day"); let doy = day % YEAR; let italy = italy(&scenario(w));
    // Repute settles towards what can be seen of the town's strength, a step a month.
    let seen = visible_defence(w); shift(&s, if seen > s.f("repute") { 1.0 } else if seen < s.f("repute") { -1.0 } else { 0.0 });
    if s.get("threats").is_empty() && day >= 60.0 && roll(w, "world-threat", &w.get("day"), odds.f("threats")) == 0.0 { raise_threat(w); }
    relations(w);
    // Epidemics: the recorded years in Italy, or crowding and poor health anywhere.
    let dated = if italy && doy == 120.0 { data("PESTILENCES").find(|p| p.f("yearBCE") == year) } else { V::Null };
    if !s.get("epidemic").truthy() && (dated.truthy() || ((w.f("health") < 60.0 || w.f("population") > w.f("housing")) && roll(w, "world-epidemic", &w.get("day"), odds.f("epidemic")) == 0.0)) {
        let care = if working(w, &["clinic", "baths", "cistern"]) != 0.0 { 1.0 } else { 0.0 };
        s.set("epidemic", obj! {"until" => day + 90.0, "severity" => max(1.0, 3.0 + odds.f("severity") - care), "source" => if dated.truthy() { dated.get("source") } else { V::Null }});
        if !add_petition(w, "pestilence") { report_s(w, "population", "Pestilence in the town", "Sickness spreads through the crowded quarters.", "urgent"); }
    }
    let e = s.get("epidemic");
    if e.truthy() { publish_health(w, -e.f("severity")); if day >= e.f("until") { s.set("epidemic", V::Null); report(w, "population", "The pestilence passes", "The sick recover and the markets fill again."); } }
    let has = |kind: &str| w.get("decisions").some(|d| d.is("kind", kind));
    if &*scenario(w) == "sicily-agyrium" && ((year == ETNA && doy == 60.0) || roll(w, "world-etna", &w.get("day"), 600.0) == 0.0) && !has("prodigy") {
        let c = w.get("cohorts").at(1); c.add("wealth", -floor(c.f("wealth") * 15.0 / 100.0)); publish_health(w, -3.0);
        if !add_petition(w, "prodigy") { report_s(w, "environment", "Etna erupts", "Ash falls on the fields.", "urgent"); }
    }
    if day >= YEAR && w.get("herds").some(|h| h.f("count") >= 20.0) && roll(w, "world-murrain", &w.get("day"), 48.0) == 0.0 && !has("murrain") {
        for h in w.get("herds").items() { h.add("count", -floor(h.f("count") * 15.0 / 100.0)); }
        let l = s.get("livestock"); for k in ["pigs", "goats"] { l.add(k, -floor(l.f(k) / 10.0)); }
        if !add_petition(w, "murrain") { report_s(w, "agriculture", "Murrain among the herds", "Cattle and sheep sicken and die.", "significant"); }
    }
    livestock(w);
    enslavement(w);
    // Rome's calls and returning veterans wait for room at the council rather than lapse.
    let index = floor(day / YEAR); let o = s.get("owed");
    if italy && doy >= 150.0 && o.f("captives") < index && data("CAPTIVES").some(|e| e.f("yearBCE") == year) && add_petition(w, "captives") { o.set("captives", index); }
    if latin(&scenario(w)) && doy >= 60.0 && o.f("contingent") < index && add_petition(w, "contingent") { o.set("contingent", index); }
    if s.get("war").truthy() && !w.get("living").get("war").truthy() && &*scenario(w) != "sicily-agyrium" { o.set("veterans", true); }
    if o.t("veterans") && add_petition(w, "veterans") { o.set("veterans", false); }
    s.set("war", w.get("living").get("war"));
    Ok(())
}

// ── Commands ──────────────────────────────────────────────────────────────
pub fn world_syntax(c: &V) -> bool { c.len() == 2 && ((c.is("type", "settlement.transhumance") && c.get("enabled").is_bool()) || (c.is("type", "settlement.mules") && int(&c.get("count"), 1.0, 20.0)) || (c.is("type", "settlement.sally") && int(&c.get("men"), 0.0, MAX_SALLY))) }
pub fn world_issue(w: &V, c: &V) -> Option<V> {
    let auth = w.get("authority"); let f = |code: &str, m: String| Some(obj! {"ok" => false, "code" => code, "message" => m});
    if c.is("type", "settlement.transhumance") { return if auth.t("trade") || auth.t("construct") { None } else { f("AUTHORITY", "Your office cannot regulate the drove roads.".into()) }; }
    if c.is("type", "settlement.sally") {
        let t = threat(w);
        if !t.truthy() { return f("THREAT", "No band is on its way.".into()); }
        if !auth.t("levy") { return f("AUTHORITY", "Your office cannot call the citizens to arms.".into()); }
        if t.is("prepared", "tribute") { return f("TRIBUTE", "The band has been paid to stay away.".into()); }
        return if c.f("men") > sally_cap(w) { f("MEN", format!("The garrison and a quarter of the working hands come to {} men.", num_to_string(sally_cap(w)))) } else { None };
    }
    if !auth.t("spend") { return f("AUTHORITY", "Your office cannot buy public animals.".into()); }
    let (max_mules, price) = (data("MAX_MULES").n(), data("MULE_PRICE").n());
    if world(w).f("mules") + c.f("count") > max_mules { return f("LIMIT", format!("The town can keep at most {} mules.", num_to_string(max_mules))); }
    if w.f("treasury") < c.f("count") * price { f("FUNDS", format!("{} mules cost {} coins.", num_to_string(c.f("count")), num_to_string(c.f("count") * price))) } else { None }
}
pub fn execute_world_command(w: &V, c: &V) -> R<()> {
    let s = world(w);
    if c.is("type", "settlement.transhumance") { s.set("transhumance", c.get("enabled")); return Ok(()); }
    if c.is("type", "settlement.sally") {
        let t = threat(w); let men = c.f("men"); t.set("sally", men);
        if men > 0.0 { report(w, "region", "The citizens take up arms", &format!("{} men march out to meet the {} at {}. They are away from their work until the band is met.", num_to_string(men), t.sv("kind"), target_of(w, &t))); }
        else { report(w, "region", "The men stand down", "The men sent out against the band come home."); }
        return Ok(());
    }
    s.add("mules", c.f("count")); w.add("treasury", -c.f("count") * data("MULE_PRICE").n());
    report(w, "economy", "Mules bought", &format!("{} mules join the public string. Without a farm track, each carries ten more units a month from the estates.", num_to_string(c.f("count"))));
    Ok(())
}
/// Units public mules can bring from an estate without a cart track in a month.
pub fn mule_load(w: &V) -> f64 { 40.0 + world(w).get("mules").or_n(0.0) * 10.0 }

pub fn validate_world_state(w: &V) -> R<()> {
    let s = world(w); let day = w.f("day");
    require_state(s.is_obj() && sorted_keys(&s) == "arrears,enslaved,epidemic,livestock,mules,murrain,nextThreat,owed,relations,repelled,repute,threats,transhumance,war" && int(&s.get("repute"), 0.0, 100.0), "world record")?;
    let o = s.get("owed");
    require_state(o.is_obj() && sorted_keys(&o) == "captives,contingent,veterans" && int(&V::from(o.f("captives") + 1.0), 0.0, day / YEAR + 1.0) && int(&V::from(o.f("contingent") + 1.0), 0.0, day / YEAR + 1.0) && o.get("veterans").is_bool(), "world obligations")?;
    let threats = s.get("threats"); let n = w.get("neighbors").len() as f64;
    require_state(threats.is_arr() && threats.len() <= 1 && int0(&s.get("nextThreat")) && int0(&s.get("repelled")) && threats.every(|t| t.is_obj() && sorted_keys(t) == "arrives,from,id,kind,prepared,sally,site,strength,target" && t.get("kind").is_str() && KINDS.iter().any(|k| t.is("kind", k.0)) && int(&t.get("sally"), 0.0, MAX_SALLY)
        && (match t.get("target").as_str() { "estate" => int(&t.get("site"), 0.0, w.get("estates").len() as f64 - 1.0), "village" => int(&t.get("site"), 0.0, w.get("settlement").get("realm").get("peoples").len() as f64 - 1.0), "town" | "coast" => t.f("site") == 0.0 && t.get("site").is_num(), _ => false }) && t.is("target", "coast") == t.is("kind", "pirates")
        && int(&t.get("id"), 0.0, s.f("nextThreat") - 1.0) && (if t.is("from", "sea") { t.is("kind", "pirates") } else { int(&t.get("from"), 0.0, n - 1.0) }) && int(&t.get("strength"), 1.0, MAX_THREAT) && int(&t.get("arrives"), 0.0, day + 60.0) && ["none", "muster", "tribute", "shelter", "allies"].contains(&t.get("prepared").as_str()) && t.get("prepared").is_str()), "world threats")?;
    let rel = s.get("relations");
    require_state(rel.is_arr() && rel.len() as f64 == n && rel.items().iter().enumerate().all(|(i, r)| r.is_obj() && sorted_keys(r) == "dependence,fear,neighbor,resentment,seen,trust" && r.f("neighbor") == i as f64 && r.get("neighbor").is_num() && ["fear", "dependence", "resentment"].iter().all(|k| int(&r.get(k), 0.0, 100.0)) && int(&r.get("seen"), 0.0, day + 1.0) && int(&r.get("trust"), 0.0, 100.0)), "world relations")?;
    let e = s.get("epidemic");
    require_state(e.is_null() || (e.is_obj() && sorted_keys(&e) == "severity,source,until" && int(&e.get("severity"), 1.0, 9.0) && int(&e.get("until"), 0.0, day + 90.0) && (e.get("source").is_null() || data("PESTILENCES").some(|p| p.get("source").same(&e.get("source"))))), "world epidemic")?;
    let l = s.get("livestock"); let caps = data("LIVESTOCK_CAPS");
    require_state(l.is_obj() && sorted_keys(&l) == "goats,pigs,poultry" && l.entries().iter().all(|(k, v)| int(v, 0.0, caps.f(k))) && int(&s.get("mules"), 0.0, data("MAX_MULES").n()) && s.get("transhumance").is_bool() && s.get("murrain").is_bool(), "world livestock")?;
    require_state(int0(&s.get("enslaved")) && int(&s.get("arrears"), 0.0, 3.0) && (s.get("war").is_null() || s.get("war").is_str()), "world labour and obligations")?;
    require_state(!w.get("decisions").some(|d| d.is("kind", "threat")) || threats.len() == 1, "threat petition without a threat")
}
