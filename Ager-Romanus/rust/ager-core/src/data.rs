//! Declarative tables exported from the JS modules (tools/export-rust-data.mjs), so content,
//! evidence and catalogues have a single source of truth.
use crate::value::V;
thread_local! { static DATA: V = crate::json::parse(include_str!("../data/core-data.json")).expect("embedded core data"); }
/// A named exported constant (shared, treat as immutable).
pub fn get(name: &str) -> V { DATA.with(|d| d.get(name)) }
