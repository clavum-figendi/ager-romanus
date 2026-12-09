//! Port of src/inscriptions.js: each public work finished in a settlement campaign is recorded with the names of the
//! two magistrates in office that day.
use crate::sim::require_state;
use crate::value::*;
use crate::obj;

const LIMIT: usize = 60;
/// The works a town put its magistrates' names on.
const CIVIC: [&str; 20] = ["well", "granary", "market", "temple", "forum", "harbor", "tower", "cistern", "baths", "theatre", "monument", "shrine", "comitium", "basilica", "macellum", "bridge", "curia", "wall", "emporium", "warehouse"];
pub fn inscribe(w: &V, ty: &str, role: &str, tile: f64) {
    let r = w.get("settlement").get("realm"); if !r.truthy() || !CIVIC.contains(&role) { return; }
    let actors = w.get("society").get("actors");
    let names: Vec<V> = crate::house::magistrates(w).into_iter().map(|id| actors.find(|a| a.get("id").same(&id))).filter(|a| a.truthy()).map(|a| a.get("name")).collect();
    let list = r.get("inscriptions"); list.push(obj! {"day" => w.f("day"), "type" => ty, "tile" => tile, "names" => V::arr(names)});
    if list.len() > LIMIT { list.shift(); }
}
pub fn validate_inscriptions(w: &V) -> R<()> {
    let list = w.get("settlement").get("realm").get("inscriptions"); let day = w.f("day"); let tiles = w.get("map").get("tiles").len() as f64;
    let items = list.items(); let buildings = crate::content::buildings(w);
    require_state(list.is_arr() && items.len() <= LIMIT && items.iter().enumerate().all(|(i, x)| crate::settlement::sorted_keys(x) == "day,names,tile,type" && x.get("day").int_in(0.0, day) && (i == 0 || x.f("day") >= items[i - 1].f("day"))
        && x.get("type").is_str() && buildings.has(&x.sv("type")) && x.get("tile").int_in(0.0, tiles - 1.0) && x.get("names").is_arr() && x.get("names").len() <= 2 && x.get("names").items().iter().all(|n| n.is_str() && n.as_str().chars().count() <= 60)), "inscriptions")
}
