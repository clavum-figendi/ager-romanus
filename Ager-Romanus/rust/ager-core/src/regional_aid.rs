//! Port of src/regional-aid.js.
use crate::logistics::{launch_regional_aid, regional_aid_plan};
use crate::sim::fail;
use crate::value::*;
pub fn regional_aid_issue(w: &V, neighbor: f64) -> R<Option<V>> {
    if !w.get("options").is("contractRevision", "contracts-v1") || !w.t("logistics") { return Ok(Some(fail("UNAVAILABLE", "Routed regional aid requires contracts-v1 logistics."))); }
    if !int(&V::from(neighbor), 0.0, 3.0) || !w.get("neighbors").some(|n| n.f("id") == neighbor) { return Ok(Some(fail("NEIGHBOR", "Choose an existing neighboring community."))); }
    let a = w.get("authority");
    if !a.t("spend") || !a.t("trade") { return Ok(Some(fail("AUTHORITY", "Public aid requires trade and spending powers."))); }
    if w.f("grain") < 200.0 { return Ok(Some(fail("GRAIN", "Aid requires 200 grain from the public reserve."))); }
    let plan = regional_aid_plan(w, neighbor)?;
    if !plan.truthy() { return Ok(Some(fail("ROUTE", "Aid needs an open route with spare capacity to the recipient."))); }
    Ok(if w.f("treasury") < plan.f("cost") { Some(fail("FUNDS", "The treasury must cover the aid freight.")) } else { None })
}
pub fn dispatch_regional_aid(w: &V, neighbor: f64) -> R<V> {
    if let Some(i) = regional_aid_issue(w, neighbor)? { return Ok(i); }
    let plan = regional_aid_plan(w, neighbor)?;
    launch_regional_aid(w, neighbor, &plan)?;
    Ok(crate::sim::ok())
}
