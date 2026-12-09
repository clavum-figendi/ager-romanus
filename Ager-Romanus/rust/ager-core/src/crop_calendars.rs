//! Port of src/crop-calendars.js.
use crate::data;
use crate::throw;
use crate::value::*;
pub const EVIDENCE_PROFILE: &str = "mediterranean-v1";
pub const LEGACY_EVIDENCE_PROFILE: &str = "legacy-v1";
pub fn evidence_profile_of(w: &V) -> R<V> {
    let selected = w.path(&["options", "evidenceProfile"]);
    let profile = if selected.is_undef() { V::str(LEGACY_EVIDENCE_PROFILE) } else { selected };
    if !profile.str_eq(LEGACY_EVIDENCE_PROFILE) && !profile.str_eq(EVIDENCE_PROFILE) { throw!("Unknown evidence profile"); }
    if !profile.str_eq(LEGACY_EVIDENCE_PROFILE) && !w.path(&["options", "rules"]).str_eq("living") { throw!("Evidence profile requires living rules"); }
    Ok(profile)
}
pub fn mediterranean_calendar() -> V { data::get("MEDITERRANEAN_CALENDAR") }
pub fn crop_calendar_of(w: &V, crop_id: &str) -> R<V> {
    if !evidence_profile_of(w)?.str_eq(EVIDENCE_PROFILE) { return Ok(V::Null); }
    let crops = mediterranean_calendar().get("crops");
    Ok(if crops.has(crop_id) { crops.get(crop_id) } else { V::Null })
}
pub fn in_calendar_window(day: f64, window: &V) -> R<bool> {
    if !int(&V::from(day), 1.0, 360.0) { throw!("Calendar day must be 1–360"); }
    let (start, end) = (window.at(0).n(), window.at(1).n());
    Ok(if start <= end { day >= start && day <= end } else { day >= start || day <= end })
}
pub fn calendar_harvest_day(w: &V, definition: &V, crop_id: Option<&str>) -> R<V> {
    if !evidence_profile_of(w)?.str_eq(EVIDENCE_PROFILE) { return Ok(V::Null); }
    let id: String = match crop_id { Some(c) => c.into(), None => w.path(&["content", "crops"]).entries().into_iter().find(|(_, v)| v.same(definition)).map(|(k, _)| k.to_string()).unwrap_or_default() };
    let cal = crop_calendar_of(w, &id)?;
    Ok(cal.get("harvestDay").or(definition.get("harvestDay")))
}
