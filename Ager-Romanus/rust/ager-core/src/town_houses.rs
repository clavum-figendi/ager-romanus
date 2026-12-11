//! Port of src/town-houses.js: the town's leading houses, their land, clients, priesthoods, patrons and trades, and
//! how their lines go on, are adopted into, or die out. Same roll keys, order, integer arithmetic and messages as JS.
use crate::kernel::roll_n;
use crate::sim::{report, report_s, require_state};
use crate::towns::houses_for;
use crate::value::*;
use crate::obj;

const YEAR: f64 = 360.0;
const TRADES: [&str; 9] = ["grain", "wine", "oil", "wool", "cloth", "amphorae", "fish", "salt", "iron"];
const PRIESTHOODS: [&str; 3] = ["", "pontifex", "augur"];
const ORIGINS: [&str; 3] = ["colonist", "native", "freedman"];
const PATRONS: [&str; 10] = ["Cornelius", "Fabius", "Claudius", "Aemilius", "Fulvius", "Sempronius", "Valerius", "Caecilius", "Licinius", "Domitius"];
pub const LAND_LOT: f64 = 10.0;
pub const LAND_PRICE: f64 = 150.0;
pub const TIE_YEARS: f64 = 5.0;
pub const TIE_PRICE: f64 = 180.0;
const PRAENOMINA: [&str; 10] = ["Marcus", "Lucius", "Gaius", "Quintus", "Publius", "Titus", "Gnaeus", "Aulus", "Sextus", "Decimus"];
const NOMINA: [&str; 12] = ["Vibius", "Pacuvius", "Herennius", "Cluvius", "Seius", "Lollius", "Mamilius", "Salvius", "Trebius", "Veturius", "Allius", "Numisius"];
const GREEK: [&str; 8] = ["Philinus", "Eros", "Hilarus", "Antiochus", "Diodotus", "Pamphilus", "Hermes", "Philargyrus"];
const SEAPORTS: [&str; 6] = ["corinth-44", "puteoli-194", "brundisium-244", "aquileia-181", "narbo-118", "carteia-171"];
const FREED_TRADES: [&str; 4] = ["wine", "oil", "cloth", "amphorae"];
const PRIESTS_AT_START: [&str; 6] = ["pontifex", "", "augur", "", "pontifex", ""];

fn age(w: &V, born: f64) -> f64 { floor((w.f("day") - born) / YEAR) }
fn word(name: &str, i: usize) -> String { name.split(' ').nth(i).unwrap_or("").to_string() }
fn rest(name: &str) -> String { name.split(' ').skip(1).collect::<Vec<_>>().join(" ") }
fn death(a: f64) -> f64 { if a < 50.0 { 12.0 } else if a < 60.0 { 40.0 } else if a < 70.0 { 80.0 } else { 180.0 } }
pub fn houses(w: &V) -> V { w.get("settlement").get("realm").get("houses") }
fn of_actor(w: &V, actor: &V) -> V { let l = houses(w); if l.is_arr() { l.find(|h| h.get("actor").same(actor)) } else { V::Undef } }
fn actor_named(w: &V, id: &V) -> V { w.get("society").get("actors").find(|a| a.get("id").same(id)) }

