//! Port of src/immersive-campaign.js (runtime map; catalogue building stays in the content exporter).
use crate::kernel::roll;
use crate::obj;
use crate::value::*;
pub fn make_ostia_map(w: &V) {
    let size = 64i64; let mut tiles = Vec::with_capacity(4096);
    for y in 0..size { for x in 0..size {
        let bank = 23 + ((32 - x) as f64 / 8.0).floor() as i64;
        let mut terrain = if (y >= bank - 1 && y <= bank) || (x < 10 && y > 53 + x) { "water" } else { "grass" };
        if ((47..=54).contains(&x) && (39..=46).contains(&y)) || ((16..=23).contains(&x) && (43..=50).contains(&y)) || ((2..=7).contains(&x) && (8..=15).contains(&y)) { terrain = "forest"; }
        if (55..=58).contains(&x) && (48..=50).contains(&y) { terrain = "hill"; }
        if (36..=56).contains(&x) && (37..=55).contains(&y) && terrain == "grass" { terrain = "field"; }
        let owner = if terrain == "field" { "private" } else { "public" }; let id = (y * size + x) as f64;
        tiles.push(obj! {"id" => id, "x" => x as f64, "y" => y as f64, "terrain" => terrain, "owner" => owner, "road" => false, "building" => V::Null, "fertility" => 75.0 + roll(w, "soil", &V::from(id), 25.0)});
    } }
    w.set("map", obj! {"width" => 64, "height" => 64, "tiles" => V::arr(tiles.clone())});
    let at = |x: i64, y: i64| &tiles[(y * size + x) as usize];
    let local = |u: f64, v: f64| (32 + round((883.0 * u + 469.0 * v) / 1000.0) as i64, 32 + round((-469.0 * u + 883.0 * v) / 1000.0) as i64);
    let lane = |a: (i64, i64), b: (i64, i64)| {
        let (mut x, mut y) = a; let (ex, ey) = b; let (dx, dy) = ((ex - x).abs(), (ey - y).abs()); let (sx, sy) = (if x < ex { 1 } else { -1 }, if y < ey { 1 } else { -1 }); let mut error = dx - dy;
        let mark = |x: i64, y: i64| { let t = at(x, y); if !t.is("terrain", "water") { t.set("road", true); t.set("owner", "public"); if t.is("terrain", "field") { t.set("terrain", "grass"); } } };
        mark(x, y);
        while x != ex || y != ey { let e = 2 * error; if e > -dy && x != ex { error -= dy; x += sx; mark(x, y); } if e < dx && y != ey { error += dx; y += sy; mark(x, y); } }
    };
    lane(local(-6.0, 0.0), local(6.0, 0.0)); lane(local(0.0, -4.0), local(0.0, 4.0));
    lane((32, 32), (32, 24)); lane((37, 29), (61, 24)); lane((34, 36), (43, 61)); lane((38, 46), (55, 47));
    let put = |(x, y): (i64, i64), ty: &str, owner: &str| { let t = at(x, y); t.set("owner", owner); t.set("terrain", if ty == "farm" { "field" } else { "grass" }); t.set("building", obj! {"type" => ty, "progress" => 100, "level" => 1, "condition" => 100}); };
    put((32, 32), "forum", "public"); put(local(-2.0, 2.0), "granary", "public"); put(local(2.0, 2.0), "market", "public"); put(local(0.0, 2.0), "well", "public"); put(local(0.0, -2.0), "temple", "sacred");
    for (u, v) in [(-5, -3), (-3, -3), (-1, -3), (1, -3), (3, -3), (5, -3), (-5, 3), (-3, 3), (-1, 3), (1, 3), (3, 3), (5, 3), (-7, -1), (-7, 1), (7, -1), (7, 1), (-4, 5), (4, 5)] { put(local(u as f64, v as f64), "housing", "private"); }
    for i in 0..6 { put((40 + (i % 3) * 3, 42 + (i / 3) * 4), "farm", "private"); }
    for i in 0..20 { let t = at(38 + i % 10, 39 + i / 10); t.set("terrain", "field"); t.set("owner", "private"); t.set("estateId", i as f64); }
    for (x, y) in [(40, 27), (41, 27), (42, 27), (43, 27), (44, 27), (45, 26), (46, 26), (47, 26), (48, 26), (42, 29), (44, 29), (46, 28)] {
        let t = at(x, y); if t.is("owner", "public") && t.is("terrain", "grass") && !t.t("road") && !t.t("building") && t.get("estateId").is_undef() { t.set("owner", "private"); }
    }
}
