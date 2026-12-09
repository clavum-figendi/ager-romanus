//! The town registry (src/towns.js), read from the exported core data: legal status, geography,
//! maps and honours of the authored frontier campaigns.
use crate::value::*;
/// The registry entry for a scenario (undefined when the scenario is not a registry town).
pub fn town(scenario: &str) -> V { crate::data::get("TOWNS").get(scenario) }
/// The registry entry for a world's scenario.
pub fn town_of(w: &V) -> V { town(&w.get("options").sv("scenario")) }
/// A campaign's six leading houses besides the player's own: the registry town's, or those of a campaign without an entry.
pub fn houses_for(w: &V) -> Vec<V> { let own = town_of(w).get("houses"); if own.is_arr() { own.items() } else { crate::data::get("SCENARIO_HOUSES").get(&w.get("options").sv("scenario")).items() } }
/// The later opening a campaign was started in (`options.era`, an index into the town's `eras`), or undefined for the town's first date.
pub fn era_of(options: &V) -> V { let era = options.get("era"); if era.truthy() { town(&options.sv("scenario")).get("eras").at(era.n() as usize - 1) } else { V::Undef } }
/// Every registry entry, in registry order.
pub fn towns() -> Vec<(Key, V)> { crate::data::get("TOWNS").entries() }
/// Registry scenarios whose entry passes `test`.
pub fn scenarios_where(test: impl Fn(&V) -> bool) -> Vec<String> { towns().into_iter().filter(|(_, t)| test(t)).map(|(id, _)| id.to_string()).collect() }
/// The registry entry for an atlas place id (undefined when none).
pub fn by_place(place: &str) -> V { towns().into_iter().map(|(_, t)| t).find(|t| t.is("place", place)).unwrap_or(V::Undef) }