fn house(w: &V, id: f64, name: &str, trade: &str, origin: &str, born: f64) -> V {
    obj! {"id" => id, "actor" => "", "backs" => -1.0, "bound" => 0.0, "name" => name, "born" => born, "heir" => -1.0, "land" => 60.0 + roll_n(w, "house-land", id, 60.0), "clients" => 4.0 + roll_n(w, "house-clients", id, 8.0),
        "priest" => "", "patron" => PATRONS[roll_n(w, "house-patron", id, PATRONS.len() as f64) as usize], "trade" => trade, "origin" => origin, "risen" => w.f("day")}
}
/// The houses as the campaign opens: the campaign's six (towns.js) and yours.
pub fn create_town_houses(w: &V) -> V {
    let s = w.get("society"); let seats = ["fabia", "junius", "terentia"]; let day = w.f("day");
    let list: Vec<V> = houses_for(w).into_iter().enumerate().map(|(i, t)| {
        let fi = i as f64; let a = 30.0 + roll_n(w, "house-age", fi, 31.0); let born = day - a * YEAR;
        let h = house(w, fi, t.at(0).as_str(), t.at(1).as_str(), t.at(2).as_str(), born);
        h.set("actor", seats.get(i).copied().unwrap_or("")); h.set("land", 100.0 + roll_n(w, "house-land", fi, 201.0)); h.set("clients", 8.0 + roll_n(w, "house-clients", fi, 25.0)); h.set("priest", PRIESTS_AT_START[i]); h.set("risen", 0.0);
        if a >= 38.0 && roll_n(w, "house-heir", fi, 4.0) != 0.0 { h.set("heir", born + (22.0 + roll_n(w, "house-heir-age", fi, 14.0)) * YEAR); }
        h
    }).collect();
    // The rivals bear their houses' names (a registry town's were given with the society).
    for h in &list { if h.get("actor").truthy() { actor_named(w, &h.get("actor")).set("name", h.get("name")); } }
    let n = list.len() as f64; let player = s.get("player");
    let mut all = list;
    all.push(obj! {"id" => n, "actor" => player.clone(), "backs" => -1.0, "bound" => 0.0, "name" => actor_named(w, &player).get("name"), "born" => 0.0, "heir" => -1.0, "land" => 240.0, "clients" => 24.0, "priest" => "",
        "patron" => PATRONS[roll_n(w, "house-patron", n, PATRONS.len() as f64) as usize], "trade" => "grain", "origin" => "colonist", "risen" => 0.0});
    let all = V::arr(all); follow(w, &all);
    all
}
/// How near two houses stand to one another.
fn nearness(a: &V, b: &V) -> f64 {
    let same = |k: &str| a.get(k).same(&b.get(k));
    (if same("patron") { 4.0 } else { 0.0 }) + (if same("trade") { 2.0 } else { 0.0 }) + (if same("origin") { 1.0 } else { 0.0 }) + (if !a.sv("priest").is_empty() && !b.sv("priest").is_empty() { 1.0 } else { 0.0 })
}
/// Each house that does not stand chooses whom it follows; one bound by a loan keeps to your house until the term is out. Returns those that changed.
fn follow(w: &V, list: &V) -> Vec<(V, V)> {
    let items = list.items(); let standing: Vec<&V> = items.iter().filter(|h| !h.sv("actor").is_empty()).collect(); let day = w.f("day"); let mut moved = Vec::new();
    for h in &items {
        if !h.sv("actor").is_empty() { h.set("backs", -1.0); h.set("bound", 0.0); continue; }
        if day < h.f("bound") { continue; }
        let mut chosen = standing[0]; let mut best = -1.0;
        for c in &standing { let score = nearness(h, c) * 8.0 + floor(c.f("clients") / 20.0) + floor(c.f("land") / 200.0); if score > best { best = score; chosen = c; } }
        if h.f("backs") != chosen.f("id") { h.set("backs", chosen.f("id")); h.set("bound", 0.0); moved.push((h.clone(), chosen.clone())); }
    }
    moved
}
/// Votes a house's followers bring it.
fn follower_votes(w: &V, h: &V) -> f64 { let id = h.f("id"); houses(w).items().iter().filter(|f| f.f("backs") == id).map(|f| floor(f.f("clients") / 3.0) + floor(f.f("land") / 80.0)).sum() }
fn council_house(w: &V, id: &str) -> V { houses(w).find(|x| num_to_string(x.f("id")) == id && x.sv("actor").is_empty()) }
pub fn tie_issue(w: &V, id: &str, coins: f64) -> Option<String> {
    let h = council_house(w, id); let you = of_actor(w, &w.get("society").get("player"));
    if !h.truthy() { return Some("Choose a house of the council that does not itself stand for office.".into()); }
    if h.f("backs") == you.f("id") && w.f("day") < h.f("bound") { return Some(format!("The house of {} is already bound to yours.", word(&h.sv("name"), 1))); }
    if coins < TIE_PRICE { Some(format!("The loan is {} coins from the family purse.", num_to_string(TIE_PRICE))) } else { None }
}
/// A loan binds a council house to yours.
pub fn tie_house(w: &V, id: &str) -> V { let h = council_house(w, id); h.set("backs", of_actor(w, &w.get("society").get("player")).f("id")); h.set("bound", w.f("day") + TIE_YEARS * YEAR); h }
/// Votes a house brings its man at the poll: its clients, its land, a priesthood, and a patron who is consul this year.
pub fn house_votes(w: &V, actor: &V) -> f64 {
    let h = of_actor(w, actor); if !h.truthy() { return 0.0; }
    let year = w.f("startYearBCE") - floor(w.f("day") / YEAR);
    let consuls = if w.is("historyMode", "counterfactual") { V::Undef } else { crate::data::get("FASTI").get(&num_to_string(year)) };
    let patron = h.sv("patron").to_string(); let consul = consuls.is_arr() && consuls.items().iter().any(|c| c.as_str().split(' ').any(|p| p == patron));
    floor(h.f("clients") / 2.0) + floor(h.f("land") / 40.0) + if h.sv("priest").is_empty() { 0.0 } else { 6.0 } + if consul { 8.0 } else { 0.0 } + follower_votes(w, &h)
}
/// A rival's monthly work for the vote: land bought from smallholders, or new clients fed.
pub fn rival_gains(w: &V, actor: &V, lean: &str) {
    let h = of_actor(w, actor); if !h.truthy() { return; }
    if lean == "landowners" { h.set("land", min(4000.0, h.f("land") + LAND_LOT)); } else if lean == "people" { h.set("clients", min(400.0, h.f("clients") + 2.0)); }
}
pub fn buy_land(w: &V) -> V { let h = of_actor(w, &w.get("society").get("player")); h.set("land", min(4000.0, h.f("land") + LAND_LOT)); h }

