//! Port of src/census.js: Roman census classes derived from a household group's property.
use crate::value::*;
pub struct CensusClass { pub id: &'static str, pub min: f64, pub turnout_bp: f64, pub weight: f64 }
pub const CENSUS_CLASSES: [CensusClass; 7] = [
    CensusClass { id: "equites", min: 1000.0, turnout_bp: 7000.0, weight: 6.0 },
    CensusClass { id: "prima", min: 400.0, turnout_bp: 5000.0, weight: 4.0 },
    CensusClass { id: "secunda", min: 300.0, turnout_bp: 3000.0, weight: 2.0 },
    CensusClass { id: "tertia", min: 200.0, turnout_bp: 1500.0, weight: 1.0 },
    CensusClass { id: "quarta", min: 100.0, turnout_bp: 800.0, weight: 1.0 },
    CensusClass { id: "quinta", min: 44.0, turnout_bp: 400.0, weight: 1.0 },
    CensusClass { id: "proletarii", min: 0.0, turnout_bp: 100.0, weight: 0.0 },
];
pub const LAND_COINS: f64 = 30.0;
pub fn roman_citizens(g: &V) -> bool { g.is("citizenship", "roman") && !g.is("legalCondition", "enslaved") && g.f("count") > 0.0 }
pub fn census_rating(w: &V, g: &V) -> f64 {
    let estates = w.get("estates"); let mut land = 0.0;
    for t in w.get("society").get("tenures").items() { if t.get("owner").same(&g.get("id")) { let e = estates.find(|x| x.get("id").same(&t.get("estate"))); land += e.f("area") * e.f("soil"); } }
    floor((g.f("wealth") + floor(land * LAND_COINS / 100.0)) / g.f("count"))
}
pub fn census_class(w: &V, g: &V) -> Option<&'static CensusClass> {
    if !roman_citizens(g) { return None; }
    let r = census_rating(w, g);
    CENSUS_CLASSES.iter().find(|c| r >= c.min && (c.id != "equites" || g.is("legalCondition", "freeborn")))
}
