//! Port of src/provincial-scenario.js (runtime part).
use crate::obj;
use crate::value::*;
pub const SICILY_ID: &str = "sicily-agyrium";
pub fn provincial_duty(w: &V) -> V {
    let year = floor(w.f("day") / 360.0);
    let shipments: Vec<V> = w.path(&["logistics", "shipments"]).items().into_iter().filter(|s| !s.is("purpose", "aid") && s.is("commodity", "grain") && s.is("to", "n3") && floor(s.f("depart") / 360.0) == year).collect();
    let dispatched: f64 = shipments.iter().map(|s| s.f("quantity")).sum();
    let delivered: f64 = shipments.iter().filter(|s| s.is("status", "arrived")).map(|s| s.f("quantity")).sum();
    let required = w.path(&["content", "scenarioContracts", SICILY_ID, "policy", "annualGrain"]).or_n(200.0);
    obj! {"year" => year, "required" => required, "dispatched" => dispatched, "delivered" => delivered, "remaining" => max(0.0, required - dispatched)}
}
pub fn initialize_province(w: &V) -> R<()> {
    if !w.get("options").is("scenario", SICILY_ID) { return Ok(()); }
    let contract = w.path(&["content", "scenarioContracts", SICILY_ID]);
    let neighbors = w.get("neighbors");
    if contract.truthy() { for r in contract.get("relations").items() { let n = neighbors.getv(&r.get("neighbor")); n.set("name", r.get("name")); n.set("trust", r.get("trust")); } }
    else { for (i, name) in ["Herbita", "Henna", "Catina", "Syracuse"].iter().enumerate() { neighbors.at(i).set("name", *name); } }
    let groups = [("Rural laboring households", "Sicilian laboring families"), ("Tenant cultivators", "Sicilian leaseholders"), ("Craft and carrying households", "Artisans and freed persons (composite)"), ("Landed civic families", "Sicilian landholders")];
    let society = w.get("society");
    for (i, c) in w.get("cohorts").items().iter().enumerate() { c.set("name", groups[i].0); c.set("status", groups[i].1); society.get("groups").at(i).set("name", c.get("name")); }
    let names = ["Apollodorus Pyragrus", "Damon (composite)", "Sosistratos (composite)", "Philistos (composite)", "Damatra (composite)", "Kallias (composite)"];
    for (i, a) in society.get("actors").items().iter().enumerate() { a.set("name", V::from(names.get(i).copied())); }
    for (i, e) in w.get("estates").items().iter().enumerate() { e.set("name", format!("Agyrium holding {} (schematic)", i + 1)); }
    let cult = ["Household offerings (composite)", "Civic Demeter/Kore gathering (inferred)", "District sanctuary gathering (inferred)", "Carriers dining association (composite)"];
    for (i, n) in society.get("religion").get("networks").items().iter().enumerate() { n.set("name", V::from(cult.get(i).copied())); }
    for (i, f) in w.get("factions").items().iter().enumerate() { f.set("name", V::from(["Cultivator households", "Civic landholders", "Local cult attendants"].get(i).copied())); }
    Ok(())
}
