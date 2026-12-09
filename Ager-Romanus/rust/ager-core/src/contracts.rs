//! Port of src/contracts.js.
use crate::value::*;
use crate::{obj, throw};
pub const CONTRACT_REVISION: &str = "contracts-v1";
pub fn new_contracts(w: &V) -> bool { w.get("options").is("contractRevision", CONTRACT_REVISION) }
pub fn new_campaign_rule_options(rules: &str, evidence_profile: &str, contract_revision: &str) -> R<V> {
    if rules == "classic" { return Ok(obj!()); }
    if rules != "living" { throw!("Unknown rules profile"); }
    let o = obj! {"rules" => rules};
    if evidence_profile != "legacy-v1" { o.set("evidenceProfile", evidence_profile); }
    if contract_revision != "legacy" { o.set("contractRevision", contract_revision); }
    validate_contract_revision(&o)?;
    Ok(o)
}
pub fn validate_contract_revision(o: &V) -> R<()> {
    if o.has("contractRevision") && !o.is("contractRevision", CONTRACT_REVISION) { throw!("Unknown contract revision"); }
    Ok(())
}
