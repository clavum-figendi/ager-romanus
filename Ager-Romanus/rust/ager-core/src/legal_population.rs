//! Port of src/legal-population.js.
use crate::value::*;
use crate::{arr, obj, throw};
pub const POPULATION_REVISION: &str = "legal-populations-v1";
fn latin_civic(w: &V) -> bool { let o = w.get("options"); o.is("governanceRevision", "republican-governance-v1") && (crate::towns::town_of(w).is("profile", "latin-colony") || o.is("scenario", "italian-allied-town") || o.get("founding").is("charter", "latin")) && !w.get("settlement").get("realm").t("municipium") }
pub fn legal_populations(w: &V) -> bool { w.get("options").is("populationRevision", POPULATION_REVISION) }
pub fn validate_population_options(o: &V) -> R<()> {
    if o.has("populationRevision") && (!o.is("populationRevision", POPULATION_REVISION) || !o.is("contractRevision", "contracts-v1")) { throw!("Legal populations require contracts-v1 and a known population revision"); }
    Ok(())
}
pub fn population_rights(w: &V, g: &V) -> V {
    if !legal_populations(w) { return V::Null; }
    let free = !g.is("legalCondition", "enslaved"); let local = w.get("options").is("scenario", "sicily-agyrium");
    let citizen = if latin_civic(w) { g.is("citizenship", "local") || g.is("citizenship", "latin") } else { g.is("citizenship", "roman") || (local && g.is("citizenship", "local")) };
    obj! {"contract" => free, "property" => free, "credit" => free, "independentMovement" => free, "ballot" => free && citizen, "office" => free && citizen && g.is("legalCondition", "freeborn"), "ritual" => true, "foodRelief" => true}
}
pub fn initialize_legal_population(w: &V) -> R<()> {
    if !legal_populations(w) { return Ok(()); }
    let s = w.get("society"); let local = w.get("options").is("scenario", "sicily-agyrium"); let latin = latin_civic(w);
    for g in s.get("groups").items() {
        g.set("legalCondition", if g.f("cohort") == 2.0 { "freed" } else { "freeborn" });
        g.set("citizenship", if local { "local" } else if latin || g.f("cohort") == 1.0 { "latin" } else { "roman" });
        g.set("controller", V::Null); g.set("hungryMonths", 0);
    }
    let partition = |source: &V, count: f64, name: &str, condition: &str, citizenship: &str, controller: V| -> V {
        let child = source.deep_clone();
        let n = s.f("nextGroup"); s.set("nextGroup", n + 1.0);
        child.set("id", format!("g{}", num_to_string(n))); child.set("name", name); child.set("count", count); child.set("legalCondition", condition); child.set("citizenship", citizenship); child.set("controller", controller);
        for k in ["wealth", "debt", "inventory"] { let q = floor(source.f(k) * count / source.f("count")); child.set(k, q); source.add(k, -q); }
        source.add("count", -count); s.get("groups").push(child.clone());
        for net in s.get("religion").get("networks").items() { if net.get("members").includes(&source.get("id")) { net.get("members").push(child.get("id")); } }
        child
    };
    let groups = s.get("groups");
    let civic = if local { "local" } else if latin { "latin" } else { "roman" };
    partition(&groups.at(0), if local { 45.0 } else { 25.0 }, "Peregrine working households", "freeborn", "peregrine", V::Null);
    partition(&groups.at(2), 10.0, "Peregrine liberti and libertae", "freed", "peregrine", V::Null);
    let enslaved = partition(&groups.at(0), if local { 70.0 } else { 55.0 }, "Enslaved people in dependent households", "enslaved", "none", V::str("g3"));
    groups.at(0).add("debt", enslaved.f("debt")); enslaved.set("debt", 0);
    partition(&groups.at(0), 20.0, "Freed wage-working households", "freed", civic, V::Null);
    partition(&groups.at(3), 5.0, "Prosperous freed households", "freed", civic, V::Null);
    groups.at(2).set("name", "Freedmen and freedwomen · artisan households");
    let id = s.f("nextMemory"); s.set("nextMemory", id + 1.0);
    s.get("memories").push(obj! {"id" => id, "day" => w.f("day"), "kind" => "legalPopulation", "text" => "Legal population register opened: status, citizenship and wealth are tracked separately.", "parties" => arr![]});
    Ok(())
}
