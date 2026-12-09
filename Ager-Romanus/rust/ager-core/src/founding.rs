//! Founding a colony (deductio): charter, orientation of the survey grid and the auspices, applied
//! once at creation to the new-foundation scenario. Mirrors `src/founding.js`.
use crate::kernel::roll;
use crate::throw;
use crate::value::*;

pub const FOUNDING_SCENARIO: &str = "generated-colony";
struct Charter { id: &'static str, counts: [f64; 4], small_lot: f64, large_lot: f64, landed_every: f64, status: &'static str, people: f64, landowners: f64 }
const CHARTERS: [Charter; 2] = [
    Charter { id: "citizen", counts: [130.0, 300.0, 30.0, 20.0], small_lot: 5.0, large_lot: 9.0, landed_every: 5.0, status: "Roman citizen colonists", people: 8.0, landowners: -4.0 },
    Charter { id: "latin", counts: [200.0, 180.0, 50.0, 50.0], small_lot: 12.0, large_lot: 20.0, landed_every: 4.0, status: "Latin colonists", people: -4.0, landowners: 10.0 },
];
const RITES: [(&str, f64, f64); 2] = [("terrain", 4.0, 0.0), ("cardinal", 0.0, 8.0)];
const AUSPICES: [&str; 2] = ["proceed", "wait"];

/// Throws unless `founding` is a well-formed choice for the new-foundation scenario.
pub fn validate_founding(options: &V) -> R<()> {
    if !options.has("founding") { return Ok(()); }
    let f = options.get("founding");
    let ok = f.is_obj() && f.len() == 3 && ["charter", "rite", "auspices"].iter().all(|k| f.has(k))
        && f.get("charter").is_str() && CHARTERS.iter().any(|c| f.get("charter").str_eq(c.id))
        && f.get("rite").is_str() && RITES.iter().any(|r| f.get("rite").str_eq(r.0))
        && f.get("auspices").is_str() && AUSPICES.iter().any(|a| f.get("auspices").str_eq(a));
    if !ok { throw!("Unknown founding"); }
    if !options.get("scenario").or(V::str("colony")).str_eq(FOUNDING_SCENARIO) { throw!("Only a new foundation can be founded"); }
    Ok(())
}

/// Whether the birds favour founding today (fixed by the seed).
pub fn auspices_favourable(w: &V) -> bool { roll(w, "auspices", &V::from(0), 100.0) >= 35.0 }

/// Applies the founding choices to a world under creation, before estates become tenures.
pub fn apply_founding(w: &V, founding: &V) {
    let charter = CHARTERS.iter().find(|c| founding.get("charter").str_eq(c.id)).unwrap();
    let rite = RITES.iter().find(|r| founding.get("rite").str_eq(r.0)).unwrap();
    let cohorts = w.get("cohorts");
    for (i, n) in charter.counts.iter().enumerate() { cohorts.at(i).set("count", *n); }
    cohorts.at(1).set("status", charter.status); cohorts.at(0).set("name", "Landless households");
    w.set("population", charter.counts.iter().sum::<f64>());
    for e in w.get("estates").items() {
        let id = e.f("id"); let landed = id % charter.landed_every == charter.landed_every - 1.0;
        e.set("owner", if landed { 3.0 } else { 1.0 });
        e.set("area", if landed { charter.large_lot } else { charter.small_lot + id % 3.0 });
        e.set("soil", (e.f("soil") + rite.1).min(100.0));
    }
    let (mut people, landowners, mut priests) = (charter.people, charter.landowners, rite.2);
    if founding.get("auspices").str_eq("wait") { w.add("grain", -300.0); priests += 6.0; people -= 4.0; }
    else { priests += if auspices_favourable(w) { 2.0 } else { -8.0 }; }
    for f in w.get("factions").items() {
        let d = match &*f.sv("id") { "people" => people, "landowners" => landowners, _ => priests };
        f.set("support", clamp(f.f("support") + d, 0.0, 100.0));
    }
}
