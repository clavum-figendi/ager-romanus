//! Port of src/construction-labor.js.
use crate::obj;
use crate::republican_governance::{civic_duty_labor, comitia_labor};
use crate::value::*;
pub struct Allocation { pub allocations: V, pub remaining: f64 }
pub fn construction_allocation(w: &V) -> Allocation {
    let festival = w.f("festivalUntil") > w.f("day");
    let mut left = max(0.0, w.f("baseLabor") - w.f("activeLevy") - civic_duty_labor(w) - comitia_labor(w) - crate::realm::realm_labor(w) - if festival { 12.0 } else { 0.0 } + w.get("society").get("dailyLaborDelta").or_n(0.0));
    let allocations = obj!();
    // (id, priority, crew, outstanding work) of unfinished projects, in priority then parcel order.
    let mut projects: Vec<(f64, f64, f64, f64)> = Vec::new();
    w.get("map").get("tiles").each(|t| { t.with(|t| if let Some(V::Obj(b)) = crate::ic!(t, "building") { let b = b.borrow();
        if crate::ic!(b, "progress").map_or(f64::NAN, V::n) < 100.0 {
            let or = |v: Option<&V>, d: f64| v.map_or(d, |v| v.or_n(d));
            projects.push((t.num("id"), or(crate::ic!(b, "priority"), 0.0), or(crate::ic!(b, "crew"), 6.0), b.num("required") - b.num("work")));
        }
    }); });
    projects.sort_by(|a, b| ord({ let d = b.1 - a.1; if d != 0.0 { d } else { a.0 - b.0 } }));
    for (id, _, crew, outstanding) in projects {
        let q = if festival { 0.0 } else { minn(&[left, crew, max(0.0, outstanding)]) };
        allocations.set(&num_to_string(id), q); left -= q;
    }
    Allocation { allocations, remaining: left }
}
