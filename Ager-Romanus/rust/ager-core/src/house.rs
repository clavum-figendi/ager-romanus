//! Port of src/house.js (settlementRevision 'settlement-v6'): the governing house and its men, the town's sacred
//! year, and the enrolment of resident foreigners. Same roll keys, order, integer arithmetic and messages as JS.
use crate::civil_calendar::{civil, intercalation_day};
use crate::kernel::roll_n;
use crate::legal_population::legal_populations;
use crate::realm::year_of;
use crate::settlement::sorted_keys;
use crate::settlement_world::bump;
use crate::sim::{report, report_s, require_state};
use crate::society::{actor, change_group_wealth, player_group, reconcile_society};
use crate::towns::town_of;
use crate::town_houses::{town_houses_year, rival_gains, buy_land, tie_house, tie_issue, LAND_LOT, LAND_PRICE, TIE_YEARS, TIE_PRICE};
use crate::value::*;
use crate::{arr, obj};

const YEAR: f64 = 360.0;
const MAJORITY: f64 = 17.0;
const OFFICE_AGE: f64 = 30.0;
const SERVED_AGE: f64 = 20.0;
const SERVICE_YEARS: f64 = 3.0;
const SERVICE_COST: f64 = 150.0;
const DOWRY: f64 = 600.0;
const BRIDE_AGE: f64 = 14.0;
const ADOPTION: f64 = 300.0;
const ALLIANCE_YEARS: f64 = 5.0;
const PER_MAGISTRATUM: f64 = 124.0;
pub const HOUSE_ACTS: [&str; 6] = ["stand", "serve", "wed", "adopt", "buy", "bind"];
const TIES: [&str; 6] = ["head", "wife", "widow", "brother", "son", "daughter"];
const PRAENOMINA: [&str; 10] = ["Marcus", "Lucius", "Gaius", "Quintus", "Publius", "Titus", "Gnaeus", "Aulus", "Sextus", "Decimus"];
const BRIDES: [&str; 4] = ["Caecilia", "Papiria", "Hostilia", "Vibia"];
// A Greek city of Sicily gives each person one name (see house.js for where the names come from).
const GREEK_MEN: [&str; 10] = ["Sthenios", "Herakleios", "Epikrates", "Sopatros", "Dion", "Nymphodoros", "Polemarchos", "Xenon", "Philinos", "Apollonios"];
const GREEK_WOMEN: [&str; 6] = ["Aristokleia", "Nikarete", "Timareta", "Kallisto", "Sosistrata", "Myrto"];
const GREEK_BRIDES: [&str; 4] = ["Damo", "Xenokleia", "Philinna", "Theano"];
/// Whether the town is a Greek city under a Roman governor: its names, gods and feasts are its own.
pub fn greek_city(w: &V) -> bool { crate::republican_governance::institutional_profile(w) == "provincial-city" }
fn brides(w: &V) -> [&'static str; 4] { if greek_city(w) { GREEK_BRIDES } else { BRIDES } }
const ORDINALS: [&str; 6] = ["", " Secunda", " Tertia", " Quarta", " Quinta", " Sexta"];
pub const SACRA: [&str; 3] = ["lean", "customary", "lavish"];
const SACRA_COST: [f64; 3] = [15.0, 20.0, 45.0];
const SACRA_DAYS: f64 = 10.0;
/// (civil month, day, name, the leanest observance that keeps it).
const FERIAE: [(usize, f64, &str, usize); 12] = [
    (0, 1.0, "the Kalends of March", 0), (0, 17.0, "the Liberalia", 2), (1, 19.0, "the Cerialia", 1), (1, 21.0, "the Parilia", 0), (1, 25.0, "the Robigalia", 2), (3, 9.0, "the Vestalia", 1),
    (5, 19.0, "the Vinalia", 2), (5, 21.0, "the Consualia", 1), (7, 11.0, "the Meditrinalia", 1), (9, 17.0, "the Saturnalia", 0), (10, 3.0, "the Compitalia", 2), (11, 23.0, "the Terminalia", 0)];
const ENROL_FEE: f64 = 2.0;

fn fail(code: &str, message: &str) -> Option<V> { Some(obj! {"ok" => false, "code" => code, "message" => message}) }
fn s(n: f64) -> String { num_to_string(n) }
fn realm(w: &V) -> V { w.get("settlement").get("realm") }
fn house(w: &V) -> V { realm(w).get("house") }
fn age(w: &V, m: &V) -> f64 { floor((w.f("day") - m.f("born")) / YEAR) }
fn player(w: &V) -> V { actor(w, &w.get("society").get("player")) }
/// The family's own purse, and a payment out of it.
pub fn purse(w: &V) -> V { player_group(w) }
pub fn pay(w: &V, coins: f64) -> R<()> { change_group_wealth(w, &purse(w).get("id"), -coins) }
fn men(w: &V, h: &V) -> usize { h.get("members").count(|m| m.is("sex", "m") && age(w, m) >= MAJORITY) }
fn member(h: &V, id: &V) -> V { h.get("members").find(|m| m.get("id").same(id)) }
fn influence(w: &V, d: f64) { let rome = realm(w).get("rome"); rome.set("influence", min(100.0, rome.f("influence") + d)); }
pub fn civic_status(w: &V) -> &'static str { if town_of(w).is("profile", "latin-colony") && !realm(w).t("municipium") { "latin" } else { "roman" } }

fn named(w: &V, h: &V, sex: &str) -> String {
    let full = player(w).sv("name"); let parts: Vec<&str> = full.split(' ').collect(); let nomen = parts.get(1).copied().unwrap_or("");
    let members = h.get("members"); let greek = greek_city(w); let daughters = members.count(|m| m.is("tie", "daughter")).min(ORDINALS.len() - 1);
    if sex == "f" { return if greek { GREEK_WOMEN[daughters].to_string() } else { format!("{}{}", nomen.strip_suffix("us").map_or(nomen.to_string(), |stem| format!("{stem}a")), ORDINALS[daughters]) }; }
    let pool = if greek { GREEK_MEN } else { PRAENOMINA };
    let taken: Vec<String> = members.items().iter().map(|m| m.sv("name").split(' ').next().unwrap_or("").to_string()).collect();
    let k = roll_n(w, "house-name", h.f("next"), pool.len() as f64) as usize;
    let order: Vec<&str> = (0..pool.len()).map(|i| pool[(k + i) % pool.len()]).collect();
    let first = order.iter().find(|p| !taken.iter().any(|t| t == *p)).copied().unwrap_or(order[0]);
    if greek { return first.to_string(); }
    [first, nomen, parts.get(2).copied().unwrap_or("")].into_iter().filter(|p| !p.is_empty()).collect::<Vec<_>>().join(" ")
}
fn join(w: &V, h: &V, tie: &str, sex: &str, years: f64, served: bool, name: Option<String>) -> V {
    let name = name.unwrap_or_else(|| named(w, h, sex)); let id = h.f("next"); h.set("next", id + 1.0); let members = h.get("members");
    let m = obj! {"id" => id, "name" => name, "sex" => sex, "born" => w.f("day") - years * YEAR - if years != 0.0 { 40.0 * members.len() as f64 } else { 0.0 }, "tie" => tie, "served" => served, "service" => 0, "terms" => 0, "wed" => ""};
    members.push(m.clone()); m
}
/// A house as the campaign opens: a head of forty, his wife, a younger brother who has served, and three children.
pub fn create_house(w: &V) -> V {
    let h = obj! {"members" => arr![], "next" => 0, "head" => 0, "candidate" => -1, "last" => 0, "citizenship" => civic_status(w), "alliances" => arr![]};
    join(w, &h, "head", "m", 40.0, true, Some(player(w).sv("name").to_string()));
    join(w, &h, "wife", "f", 33.0, false, Some(brides(w)[roll_n(w, "house-bride", 0.0, BRIDES.len() as f64) as usize].to_string()));
    join(w, &h, "brother", "m", 34.0, true, None); join(w, &h, "son", "m", 16.0, false, None); join(w, &h, "daughter", "f", 13.0, false, None); join(w, &h, "son", "m", 6.0, false, None);
    h
}

fn may_stand(w: &V, m: &V) -> bool { m.is("sex", "m") && m.f("service") == 0.0 && (age(w, m) >= OFFICE_AGE || (m.t("served") && age(w, m) >= SERVED_AGE)) }
pub fn standing(h: &V, m: &V) -> f64 { 2.0 * min(4.0, m.f("terms")) + if m.t("served") { 3.0 } else { 0.0 } + if m.get("id").same(&h.get("head")) { 4.0 } else { 0.0 } }
/// Who the house puts forward: the man the player named if he may stand, else the best man who is not seeking to follow himself.
pub fn house_runner(w: &V) -> V {
    let h = house(w); if !h.truthy() { return V::Undef; }
    let mut able: Vec<V> = h.get("members").items().into_iter().filter(|m| may_stand(w, m)).collect();
    if let Some(m) = able.iter().find(|m| m.get("id").same(&h.get("candidate"))) { return m.clone(); }
    let again = |m: &V| if m.get("id").same(&h.get("last")) { 1.0 } else { 0.0 };
    able.sort_by(|a, b| ord(again(a) - again(b)).then(ord(standing(&h, b) - standing(&h, a))).then(ord(a.f("id") - b.f("id"))));
    able.into_iter().next().unwrap_or(V::Undef)
}
pub fn house_allied(w: &V, id: &V) -> bool { let h = house(w); h.truthy() && h.get("alliances").some(|x| x.get("actor").same(id) && x.f("until") > w.f("day")) }
/// Colonies elected two chief magistrates with equal powers: the runner-up at the vote for the town's office sits beside
/// its holder as his colleague (Lex Ursonensis 62; Cicero, De lege agraria 2.93).
fn second_of(w: &V) -> V {
    let s = w.get("society"); if !house(w).truthy() || !s.truthy() { return V::Undef; }
    let primary = s.get("primaryOffice"); let Some(office) = s.get("offices").items().into_iter().find(|o| o.get("id").same(&primary)) else { return V::Undef };
    // Before the first vote the town's founding colleague is the first of the rival houses.
    let Some(poll) = s.get("elections").items().into_iter().filter(|x| x.get("office").same(&office.get("id"))).last() else {
        return if !office.is("holder", "fabia") && s.get("actors").some(|a| a.is("id", "fabia")) { V::from("fabia") } else { V::Undef };
    };
    if !poll.get("winner").same(&office.get("holder")) { return V::Undef; }
    let mut rest: Vec<V> = poll.get("ballots").items().into_iter().filter(|b| !b.get("actor").same(&poll.get("winner"))).collect();
    rest.sort_by(|a, b| ord(b.f("votes") - a.f("votes")).then_with(|| a.sv("actor").cmp(&b.sv("actor"))));
    rest.into_iter().next().map(|b| b.get("actor")).unwrap_or(V::Undef)
}
/// The two magistrates of the town's chief office: its holder and, when there is one, his colleague.
pub fn magistrates(w: &V) -> Vec<V> {
    let s = w.get("society"); let primary = s.get("primaryOffice");
    let Some(office) = s.get("offices").items().into_iter().find(|o| o.get("id").same(&primary)) else { return vec![] };
    let second = second_of(w); let mut out = vec![office.get("holder")]; if second.truthy() { out.push(second); } out
}
/// Whether an actor sits in an office: as its holder or, in the town's chief office, as the colleague.
pub fn sits_in(w: &V, office: &V, id: &V) -> bool { office.get("holder").same(id) || (office.get("id").same(&w.get("society").get("primaryOffice")) && { let c = second_of(w); c.truthy() && c.same(id) }) }
/// The other of the two magistrates, seen from the player.
pub fn colleague_of(w: &V) -> V {
    let s = w.get("society"); let second = second_of(w); if !second.truthy() { return V::Undef; }
    let primary = s.get("primaryOffice");
    let other = if second.same(&s.get("player")) { s.get("offices").items().into_iter().find(|o| o.get("id").same(&primary)).map(|o| o.get("holder")).unwrap_or(V::Undef) } else { second };
    s.get("actors").items().into_iter().find(|a| a.get("id").same(&other)).unwrap_or(V::Undef)
}
/// A colleague who speaks for the commons forbids a rise of more than two points at once, unless married into the house.
pub fn colleague_veto(w: &V, rate: f64) -> V {
    let c = colleague_of(w); if !c.truthy() { return V::Undef; }
    let s = w.get("society"); let primary = s.get("primaryOffice"); let seated = s.get("offices").items().into_iter().find(|o| o.get("id").same(&primary)).map_or(false, |o| sits_in(w, &o, &s.get("player")));
    if seated && !c.get("id").same(&s.get("player")) && rate > w.f("taxRate") + 2.0 && c.get("appeal").f("people") >= 60.0 && !house_allied(w, &c.get("id")) { c } else { V::Undef }
}

/// After the vote for the chief magistracy: the house's man takes his term, and a term completed in a Latin colony makes the house Roman.
pub fn house_election(w: &V, office: &V, served: bool, runner: &V) {
    let h = house(w); let me = w.get("society").get("player"); let won = sits_in(w, office, &me);
    if served && h.is("citizenship", "latin") && year_of(w) <= PER_MAGISTRATUM {
        h.set("citizenship", "roman"); influence(w, 10.0);
        report_s(w, "politics", "Roman citizens by the magistracy", "A man who has held office in a Latin colony becomes a citizen of Rome, and his parents, wife and children with him. Your house may now appeal to the Roman people, and its word weighs more with the senate: influence +10.", "significant");
    }
    if !won { h.set("last", -1.0); }
    if !runner.truthy() || !won { return; }
    runner.add("terms", 1.0); h.set("last", runner.get("id")); player(w).set("name", runner.get("name"));
    if !office.get("holder").same(&me) { report_s(w, "politics", "Second of the two magistrates", &format!("{} comes second at the poll and sits beside {}. The two hold the same powers, and each may check the other.", runner.sv("name"), actor(w, &office.get("holder")).sv("name")), "significant"); }
}

// ── Acts of the house ─────────────────────────────────────────────────────
pub fn house_issue(w: &V, c: &V) -> Option<V> {
    let h = house(w); let m = member(&h, &c.get("member")); let years = if m.truthy() { age(w, &m) } else { 0.0 }; let coins = purse(w).f("wealth"); let me = w.get("society").get("player");
    match c.get("act").as_str() {
        "stand" => if c.f("member") == -1.0 || (m.truthy() && may_stand(w, &m)) { None } else { fail("ELIGIBILITY", &format!("A man stands at {}, or from {} if he has served his campaigns, and not while he is with the army.", s(OFFICE_AGE), s(SERVED_AGE))) },
        "serve" => {
            if !m.truthy() || !m.is("sex", "m") || years < MAJORITY || years >= OFFICE_AGE || m.t("served") || m.f("service") != 0.0 { return fail("ELIGIBILITY", &format!("Only a young man of {} to {} who has not yet served can be sent to the army.", s(MAJORITY), s(OFFICE_AGE - 1.0))); }
            if m.get("id").same(&h.get("last")) { return fail("OFFICE", "He holds the magistracy this year."); }
            if coins < SERVICE_COST { fail("FUNDS", &format!("A horse and arms cost {} coins from the family purse.", s(SERVICE_COST))) } else { None }
        }
        "wed" => {
            let rival = w.get("society").get("actors").find(|a| a.get("id").same(&c.get("house")) && !a.get("id").same(&me) && (a.is("kind", "candidate") || a.is("kind", "elite")));
            if !rival.truthy() { return fail("HOUSE", "Choose one of the town’s other leading houses."); }
            let female = m.is("sex", "f");
            if !m.truthy() || m.get("wed").truthy() || !["son", "daughter", "brother"].contains(&m.get("tie").as_str()) || m.f("service") != 0.0 || years < if female { BRIDE_AGE } else { MAJORITY } { return fail("ELIGIBILITY", &format!("Only an unmarried daughter of {} or more, or an unmarried man of the house who is at home, can be given in marriage.", s(BRIDE_AGE))); }
            if house_allied(w, &rival.get("id")) { return fail("ALLIED", &format!("Your house is already allied to the house of {}.", rival.sv("name"))); }
            if female && coins < DOWRY { fail("FUNDS", &format!("Her dowry is {} coins from the family purse.", s(DOWRY))) } else { None }
        }
        "buy" => if coins < LAND_PRICE { fail("FUNDS", &format!("{} iugera cost {} coins from the family purse.", s(LAND_LOT), s(LAND_PRICE))) } else { None },
        "bind" => match tie_issue(w, c.get("house").as_str(), coins) { Some(why) => fail(if why.starts_with("The loan") { "FUNDS" } else { "HOUSE" }, &why), None => None },
        "adopt" => if men(w, &h) > 1 { fail("HEIRS", "The house already has two grown men.") } else if coins < ADOPTION { fail("FUNDS", &format!("Adopting a grown kinsman costs {} coins from the family purse.", s(ADOPTION))) } else { None },
        _ => fail("MALFORMED", "Unknown act."),
    }
}
pub fn execute_house(w: &V, c: &V) -> R<()> {
    let h = house(w); let m = member(&h, &c.get("member")); let day = w.f("day");
    match c.get("act").as_str() {
        "stand" => {
            h.set("candidate", c.get("member"));
            if m.truthy() { report(w, "politics", &format!("{} will stand", m.sv("name")), "He is the house’s candidate at the next vote."); }
            else { report(w, "politics", "The house will choose its man", "At the next vote the house puts forward whichever of its men stands best."); }
        }
        "serve" => {
            pay(w, SERVICE_COST)?; m.set("service", day + SERVICE_YEARS * YEAR); if h.get("candidate").same(&m.get("id")) { h.set("candidate", -1.0); }
            report(w, "politics", &format!("{} goes to the army", m.sv("name")), &format!("He rides with the cavalry of the allies for {} campaigns. When he comes home he may stand for office before he is {}.", s(SERVICE_YEARS), s(OFFICE_AGE)));
        }
        "wed" => {
            let rival = actor(w, &c.get("house")); let female = m.is("sex", "f");
            let alliances = h.get("alliances").filter(|x| !x.get("actor").same(&rival.get("id"))); alliances.push(obj! {"actor" => rival.get("id"), "until" => day + ALLIANCE_YEARS * YEAR}); h.set("alliances", alliances);
            if female { pay(w, DOWRY)?; h.set("members", h.get("members").filter(|x| !x.get("id").same(&m.get("id")))); } else { pay(w, -DOWRY / 2.0)?; m.set("wed", rival.get("id")); }
            let terms = if female { format!("is given with a dowry of {} coins", s(DOWRY)) } else { format!("takes a bride, who brings {} coins", s(DOWRY / 2.0)) };
            report_s(w, "politics", &format!("A marriage with the house of {}", rival.sv("name")), &format!("{} {}. For {} years {} will not stand against your house.", m.sv("name"), terms, s(ALLIANCE_YEARS), rival.sv("name")), "significant");
        }
        "buy" => {
            pay(w, LAND_PRICE)?; let mine = buy_land(w);
            report(w, "politics", &format!("Your house buys {} iugera", s(LAND_LOT)), &format!("It now holds {} iugera. Land brings clients and the votes of the landed.", s(mine.f("land"))));
        }
        "bind" => {
            pay(w, TIE_PRICE)?; let bound = tie_house(w, c.get("house").as_str());
            report_s(w, "politics", &format!("{} is bound to your house", bound.sv("name")), &format!("A loan of {} coins from your purse, and a place at your table. For {} years his clients and tenants vote for your man.", s(TIE_PRICE), s(TIE_YEARS)), "significant");
        }
        "adopt" => {
            pay(w, ADOPTION)?; let son = join(w, &h, "son", "m", 24.0, true, None);
            report_s(w, "politics", &format!("{} adopted", son.sv("name")), "A grown kinsman who has served takes the family’s name and its gods. He may stand for office.", "significant");
        }
        _ => {}
    }
    Ok(())
}

// ── The house through the years ───────────────────────────────────────────
fn mortality(years: f64, serving: bool) -> f64 { (if years < 5.0 { 60.0 } else if years < 50.0 { 12.0 } else if years < 60.0 { 40.0 } else if years < 70.0 { 80.0 } else { 180.0 }) + if serving { 40.0 } else { 0.0 } }
fn eldest(mut list: Vec<V>) -> V { list.sort_by(|a, b| ord(a.f("born") - b.f("born")).then(ord(a.f("id") - b.f("id")))); list.into_iter().next().unwrap_or(V::Undef) }
fn succeed(w: &V, h: &V) {
    let members = h.get("members");
    let adult = |t: &str| eldest(members.items().into_iter().filter(|m| m.is("sex", "m") && m.is("tie", t) && age(w, m) >= MAJORITY).collect());
    let widow = members.find(|m| m.is("tie", "wife")); let extinct = members.is_empty();
    let mut heir = adult("son");
    if !heir.truthy() { heir = adult("brother"); }
    if !heir.truthy() { heir = widow.clone(); }
    if !heir.truthy() { heir = eldest(members.items()); }
    if !heir.truthy() { heir = join(w, h, "head", "m", OFFICE_AGE, true, None); }
    h.set("head", heir.get("id"));
    let male = heir.is("sex", "m");
    if male {
        heir.set("tie", "head"); if widow.truthy() { widow.set("tie", "widow"); }
        if heir.get("wed").truthy() { join(w, h, "wife", "f", 24.0, false, Some(brides(w)[roll_n(w, "house-bride", heir.f("id"), BRIDES.len() as f64) as usize].to_string())); }
    }
    report_s(w, "politics", &format!("{} heads the house", heir.sv("name")), if extinct { "No one of the old line is left. A cousin from the mother city takes up the name, the land and the clients." }
        else if male { "The masks of the ancestors, the land and the clients pass to him." } else { "Until a son comes of age she holds the house together as its guardians allow." }, "significant");
}
/// Once a year: deaths, a succession, a boy's coming of age, a birth, alliances that have run their course.
pub fn house_year(w: &V) {
    let h = house(w); let day = w.f("day"); let mut orphaned = false;
    for m in h.get("members").items() {
        let years = age(w, &m); let serving = m.f("service") > 0.0;
        if roll_n(w, "house-death", day * 16.0 + m.f("id"), 1000.0) >= mortality(years, serving) { continue; }
        let id = m.get("id");
        h.set("members", h.get("members").filter(|x| !x.get("id").same(&id)));
        if h.get("candidate").same(&id) { h.set("candidate", -1.0); } if h.get("last").same(&id) { h.set("last", -1.0); } if h.get("head").same(&id) { orphaned = true; }
        let text = if serving { "Word comes from the army that he fell on campaign.".to_string() } else { format!("{} was {}. The house keeps nine days of mourning.", if m.is("sex", "m") { "He" } else { "She" }, s(years)) };
        report_s(w, "politics", &format!("{} has died", m.sv("name")), &text, "significant");
    }
    if orphaned { succeed(w, &h); }
    for m in h.get("members").items() { if m.is("sex", "m") && age(w, &m) == MAJORITY && !m.is("tie", "head") { report(w, "politics", &format!("{} comes of age", m.sv("name")), &format!("He lays aside the boy’s toga. He can be sent to the army, or wait until he is {} to stand for office.", s(OFFICE_AGE))); } }
    let members = h.get("members"); let wife = members.find(|m| m.is("tie", "wife")); let head = member(&h, &h.get("head"));
    if wife.truthy() && head.is("sex", "m") && age(w, &wife) <= 42.0 && members.len() < 12 && roll_n(w, "house-birth", day, 100.0) < 16.0 {
        let boy = roll_n(w, "house-child", day, 2.0) != 0.0;
        let child = if boy { join(w, &h, "son", "m", 0.0, false, None) } else { join(w, &h, "daughter", "f", 0.0, false, None) };
        report(w, "politics", &format!("A {} is born to the house", if boy { "son" } else { "daughter" }), &format!("{} is named on the {} day.", child.sv("name"), if boy { "ninth" } else { "eighth" }));
    }
    for x in h.get("alliances").items() { if x.f("until") <= day { report(w, "politics", "A marriage alliance has run its course", &format!("The house of {} is free to stand against yours again.", actor(w, &x.get("actor")).sv("name"))); } }
    h.set("alliances", h.get("alliances").filter(|x| x.f("until") > day));
    town_houses_year(w);
}
/// Each day: a son home from his campaigns. One in six comes back decorated.
pub fn house_day(w: &V) {
    let h = house(w); let day = w.f("day");
    for m in h.get("members").items() {
        if m.f("service") == 0.0 || day < m.f("service") { continue; }
        m.set("service", 0.0); m.set("served", true);
        let decorated = roll_n(w, "house-service", m.f("id"), 6.0) == 0.0; if decorated { m.add("terms", 1.0); influence(w, 3.0); }
        report_s(w, "politics", &format!("{} comes home from the army", m.sv("name")), if decorated { "He was decorated before the legions, and his commander knows his name: influence +3. He may stand for office." } else { "His campaigns are served. He may stand for office." }, "significant");
    }
    if day % 30.0 == 15.0 { rival_moves(w); }
}

// The other houses work for the next vote on their own (mirror of rivalMoves in house.js).
const FACTIONS: [&str; 3] = ["people", "landowners", "priests"];
const RIVAL_MOVES: [(&str, &str, &str); 3] = [("people", "gives a grain dole to his clients", "The commons he feeds will remember it at the vote, and two families become his clients."), ("landowners", "buys out a smallholder", "His house gains 10 iugera, and the landed take note at the vote."), ("priests", "pays for a sacrifice and a banquet for the priests", "The priesthood will remember it at the vote.")];
fn rival_moves(w: &V) {
    let s = w.get("society"); let day = w.f("day"); let primary = s.get("primaryOffice"); let player = s.get("player");
    let seated = s.get("offices").items().into_iter().find(|o| o.get("id").same(&primary)).map_or(false, |o| sits_in(w, &o, &player));
    let actors = s.get("actors").items();
    if day % 360.0 == 15.0 { for a in &actors { let p = a.get("patronage"); for f in FACTIONS { p.set(f, max(0.0, p.f(f) - 2.0)); } } }
    for (i, a) in actors.iter().enumerate() {
        if a.get("id").same(&player) || !(a.is("kind", "candidate") || a.is("kind", "elite")) || roll_n(w, "rival-move", day * 8.0 + i as f64, 100.0) >= 6.0 { continue; }
        if seated && roll_n(w, "rival-charge", day * 8.0 + i as f64, 4.0) == 0.0 {
            let you = actor(w, &player); you.set("legitimacy", max(0.0, you.f("legitimacy") - 2.0));
            report_s(w, "politics", &format!("{} brings a charge against you", a.sv("name")), "He accuses the magistrate of favouring his friends with the town’s contracts. Nothing is proved, but the charge is repeated in the forum: your house’s standing −2.", "info");
            continue;
        }
        let ap = a.get("appeal"); let mut keys = FACTIONS; keys.sort_by(|x, y| ord(ap.f(y) - ap.f(x)).then_with(|| x.cmp(y)));
        let lean = keys[0]; let p = a.get("patronage"); p.set(lean, min(100.0, p.f(lean) + 4.0)); rival_gains(w, &a.get("id"), lean);
        let (_, title, text) = RIVAL_MOVES.iter().find(|m| m.0 == lean).copied().unwrap_or(RIVAL_MOVES[0]);
        report_s(w, "politics", &format!("{} {}", a.sv("name"), title), text, "info");
    }
}

// ── The sacred year ───────────────────────────────────────────────────────
type Feria = (usize, f64, &'static str, usize);
fn feria(w: &V, day: f64) -> Option<&'static Feria> { let c = civil(day, w.f("startYearBCE")); FERIAE.iter().find(|f| f.0 == c.month && f.1 == c.day) }
fn plan(w: &V) -> usize { SACRA.iter().position(|p| realm(w).is("sacra", p)).unwrap_or(0) }
/// Whether the town keeps a feast at public cost on a day: no assembly meets on it.
/// Assemblies meet only on comitial days: not the Kalends, Nones or Ides nor the day after each, not a public feast, not a market day.
pub fn comitial(w: &V, day: f64) -> bool {
    if !realm(w).truthy() { return true; }
    let c = civil(day, w.f("startYearBCE")); let nones = if [0usize, 2, 4, 7].contains(&c.month) { 7.0 } else { 5.0 }; let ides = nones + 8.0;
    ![1.0, 2.0, nones, nones + 1.0, ides, ides + 1.0].contains(&c.day) && feria(w, day).is_none() && day % crate::sim::NUNDINAE != 0.0
}
pub fn feria_on(w: &V, day: f64) -> bool { realm(w).truthy() && !greek_city(w) && feria(w, day).is_some_and(|f| f.3 <= plan(w)) }
fn term_start(w: &V) -> f64 { let so = w.get("society"); so.get("offices").find(|o| o.get("id").same(&so.get("primaryOffice"))).f("termStart") }
pub fn sacra_issue(w: &V) -> Option<V> {
    if !w.get("authority").t("ritual") { fail("AUTHORITY", "Only the sitting magistrate lays the festal days before the council.") }
    else if w.f("day") - term_start(w) > SACRA_DAYS { fail("CALENDAR", &format!("The festal days are fixed within {} days of taking office; this year’s are settled.", s(SACRA_DAYS))) } else { None }
}
pub fn execute_sacra(w: &V, c: &V) {
    realm(w).set("sacra", c.get("plan")); let p = plan(w);
    report(w, "religion", "The festal year is fixed", &format!("The council votes a {} observance: {} feast days at {} coins each.", c.sv("plan"), FERIAE.iter().filter(|f| f.3 <= p).count(), s(SACRA_COST[p])));
}
/// A feast day: the town pays for the sacrifice, or lets it lapse; and the day the pontiffs' extra month begins.
pub fn sacra_day(w: &V) {
    let day = w.f("day"); let start = w.f("startYearBCE"); let p = plan(w);
    if day == intercalation_day(day, start) { report_s(w, "religion", "The pontifices put in a month", &format!("Word from Rome: after the Terminalia a month of 27 days is put in. The year, and the term of every magistrate in it, runs {} days longer.", s(civil(day, start).added)), "significant"); }
    let Some(f) = feria(w, day) else { return; };
    if greek_city(w) { return; } // the Roman feasts are not a Greek city's to keep
    if f.3 > p { if f.3 == 1 { bump(w, &[0.0, 0.0, -1.0]); } return; }
    if w.f("treasury") < SACRA_COST[p] {
        bump(w, &[0.0, 0.0, -2.0]);
        report_s(w, "religion", &format!("T{} unkept", &f.2[1..]), "The treasury could not pay for the victims. The priests warn that the gods keep accounts.", "significant"); return;
    }
    w.add("treasury", -SACRA_COST[p]); w.get("society").get("religion").set("lastRitual", day); if p == 2 { bump(w, &[1.0, 0.0, 1.0]); }
}

// ── Statuses and enrolment ────────────────────────────────────────────────
/// Free resident foreigners of the working households.
pub fn incolae(w: &V) -> V { if legal_populations(w) { w.get("society").get("groups").find(|g| g.f("cohort") == 0.0 && g.is("citizenship", "peregrine") && g.is("legalCondition", "freeborn")) } else { V::Undef } }
fn citizens(w: &V) -> V { w.get("society").get("groups").find(|g| g.f("cohort") == 0.0 && g.is("legalCondition", "freeborn") && !g.is("citizenship", "peregrine")) }
fn enrol_leave(w: &V) -> f64 { if civic_status(w) == "latin" { 4.0 } else { 8.0 } }
pub fn enrol_issue(w: &V, c: &V) -> Option<V> {
    let r = realm(w); let g = incolae(w); let a = w.get("authority"); let count = c.f("count"); let leave = enrol_leave(w);
    if !a.t("tax") { return fail("AUTHORITY", "Only the sitting magistrate keeps the register."); }
    if !g.truthy() || g.f("count") - 1.0 < count { return fail("REGISTER", &format!("There are not {} households of resident foreigners to enrol.", s(count))); }
    if r.get("rome").f("influence") < leave { return fail("INFLUENCE", &format!("The senate’s leave needs {} influence (you have {}).", s(leave), s(r.get("rome").f("influence")))); }
    if !a.t("spend") || w.f("treasury") < count * ENROL_FEE { fail("FUNDS", &format!("Surveying their lots costs {} coins.", s(count * ENROL_FEE))) } else { None }
}
pub fn execute_enrol(w: &V, c: &V) -> R<()> {
    reconcile_society(w)?;
    let r = realm(w); let from = incolae(w); let to = citizens(w); let count = c.f("count");
    for k in ["wealth", "debt", "inventory"] { let share = floor(from.f(k) * count / from.f("count")); from.add(k, -share); to.add(k, share); }
    from.add("count", -count); to.add("count", count);
    r.get("rome").add("influence", -enrol_leave(w)); w.add("treasury", -count * ENROL_FEE); r.add("enrolled", count); bump(w, &[3.0, -2.0, 0.0]);
    report_s(w, "politics", &format!("{} households enrolled", s(count)), &format!("With the senate’s leave they are written into the register as {}: they vote, they are liable for the dilectus, and they draw lots for land. The old colonists grumble.", if civic_status(w) == "latin" { "colonists of Latin right" } else { "Roman citizens of the colony" }), "significant");
    Ok(())
}
/// A law of Rome makes every Latin of the town a Roman citizen and the town a municipium.
pub fn enfranchise(w: &V) {
    let r = realm(w); r.set("municipium", true); r.get("house").set("citizenship", "roman");
    for g in w.get("society").get("groups").items() { if g.is("citizenship", "latin") { g.set("citizenship", "roman"); } }
    let g = w.get("governance"); if g.truthy() { g.set("institution", crate::republican_governance::institutional_profile(w)); }
}

pub fn validate_house(w: &V) -> R<()> {
    let r = realm(w); let h = r.get("house"); let day = w.f("day"); let members = h.get("members").items(); let me = w.get("society").get("player");
    let is_actor = |id: &V| id.is_str() && w.get("society").get("actors").some(|a| a.get("id").same(id));
    require_state(h.is_obj() && sorted_keys(&h) == "alliances,candidate,citizenship,head,last,members,next" && h.get("next").int_in(0.0, 100000.0) && (h.is("citizenship", "latin") || h.is("citizenship", "roman")) && h.get("members").is_arr() && !members.is_empty() && members.len() <= 16, "house record")?;
    require_state(members.iter().enumerate().all(|(i, m)| sorted_keys(m) == "born,id,name,served,service,sex,terms,tie,wed" && m.get("id").int_in(0.0, h.f("next") - 1.0) && (i == 0 || m.f("id") > members[i - 1].f("id")) && m.get("name").is_str() && js_len(m.get("name").as_str()) <= 80
        && (m.is("sex", "m") || m.is("sex", "f")) && m.get("born").is_safe_int() && m.f("born") <= day && m.get("tie").is_str() && TIES.contains(&m.get("tie").as_str()) && m.get("served").is_bool() && m.get("service").int_in(0.0, 1e9) && m.get("terms").int_in(0.0, 1000.0)
        && (m.get("wed").is_str() && m.get("wed").as_str().is_empty() || is_actor(&m.get("wed")))), "house members")?;
    let has = |id: &V| members.iter().any(|m| m.get("id").same(id));
    require_state(has(&h.get("head")) && (h.f("candidate") == -1.0 || has(&h.get("candidate"))) && (h.f("last") == -1.0 || has(&h.get("last"))), "house head and candidate")?;
    let alliances = h.get("alliances").items();
    require_state(h.get("alliances").is_arr() && alliances.len() <= 8 && alliances.iter().enumerate().all(|(i, x)| sorted_keys(x) == "actor,until" && is_actor(&x.get("actor")) && !x.get("actor").same(&me) && x.get("until").int_in(day + 1.0, 1e9) && !alliances[..i].iter().any(|y| y.get("actor").same(&x.get("actor")))), "house alliances")?;
    require_state(r.get("sacra").is_str() && SACRA.contains(&r.get("sacra").as_str()) && r.get("quartered").int_in(0.0, 1e9) && r.get("enrolled").int_in(0.0, 1000000.0) && r.get("municipium").is_bool(), "realm sacra and register")?;
    Ok(())
}
