//! Port of src/frontier-maps.js: authored 64×64 town maps.
use crate::kernel::roll;
use libm::sin;
use crate::value::*;
use crate::{obj, throw};
const SIZE: i64 = 64;
/// The registry town whose map is drawn from a declarative spec for this atlas (undefined otherwise).
fn site_town(atlas: &str) -> V { crate::towns::towns().into_iter().map(|(_, t)| t).find(|t| t.is("atlas", atlas) && t.get("map").is_obj()).unwrap_or(V::Undef) }
pub fn is_atlas(id: &str) -> bool { matches!(id, "ostia-castrum" | "cosa-arx" | "fregellae-plateau" | "agyrium-height" | "generated") || site_town(id).is_obj() }
pub fn place_of_atlas(id: &str) -> V {
    match id { "ostia-castrum" => V::str("ostia"), "cosa-arx" => V::str("cosa"), "fregellae-plateau" => V::str("fregellae"), "agyrium-height" => V::str("agyrium"), _ => { let t = site_town(id); if t.is_obj() { t.get("place") } else { V::Null } } }
}
struct Canvas { tiles: Vec<V> }
impl Canvas {
    fn at(&self, x: i64, y: i64) -> Option<&V> { (x >= 0 && y >= 0 && x < SIZE && y < SIZE).then(|| &self.tiles[(y * SIZE + x) as usize]) }
    fn paint(&self, test: impl Fn(f64, f64) -> bool, terrain: &str) { for t in &self.tiles { if test(t.f("x"), t.f("y")) { t.set("terrain", terrain); } } }
    fn mark(&self, t: &V) { if !t.is("terrain", "water") { t.set("road", true); t.set("owner", "public"); if t.is("terrain", "field") || t.is("terrain", "forest") { t.set("terrain", "grass"); } } }
    fn lane(&self, a: (i64, i64), b: (i64, i64)) {
        let (mut x, mut y) = a; let (ex, ey) = b; let (dx, dy) = ((ex - x).abs(), (ey - y).abs()); let (sx, sy) = (if x < ex { 1 } else { -1 }, if y < ey { 1 } else { -1 });
        let mut error = dx - dy;
        let mark = |x: i64, y: i64| if let Some(t) = self.at(x, y) { self.mark(t) };
        mark(x, y);
        while x != ex || y != ey { let e = 2 * error; if e > -dy && x != ex { error -= dy; x += sx; mark(x, y); } if e < dx && y != ey { error += dx; y += sy; mark(x, y); } }
    }
    fn put(&self, x: i64, y: i64, ty: &str, owner: &str, terrain: Option<&str>) {
        let t = self.at(x, y).expect("map put inside canvas"); t.set("owner", owner); t.set("road", false);
        t.set("terrain", terrain.unwrap_or(if ty == "farm" { "field" } else { "grass" }));
        t.set("building", obj! {"type" => ty, "progress" => 100, "level" => 1, "condition" => 100});
    }
    fn estates(&self, test: impl Fn(f64, f64) -> bool) -> R<()> {
        let open: Vec<&V> = self.tiles.iter().filter(|t| t.is("terrain", "field") && !t.t("building") && !t.t("road") && test(t.f("x"), t.f("y"))).collect();
        if open.len() < 20 { throw!("Map needs twenty estate parcels"); }
        for i in 0..20 { let t = open[floor((i as f64 + 0.5) * open.len() as f64 / 20.0) as usize]; t.set("owner", "private"); t.set("estateId", i); }
        // The ploughland round each estate's parcel is the estate's own; what lies beyond stays the town's to let.
        for e in self.tiles.iter().filter(|t| t.has("estateId")) { for dy in -ESTATE_REACH..=ESTATE_REACH { for dx in -ESTATE_REACH..=ESTATE_REACH {
            if let Some(t) = self.at(e.f("x") as i64 + dx, e.f("y") as i64 + dy) { if t.is("terrain", "field") && !t.t("building") && !t.t("road") { t.set("owner", "private"); } }
        } } }
        Ok(())
    }
}
fn wobble(x: f64, y: f64, a: f64, b: f64) -> f64 { sin(x * a + y * b) + sin(x * b * 1.7 - y * a * 1.3) * 0.5 }
fn canvas(w: &V) -> Canvas {
    let mut tiles = Vec::with_capacity((SIZE * SIZE) as usize);
    for y in 0..SIZE { for x in 0..SIZE { let id = y * SIZE + x; tiles.push(obj! {"id" => id as f64, "x" => x as f64, "y" => y as f64, "terrain" => "grass", "owner" => "public", "road" => false, "building" => V::Null, "fertility" => 75.0 + roll(w, "soil", &V::from(id as f64), 25.0)}); } }
    w.set("map", obj! {"width" => SIZE as f64, "height" => SIZE as f64, "tiles" => V::arr(tiles.clone())});
    Canvas { tiles }
}
/// A hilltop town: a plateau (stretched east–west by `stretch`) ringed by slopes, its grid stopping at the brow.
fn hill_town(m: &Canvas, cx: i64, cy: i64, r: f64, gates: &[(i64, i64)], slope: f64, shape: [i64; 4], stretch: f64) -> Plan {
    let (cxf, cyf) = (cx as f64, cy as f64);
    m.paint(|x, y| { let d = hypot((x - cxf) / stretch, (y - cyf) * 1.15) + wobble(x, y, 0.5, 0.7) * 0.8; d >= r && d < r + slope }, "hill");
    grid(m, cx, cy, gates, shape, true)
}
#[derive(Clone, Copy)]
struct Plan { cx: i64, cy: i64, hx: i64, hy: i64, sx: i64, sy: i64, cols: i64, rows: i64 }
const PLAN: [i64; 4] = [3, 2, 4, 4];
/// The block grid of a planned town: `cols`×`rows` blocks of `sx`×`sy` parcels, with lanes out to its gates;
/// on a hill site the streets stop at the brow and only the gate roads climb the slope.
fn grid(m: &Canvas, cx: i64, cy: i64, gates: &[(i64, i64)], [cols, rows, sx, sy]: [i64; 4], brow: bool) -> Plan {
    let (hx, hy) = (cols * sx / 2, rows * sy / 2);
    for &g in gates { m.lane((g.0.clamp(cx - hx, cx + hx), g.1.clamp(cy - hy, cy + hy)), g); }
    let street = |x0: i64, y0: i64, x1: i64, y1: i64| { for y in y0..=y1 { for x in x0..=x1 { if let Some(t) = m.at(x, y) { if !(brow && t.is("terrain", "hill")) { m.mark(t); } } } } };
    for i in 0..=cols { street(cx - hx + i * sx, cy - hy - 2, cx - hx + i * sx, cy + hy + 2); }
    for j in 0..=rows { street(cx - hx - 1, cy - hy + j * sy, cx + hx + 1, cy - hy + j * sy); }
    Plan { cx, cy, hx, hy, sx, sy, cols, rows }
}
const ESTATE_REACH: i64 = 2;
fn core(m: &Canvas, p: Plan, forum: (i64, i64), temple: (i64, i64, Option<&str>), granary: (i64, i64), market: (i64, i64), well: (i64, i64)) {
    let Plan { cx, cy, hx, hy, sx, sy, cols, rows } = p;
    m.put(cx + forum.0, cy + forum.1, "forum", "public", None);
    m.put(cx + granary.0, cy + granary.1, "granary", "public", None);
    m.put(cx + market.0, cy + market.1, "market", "public", None);
    m.put(cx + well.0, cy + well.1, "well", "public", None);
    m.put(cx + temple.0, cy + temple.1, "temple", "sacred", temple.2);
    let free = |x: i64, y: i64| m.at(cx + x, cy + y).is_some_and(|t| !t.t("building") && !t.t("road") && !t.is("terrain", "water") && !t.is("terrain", "hill"));
    // The lots that touch the forum stay open: they are its square.
    let square = |x: i64, y: i64| (x - forum.0).abs().max((y - forum.1).abs()) <= 1;
    let lines_x: Vec<i64> = (0..=cols).map(|i| i * sx - hx).collect(); let lines_y: Vec<i64> = (0..=rows).map(|j| j * sy - hy).collect();
    // The smiths keep a forge on the first open lot in the middle of a block.
    if let Some((x, y)) = lines_y[..rows as usize].iter().flat_map(|&y| lines_x[..cols as usize].iter().map(move |&x| (x + sx / 2, y + sy / 2))).find(|&(x, y)| free(x, y) && !square(x, y)) { m.put(cx + x, cy + y, "smithy", "public", None); }
    // Houses line the street fronts of every block; the middle of a deep block is gardens and the town's own lots.
    let mut fronts: Vec<i64> = lines_y.iter().flat_map(|&y| [y - 1, y + 1]).filter(|y| !lines_y.contains(y)).collect(); fronts.sort_unstable(); fronts.dedup();
    for y in fronts { for x in 1 - hx..hx { if !lines_x.contains(&x) && free(x, y) && !square(x, y) { m.put(cx + x, cy + y, "housing", "private", None); } } }
}
fn cosa(w: &V) -> R<()> {
    let m = canvas(w); let (cx, cy) = (27i64, 27i64);
    let shore = |x: f64| 50.0 + round(3.0 * sin(x / 7.0) + if x > 40.0 { -(x - 40.0) * 0.35 } else { 0.0 });
    let lagoon = |x: f64, y: f64| { let (a, b) = ((x - 49.0) / 8.0, (y - 38.0) / 3.4); a * a + b * b <= 1.0 };
    m.paint(|x, y| y >= shore(x), "water");
    m.paint(lagoon, "water");
    m.paint(|x, y| (46.0..=47.0).contains(&x) && y >= 40.0 && y < shore(x), "water");
    m.paint(|x, y| y < 5.0 + wobble(x, y, 0.3, 0.2) * 2.0 || (x < 5.0 && y < 30.0), "forest");
    m.paint(|x, y| (6.0..=18.0).contains(&x) && (10.0..=24.0).contains(&y) && wobble(x, y, 0.9, 0.6) > -1.1, "field");
    m.paint(|x, y| (40.0..=60.0).contains(&x) && (11.0..=30.0).contains(&y) && !lagoon(x, y), "field");
    m.paint(|x, y| (8.0..=13.0).contains(&x) && (38.0..=43.0).contains(&y), "hill");
    let plan = hill_town(&m, cx, cy, 9.0, &[(cx - 11, cy - 6), (cx + 12, cy - 4), (cx + 6, cy + 11)], 3.0, [4, 3, 3, 4], 1.0);
    m.paint(|x, y| hypot(x - (cx - 5) as f64, y - (cy + 6) as f64) < 2.3, "hill");
    core(&m, plan, (3, -2), (-5, 6, Some("hill")), (1, -2), (3, 2), (-1, -2));
    m.put(cx - 1, cy - 6, "temple", "sacred", None);
    m.lane((0, 45), (63, 41)); m.lane((cx + 6, cy + 11), (45, 41)); m.lane((cx - 11, cy - 6), (12, 17)); m.lane((cx + 12, cy - 4), (50, 20)); m.lane((38, 30), (38, 44));
    m.put(45, 42, "landing", "public", None);
    for i in 0..6 { m.put(43 + (i % 3) * 5, 14 + (i / 3) * 6, "farm", "private", None); }
    m.estates(|x, y| (6.0..=18.0).contains(&x) || (x >= 40.0 && y <= 30.0))
}
fn fregellae(w: &V) -> R<()> {
    let m = canvas(w); let (cx, cy) = (26i64, 24i64);
    let liris = |y: f64| 48.0 - round(y * 0.2 + 2.0 * sin(y / 6.0));
    m.paint(|x, y| x >= liris(y) && x <= liris(y) + 1.0, "water");
    let sacco = |x: f64| 50.0 + round(2.0 * sin(x / 9.0));
    m.paint(|x, y| x <= liris(y) && y >= sacco(x) && y <= sacco(x) + 1.0, "water");
    m.paint(|x, y| (x > liris(y) + 6.0 && y < 26.0 + 3.0 * sin(x / 6.0)) || (y < 6.0 + sin(x / 4.0) && x < 20.0), "forest");
    m.paint(|x, y| y > 38.0 && y < sacco(x) - 1.0 && x < liris(y) - 1.0, "field");
    m.paint(|x, y| x > liris(y) + 2.0 && y > 30.0, "field");
    m.paint(|x, y| (3.0..=9.0).contains(&x) && (30.0..=35.0).contains(&y), "hill");
    let plan = hill_town(&m, cx, cy, 9.0, &[(cx - 12, cy - 8), (cx + 13, cy + 2), (cx - 2, cy + 12)], 4.0, [4, 3, 4, 4], 1.0);
    core(&m, plan, (1, 0), (-1, -4, None), (-1, 0), (1, 4), (3, 0));
    let l = |y: i64| liris(y as f64) as i64;
    m.lane((0, 8), (cx - 12, cy - 8)); m.lane((cx + 13, cy + 2), (l(cy + 2) - 1, cy + 2)); m.lane((l(cy + 2) + 2, cy + 2), (63, cy - 2));
    m.lane((cx - 2, cy + 12), (cx - 2, 47)); m.lane((cx - 2, 44), (l(44) - 2, 44));
    m.put(l(cy + 2) - 1, cy + 3, "landing", "public", None);
    for i in 0..6 { m.put(8 + (i % 3) * 8, 41 + (i / 3) * 4, "farm", "private", None); }
    m.estates(|_, _| true)
}
fn agyrium(w: &V) -> R<()> {
    let m = canvas(w); let (cx, cy) = (30i64, 25i64);
    let river = |x: f64| 52.0 + round(3.0 * sin(x / 9.0));
    m.paint(|x, y| y >= river(x) && y <= river(x) + 1.0, "water");
    m.paint(|x, y| y > 36.0 && y < river(x) - 1.0, "field");
    m.paint(|x, y| y > river(x) + 2.0, "field");
    m.paint(|x, y| (y < 6.0 + 2.0 * sin(x / 5.0)) || (x > 55.0 + sin(y / 4.0) * 2.0 && y < 30.0), "forest");
    m.paint(|x, y| (4.0..=12.0).contains(&x) && (6.0..=16.0).contains(&y) && wobble(x, y, 0.7, 0.5) > -0.6, "field");
    m.paint(|x, y| (50.0..=55.0).contains(&x) && (32.0..=36.0).contains(&y), "hill");
    let plan = hill_town(&m, cx, cy, 9.0, &[(cx - 13, cy + 4), (cx + 12, cy - 6), (cx + 2, cy + 12)], 5.0, PLAN, 1.0);
    core(&m, plan, (-1, 0), (1, -4, None), (1, 0), (-1, 4), (3, 2));
    m.lane((cx - 13, cy + 4), (0, 32)); m.lane((cx + 12, cy - 6), (63, 18)); m.lane((cx + 2, cy + 12), (cx + 2, river((cx + 2) as f64) as i64 - 1)); m.lane((4, 44), (60, 44));
    for i in 0..6 { m.put(10 + (i % 3) * 18, 40 + (i / 3) * 5, "farm", "private", None); }
    m.estates(|_, _| true)
}
/// A new foundation on a landscape drawn from the world seed (Towns & trades v2): an optional coast,
/// a meandering river, hill country, woodland and fields round a gridded town. Integer random walks only.
fn generated(w: &V) -> R<()> {
    let m = canvas(w); let r = |key: &str, n: i64, id: i64| roll(w, &format!("generated-{key}"), &V::from(id as f64), n as f64) as i64;
    let terrain = |x: i64, y: i64| m.at(x, y).map(|t| t.sv("terrain"));
    let coast = r("coast", 3, 0);
    let mut edge = 5 + r("shore", 4, 0);
    for i in 0..SIZE {
        edge = 3.max(10.min(edge + r("shore-step", 3, i) - 1));
        for j in 0..edge { let t = match coast { 1 => m.at(j, i), 2 => m.at(i, SIZE - 1 - j), _ => None }; if let Some(t) = t { t.set("terrain", "water"); } }
    }
    let mut rx = 20 + r("river", 24, 0);
    for y in 0..SIZE {
        rx = 6.max((SIZE - 8).min(rx + r("meander", 3, y) - 1));
        for x in [rx, rx + 1] { m.at(x, y).expect("river inside map").set("terrain", "water"); }
    }
    let blob = |key: &str, ter: &str, count: i64, radius: i64| {
        for k in 0..count {
            let (bx, by, rad) = (6 + r(&format!("{key}-x"), SIZE - 12, k), 6 + r(&format!("{key}-y"), SIZE - 12, k), radius + r(&format!("{key}-r"), 3, k));
            m.paint(|x, y| { let (x, y) = (x as i64, y as i64); terrain(x, y).as_deref() != Some("water") && (x - bx).pow(2) + (y - by).pow(2) <= rad * rad - r(&format!("{key}-edge"), rad + 1, y * SIZE + x) }, ter);
        }
    };
    blob("hill", "hill", 2, 4); blob("wood", "forest", 3, 4);
    m.paint(|x, y| terrain(x as i64, y as i64).as_deref() == Some("grass") && (x < 2.0 || y < 2.0 || x > (SIZE - 3) as f64 || y > (SIZE - 3) as f64), "forest");
    // Town site: dry ground clear of water and hills, as close to the river as allowed.
    let clear = |cx: i64, cy: i64| { for y in cy - 8..=cy + 8 { for x in cx - 9..=cx + 9 { match terrain(x, y).as_deref() { None | Some("water") | Some("hill") => return false, _ => {} } } } true };
    let mut site: Option<(i64, i64, i64)> = None;
    for cy in 12..SIZE - 12 { for cx in 12..SIZE - 12 {
        if !clear(cx, cy) { continue; }
        let gap = (cx - 10 - rx).abs() + r("site", 4, cy * SIZE + cx);
        if site.is_none_or(|s| gap < s.2) { site = Some((cx, cy, gap)); }
    } }
    let (cx, cy) = match site { Some((x, y, _)) => (x, y), None => { m.paint(|x, y| (x - 32.0).abs() <= 9.0 && (y - 32.0).abs() <= 8.0, "grass"); (32, 32) } };
    m.paint(|x, y| (x as i64 - cx).abs() <= 9 && (y as i64 - cy).abs() <= 8, "grass");
    // The plan is the surveyors' choice: three or four blocks each way, of three or four parcels.
    core(&m, grid(&m, cx, cy, &[], [3 + r("cols", 2, 0), 2 + r("rows", 2, 0), 3 + r("sx", 2, 0), 3 + r("sy", 2, 0)], false), (-1, 0), (1, -4, None), (1, 0), (-1, 4), (3, 2));
    // Roads out to the four edges where the ground allows.
    for (ex, ey) in [(cx, 2), (cx, SIZE - 3), (2, cy), (SIZE - 3, cy)] { if terrain(ex, ey).as_deref() != Some("water") { m.lane((cx, cy), (ex, ey)); } }
    // Fields in the open country round the town, patchy rather than ruled.
    m.paint(|x, y| { let (x, y) = (x as i64, y as i64); let t = m.at(x, y).expect("tile"); let d = (x - cx).abs() + (y - cy).abs(); t.is("terrain", "grass") && !t.t("road") && !t.t("building") && (12..=30).contains(&d) && r("field", 100, y * SIZE + x) < 72 }, "field");
    for i in 0..6 { if let Some(t) = m.tiles.iter().find(|t| t.is("terrain", "field") && !t.t("road") && !t.t("building") && r("farm", 40, t.f("id") as i64) == i) { let (x, y) = (t.f("x") as i64, t.f("y") as i64); m.put(x, y, "farm", "private", None); } }
    m.estates(|_, _| true)
}
/// A town drawn from its registry spec (towns.js): water first, then land cover, the town and its works.
/// Land cover never replaces water.
fn site_map(w: &V, spec: &V) -> R<()> {
    let m = canvas(w); let town = spec.get("town"); let (cx, cy) = (town.at(0).i(), town.at(1).i());
    let cover = |terrain: &str, test: &dyn Fn(f64, f64) -> bool| { let water = terrain == "water"; for t in &m.tiles { if test(t.f("x"), t.f("y")) && (water || !t.is("terrain", "water")) { t.set("terrain", terrain); } } };
    let pair = |v: V| (v.at(0).i(), v.at(1).i());
    let shape = |v: V| if v.is_undef() { PLAN } else { [v.at(0).i(), v.at(1).i(), v.at(2).i(), v.at(3).i()] };
    let mut plan = Plan { cx, cy, hx: 6, hy: 4, sx: 4, sy: 4, cols: 3, rows: 2 };
    for op in spec.get("ops").items() {
        let a = |i: usize| op.at(i + 1); let n = |i: usize| op.at(i + 1).n();
        match op.at(0).as_str() {
            "sea" => { let side = a(0).s(); let (base, amp, period, tilt) = (n(1), n(2), n(3), n(4)); let edge = |v: f64| base + round(amp * sin(v / period) + tilt * (v - 32.0));
                cover("water", &|x, y| match &*side { "s" => y >= edge(x), "n" => y <= edge(x), "e" => x >= edge(y), _ => x <= edge(y) }); }
            "river" => { let axis = a(0).s(); let (base, drift, amp, period, width) = (n(1), n(2), n(3), n(4), n(5)); let from = if a(6).is_undef() { 0.0 } else { n(6) }; let to = if a(7).is_undef() { (SIZE - 1) as f64 } else { n(7) };
                let course = |v: f64| base + round(drift * v + amp * sin(v / period));
                cover("water", &|x, y| { let (along, across) = if &*axis == "x" { (x, y) } else { (y, x) }; let c = course(along); along >= from && along <= to && across >= c && across < c + width }); }
            "blob" => { let (bx, by, rx, ry, wob) = (n(1), n(2), n(3), n(4), n(5)); cover(a(0).as_str(), &|x, y| { let (dx, dy) = ((x - bx) / rx, (y - by) / ry); dx * dx + dy * dy + wob * 0.25 * wobble(x, y, 0.5, 0.7) <= 1.0 }); }
            "rect" => { let (x0, y0, x1, y1, wob) = (n(1), n(2), n(3), n(4), n(5)); cover(a(0).as_str(), &|x, y| x >= x0 && x <= x1 && y >= y0 && y <= y1 && (wob == 0.0 || wobble(x, y, 0.9, 0.6) > -1.5 * wob)); }
            "hilltown" => { let gates: Vec<(i64, i64)> = a(2).items().into_iter().map(pair).collect(); plan = hill_town(&m, cx, cy, n(0), &gates, n(1), shape(a(3)), if a(4).is_undef() { 1.0 } else { n(4) }); }
            "grid" => { let gates: Vec<(i64, i64)> = a(0).items().into_iter().map(pair).collect(); plan = grid(&m, cx, cy, &gates, shape(a(1)), false); }
            "core" => { let t = a(1); let terrain = t.at(2).s(); core(&m, plan, pair(a(0)), (t.at(0).i(), t.at(1).i(), t.at(2).is_str().then_some(&*terrain)), pair(a(2)), pair(a(3)), pair(a(4))); }
            "lane" => m.lane((a(0).i(), a(1).i()), (a(2).i(), a(3).i())),
            "put" => { let owner = a(3).s(); let terrain = a(4).s(); m.put(a(0).i(), a(1).i(), a(2).as_str(), if a(3).is_str() { &owner } else { "public" }, a(4).is_str().then_some(&*terrain)); }
            "farms" => { for i in 0..6 { m.put(a(0).i() + (i % 3) * a(2).i(), a(1).i() + (i / 3) * a(3).i(), "farm", "private", None); } }
            "estates" => { let (x0, y0, x1, y1) = (n(0), n(1), n(2), n(3)); m.estates(|x, y| x >= x0 && x <= x1 && y >= y0 && y <= y1)?; }
            _ => throw!("Unknown map operation"),
        }
    }
    Ok(())
}
pub fn make_frontier_map(w: &V, atlas: &str) -> R<()> {
    let site = site_town(atlas); if site.is_obj() { return site_map(w, &site.get("map")); }
    match atlas { "cosa-arx" => cosa(w), "fregellae-plateau" => fregellae(w), "agyrium-height" => agyrium(w), "generated" => generated(w), _ => throw!("Unknown frontier atlas") }
}

