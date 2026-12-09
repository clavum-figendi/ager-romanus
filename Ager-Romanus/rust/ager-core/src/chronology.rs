//! Port of src/chronology.js: dated pressures from the wider war.
use crate::data;
use crate::kernel::keyed;
use crate::value::*;
use crate::{arr, obj, throw};
pub fn historical_timeline() -> V { data::get("HISTORICAL_TIMELINE") }
pub fn schedule_timeline(seed: f64, start_year: f64, mode: &str) -> R<V> {
    if !int(&V::from(seed), 0.0, MAX_SAFE) || !int(&V::from(start_year), 1.0, 1000.0) || !["chronology", "grounded", "counterfactual"].contains(&mode) { throw!("Invalid historical schedule request"); }
    let s = V::from(seed);
    if mode == "counterfactual" {
        return Ok(V::arr((0..12).map(|i| {
            let k = |sys: &str| keyed(&[s.clone(), V::from(sys), V::from(i)]);
            let day = 360.0 + i as f64 * 720.0 + k("counterfactual-boundary") % 360.0;
            obj! {"id" => format!("counterfactual.pressure-{i}"), "day" => day, "yearBCE" => start_year - floor(day / 360.0), "title" => "Uncertain pressure from beyond the region", "claim" => V::Null,
                "text" => "A hypothetical regional disturbance changes trade risk and military demand. This event is invented.", "duration" => 180.0 + k("counterfactual-duration") % 181.0,
                "modifiers" => obj! {"roadSecurityDelta" => -1000.0 - k("counterfactual-risk") % 2000.0, "seaSecurityDelta" => -800, "militaryDemandBp" => 13000, "externalSupplyBp" => 8500}, "dateBasis" => "Counterfactual procedural event"}
        }).collect()));
    }
    let out = arr![];
    for e in historical_timeline().items() {
        if e.f("yearBCE") > start_year { continue; }
        let x = e.deep_clone();
        let jitter = if mode == "grounded" { keyed(&[s.clone(), V::from("historical-timing"), e.get("id")]) % 361.0 - 180.0 } else { 0.0 };
        x.set("day", max(0.0, (start_year - e.f("yearBCE")) * 360.0 + e.f("withinYear") + jitter));
        x.set("dateBasis", if mode == "chronology" { "Historical year; within-year placement uses the simplified game calendar" } else { "Historically grounded timing with seeded variation" });
        out.push(x);
    }
    Ok(out.sort_by(|a, b| { let d = a.f("day") - b.f("day"); if d != 0.0 { d } else if str_cmp(&a.sv("id"), &b.sv("id")) < 0.0 { -1.0 } else { 1.0 } }))
}
