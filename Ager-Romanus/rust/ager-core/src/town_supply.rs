//! Port of src/town-supply.js: how grain gets from the farms to the table where the content sets `townSupply`.
use crate::settlement::{default_reached, functioning, service_sites};
use crate::transport_graph::has_road_access;
use crate::value::*;
/// Parcels a household goes for its bread and for its water.
const MARKET_WALK: f64 = 12.0;
const WATER_WALK: f64 = 10.0;
/// Share of homes, in percent, that must reach a market or water.
const ENOUGH: f64 = 50.0;
/// What the stalls in the forum can do by themselves, in percent of a market.
const FORUM: f64 = 50.0;
/// Farms on the road that bring in the harvest of the twenty estates.
const FARMS_NEEDED: f64 = 3.0;
/// Share of its food, in percent, that a town still gets on foot.
const CARRIED: f64 = 45.0;
/// Public grain that keeps in sheds and jars, and in each granary.
const SHEDS: f64 = 1000.0;
const GRANARY: f64 = 6500.0;

pub struct Supply { farms: f64, market: f64, haul: f64, pub water: f64, pub room: f64, pub share: f64 }
fn near(t: &V, sites: &[V], reach: f64) -> bool { sites.iter().any(|s| max((s.f("x") - t.f("x")).abs(), (s.f("y") - t.f("y")).abs()) <= reach) }
fn scaled(n: f64, enough: f64) -> f64 { min(100.0, floor(n * 100.0 / max(1.0, enough))) }

pub fn has_town_supply(w: &V) -> bool { w.get("content").get("scenarios").get(&w.get("options").sv("scenario")).get("initial").f_or("townSupply", 0.0) == 1.0 }
/// The town's supply today, or none under the earlier rule.
pub fn town_supply(w: &V) -> Option<Supply> {
    if !has_town_supply(w) { return None; }
    let map = w.get("map"); let roads = default_reached(&map);
    let on_road = |t: &V| has_road_access(&map, t.f("id") as usize, &roads);
    let mut s = service_sites(w); s.market.append(&mut s.macellum);
    s.market.retain(|t| on_road(t));
    let mut farms = 0.0;
    map.get("tiles").each(|t| if functioning(t) && &*crate::sim::role(w, &t.get("building").sv("type")) == "farm" && on_road(t) { farms += 1.0; });
    let homes = s.houses.len() as f64;
    let served = s.houses.iter().filter(|t| on_road(t) && near(t, &s.market, MARKET_WALK)).count() as f64;
    let watered = s.houses.iter().filter(|t| near(t, &s.water, WATER_WALK)).count() as f64;
    let market = max(scaled(served * 100.0, homes * ENOUGH), if roads.order.is_empty() { 0.0 } else { FORUM }); let haul = scaled(farms, FARMS_NEEDED);
    Some(Supply { farms, market, haul, water: scaled(watered * 100.0, homes * ENOUGH), room: SHEDS + GRANARY * s.granary.len() as f64,
        share: CARRIED + floor((100.0 - CARRIED) * min(market, haul) / 100.0) })
}
/// What stops grain from reaching the table.
pub fn supply_fault(s: &Supply) -> String {
    if s.haul <= s.market {
        let farms = if s.farms != 0.0 { format!("Only {} farms stand on a road to the forum", num_to_string(s.farms)) } else { "No farm stands on a road to the forum".into() };
        return format!("{farms}. {} are needed to cart in the harvest.", num_to_string(FARMS_NEEDED));
    }
    format!("Too few homes have a street and a working market within {} parcels: only the stalls in the forum sell bread.", num_to_string(MARKET_WALK))
}
/// Months of bread in store after a harvest, and whether that falls short of the next one.
pub fn larder_note(w: &V) -> (String, bool) {
    if !has_town_supply(w) { return (String::new(), false); }
    let stock = w.f("grain") + w.get("estates").sum(|e| max(0.0, e.f("grain") - e.f("seed")));
    let months = floor(stock / max(1.0, w.f("population") * 3.0)); let short = months < 12.0;
    (format!(" Barns and public store hold bread for {} months.{}", num_to_string(months), if short { " The next harvest is twelve away: buy grain while the roads and the sea are open." } else { "" }), short)
}
