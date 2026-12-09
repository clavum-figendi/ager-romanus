//! Port of src/republican-governance.js: opt-in Republican civic administration.
use crate::census::{census_class, roman_citizens, CENSUS_CLASSES};
use crate::json::stringify;
use crate::kernel::keyed;
use crate::sim::{refresh, release, report, report_s, require_state, sched};
use crate::value::*;
use crate::{arr, obj, throw};
pub const GOVERNANCE_REVISION: &str = "republican-governance-v1";
pub fn republican_governance(w: &V) -> bool { w.path(&["options", "governanceRevision"]).str_eq(GOVERNANCE_REVISION) }
pub fn validate_governance_options(o: &V) -> R<()> {
    if o.has("governanceRevision") && (!o.is("governanceRevision", GOVERNANCE_REVISION) || !o.is("contractRevision", "contracts-v1") || !o.is("populationRevision", "legal-populations-v1")) { throw!("Republican governance requires contracts-v1 and legal-populations-v1"); }
    Ok(())
}
pub fn institutional_profile(w: &V) -> &'static str {
    let s = w.get("options").sv("scenario");
    if &*s == "sicily-agyrium" { return "provincial-city"; }
    let town = crate::towns::town(&s);
    // A Latin colony that has taken the citizenship under the Julian law is a municipium of Roman citizens.
    if town.is_obj() && w.get("settlement").get("realm").t("municipium") { return "citizen-colony"; }
    if town.is_obj() { return match town.get("profile").as_str() { "latin-colony" => "latin-colony", "citizen-colony" => "citizen-colony", "italian-ally" => "italian-ally", "provincial-city" => "provincial-city", _ => "appointed-commission" }; }
    if w.get("options").get("founding").is("charter", "latin") { return "latin-colony"; }
    match &*s { "italian-allied-town" => "italian-ally",
        _ if &*s == "colony" || w.get("geography").is("atlasId", "ostia-castrum") => "citizen-colony", _ => "appointed-commission" }
}
pub fn dated_latin_obligation(w: &V) -> bool { republican_governance(w) && w.get("options").is("scenario", "fregellae-209") && w.is("historyMode", "chronology") }
pub fn first_governance_demand_day(w: &V) -> f64 { if dated_latin_obligation(w) { 90.0 } else { 540.0 } }
pub fn governance_office_eligible(w: &V, a: &V) -> bool {
    if !a.truthy() { return false; }
    let g = w.get("society").get("groups").find(|g| g.get("id").same(&a.get("group")));
    if !g.truthy() || !g.is("legalCondition", "freeborn") { return false; }
    let p = institutional_profile(w);
    if ["italian-ally", "latin-colony", "provincial-city"].contains(&p) { g.is("citizenship", "local") || (p != "provincial-city" && g.is("citizenship", "latin")) } else { g.is("citizenship", "roman") }
}
fn eligible_groups(w: &V) -> Vec<V> {
    let latin = ["italian-ally", "latin-colony"].contains(&institutional_profile(w));
    w.get("society").get("groups").items().into_iter().filter(|g| g.is("legalCondition", "freeborn") && if latin { g.is("citizenship", "local") || g.is("citizenship", "latin") } else { g.is("citizenship", "roman") }).collect()
}
pub fn civic_duty_labor(w: &V) -> f64 { if republican_governance(w) && w.get("governance").f("readinessUntil") > w.f("day") { 6.0 } else { 0.0 } }
/// Comitia centuriata at Rome: Roman citizens vote only in person, so heads of household travel each year.
pub const COMITIA_NOTICE: f64 = 20.0;
pub const COMITIA_COST: f64 = 60.0;
pub const COMITIA_FAVOUR: f64 = 120.0;
pub fn rome_travel_days(w: &V) -> f64 { let place = w.get("geography").sv("placeId"); if &*place == "ostia" { return 1.0; } let t = crate::towns::by_place(&place); if t.is_obj() { t.f("romeDays") } else { 3.0 } }
pub fn comitia_labor(w: &V) -> f64 { let c = w.get("governance").get("comitia"); if republican_governance(w) && c.is("status", "away") { c.f("count") } else { 0.0 } }
/// (notice, depart, election, returns) of the first comitia whose notice falls on or after `day`.
/// The game day on which the consuls of `year` enter office: 1 March to 223, the Ides of March 222–154, 1 January from 153
/// (Livy 22.1.4; Per. 47).
pub fn consular_entry(w: &V, year: f64) -> f64 { let s = w.f("startYearBCE"); if year > 222.0 { (s - year) * 360.0 + 1.0 } else if year > 153.0 { (s - year) * 360.0 + 15.0 } else { (s - year - 1.0) * 360.0 + 301.0 } }
/// The consular year whose consuls enter on `day`, if any.
pub fn consular_year_on(w: &V, day: f64) -> Option<f64> { let g = w.f("startYearBCE") - floor(day / 360.0); [g, g - 1.0].into_iter().find(|&y| consular_entry(w, y) == day) }
/// The consular year in office on `day`, or None before the first entry of the campaign.
pub fn consular_year_at(w: &V, day: f64) -> Option<f64> { let mut y = w.f("startYearBCE") + 1.0; while consular_entry(w, y - 1.0) <= day { y -= 1.0; } let e = consular_entry(w, y); (e <= day && e > 0.0).then_some(y) }
/// How many consular entries the campaign has seen by `day` (at most the forty kept).
fn consular_news(w: &V, day: f64) -> f64 { let Some(now) = consular_year_at(w, day) else { return 0.0 }; let mut first = w.f("startYearBCE") + 1.0; while consular_entry(w, first) < 1.0 { first -= 1.0; } min(40.0, first - now + 1.0) }
pub fn comitia_calendar(w: &V, day: f64) -> (f64, f64, f64, f64, f64) {
    let travel = rome_travel_days(w); let mut year = w.f("startYearBCE"); while consular_entry(w, year) <= day + travel + COMITIA_NOTICE { year -= 1.0; }
    let election = consular_entry(w, year);
    (election - travel - 2.0 - COMITIA_NOTICE, election - travel - 2.0, election, election + travel + 1.0, year)
}
fn comitia_members(w: &V, funded: bool) -> (V, f64, f64, f64) {
    let groups = w.get("society").get("groups").items();
    let mut taken: Vec<(V, f64)> = Vec::new(); let (mut patrons, mut influence, mut clients) = (0.0, 0.0, 0.0);
    let took = |t: &Vec<(V, f64)>, id: &V| t.iter().find(|(k, _)| k.same(id)).map_or(0.0, |(_, n)| *n);
    for g in &groups {
        let Some(c) = census_class(w, g) else { continue };
        let q = min(g.f("count"), floor(g.f("count") * c.turnout_bp * if funded { 15.0 } else { 10.0 } / 100000.0)); if q == 0.0 { continue; }
        taken.push((g.get("id"), q)); influence += q * c.weight; if c.id == "equites" || c.id == "prima" { patrons += q; }
    }
    let mut pool: Vec<V> = groups.iter().filter(|g| roman_citizens(g) && g.f("cohort") < 3.0).cloned().collect();
    pool.sort_by(|a, b| b.is("legalCondition", "freed").cmp(&a.is("legalCondition", "freed")).then_with(|| utf16_cmp(&a.sv("id"), &b.sv("id"))));
    for g in &pool {
        if clients == patrons { break; }
        let id = g.get("id"); let have = took(&taken, &id); let q = min(patrons - clients, g.f("count") - have);
        if q > 0.0 { match taken.iter_mut().find(|(k, _)| k.same(&id)) { Some(e) => e.1 += q, None => taken.push((id, q)) } clients += q; influence += q; }
    }
    let members = V::arr(groups.iter().filter_map(|g| { let n = took(&taken, &g.get("id")); if n > 0.0 { Some(obj! {"group" => g.get("id"), "count" => n}) } else { None } }).collect());
    let count = members.items().iter().map(|m| m.f("count")).sum();
    (members, count, clients, influence)
}
fn advance_comitia(w: &V) -> R<()> {
    let g = w.get("governance"); let c = g.get("comitia"); let day = w.f("day");
    if c.is("status", "away") && day == c.f("returns") {
        c.set("status", "returned"); refresh(w)?;
        let outcome = if c.f("influence") >= COMITIA_FAVOUR { "The town's voters were seen and counted: the new consuls lighten its recruitment assessment." } else { "Their votes were lost among the centuries of Rome." };
        report(w, "politics", "Voters return from Rome", &format!("{} citizens are home from the comitia. {outcome}", num_to_string(c.f("count"))));
        return Ok(());
    }
    if c.is("status", "announced") && day == c.f("depart") {
        let (members, count, clients, influence) = comitia_members(w, c.t("funded"));
        c.set("members", members); c.set("count", count); c.set("clients", clients); c.set("influence", influence); c.set("status", "away"); refresh(w)?;
        report_s(w, "politics", "Citizens set out for the comitia", &format!("{} heads of household walk to Rome to vote for the consuls, {} of them clients escorting their patrons. Their work waits {} days.", num_to_string(count), num_to_string(clients), num_to_string(c.f("returns") - c.f("depart"))), "significant");
        return Ok(());
    }
    let (notice, depart, election, returns, year) = comitia_calendar(w, day);
    // Citizens serving overseas (a garrison in Spain) cannot walk to Rome for the vote.
    if day == notice && (!c.truthy() || c.is("status", "returned")) && !matches!(crate::towns::town_of(w).get("italy"), V::Bool(false)) && w.get("society").get("groups").some(|g| roman_citizens(g)) {
        g.set("comitia", obj! {"year" => year, "notice" => notice, "depart" => depart, "election" => election, "returns" => returns, "status" => "announced", "funded" => false, "members" => arr![], "count" => 0, "clients" => 0, "influence" => 0});
        report_s(w, "politics", "Comitia called at Rome", &format!("The consuls' elections will be held at Rome. Roman citizens who mean to vote must leave in {} days; the town may pay the journey of poorer voters.", num_to_string(COMITIA_NOTICE)), "significant");
    }
    Ok(())
}
pub fn service_group_locked(w: &V, id: &V) -> bool { republican_governance(w) && w.get("governance").get("cohorts").some(|c| c.is("status", "away") && c.get("members").some(|m| m.get("group").same(id))) }
fn members_for(w: &V, count: f64) -> (V, f64) {
    let mut left = count; let members = arr![];
    for g in eligible_groups(w) { let q = min(left, floor(g.f("count") * 55.0 / 100.0)); if q != 0.0 { members.push(obj! {"group" => g.get("id"), "count" => q}); left -= q; } if left == 0.0 { break; } }
    (members, left)
}
pub fn planned_dilectus(w: &V) -> f64 {
    let demand = w.get("governance").f("romeDemandBp") * w.path(&["logistics", "strategic", "militaryDemandBp"]).or_n(10000.0) / 10000.0;
    let target = min(w.f("baseLabor"), max(12.0, floor(w.f("baseLabor") * demand / 50000.0)));
    let capacity: f64 = eligible_groups(w).iter().map(|g| floor(g.f("count") * 55.0 / 100.0)).sum();
    min(target, capacity)
}
pub fn governance_levy_issue(w: &V, accept: bool) -> Option<V> {
    if !republican_governance(w) { return None; }
    let f = |code: &str, m: &str| Some(obj! {"ok" => false, "code" => code, "message" => m});
    if !w.get("authority").t("levy") { return f("AUTHORITY", "Recruitment is administered by an office with the relevant civic jurisdiction."); }
    if accept && w.t("activeLevy") { return f("SERVICE", "The current service cohort completes its recorded absence before another departure."); }
    if accept && planned_dilectus(w) == 0.0 { return f("ELIGIBILITY", "The service register has no eligible freeborn contingent available."); }
    None
}
fn append_cohort(w: &V, count: f64, provisions: f64, depart: f64, returns: f64) -> R<()> {
    let (members, left) = members_for(w, count); if left != 0.0 { throw!("Service contingent exceeds eligible household register"); }
    let g = w.get("governance"); let n = g.f("nextCohort"); g.set("nextCohort", n + 1.0);
    let cs = g.get("cohorts");
    cs.push(obj! {"id" => format!("service-{}", num_to_string(n)), "status" => "away", "depart" => depart, "returns" => returns, "returned" => V::Null, "count" => count, "members" => members, "provisions" => provisions, "remaining" => provisions});
    if cs.len() > 40 { cs.shift(); }
    Ok(())
}
pub fn initialize_governance(w: &V) -> R<()> {
    if !republican_governance(w) { return Ok(()); }
    w.set("governance", obj! {"version" => 1, "institution" => institutional_profile(w), "readinessUntil" => 0, "nextCohort" => 0, "cohorts" => arr![], "romeDemandBp" => 10000, "rome" => arr![], "lastRomeYear" => V::Null, "comitia" => V::Null});
    if w.t("activeLevy") { let e = w.get("queue").find(|e| e.is("type", "returnLevy")); append_cohort(w, w.f("activeLevy"), 0.0, w.f("day"), e.f("day"))?; }
    Ok(())
}
pub fn depart_dilectus(w: &V) -> R<()> {
    let count = planned_dilectus(w); append_cohort(w, count, 200.0, w.f("day"), w.f("day") + 180.0)?;
    w.set("activeLevy", count); let st = w.get("stats"); st.add("levied", count); w.add("grain", -200.0); st.get("grainLedger").add("aid", 200.0); st.add("grainExported", 200.0);
    sched(w, w.f("day") + 180.0, 0.0, "returnLevy");
    report_s(w, "politics", "A service cohort departs", &format!("{} registered workers leave on dilectus with a 200-grain contribution. Their households retain their civic accounts; their labor returns in 180 game days.", num_to_string(count)), "urgent");
    Ok(())
}
pub fn return_dilectus(w: &V) -> R<()> {
    let cs = w.get("governance").get("cohorts");
    for c in cs.items() { if c.is("status", "away") && c.f("returns") <= w.f("day") { c.set("status", "returned"); c.set("returned", w.f("day")); c.set("remaining", 0); } }
    w.set("activeLevy", cs.items().iter().filter(|c| c.is("status", "away")).map(|c| c.f("count")).sum::<f64>());
    refresh(w)?;
    report(w, "politics", "Service cohort returns", "The registered contingent resumes local work. Its finite departing contribution has been used during the abstract service period.");
    Ok(())
}
fn names_for(w: &V, year: f64) -> (V, &'static str, f64) {
    let recorded = if w.is("historyMode", "counterfactual") { V::Undef } else { crate::data::get("FASTI").get(&num_to_string(year)) };
    let choice = keyed(&[w.get("seed"), V::from("consular-administration"), V::from(year)]) % 2.0;
    let kind = if recorded.is_arr() { "recorded-result" } else if w.is("historyMode", "counterfactual") { "counterfactual-play" } else { "grounded-play" };
    (if recorded.is_arr() { V::arr(recorded.items()) } else { arr![] }, kind, if choice != 0.0 { 12000.0 } else { 10000.0 })
}
pub fn advance_governance(w: &V) -> R<()> {
    if !republican_governance(w) { return Ok(()); }
    let g = w.get("governance"); let day = w.f("day");
    for c in g.get("cohorts").items() { if c.is("status", "away") { c.set("remaining", c.f("provisions") - floor(c.f("provisions") * min(day - c.f("depart"), c.f("returns") - c.f("depart")) / (c.f("returns") - c.f("depart")))); } }
    advance_comitia(w)?;
    let Some(year) = consular_year_on(w, day) else { return Ok(()) };
    let (names, kind, base) = names_for(w, year);
    let comitia = g.get("comitia"); let influence = if comitia.truthy() && comitia.f("election") == day { comitia.f("influence") } else { 0.0 };
    let demand = base - if influence >= COMITIA_FAVOUR { 1000.0 } else { 0.0 };
    g.set("romeDemandBp", demand); g.set("lastRomeYear", year);
    let rome = g.get("rome"); rome.push(obj! {"year" => year, "day" => day, "kind" => kind, "names" => names.clone(), "demandBp" => demand, "influence" => influence}); if rome.len() > 40 { rome.shift(); }
    let who = match names.len() { 0 => "The new consuls take office".to_string(), 1 => format!("{} takes office", names.join(" and ")), _ => format!("{} take office", names.join(" and ")) };
    report_s(w, "politics", "New consuls at Rome", &format!("{who}{}. The town's recruitment assessment stands at {}% of its base.", if base > 10000.0 { " and press the towns hard for men" } else { "" }, num_to_string(demand / 100.0)), "significant");
    Ok(())
}
pub fn governance_syntax(c: &V) -> bool { (c.is("type", "governance.readiness") || c.is("type", "governance.comitia")) && c.len() == 1 }
pub fn validate_governance_command(w: &V, c: &V) -> R<V> {
    let f = |code: &str, m: &str| Ok(obj! {"ok" => false, "code" => code, "message" => m});
    if !governance_syntax(c) { return f("MALFORMED", "Choose a recognized civic administration action."); }
    if !republican_governance(w) { return f("REVISION", "This campaign retains its original administration rules."); }
    if c.is("type", "governance.comitia") {
        let m = w.get("governance").get("comitia");
        if !m.is("status", "announced") { return f("COMITIA", "No comitia at Rome has been called."); }
        if m.t("funded") { return f("COMITIA", "The town already pays this journey."); }
        if !w.get("authority").t("spend") { return f("AUTHORITY", "Paying voters' journeys requires spending powers."); }
        if w.f("treasury") < COMITIA_COST { return f("RESOURCES", &format!("The journey costs {} coins.", num_to_string(COMITIA_COST))); }
        return Ok(obj! {"ok" => true});
    }
    if !w.get("authority").t("construct") || !w.get("authority").t("spend") { return f("AUTHORITY", "Readiness funding requires civic works and spending powers."); }
    if w.get("governance").f("readinessUntil") > w.f("day") { return f("READINESS", "The funded civic readiness period is already running."); }
    if w.f("treasury") < 40.0 || w.f("grain") < 24.0 || w.f("labor") < 6.0 { return f("RESOURCES", "A civic readiness period needs 40 coins, 24 grain and six local workers."); }
    Ok(obj! {"ok" => true})
}
pub fn execute_governance_command(w: &V, c: &V) -> R<V> {
    let r = validate_governance_command(w, c)?; if !r.t("ok") { return Ok(r); }
    if c.is("type", "governance.comitia") {
        w.add("treasury", -COMITIA_COST); w.get("governance").get("comitia").set("funded", true);
        report(w, "politics", "The town pays the journey to Rome", &format!("{} coins feed and lodge poorer citizens on the road: half as many again will vote.", num_to_string(COMITIA_COST)));
        return Ok(obj! {"ok" => true});
    }
    w.add("treasury", -40.0); release(w, 24.0, "rations"); w.get("governance").set("readinessUntil", w.f("day") + 30.0); refresh(w)?;
    report(w, "administration", "Civic readiness funded", "Six workers maintain the civic register, inspect public stores and coordinate local watch duties for thirty days. Forty coins fund administration; 24 existing public grain reach household stores. This is an abstract civic service, with no battlefield orders.");
    Ok(obj! {"ok" => true})
}
fn rec(v: &V, keys: &str) -> R<()> {
    let mut a: Vec<String> = v.keys().iter().map(|k| k.to_string()).collect(); a.sort_by(|x, y| utf16_cmp(x, y));
    let mut b: Vec<&str> = keys.split(' ').collect(); b.sort_by(|x, y| utf16_cmp(x, y));
    require_state(v.is_obj() && a.join(" ") == b.join(" "), "governance record")
}
pub fn validate_governance(w: &V) -> R<()> {
    if !republican_governance(w) { return require_state(!w.has("governance"), "governance revision"); }
    let g = w.get("governance"); let day = w.f("day"); let i = |v: &V, a: f64, b: f64| v.int_in(a, b);
    rec(&g, "version institution readinessUntil nextCohort cohorts romeDemandBp rome lastRomeYear comitia")?;
    require_state(g.f("version") == 1.0 && g.is("institution", institutional_profile(w)) && i(&g.get("readinessUntil"), 0.0, day + 30.0) && i(&g.get("nextCohort"), 0.0, 1e9), "governance identity")?;
    require_state(g.get("cohorts").is_arr() && g.get("cohorts").len() as f64 == min(40.0, g.f("nextCohort")) && g.get("rome").is_arr() && g.get("rome").len() as f64 == consular_news(w, day), "governance bounds")?;
    let mut ids: Vec<V> = Vec::new(); let mut away = 0.0; let eligible = eligible_groups(w);
    for c in g.get("cohorts").items() {
        rec(&c, "id status depart returns returned count members provisions remaining")?;
        let id = c.sv("id"); let digits = id.strip_prefix("service-").filter(|d| !d.is_empty() && d.bytes().all(|b| b.is_ascii_digit()));
        require_state(c.get("id").is_str() && digits.is_some() && i(&V::Num(digits.unwrap().parse().unwrap_or(f64::NAN)), 0.0, g.f("nextCohort") - 1.0) && !ids.iter().any(|x| x.same(&c.get("id"))), "service identity")?; ids.push(c.get("id"));
        require_state(i(&c.get("depart"), 0.0, day) && c.f("returns") == c.f("depart") + 180.0 && i(&c.get("count"), 1.0, 1e6) && (c.f("provisions") == 0.0 || c.f("provisions") == 200.0) && i(&c.get("remaining"), 0.0, c.f("provisions")), "service accounts")?;
        require_state((c.is("status", "away") || c.is("status", "returned")) && c.get("members").is_arr() && c.get("members").len() > 0 && c.get("members").len() <= 128, "service status")?;
        let mut groups: Vec<V> = Vec::new(); let mut count = 0.0;
        for m in c.get("members").items() {
            rec(&m, "group count")?;
            let gid = m.sv("group"); let ok_id = m.get("group").is_str() && gid.len() > 1 && gid.starts_with('g') && gid[1..].bytes().all(|b| b.is_ascii_digit());
            require_state(ok_id && !groups.iter().any(|x| x.same(&m.get("group"))) && i(&m.get("count"), 1.0, 1e6), "service member")?; groups.push(m.get("group")); count += m.f("count");
            if c.is("status", "away") { let h = w.get("society").get("groups").find(|h| h.get("id").same(&m.get("group"))); require_state(h.truthy() && eligible.iter().any(|e| e.get("id").same(&m.get("group"))) && m.f("count") <= h.f("count"), "service household")?; }
        }
        require_state(count == c.f("count"), "service count")?;
        if c.is("status", "away") {
            away += c.f("count");
            require_state(c.get("returned").is_null() && c.f("returns") > day && c.f("remaining") == c.f("provisions") - floor(c.f("provisions") * (day - c.f("depart")) / 180.0), "service timer")?;
            require_state(w.get("queue").count(|e| e.is("type", "returnLevy") && e.f("day") == c.f("returns")) == 1, "service return event")?;
        } else { require_state(c.get("returned").same(&c.get("returns")) && c.f("returned") <= day && c.f("remaining") == 0.0, "returned service")?; }
    }
    require_state(away == w.f("activeLevy") && g.get("cohorts").count(|c| c.is("status", "away")) <= 1, "tracked active service")?;
    let mut previous = -1.0;
    for r in g.get("rome").items() {
        rec(&r, "year day kind names demandBp influence")?;
        require_state(i(&r.get("day"), 1.0, day) && r.f("day") > previous && consular_year_on(w, r.f("day")) == Some(r.f("year")), "consular calendar")?; previous = r.f("day");
        require_state(["recorded-result", "grounded-play", "counterfactual-play"].contains(&r.get("kind").as_str()) && r.get("kind").is_str() && r.get("names").is_arr() && r.get("names").len() <= 2 && r.get("names").every(|n| n.is_str() && js_len(n.as_str()) < 120) && i(&r.get("influence"), 0.0, 1e9), "consular record")?;
        let (names, kind, demand) = names_for(w, r.f("year"));
        require_state(r.is("kind", kind), "consular evidence mode")?;
        require_state(stringify(&r.get("names")) == stringify(&names) && r.f("demandBp") == demand - if r.f("influence") >= COMITIA_FAVOUR { 1000.0 } else { 0.0 }, "consular names and modeled demand")?;
    }
    let c = g.get("comitia");
    if !c.is_null() {
        rec(&c, "year notice depart election returns status funded members count clients influence")?;
        let (notice, depart, election, returns, _) = comitia_calendar(w, c.f("notice"));
        require_state(c.f("notice") == notice && c.f("depart") == depart && c.f("election") == election && c.f("returns") == returns && consular_year_on(w, election) == Some(c.f("year")) && c.get("funded").is_bool(), "comitia calendar")?;
        let status_ok = if c.is("status", "announced") { day >= notice && day < depart && c.get("members").len() == 0 && c.f("count") == 0.0 && c.f("clients") == 0.0 && c.f("influence") == 0.0 } else if c.is("status", "away") { day >= depart && day < returns } else { c.is("status", "returned") && day >= returns };
        require_state(status_ok, "comitia status")?;
        let members = c.get("members");
        require_state(members.is_arr() && members.len() <= 128 && i(&c.get("count"), 0.0, 1e9) && i(&c.get("clients"), 0.0, c.f("count")) && i(&c.get("influence"), 0.0, CENSUS_CLASSES[0].weight * c.f("count")) && members.items().iter().map(|m| m.f("count")).sum::<f64>() == c.f("count"), "comitia voters")?;
        let mut seen: Vec<V> = Vec::new();
        for m in members.items() {
            rec(&m, "group count")?;
            let gid = m.sv("group"); let ok_id = m.get("group").is_str() && gid.len() > 1 && gid.starts_with('g') && gid[1..].bytes().all(|b| b.is_ascii_digit());
            require_state(ok_id && !seen.iter().any(|x| x.same(&m.get("group"))) && i(&m.get("count"), 1.0, 1e6), "comitia member")?; seen.push(m.get("group"));
        }
    }
    let last = g.get("rome").last();
    require_state(g.get("lastRomeYear").same(&last.get("year").or(V::Null)) && g.f("romeDemandBp") == last.get("demandBp").or_n(10000.0), "consular current assessment")?;
    require_state(match consular_year_at(w, day) { None => g.get("rome").len() == 0, Some(now) => last.truthy() && last.f("year") == now }, "consular news coverage")
}
