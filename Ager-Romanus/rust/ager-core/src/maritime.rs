//! Port of src/maritime.js: waterfront and military works.
use crate::obj;
use crate::sim::role;
use crate::value::*;
pub const WORKS_ROLES: [&str; 5] = ["harbor", "shipyard", "fishery", "tower", "barracks"];
const COUNTED: [&str; 6] = ["harbor", "shipyard", "fishery", "tower", "barracks", "landing"];
pub fn works_count(w: &V) -> V {
    let mut n = [0.0f64; 6];
    w.get("map").get("tiles").each(|t| { t.with(|t| if let Some(V::Obj(b)) = crate::ic!(t, "building") {
        let b = b.borrow();
        if crate::ic!(b, "progress").map_or(f64::NAN, V::n) == 100.0 && crate::ic!(b, "condition").map_or(100.0, |c| c.or_n(100.0)) >= 25.0 {
            if let Some(V::Str(ty)) = crate::ic!(b, "type") { let r = role(w, ty); if let Some(i) = COUNTED.iter().position(|k| *k == &*r) { n[i] += 1.0; } }
        }
    }); });
    obj! {"harbor" => n[0], "shipyard" => n[1], "fishery" => n[2], "tower" => n[3], "barracks" => n[4], "landing" => n[5]}
}
pub fn harbor_capacity_bp(n: &V) -> f64 { 10000.0 + 3000.0 * min(2.0, n.f("harbor")) }
pub fn has_water_access(n: &V) -> bool { n.f("landing") > 0.0 || n.f("harbor") > 0.0 }
pub fn storm_factor(n: &V) -> f64 { if n.t("harbor") { 70.0 } else { 35.0 } }
pub fn security_bonus_bp(n: &V) -> f64 { 600.0 * min(3.0, n.f("tower")) }
pub fn levy_share_bp(n: &V) -> f64 { 10000.0 - 2000.0 * min(2.0, n.f("barracks")) }
pub fn closure_days(days: f64, n: &V) -> f64 { ceil(days * (100.0 - 25.0 * min(2.0, n.f("tower"))) / 100.0) }
pub fn monthly_works(w: &V, n: &V) -> (f64, f64) {
    let (mut repaired, mut sold) = (0.0, 0.0);
    let mut i = 0.0;
    while i < n.f("shipyard") && w.f("timber") >= 6.0 {
        w.add("timber", -6.0);
        for r in w.get("routes").items() { if !r.is("type", "road") && r.f("condition") < 100.0 { r.set("condition", min(100.0, r.f("condition") + 10.0)); repaired += 1.0; } }
        i += 1.0;
    }
    if n.t("fishery") { sold = 24.0 * n.f("fishery"); w.add("treasury", sold); }
    (repaired, sold)
}