/// Sets a 64×64 site map inside an 80×80 one: a belt of country all round, drawn from the atlas plan, with the town's outlying works.
pub fn enlarge_map(w:&V, atlas:&str, size:i32) {
    thread_local! {static PLANS:V=crate::json::parse(include_str!("../../../content/province-plans.json")).unwrap();}
    let plan_key=if atlas=="ostia-castrum"{match w.get("options").get("scenario").as_str(){"harbor"=>"ostia-harbour","wartime-218"=>"ostia-levy",_=>atlas}}else{atlas};let plan=PLANS.with(|p|p.get(plan_key));let old=w.get("map").get("tiles");
    let (pad,cells,blocks,buildings)=((size-64)/2,size/4,size/8,w.path(&["content","buildings"]));let off=pad-8;
    let at_old=|x:i32,y:i32|old.at((y.clamp(0,63)*64+x.clamp(0,63)) as usize);
    let die=|key:&str,n:i32,m:f64|roll(w,key,&V::from(n as f64),m) as i32;
    let work=|key:&str|obj!{"type"=>key,"progress"=>100,"level"=>1,"condition"=>100};
    let mut tiles=Vec::with_capacity((size*size) as usize);
    for y in 0..size {let row_value=plan.get("rows").at((y-off).max(0) as usize);let row=if y>=off{row_value.as_str()}else{""};
        for x in 0..size {let (id,ix,iy)=(y*size+x,x-pad,y-pad);let source=at_old(ix,iy);
            let t=if (0..64).contains(&ix)&&(0..64).contains(&iy) {let t=V::from_entries(source.entries());t.set("id",id as f64);t.set("x",x as f64);t.set("y",y as f64);t} else {
                let cell=(y/4)*cells+x/4;let near=at_old(ix+die("belt-x",cell,7.0)-3,iy+die("belt-y",cell,7.0)-3);let near_terrain=near.get("terrain");let land=near_terrain.as_str();
                let (patch,speck)=(die("belt-patch",cell,10.0),die("belt-speck",id,100.0));
                let road=source.get("road").truthy()&&land!="water"&&((0..64).contains(&ix)||(0..64).contains(&iy));
                let terrain=if road{"grass"}else if land=="water"{"water"}else if speck<5{"grass"}else if land=="grass"&&patch<3{"field"}else if land=="grass"&&patch==3{"forest"}else if land=="field"&&patch>6{"grass"}else{land};
                obj!{"id"=>id as f64,"x"=>x as f64,"y"=>y as f64,"terrain"=>terrain,"owner"=>"public","road"=>road,"building"=>V::Null,"fertility"=>75.0+roll(w,"soil",&V::from(id as f64),25.0)}
            };
            if let Some(ch)=if x>=off{row.as_bytes().get((x-off) as usize)}else{None}{let terrain=match ch{b'g'|b'r'=>Some("grass"),b'f'=>Some("field"),b't'=>Some("forest"),b'h'=>Some("hill"),b'w'=>Some("water"),_=>None};if let Some(land)=terrain{t.set("terrain",land);t.set("road",*ch==b'r');t.set("owner","public");}}
            tiles.push(t);
        }
    }
    for entry in plan.get("works").items(){let key=entry.at(1).s();if !buildings.has(&key){continue;}let id=entry.at(0).n() as i32;let t=&tiles[((id/80+off)*size+id%80+off) as usize];t.set("building",work(key.as_ref()));t.set("owner",match key.as_ref(){"housing"=>"private","temple"=>"sacred",_=>"public"});t.set("terrain","grass");t.set("road",false);}
    // Scattered settlement in the country the plan does not draw.
    let planned=|v:i32|!plan.is_nullish()&&v>=off&&v<off+80;
    let place=|x:i32,y:i32,key:&str|{let t=&tiles[(y*size+x) as usize];let terrain=t.get("terrain");if !t.get("building").is_null()||t.get("road").truthy()||!matches!(terrain.as_str(),"grass"|"field")||!buildings.has(key){return;}
        t.set("building",work(key));t.set("owner",match key{"housing"|"farm"=>"private","temple"=>"sacred",_=>"public"});t.set("terrain","grass");};
    for by in 0..blocks {for bx in 0..blocks {let block=by*blocks+bx;let (x,y,kind)=(bx*8+2+die("belt-wx",block,4.0),by*8+2+die("belt-wy",block,4.0),die("belt-work",block,8.0));
        if (planned(x)&&planned(y))||((pad..pad+64).contains(&x)&&(pad..pad+64).contains(&y))||kind>4{continue;}
        if kind<2{place(x,y,"housing");place(x+1,y,"housing");place(x,y+1,"farm");}else{place(x,y,match kind{2=>"farm",3=>"pasture",_=>"compitum"});}
    }}
    w.set("map",obj!{"width"=>size,"height"=>size,"tiles"=>V::arr(tiles)});
}
