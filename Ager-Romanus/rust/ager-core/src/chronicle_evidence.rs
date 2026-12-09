//! Port of src/chronicle-evidence.js (runtime provenance; the claim register stays data).
use crate::crop_calendars::{evidence_profile_of, EVIDENCE_PROFILE};
use crate::data;
use crate::kernel::roll;
use crate::sim::require_state;
use crate::value::*;
use crate::{obj, throw};
pub const CHRONICLE_EVIDENCE_VERSION: i32 = 1;
fn claim_id(entry: &V) -> R<String> {
    if !data::get("CHRONICLE_ANCHOR_IDS").includes(&entry.get("id")) { throw!("Unknown chronicle claim"); }
    Ok(format!("chronicle:{}:v1", entry.get("id").to_js_string()))
}
fn timing(w: &V) -> &'static str { if w.is("historyMode", "grounded") { "invented-placement-plus-seeded-jitter-monthly-dispatch" } else { "invented-placement-monthly-dispatch" } }
pub fn chronicle_report_provenance(w: &V, entry: &V, scheduled_day: f64, jitter: f64) -> R<V> {
    if !evidence_profile_of(w)?.str_eq(EVIDENCE_PROFILE) { return Ok(V::Null); }
    let id = claim_id(entry)?;
    Ok(obj! {"profile" => EVIDENCE_PROFILE, "version" => CHRONICLE_EVIDENCE_VERSION, "claimId" => id, "eventId" => entry.get("id"), "scheduledDay" => scheduled_day, "jitter" => jitter, "reportedDay" => w.f("day"), "timing" => timing(w)})
}
pub fn validate_chronicle_provenance(w: &V, value: &V, entries: &V) -> R<()> {
    let keys = ["profile", "version", "claimId", "eventId", "scheduledDay", "jitter", "reportedDay", "timing"];
    require_state(value.is_obj() && value.len() == keys.len() && keys.iter().all(|k| value.has(k)), "chronicle provenance record")?;
    require_state(evidence_profile_of(w)?.str_eq(EVIDENCE_PROFILE) && value.is("profile", EVIDENCE_PROFILE) && value.f("version") == CHRONICLE_EVIDENCE_VERSION as f64 && value.get("version").is_num(), "chronicle provenance version")?;
    let idx = entries.find_index(|e| e.get("id").same(&value.get("eventId")));
    require_state(idx >= 0, "chronicle provenance event")?;
    let entry = entries.at(idx as usize);
    let scheduled = (w.f("startYearBCE") - entry.f("yearBCE")) * 360.0 + entry.f("at");
    require_state(value.get("claimId").str_eq(&claim_id(&entry)?) && value.f("scheduledDay") == scheduled && value.get("scheduledDay").is_num(), "chronicle provenance claim")?;
    // Town entries (with `places`) draw their jitter from the local chronicle's own sequence.
    let expected_jitter = if !w.is("historyMode", "grounded") { 0.0 } else if entry.has("places") {
        let scenario = w.get("options").get("scenario");
        let local = entries.filter(|e| e.get("places").includes(&scenario)).find_index(|e| e.get("id").same(&entry.get("id")));
        roll(w, "living-local-news", &V::from(local as f64), 41.0) - 20.0
    } else { roll(w, "living-news", &V::from(idx as f64), 41.0) - 20.0 };
    require_state(value.f("jitter") == expected_jitter && value.get("jitter").is_num(), "chronicle provenance jitter")?;
    let rd = value.get("reportedDay");
    require_state(rd.is_safe_int() && rd.n() >= 0.0 && rd.n() <= w.f("day") && rd.n() % 30.0 == 0.0 && rd.n() >= scheduled + value.f("jitter"), "chronicle provenance report day")?;
    require_state(!w.is("historyMode", "counterfactual") && value.is("timing", timing(w)), "chronicle provenance timing")
}
