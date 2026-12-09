//! Port of src/agriculture-work.js (contracts-v1 staple work).
use crate::construction_labor::construction_allocation;
use crate::contracts::new_contracts;
use crate::crop_calendars::crop_calendar_of;
use crate::living::harvest_day_of_id;
use crate::value::*;
use crate::{obj, throw};
pub fn create_staple_work(w: &V, a: &V, after: f64) -> R<V> {
    let crop = a.sv("crop");
    let h = harvest_day_of_id(w, &w.get("content").get("crops").get(&crop), Some(&crop))?;
    let harvest_day = floor(after / 360.0) * 360.0 + h + if after % 360.0 >= h { 360.0 } else { 0.0 };
    let calendar = crop_calendar_of(w, &crop)?;
    let mut sow_end = if calendar.truthy() { harvest_day - ((h - calendar.get("sowing").at(0).at(1).n() + 360.0) % 360.0) } else { harvest_day - 121.0 };
    let mut sow_start = sow_end - 59.0;
    if sow_start < 1.0 { sow_start = 1.0; sow_end = min(30.0, harvest_day - 16.0); }
    Ok(obj! {"harvestDay" => harvest_day, "sowStart" => sow_start, "sowEnd" => sow_end, "sow" => 0, "tend" => 0, "harvest" => 0, "seedSpent" => 0, "lastWorkDay" => after})
}
pub fn initialize_staple_work(w: &V, crops: &V) -> R<()> {
    if new_contracts(w) { for a in crops.items() { let work = if a.is("crop", "grain") { create_staple_work(w, &a, w.f("day"))? } else { V::Null }; a.set("work", work); } }
    Ok(())
}
pub fn advance_agricultural_work(w: &V) -> R<()> {
    if !new_contracts(w) { return Ok(()); }
    let available = construction_allocation(w).remaining; let day = w.f("day");
    let ratio = min(100.0, floor(available * 100.0 / maxn(&[1.0, w.f("baseLabor"), w.get("estates").sum(|e| e.f("labor"))])));
    for a in w.get("logistics").get("crops").items() {
        if !a.is("crop", "grain") { continue; }
        if day > a.get("work").f("harvestDay") { a.set("work", create_staple_work(w, &a, day - 1.0)?); }
        let r = a.get("work"); let e = w.get("estates").getv(&a.get("estate"));
        if r.f("lastWorkDay") >= day { continue; } r.set("lastWorkDay", day);
        let work = e.f("labor") * ratio;
        if day >= r.f("sowStart") && day <= r.f("sowEnd") {
            let required = (r.f("sowEnd") - r.f("sowStart") + 1.0) * e.f("labor") * 100.0;
            let next = min(required, r.f("sow") + work); let needed = ceil(e.f("seed") * next / required) - r.f("seedSpent");
            let seed = min(e.f("grain"), needed); e.add("grain", -seed); w.get("stats").add("consumed", seed); r.add("seedSpent", seed);
            r.set("sow", if e.t("seed") { min(next, floor(r.f("seedSpent") * required / e.f("seed"))) } else { next });
        } else if day > r.f("sowEnd") && day < r.f("harvestDay") - 14.0 { r.add("tend", work); }
        else if day >= r.f("harvestDay") - 14.0 && day <= r.f("harvestDay") { r.add("harvest", work); }
    }
    Ok(())
}
pub fn staple_yield_factor(w: &V, a: &V) -> f64 {
    let r = a.get("work"); let e = w.get("estates").getv(&a.get("estate")); let unit = e.f("labor") * 100.0;
    let sow = min(10000.0, floor(r.f("sow") * 10000.0 / ((r.f("sowEnd") - r.f("sowStart") + 1.0) * unit)));
    let tend = min(10000.0, floor(r.f("tend") * 10000.0 / (max(1.0, r.f("harvestDay") - 15.0 - r.f("sowEnd")) * unit)));
    let harvest = min(10000.0, floor(r.f("harvest") * 10000.0 / (15.0 * unit)));
    floor(sow * (5000.0 + floor(tend / 2.0)) / 10000.0 * harvest / 10000.0)
}
pub fn validate_staple_work(w: &V, a: &V) -> R<()> {
    let r = a.get("work");
    if !a.is("crop", "grain") { if !r.is_null() { throw!("Invalid non-staple work"); } return Ok(()); }
    let keys = ["harvest", "harvestDay", "lastWorkDay", "seedSpent", "sow", "sowEnd", "sowStart", "tend"];
    let mut rk: Vec<String> = r.keys().iter().map(|k| k.to_string()).collect(); rk.sort();
    if !r.truthy() || rk != keys || keys.iter().any(|k| !int(&r.get(k), 0.0, MAX_SAFE)) { throw!("Invalid agricultural work"); }
    let e = w.get("estates").getv(&a.get("estate")); let expected = create_staple_work(w, a, r.f("harvestDay") - 1.0)?;
    let day = w.f("day"); let unit = e.f("labor") * 100.0;
    let elapsed = |start: f64, end: f64| max(0.0, min(day, end) - start + 1.0);
    let sow_required = (r.f("sowEnd") - r.f("sowStart") + 1.0) * unit;
    if r.f("lastWorkDay") != day || r.f("sow") > elapsed(r.f("sowStart"), r.f("sowEnd")) * unit || r.f("tend") > elapsed(r.f("sowEnd") + 1.0, r.f("harvestDay") - 15.0) * unit || r.f("harvest") > elapsed(r.f("harvestDay") - 14.0, r.f("harvestDay")) * unit
        || (e.t("seed") && r.f("sow") > floor(r.f("seedSpent") * sow_required / e.f("seed"))) { throw!("Invalid agricultural elapsed work or seed backing"); }
    if r.f("harvestDay") != expected.f("harvestDay") || r.f("sowStart") != expected.f("sowStart") || r.f("sowEnd") != expected.f("sowEnd") || r.f("lastWorkDay") > day || r.f("harvestDay") < day || r.f("harvestDay") > day + 360.0 || r.f("seedSpent") > e.f("seed")
        || r.f("sow") > (r.f("sowEnd") - r.f("sowStart") + 1.0) * e.f("labor") * 100.0 || r.f("tend") > max(1.0, r.f("harvestDay") - 15.0 - r.f("sowEnd")) * e.f("labor") * 100.0 || r.f("harvest") > 15.0 * e.f("labor") * 100.0 { throw!("Invalid agricultural work bounds"); }
    Ok(())
}
pub fn crop_switch_window(w: &V, crop: &str) -> R<bool> {
    let calendar = crop_calendar_of(w, crop)?; let day = (w.f("day") - 1.0 + 360.0) % 360.0 + 1.0;
    if calendar.truthy() && calendar.get("sowing").len() > 0 { return Ok(calendar.get("sowing").some(|win| day >= win.at(0).n() && day <= win.at(1).n())); }
    let h = harvest_day_of_id(w, &w.get("content").get("crops").get(crop), Some(crop))?; let until = (h - day + 360.0) % 360.0;
    Ok((121.0..=180.0).contains(&until))
}
pub fn can_switch_crop(w: &V, a: &V, crop: &str) -> R<bool> {
    let wk = a.get("work"); let day = w.f("day");
    Ok(crop_switch_window(w, crop)? && !(a.is("crop", "grain") && wk.f("seedSpent") > 0.0 && day > wk.f("sowStart") && day <= wk.f("harvestDay")))
}
