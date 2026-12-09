//! Port of src/society-religion.js.
use crate::contracts::new_contracts;
use crate::kernel::keyed;
use crate::sim::{report, report_s, visitor_trade};
use crate::society::{failure, group, memory, ok, player_group};
use crate::value::*;
use crate::{arr, obj, throw};
fn network(w: &V, id: &V) -> V { w.get("society").get("religion").get("networks").find(|n| n.get("id").same(id)) }
pub fn create_religion(groups: &V, day: f64) -> V {
    let all = V::arr(groups.items().iter().map(|g| g.get("id")).collect());
    let mk = |id: &str, name: &str, leader: &str, members: V, food: i32, money: i32, days: i32, work: i32, visitors: i32| obj! {"id" => id, "kind" => id, "name" => name, "leader" => leader, "members" => members, "food" => food, "money" => money, "days" => days, "work" => work, "visitors" => visitors};
    let networks = vec![mk("domestic", "Household observances", "aelia", all.shallow(), 12, 8, 1, 4, 0), mk("civic", "Civic gathering", "valeria", all.shallow(), 120, 100, 3, 12, 3),
        mk("sanctuary", "Local sanctuary", "marcius", arr!["g0", "g1", "g3"], 60, 40, 2, 8, 6), mk("association", "Artisan burial and dining association", "terentia", arr!["g1", "g2"], 30, 20, 1, 5, 1)];
    for g in groups.items() { g.set("networks", V::arr(networks.iter().filter(|n| n.get("members").includes(&g.get("id"))).map(|n| n.get("id")).collect())); }
    let calendar = V::arr(networks.iter().enumerate().map(|(i, n)| obj! {"network" => n.get("id"), "day" => [12, 90, 180, 270][i], "enabled" => false, "source" => if i == 1 { "public" } else { "owned" }, "lastYear" => -1}).collect());
    obj! {"networks" => V::arr(networks), "calendar" => calendar, "workUntil" => day, "workLost" => 0, "lastRitual" => -360, "visitors" => arr![], "observables" => arr![]}
}
fn owned_estates(w: &V, g: &V) -> Vec<V> { let tenures = w.get("society").get("tenures"); w.get("estates").items().into_iter().filter(|e| tenures.find(|t| t.get("estate").same(&e.get("id"))).get("owner").same(&g.get("id"))).collect() }
pub fn owned_grain(w: &V, g: &V) -> f64 { g.f("inventory") + owned_estates(w, g).iter().map(|e| e.f("grain")).sum::<f64>() }
fn withdraw(w: &V, source: &str, mut q: f64) -> R<()> {
    if source == "public" { w.add("grain", -q); return Ok(()); }
    let g = player_group(w); let take = min(q, g.f("inventory")); g.add("inventory", -take); q -= take;
    for e in owned_estates(w, &g) { let n = min(q, e.f("grain")); e.add("grain", -n); q -= n; if q == 0.0 { break; } }
    if q != 0.0 { throw!("Private grain overdraft"); }
    Ok(())
}
pub fn validate_religious(w: &V, c: &V) -> R<V> {
    let src = c.get("source");
    if !src.is_str() || !["public", "owned"].contains(&src.as_str()) { return Ok(failure("SOURCE", "Choose public stores or the player family’s owned grain.")); }
    let public = src.str_eq("public"); let a = w.get("authority");
    if public && !a.t("spend") { return Ok(failure("AUTHORITY", "Your office cannot spend public resources.")); }
    let payer = player_group(w);
    if c.is("type", "society.charity") {
        if !group(w, &c.get("group")).truthy() || !int(&c.get("quantity"), 1.0, 1e9) { return Ok(failure("GRAIN", "Choose a real group and a bounded grain quantity.")); }
        if (if public { w.f("grain") } else { owned_grain(w, &payer) }) < c.f("quantity") { return Ok(failure("GRAIN", "The donor does not own enough grain.")); }
        return Ok(ok());
    }
    let n = network(w, &c.get("network"));
    if !n.truthy() { return Ok(failure("NETWORK", "Unknown religious network.")); }
    if public && !a.t("ritual") { return Ok(failure("AUTHORITY", "Your office has no civic ritual powers.")); }
    if c.is("type", "society.calendar") { return Ok(if c.get("enabled").is_bool() { ok() } else { failure("MALFORMED", "Calendar enabled requires a boolean.") }); }
    if w.f("day") - w.get("society").get("religion").f("lastRitual") < 7.0 { return Ok(failure("CALENDAR", "A community gathering was held in the last seven days.")); }
    if !w.get("map").get("tiles").some(|t| { let b = t.get("building"); t.is("owner", "sacred") && b.f("progress") == 100.0 && b.f_or("condition", 100.0) >= 25.0 }) && (n.is("kind", "civic") || n.is("kind", "sanctuary")) { return Ok(failure("SANCTUARY", "The gathering needs a functioning sanctuary.")); }
    if (if public { w.f("grain") } else { owned_grain(w, &payer) }) < n.f("food") || (if public { w.f("treasury") } else { payer.f("wealth") }) < n.f("money") { return Ok(failure("RESOURCES", "Ritual food and service payments must be covered before gathering.")); }
    Ok(ok())
}
fn visitors(w: &V, n: &V, day: f64) -> R<()> {
    if !n.t("visitors") { return Ok(()); }
    let mut neighbors: Vec<V> = w.get("neighbors").items().into_iter().filter(|x| x.f("grain") > 0.0 && x.f("wealth") > 0.0).collect();
    neighbors.sort_by(|a, b| ord(a.f("id") - b.f("id")));
    if neighbors.is_empty() { return Ok(()); }
    let other = neighbors[(keyed(&[w.get("seed"), V::from("visitors"), n.get("id"), V::from(day)]) % neighbors.len() as f64) as usize].clone();
    let buyer = player_group(w);
    let mut quantity = minn(&[other.f("grain"), n.f("visitors") * 4.0, floor(buyer.f("wealth") * 100.0 / max(1.0, other.f("price")))]);
    let mut cost = ceil(quantity * other.f("price") / 100.0);
    let nc = new_contracts(w);
    if nc {
        let trade = if quantity > 0.0 { visitor_trade(w, other.f("id"), quantity, &buyer)? } else { V::Null };
        quantity = trade.get("quantity").or_n(0.0); cost = trade.get("cost").or_n(0.0);
    } else { other.add("grain", -quantity); buyer.add("inventory", quantity); buyer.add("wealth", -cost); other.add("wealth", cost); }
    let s = w.get("society");
    s.get("ledger").add("visitorGrain", quantity); s.get("ledger").add("visitorMoney", cost);
    let relation = s.get("relations").find(|r| r.get("neighbor").same(&other.get("id")));
    relation.set("ritual", clamp(relation.f("ritual") + 4.0, 0.0, 100.0)); relation.set("commerce", clamp(relation.f("commerce") + 2.0, 0.0, 100.0));
    let m = relation.get("memories"); m.push(obj! {"day" => day, "kind" => "visit", "network" => n.get("id"), "grain" => quantity}); if m.len() > 32 { m.shift(); }
    s.get("religion").get("visitors").push(obj! {"neighbor" => other.get("id"), "people" => n.get("visitors"), "arrived" => day, "depart" => day + n.f("days"), "labor" => floor(n.f("visitors") / 2.0)});
    if nc { report(w, "region", "Visitors arrange grain transport", &format!("{} visitors contract {} grain for {} coins including freight; private estate credit waits for convoy arrival. Temporary workers leave after the gathering.", other.sv("name"), num_to_string(quantity), num_to_string(cost))); }
    else { report(w, "region", "Visitors bring grain and labor", &format!("{} visitors exchange {} grain for {} coins; temporary workers leave after the gathering.", other.sv("name"), num_to_string(quantity), num_to_string(cost))); }
    Ok(())
}
fn ritual(w: &V, c: &V) -> R<()> {
    let n = network(w, &c.get("network")); let s = w.get("society"); let r = s.get("religion"); let payer = player_group(w);
    withdraw(w, c.get("source").as_str(), n.f("food"))?;
    if c.is("source", "public") { w.add("treasury", -n.f("money")); w.get("stats").get("grainLedger").add("festivals", n.f("food")); } else { payer.add("wealth", -n.f("money")); }
    s.get("groups").find(|g| g.f("cohort") == 2.0).add("wealth", n.f("money"));
    w.get("stats").add("consumed", n.f("food")); s.get("ledger").add("ritualFood", n.f("food")); s.get("ledger").add("ritualMoney", n.f("money"));
    r.set("lastRitual", w.f("day")); r.set("workUntil", max(r.f("workUntil"), w.f("day") + n.f("days"))); r.add("workLost", n.f("work") * n.f("days")); r.set("activeWork", n.get("work"));
    visitors(w, &n, w.f("day"))?;
    s.set("dailyLaborDelta", -n.f("work") + r.get("visitors").sum(|v| v.f("labor")));
    let priest = s.get("actors").find(|a| a.get("id").same(&n.get("leader"))); priest.set("legitimacy", clamp(priest.f("legitimacy") + 2.0, 0.0, 100.0));
    memory(w, "ritual", &format!("{}: food consumed, services paid and work paused.", n.sv("name")), &[n.get("leader")]);
    report_s(w, "religion", &n.sv("name"), &format!("{} grain consumed; {} paid for services; {} workers pause for {} days.", num_to_string(n.f("food")), num_to_string(n.f("money")), num_to_string(n.f("work")), num_to_string(n.f("days"))), "significant");
    Ok(())
}
pub fn execute_religious(w: &V, c: &V) -> R<()> {
    let s = w.get("society");
    if c.is("type", "society.calendar") {
        let entry = s.get("religion").get("calendar").find(|x| x.get("network").same(&c.get("network"))); entry.set("enabled", c.get("enabled")); entry.set("source", c.get("source"));
        memory(w, "calendar", &format!("{} calendar {}", c.sv("network"), if c.t("enabled") { "funded" } else { "suspended" }), &[]);
        return Ok(());
    }
    if c.is("type", "society.charity") {
        withdraw(w, c.get("source").as_str(), c.f("quantity"))?; group(w, &c.get("group")).add("inventory", c.f("quantity"));
        if c.is("source", "public") { w.get("stats").get("grainLedger").add("releases", c.f("quantity")); }
        s.get("ledger").add("charity", c.f("quantity"));
        memory(w, "charity", &format!("{} existing grain transferred from {}", num_to_string(c.f("quantity")), c.sv("source")), &[c.get("group")]);
        report(w, "religion", "Charitable grain delivered", &format!("{} grain now belongs to {}.", num_to_string(c.f("quantity")), group(w, &c.get("group")).sv("name")));
        return Ok(());
    }
    ritual(w, c)
}
pub fn advance_religion(w: &V, day: f64) -> R<()> {
    let s = w.get("society"); let r = s.get("religion");
    r.set("visitors", r.get("visitors").filter(|v| v.f("depart") > day));
    for entry in r.get("calendar").items() {
        let year = floor((day - 1.0) / 360.0); let date = (day - 1.0) % 360.0 + 1.0;
        if !entry.t("enabled") || entry.f("day") != date || entry.f("lastYear") == year { continue; }
        entry.set("lastYear", year);
        let c = obj! {"type" => "society.ritual", "network" => entry.get("network"), "source" => entry.get("source")};
        let valid = validate_religious(w, &c)?;
        if valid.t("ok") { ritual(w, &c)?; }
        else { memory(w, "ritualDeferred", &format!("{}: {}", entry.sv("network"), valid.sv("message")), &[]); report(w, "religion", "Gathering deferred", &valid.sv("message")); }
    }
    if day % 120.0 == 0.0 {
        let sign = ["an unusual bird flight", "a damaged offering vessel", "distant thunder"][(keyed(&[w.get("seed"), V::from("observable"), V::from(day)]) % 3.0) as usize];
        let obs = r.get("observables"); obs.push(obj! {"day" => day, "source" => "sanctuary attendant", "description" => sign, "interpretations" => arr!["ordinary occurrence", "possible prodigy requiring discussion"]});
        if obs.len() > 24 { obs.shift(); }
        report(w, "religion", "An ambiguous report", &format!("{sign} is reported; witnesses disagree about its meaning. No supernatural outcome is inferred."));
    }
    s.set("dailyLaborDelta", if r.f("workUntil") > day { -r.get("activeWork").or_n(0.0) } else { 0.0 } + r.get("visitors").sum(|v| v.f("labor")));
    Ok(())
}