fn coopt(w: &V, office: &str) {
    let list = houses(w); let you = of_actor(w, &w.get("society").get("player"));
    let priests = w.get("factions").find(|f| f.is("id", "priests")); let support = if priests.truthy() { priests.f("support") } else { 0.0 };
    let chosen = if you.sv("priest").is_empty() && support >= 60.0 { you.clone() } else {
        let mut c: Vec<V> = list.items().into_iter().filter(|h| h.sv("priest").is_empty() && !h.get("id").same(&you.get("id"))).collect();
        c.sort_by(|a, b| ord(b.f("land") + b.f("clients") * 10.0 - a.f("land") - a.f("clients") * 10.0).then(ord(a.f("id") - b.f("id"))));
        match c.into_iter().next() { Some(h) => h, None => return }
    };
    chosen.set("priest", office); let mine = chosen.get("id").same(&you.get("id"));
    report_s(w, "religion", &format!("{} is co-opted {}", chosen.sv("name"), if office == "augur" { "augur" } else { "pontifex" }),
        if mine { "The college chooses the head of your house to fill the vacant place. He will sit with the priests for life." } else { "The college fills the vacant place from another house." }, if mine { "significant" } else { "info" });
}
/// Once a year, with your own house: deaths, heirs, adoptions, lines that end and new men who rise, and the year's trade.
pub fn town_houses_year(w: &V) {
    let list = houses(w); let s = w.get("society"); let player = s.get("player"); let you = of_actor(w, &player); let day = w.f("day");
    you.set("name", actor_named(w, &player).get("name")); you.set("clients", min(400.0, you.f("clients") + floor(you.f("land") / 150.0)));
    let scenario = w.get("options").sv("scenario").to_string();
    for h in list.items() {
        if h.get("id").same(&you.get("id")) { continue; }
        let key = day * 8.0 + h.f("id"); let trade = h.sv("trade").to_string();
        let stock = match trade.as_str() { "grain" => w.f("grain"), "iron" => w.f("iron"), t => { let v = w.get("inventory").get(t); if v.truthy() { v.n() } else { 0.0 } } };
        let good = stock >= 20.0;
        h.set("land", min(4000.0, h.f("land") + if good { 6.0 } else { 2.0 })); h.set("clients", min(400.0, h.f("clients") + if good { 1.0 } else { 0.0 }));
        let a = age(w, h.f("born"));
        if h.f("heir") < 0.0 && a >= 22.0 && a <= 55.0 && roll_n(w, "house-son", key, 100.0) < 10.0 { h.set("heir", day); }
        if roll_n(w, "house-head", key, 1000.0) >= death(age(w, h.f("born"))) { continue; }
        let old = h.sv("name").to_string(); let priest = h.sv("priest").to_string(); let praenomen = PRAENOMINA[roll_n(w, "house-praenomen", key, PRAENOMINA.len() as f64) as usize];
        let mut alive = true;
        if h.f("heir") >= 0.0 {
            h.set("name", format!("{} {}", praenomen, rest(&old))); h.set("born", h.f("heir")); h.set("heir", -1.0); h.set("priest", "");
            report(w, "politics", &format!("{} has died", old), &format!("{}, his son, heads the house{}.", h.sv("name"), if age(w, h.f("born")) < 17.0 { ", with guardians until he comes of age" } else { "" }));
        } else if roll_n(w, "house-adopt", key, 2.0) != 0.0 {
            let items = list.items(); let other = |x: &V| !x.get("id").same(&h.get("id")) && !x.get("id").same(&you.get("id"));
            let from = items.iter().find(|x| other(x) && x.f("heir") >= 0.0).or_else(|| items.iter().find(|x| other(x))).cloned().unwrap();
            let fnomen = word(&from.sv("name"), 1); let adopted = match fnomen.strip_suffix("ius") { Some(r) => format!("{}ianus", r), None => fnomen.clone() };
            h.set("name", format!("{} {} {}", praenomen, word(&old, 1), adopted)); h.set("born", day - (25.0 + roll_n(w, "house-adopt-age", key, 11.0)) * YEAR); h.set("priest", "");
            report(w, "politics", &format!("{} has died", old), &format!("He leaves no son. A grown man of the {} family is adopted into the house and takes its name: {}.", fnomen, h.sv("name")));
        } else {
            alive = false;
            let mut others: Vec<V> = list.items().into_iter().filter(|x| !x.get("id").same(&h.get("id"))).collect();
            others.sort_by(|a, b| ord(b.f("land") - a.f("land")).then(ord(a.f("id") - b.f("id"))));
            let buyer = others[0].clone(); let seat = h.get("actor");
            buyer.set("land", min(4000.0, buyer.f("land") + floor(h.f("land") / 2.0)));
            let freed = roll_n(w, "house-new", key, 10.0) < if SEAPORTS.contains(&scenario.as_str()) { 6.0 } else { 2.0 };
            let taken: Vec<String> = list.items().iter().map(|x| word(&x.sv("name"), 1)).collect(); let k = roll_n(w, "house-nomen", key, NOMINA.len() as f64) as usize;
            let fresh = NOMINA[(0..NOMINA.len()).map(|i| (k + i) % NOMINA.len()).find(|&i| !taken.iter().any(|t| t == NOMINA[i])).unwrap_or(k)];
            let name = if freed { format!("{} {} {}", word(&old, 0), word(&old, 1), GREEK[roll_n(w, "house-greek", key, GREEK.len() as f64) as usize]) } else { format!("{} {}", praenomen, fresh) };
            let id = list.items().iter().map(|x| x.f("id")).fold(f64::MIN, f64::max) + 1.0;
            let trade_new = if freed { FREED_TRADES[roll_n(w, "house-trade", key, 4.0) as usize].to_string() } else { trade.clone() };
            let rise = house(w, id, &name, &trade_new, if freed { "freedman" } else { "colonist" }, day - (35.0 + roll_n(w, "house-new-age", key, 16.0)) * YEAR);
            let at = list.items().iter().position(|x| x.get("id").same(&h.get("id"))).unwrap(); list.splice(at as i64, 1, vec![rise]);
            report_s(w, "politics", &format!("The house of {} dies out", old), &format!("{} leaves no heir. {} buys half the land. {}{} takes its place in the council.", old, buyer.sv("name"), name, if freed { ", freed by the old house and grown rich in trade," } else { ", a new man," }), "significant");
            if seat.truthy() && !seat.as_str().is_empty() {
                let mut free: Vec<V> = list.items().into_iter().filter(|x| x.sv("actor").is_empty() && !x.get("id").same(&you.get("id"))).collect();
                free.sort_by(|a, b| ord(b.f("land") + b.f("clients") * 40.0 - a.f("land") - a.f("clients") * 40.0).then(ord(a.f("id") - b.f("id"))));
                let next = free[0].clone(); next.set("actor", seat.clone()); actor_named(w, &seat).set("name", next.get("name"));
                report_s(w, "politics", &format!("{} stands among the candidates", next.sv("name")), &format!("With the old house gone, the house of {} takes its place among those who stand for the magistracy.", word(&next.sv("name"), 1)), "significant");
            }
        }
        if alive && !h.sv("actor").is_empty() { actor_named(w, &h.get("actor")).set("name", h.get("name")); }
        if !priest.is_empty() { coopt(w, &priest); }
    }
    for (h, chosen) in follow(w, &list) {
        let mine = chosen.get("id").same(&you.get("id"));
        report_s(w, "politics", &format!("{} follows {}", h.sv("name"), if mine { "your house".to_string() } else { chosen.sv("name").to_string() }),
            &format!("The house of {} will bring its clients to the poll for {}.", word(&h.sv("name"), 1), if mine { "your man".to_string() } else { format!("the house of {}", word(&chosen.sv("name"), 1)) }), if mine { "significant" } else { "info" });
    }
}
pub fn validate_town_houses(w: &V) -> R<()> {
    let list = houses(w); let s = w.get("society"); let day = w.f("day"); let expected = houses_for(w).len() + 1;
    let is_actor = |id: &V| s.get("actors").some(|a| a.get("id").same(id));
    require_state(list.is_arr() && list.len() == expected && list.items().iter().all(|h| crate::settlement::sorted_keys(h) == "actor,backs,born,bound,clients,heir,id,land,name,origin,patron,priest,risen,trade"
        && h.get("bound").is_safe_int() && h.f("bound") >= 0.0 && (if h.sv("actor").is_empty() { list.some(|x| !x.sv("actor").is_empty() && x.f("id") == h.f("backs")) } else { h.f("backs") == -1.0 && h.f("bound") == 0.0 })
        && h.get("id").int_in(0.0, 1e9) && h.get("name").is_str() && h.sv("name").chars().count() <= 60 && h.get("born").is_safe_int() && h.f("born") <= day && h.get("heir").is_safe_int() && h.f("heir") <= day
        && h.get("land").int_in(0.0, 4000.0) && h.get("clients").int_in(0.0, 400.0) && PRIESTHOODS.contains(&&*h.sv("priest")) && PATRONS.contains(&&*h.sv("patron"))
        && TRADES.contains(&&*h.sv("trade")) && ORIGINS.contains(&&*h.sv("origin")) && h.get("risen").int_in(0.0, day) && h.get("actor").is_str() && (h.sv("actor").is_empty() || is_actor(&h.get("actor")))), "town houses")?;
    let items = list.items(); let ids: std::collections::BTreeSet<String> = items.iter().map(|h| num_to_string(h.f("id"))).collect();
    let seated: Vec<String> = items.iter().filter(|h| !h.sv("actor").is_empty()).map(|h| h.sv("actor").to_string()).collect(); let unique: std::collections::BTreeSet<&String> = seated.iter().collect();
    require_state(ids.len() == items.len() && unique.len() == seated.len() && items.iter().any(|h| h.get("actor").same(&s.get("player"))), "town house seats")
}
