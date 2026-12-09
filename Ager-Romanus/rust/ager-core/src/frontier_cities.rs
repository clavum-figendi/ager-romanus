//! Port of src/frontier-cities.js (runtime part; catalogue building stays in the content exporter).
use crate::towns::town;
use crate::value::*;
pub fn name_frontier_neighbors(w: &V) {
    let scenario = w.get("options").sv("scenario"); let c = town(&scenario);
    if c.is_obj() && w.get("content").get("scenarios").get(&scenario).get("office").same(&c.get("office")) {
        for (i, n) in w.get("neighbors").items().iter().enumerate() { let name = c.get("neighbors").at(i); if name.is_str() { n.set("name", name); } }
    }
}
