//! Port of src/society-food.js (contracts-v1 household food market).
use crate::legal_population::legal_populations;
use crate::sim::{buy_food, report, report_s};
use crate::society::{advance_society, allocate, publish_society, reconcile_society};
use crate::town_supply::{supply_fault, town_supply};
use crate::value::*;
use crate::{arr, obj};
/// Monthly earnings per hundred households: labourers, smallholders, artisans, landed (society-food.js).
const WAGES: [f64; 4] = [420.0, 200.0, 500.0, 400.0];
/// Share of the labourers' wage paid by the landed who hire them.
const HIRED: f64 = 70.0;
/// Cash a household keeps in hand, by stratum, before it spends.
const RESERVE: [f64; 4] = [12.0, 20.0, 60.0, 400.0];
const CUT: &str = "Bread is not reaching the table";
pub fn household_food_market(w: &V, markets: f64, well: f64) -> R<()> {
    reconcile_society(w)?;
    let supply = town_supply(w); let share = supply.as_ref().map_or(100.0, |s| s.share); let water = supply.as_ref().map_or(well != 0.0, |s| s.water == 100.0);
    if let Some(s) = supply.as_ref().filter(|s| s.share < 100.0) {
        if !w.get("events").some(|e| e.is("title", CUT) && w.f("day") - e.f("day") < 90.0) { report_s(w, "economy", CUT, &format!("{} Homes get {}% of the usual bread.", supply_fault(s), num_to_string(share)), "urgent"); }
    }
    let groups = w.get("society").get("groups"); let settlements = arr![]; let lp = legal_populations(w);
    let creditor = groups.find(|g| g.f("cohort") == 3.0);
    let options = w.get("options");
    let lean = crate::sim::district_size(w) > 0.0 && !options.is("difficulty", "easy") && (30.0..=120.0).contains(&(w.f("day") % 360.0));
    let updated = options.is("fiscalRevision", "upkeep-v2");
    let provincial = updated && options.is("scenario", crate::provincial_scenario::SICILY_ID);
    let prior = w.get("stats").f("taxCollected");
    for c in w.get("cohorts").items() {
        let gs: Vec<V> = groups.items().into_iter().filter(|g| g.get("cohort").same(&c.get("id"))).collect();
        let (count, id) = (c.f("count"), c.f("id"));
        let pay = if lean && id == 0.0 { if options.is("difficulty", "hard") { 160.0 } else { 200.0 } } else { WAGES[id as usize] };
        let wage = floor(count * pay * if id == 0.0 && markets != 0.0 { 110.0 } else { 100.0 } / 10000.0);
        let counts: Vec<f64> = gs.iter().map(|g| g.f("count")).collect();
        let earned = floor(wage * max(50.0, 100.0 - floor(w.f("activeLevy") * 100.0 / max(1.0, w.f("baseLabor")))) / 100.0);
        let wages = allocate(earned, &counts);
        // The landed hire most of the labourers' days: that part of the wage comes out of their purse.
        if id == 0.0 && creditor.truthy() { let hired = min(creditor.f("wealth"), floor(earned * HIRED / 100.0)); creditor.add("wealth", -hired); }
        let dues = allocate(floor(count * w.f("taxRate") / 20.0), &counts);
        for (i, g) in gs.iter().enumerate() {
            let mut earned = wages[i];
            if lp && g.is("legalCondition", "enslaved") { let transferred = earned - floor(earned / 5.0); groups.find(|x| x.get("id").same(&g.get("controller"))).add("wealth", transferred); earned -= transferred; }
            g.add("wealth", earned); let tax = min(g.f("wealth"), dues[i]); g.add("wealth", -tax); w.add("treasury", tax); w.get("stats").add("taxCollected", tax);
        }
    }
    if provincial {
        let share = floor(w.get("stats").f("taxCollected") / 2.0) - floor(prior / 2.0);
        w.add("treasury", -share);
    }
    publish_society(w);
    advance_society(w)?;
    let relief = updated && w.t("ration") && w.f("grain") > 0.0;
    if !updated && w.t("ration") && w.f("grain") > 0.0 {
        let q = min(w.f("grain"), w.f("population") * 2.0);
        let poor: Vec<V> = groups.items().into_iter().filter(|g| g.f("count") > 0.0 && g.f("wealth") < g.f("count") * 20.0).collect();
        let eligible = if poor.is_empty() { groups.items() } else { poor };
        let shares = allocate(q, &eligible.iter().map(|g| g.f("count")).collect::<Vec<_>>());
        for (i, g) in eligible.iter().enumerate() { g.add("inventory", shares[i]); }
        w.add("grain", -q); w.get("stats").get("grainLedger").add("rations", q);
        report(w, "economy", "Grain reaches households", &format!("{} units transferred from the public reserve.", num_to_string(q)));
    }
    let mut bids = groups.items();
    bids.sort_by(|a, b| {
        let aa = a.f("wealth") as i128 * max(1.0, b.f("count")) as i128; let bb = b.f("wealth") as i128 * max(1.0, a.f("count")) as i128;
        if aa == bb { ord(locale_cmp(&a.sv("id"), &b.sv("id"))) } else if aa > bb { std::cmp::Ordering::Less } else { std::cmp::Ordering::Greater }
    });
    let stock = || w.get("estates").sum(|e| max(0.0, e.f("grain") - e.f("seed")));
    let price = w.f("price");
    let mut meals = Vec::with_capacity(bids.len());
    for g in bids {
        let need = g.f("count") * 3.0; let mut fed = min(need, g.f("inventory")); g.add("inventory", -fed);
        let missing = min(need - fed, floor(need * share / 100.0));
        let enslaved = lp && g.is("legalCondition", "enslaved");
        if enslaved { let controller = groups.find(|x| x.get("id").same(&g.get("controller"))); let q = min(controller.f("wealth"), max(0.0, ceil(min(missing, stock()) * price / 100.0) - g.f("wealth"))); controller.add("wealth", -q); g.add("wealth", q); }
        let mut purchase = minn(&[missing, floor(g.f("wealth") * 100.0 / price), stock()]); let mut borrowed = 0.0;
        let is_creditor = g.same(&creditor);
        if purchase < missing && stock() > purchase && !is_creditor && !enslaved {
            borrowed = minn(&[ceil((missing - purchase) * price / 100.0), max(0.0, g.f("count") * (if lean { 2.0 } else { 8.0 }) - g.f("debt")), creditor.f("wealth")]);
            creditor.add("wealth", -borrowed); g.add("wealth", borrowed); g.add("debt", borrowed);
            purchase = minn(&[missing, floor(g.f("wealth") * 100.0 / price), stock()]);
        }
        fed += buy_food(w, &g, purchase, &settlements)?;
        let claims: f64 = w.get("society").get("loans").items().iter().filter(|l| l.get("borrower").same(&g.get("id")) && !l.is("status", "paid")).map(|l| l.f("principal")).sum();
        let unsecured = max(0.0, g.f("debt") - claims);
        if unsecured != 0.0 && g.f("wealth") > g.f("count") * 5.0 && !is_creditor && !enslaved { let pay = min(unsecured, floor(g.f("wealth") / 10.0)); g.add("wealth", -pay); g.add("debt", -pay); creditor.add("wealth", pay); }
        if unsecured != 0.0 { g.add("debt", min(floor(unsecured / 100.0), max(0.0, g.f("count") * 32.0 - g.f("debt")))); }
        meals.push((g, need, fed, purchase, borrowed, enslaved));
    }
    // Allocate against gaps in market order, matching JS remainder ties.
    if relief {
        let gaps: Vec<f64> = meals.iter().map(|m| m.1 - m.2).collect();
        let q = minn(&[w.f("grain"), w.f("population") * 2.0, gaps.iter().sum()]);
        if q > 0.0 {
            for (meal, share) in meals.iter_mut().zip(allocate(q, &gaps)) { meal.2 += share; }
            w.add("grain", -q);
            w.get("stats").get("grainLedger").add("rations", q);
            report(w, "economy", "Grain reaches households", &format!("{} units transferred from the public reserve.", num_to_string(q)));
        }
    }
    for (g, need, fed, purchase, borrowed, enslaved) in meals {
        w.get("stats").add("consumed", fed);
        let access = if need != 0.0 { floor(fed * 100.0 / need) } else { 100.0 };
        g.set("food", floor((g.f("food") + access * 2.0) / 3.0)); g.set("hungryMonths", if access < 85.0 { g.f("hungryMonths") + 1.0 } else { 0.0 });
        g.set("lastMarket", obj! {"day" => w.f("day"), "need" => need, "purchased" => purchase, "consumed" => fed, "borrowed" => borrowed, "access" => access});
        g.set("health", clamp(g.f("health") + if g.f("food") >= 85.0 { 1.0 } else if g.f("food") >= 70.0 { -1.0 } else { -3.0 } + if water { 1.0 } else { -2.0 }, 10.0, 100.0));
        if g.f("food") < 35.0 && g.f("count") > 5.0 && !enslaved { let leaving = max(1.0, floor(g.f("count") / 100.0)); g.add("count", -leaving); report_s(w, "population", "Households leave", &format!("Persistent hunger drives {} residents away from {}.", num_to_string(leaving), g.sv("name")), "urgent"); }
    }
    for s in settlements.items() { groups.find(|g| g.get("id").same(&s.get("owner"))).add("wealth", s.f("cost")); }
    // What a household holds beyond a few months' needs it spends: a fifth of the excess, half with the craftsmen
    // (the craftsmen spend theirs with the landed), half on goods from outside.
    let artisans = groups.find(|g| g.f("cohort") == 2.0);
    for g in groups.items() {
        if lp && g.is("legalCondition", "enslaved") { continue; }
        let spare = g.f("wealth") - g.f("count") * RESERVE[g.f("cohort") as usize]; if spare < 5.0 { continue; }
        let spent = floor(spare / 5.0); let to = if g.f("cohort") == 2.0 { creditor.clone() } else { artisans.clone() }; g.add("wealth", -spent);
        let local = if to.truthy() && !to.get("id").same(&g.get("id")) { floor(spent / 2.0) } else { 0.0 };
        if local != 0.0 { to.add("wealth", local); } w.get("stats").add("householdImports", spent - local);
    }
    publish_society(w);
    w.set("health", floor(w.get("cohorts").sum(|c| c.f("health") * c.f("count")) / max(1.0, w.f("population"))));
    Ok(())
}
