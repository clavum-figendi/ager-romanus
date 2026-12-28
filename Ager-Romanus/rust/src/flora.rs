//! Trees, grasses, reeds and standing corn of a neighbourhood of parcels, as one
//! mesh. Each ring of a trunk or a crown has its own radius and middle, so trunks
//! lean, boughs spread and no two crowns are alike.
use super::noise;
use std::cell::RefCell;
use std::f32::consts::TAU;

/// Words before the heights, of a parcel and of a tree in the input.
const HEAD: usize = 7;
const PARCEL: usize = 4;
const TREE: usize = 5;
const SHORE: u32 = 1;
const GRASS: u32 = 2;
const CROP: u32 = 4;
/// The water is the sea: no reeds stand in it.
const SALT: u32 = 8;
/// Lower than this over the water lie silt and gravel, on which nothing green stands (scene-art.js).
const STRAND: f32 = 0.045;
/// What the shader multiplies the packed sway and the packed green by.
const SWAY: f32 = 0.0625;
const GREEN: f32 = 2.5;

type Point = [f32; 3];

fn chance(a: u32, b: u32) -> f32 {
    noise(a, b) as f32
}
fn linear(colour: u32) -> Point {
    [16, 8, 0].map(|shift| {
        let v = (colour >> shift & 255) as f32 / 255.;
        if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
    })
}

#[derive(Default)]
struct Flora {
    input: Vec<f32>,
    points: Vec<Point>,
    dyes: Vec<[u8; 4]>,
    growth: Vec<[u16; 2]>,
    index: Vec<u32>,
    /// The corner of the neighbourhood, its size in parcels and the heights of their corners.
    corner: [f32; 2],
    size: [usize; 2],
    heights: Vec<f32>,
}

impl Flora {
    fn ground(&self, x: f32, z: f32) -> f32 {
        let [w, h] = self.size;
        let (u, v) = (x - self.corner[0], z - self.corner[1]);
        let (i, j) = ((u.max(0.) as usize).min(w - 1), (v.max(0.) as usize).min(h - 1));
        let (u, v) = ((u - i as f32).clamp(0., 1.), (v - j as f32).clamp(0., 1.));
        let at = |i: usize, j: usize| self.heights[j * (w + 1) + i];
        (at(i, j) * (1. - u) + at(i + 1, j) * u) * (1. - v) + (at(i, j + 1) * (1. - u) + at(i + 1, j + 1) * u) * v
    }
    /// The dye is kept as its square root, for most leaves are dark.
    fn point(&mut self, at: Point, dye: Point, light: f32, sway: f32, green: f32) -> u32 {
        let [r, g, b] = dye.map(|v| ((v * light).clamp(0., 1.).sqrt() * 255. + 0.5) as u8);
        self.points.push(at);
        self.dyes.push([r, g, b, 255]);
        self.growth.push([(sway / SWAY * 65535.) as u16, (green / GREEN * 65535.) as u16]);
        self.points.len() as u32 - 1
    }
    fn branch(&mut self, a: Point, b: Point, r: f32, dye: Point, sides: u32) {
        let base = self.points.len() as u32;
        for (end, [x, y, z]) in [a, b].into_iter().enumerate() {
            let width = if end == 0 { r } else { r * 0.54 };
            for i in 0..sides {
                let (dz, dx) = (TAU * i as f32 / sides as f32).sin_cos();
                self.point([x + dx * width, y, z + dz * width], dye, 0.67 - 0.27 * dx + 0.09 * dz, 0., 0.);
            }
        }
        for i in 0..sides {
            let (k, l) = (base + i, base + (i + 1) % sides);
            self.index.extend([k, l, k + sides, l, l + sides, k + sides]);
        }
    }
    #[allow(clippy::too_many_arguments)]
    fn crown(&mut self, [x, y, z]: Point, w: f32, h: f32, dye: Point, seed: u32, green: f32, compact: bool) {
        let n = if compact { 6 } else { 9 };
        // Whole turns taken off before the angle loses its small change.
        let first = (seed as f64 % std::f64::consts::TAU) as f32;
        let bottom = self.point([x, y - h, z], dye, 0.28, 0.004, green);
        for row in 0..2 {
            let up = row as f32;
            for i in 0..n {
                let (sn, cs) = (i as f32 * TAU / n as f32 + up * 0.32 + first).sin_cos();
                let f = chance(seed, i + row * n);
                let r = w * (0.64 + 0.45 * f) * if row == 1 { 0.78 } else { 1. };
                let light = (0.45 + up * 0.56 + 0.27 * f) * (1. - 0.28 * cs);
                self.point([x + cs * r, y + h * (up - 0.53 + 0.36 * (f - 0.5)), z + sn * r], dye, light, 0.007 + up * 0.004, green);
            }
        }
        // Folded sprays at the sunlit margins of each branch.
        for i in 0..n * if compact { 3 } else { 5 } {
            let (dz, dx) = (i as f32 * 2.4 + first).sin_cos();
            let t = chance(seed, i + 79) - 0.43;
            let r = w * (0.78 + 0.33 * chance(seed, i + 46) - t * t * 0.43);
            let v = y + h * t;
            let light = (0.77 + 0.47 * chance(seed, i + 63) + t * 0.57) * (1. - 0.23 * dx);
            let (u, q, b) = (x + r * dx, z + r * dz, 0.105 * w);
            let k = self.point([u - 0.23 * w * dx, v - 0.19 * h, q - 0.23 * w * dz], dye, light * 0.58, 0.008, green);
            self.point([u - b * dz, v, q + b * dx], dye, light, 0.011, green);
            self.point([u + b * dz, v, q - b * dx], dye, light * 0.87, 0.011, green);
            self.point([u + 0.19 * w * dx, v + h * (chance(i, seed) * 0.39 - 0.13), q + 0.19 * w * dz], dye, light + 0.26, 0.014, green);
            self.index.extend([k, k + 1, k + 2, k + 1, k + 2, k + 3]);
        }
        let top = self.point([x, y + h, z], dye, 1.57, 0.014, green);
        for i in 0..n {
            let (k, l) = (bottom + 1 + i, bottom + 1 + (i + 1) % n);
            self.index.extend([bottom, k, l, k, l, k + n, l, l + n, k + n, k + n, l + n, top]);
        }
    }

    fn tree(&mut self, [x, z, h, species, seed]: [f32; TREE], compact: bool) {
        let (y, id) = (self.ground(x, z), (seed * 1e6) as u32);
        let species = species as u32;
        let (pine, palm, olive) = (species == 0, species == 4, species == 2);
        let stem = if palm { 0.72 } else if pine { 0.63 } else if olive { 0.31 } else { 0.42 };
        let (tx, ty) = (x + (seed - 0.5) * 0.13 * h, y + h * stem);
        self.branch([x, y - 0.04, z], [tx, ty, z], h * if olive { 0.054 } else { 0.031 }, linear(0x71503a), 5);
        if palm {
            self.fronds([tx, ty, z], h, id);
        } else if species == 1 || species == 5 {
            let wide = h * if species == 5 { 0.32 } else { 0.132 };
            for (j, colour) in [0x244737, 0x315736, 0x43693c, 0x547441].into_iter().enumerate() {
                let up = j as f32;
                self.crown([tx, y + h * (0.33 + 0.17 * up), z], wide * (1. - up * 0.18), h * 0.24, linear(colour), id + j as u32, 0.14, compact);
            }
        } else {
            let (colours, green) = if olive {
                ([0x65784a, 0x86955a, 0x9eac76], 0.42)
            } else if pine {
                ([0x345631, 0x557331, 0x708d3b], 0.26)
            } else {
                ([0x3d5a2e, 0x607e39, 0x85984a], 1.)
            };
            let (dyes, bark, count) = (colours.map(linear), linear(0x66432b), if compact { 6 } else { 10 });
            for i in 0..count {
                let share = i as f32 / count as f32;
                let (sn, cs) = (i as f32 * 2.4 + seed * 6.).sin_cos();
                let r = h * 0.29 * share.sqrt();
                let at = [tx + cs * r, ty + h * (0.25 - 0.19 * share + chance(i, id) * 0.098), z + sn * r];
                if i % 2 == 0 {
                    self.branch([tx, ty - 0.06 * h, z], at, h * 0.025, bark, 3);
                }
                self.crown(at, h * (0.145 + 0.084 * chance(id, i)), h * if pine { 0.079 } else { 0.163 }, dyes[i as usize % 3], id + i, green, compact);
            }
        }
    }
    fn fronds(&mut self, [tx, ty, z]: Point, h: f32, id: u32) {
        let [rib, leaf, edge, root, bow, tip] = [0x405436, 0x758e44, 0x95a44c, 0x57713b, 0x759542, 0x506638].map(linear);
        for i in 0..15 {
            let (sn, cs) = (i as f32 * 2.4).sin_cos();
            let (dx, dz, rise) = (h * cs, h * sn, 0.13 + 0.15 * chance(i, id));
            for j in 1..10 {
                let t = j as f32 / 10.;
                let (r, f, sway) = (0.42 * t, 0.085 * (t * TAU / 2.).sin(), 0.005 + t * 0.019);
                let v = ty + h * (4. * t * (1. - t) * (rise - 0.055) + t * (rise - 0.22));
                for side in [-1., 1.] {
                    let k = self.point([tx + r * dx, v, z + r * dz], rib, 0.9, sway, 0.22);
                    self.point([tx + (r + 0.046) * dx, v - 0.011 * h, z + (r + 0.046) * dz], leaf, 1., sway, 0.22);
                    self.point([tx + (r + 0.071) * dx + side * f * dz, v - 0.064 * h, z + (r + 0.071) * dz - side * f * dx], edge, 0.9, 0.022, 0.22);
                    self.index.extend([k, k + 1, k + 2]);
                }
            }
            let k = self.point([tx, ty, z], root, 0.64, 0.005, 0.35);
            for side in [-1., 1.] {
                self.point([tx + 0.21 * dx + side * 0.021 * dz, ty + h * rise, z + 0.21 * dz - side * 0.021 * dx], bow, 1.2, 0.012, 0.35);
            }
            self.point([tx + 0.42 * dx, ty + h * (rise - 0.22), z + 0.42 * dz], tip, 0.82, 0.024, 0.35);
            self.index.extend([k, k + 1, k + 2, k + 1, k + 3, k + 2]);
        }
    }

    /// Reeds and pebbles where the ground is hardly above the water.
    fn shore(&mut self, id: u32, x0: f32, z0: f32, salt: bool) {
        let [root, blade, tip, stone, foot] = [0x445023, 0x596729, 0xb5b459, 0xb7a886, 0x857660].map(linear);
        for j in 0..32 {
            let seed = id.wrapping_mul(71).wrapping_add(j);
            let (x, z) = (x0 + chance(seed, 33), z0 + chance(seed, 44));
            let y = self.ground(x, z);
            if !(-0.024..=0.031).contains(&y) {
                continue;
            }
            if chance(seed, 52) > 0.68 {
                if salt {
                    continue;
                }
                for i in 0..7 {
                    let (u, v) = (x + 0.09 * (chance(seed, i) - 0.5), z + 0.09 * (chance(seed, 15 + i) - 0.5));
                    let (sn, cs) = (i as f32).sin_cos();
                    let k = self.point([u - 0.008, y - 0.03, v], root, 0.55, 0., 0.);
                    self.point([u + 0.008, y - 0.03, v + 0.014], blade, 0.87, 0., 0.);
                    self.point([u + 0.05 * sn, y + 0.05 + 0.18 * chance(seed, 24 + i), v + 0.05 * cs], tip, 1., 0.016, 0.6);
                    self.index.extend([k, k + 1, k + 2]);
                }
            } else {
                let r = 0.015 + 0.048 * chance(seed, 37);
                let k = self.point([x, y + r * 0.54, z], stone, 1.04, 0., 0.);
                for i in 0..6 {
                    let (sn, cs) = (i as f32 * 1.0472).sin_cos();
                    self.point([x + cs * r, y - 0.012, z + sn * r * 0.76], foot, 0.72 - 0.25 * cs, 0., 0.);
                    self.index.extend([k, k + 1 + i, k + 1 + (i + 1) % 6]);
                }
            }
        }
    }
    /// Staggered rows of grain, or clumps of wild grasses with bright tips.
    fn meadow(&mut self, id: u32, x0: f32, z0: f32, field: bool, compact: bool) {
        let rows = if compact { 6 } else { 9 };
        let count = if field { rows * rows } else if compact { 7 } else { 13 };
        let dyes = if field { [0x946022, 0xb68b2c, 0xffda78] } else { [0x415022, 0x516320, 0x9daa55] }.map(linear);
        let (tall, green) = if field { (0.105, 2.) } else { (0.031, 1.2) };
        for j in 0..count {
            let seed = id.wrapping_mul(127).wrapping_add(j);
            let (u, v) = (chance(seed, 1), chance(seed, 2));
            let (x, z) = if field {
                (x0 + ((j % rows) as f32 + 0.3 + u * 0.4) / rows as f32, z0 + ((j / rows) as f32 + v) / rows as f32)
            } else {
                (x0 + u, z0 + v)
            };
            let (y, h) = (self.ground(x, z), tall * (0.65 + chance(seed, 3) * 0.73));
            if y < STRAND {
                continue;
            }
            let first = (seed as f64 % std::f64::consts::TAU) as f32;
            for k in 0..3 {
                let (sn, cs) = (first + k as f32 * 2.1).sin_cos();
                let (dx, dz) = (sn * 0.009, cs * 0.009);
                let i = self.point([x - dz, y - 0.009, z + dx], dyes[0], 0.76, 0., green);
                self.point([x + dz, y - 0.009, z - dx], dyes[1], 0.87, 0., green);
                self.point([x + dx * 1.7, y + h * (1. - 0.19 * k as f32), z + dz * 1.7], dyes[2], 1.18, h * 0.13, green);
                self.index.extend([i, i + 1, i + 2]);
            }
        }
    }

    fn plant(&mut self) {
        self.points.clear();
        self.dyes.clear();
        self.growth.clear();
        self.index.clear();
        let input = std::mem::take(&mut self.input);
        let [x, z, w, h, parcels, trees, compact]: [f32; HEAD] = input[..HEAD].try_into().unwrap();
        let (compact, cells) = (compact != 0., (w as usize + 1) * (h as usize + 1));
        self.corner = [x, z];
        self.size = [w as usize, h as usize];
        let (heights, rest) = input[HEAD..].split_at(cells);
        self.heights.clear();
        self.heights.extend_from_slice(heights);
        let (ground, rest) = rest.split_at(parcels as usize * PARCEL);
        for t in rest[..trees as usize * TREE].chunks_exact(TREE) {
            self.tree(t.try_into().unwrap(), compact);
        }
        for p in ground.chunks_exact(PARCEL) {
            // A number of a parcel keeps all its digits in the bits of a float.
            let (id, x, z, kind) = (p[0] as u32, p[1], p[2], p[3] as u32);
            if kind & SHORE != 0 && self.ground(x + 0.5, z + 0.5) < 0.065 {
                self.shore(id, x, z, kind & SALT != 0);
            }
            if kind & (GRASS | CROP) != 0 {
                self.meadow(id, x, z, kind & CROP != 0, compact);
            }
        }
        self.input = input;
    }
}

thread_local! { static FLORA: RefCell<Flora> = RefCell::new(Flora::default()); }
/// Room for the head, the heights, the parcels and the trees.
#[unsafe(no_mangle)]
pub fn flora_input(words: usize) -> *mut f32 {
    FLORA.with_borrow_mut(|f| {
        f.input.resize(words, 0.);
        f.input.as_mut_ptr()
    })
}
/// Plants a neighbourhood and answers how many vertices it has.
#[unsafe(no_mangle)]
pub fn flora() -> usize {
    FLORA.with_borrow_mut(|f| {
        f.plant();
        f.points.len()
    })
}
/// Points, dyes, growth and faces by number.
#[unsafe(no_mangle)]
pub fn flora_part(which: u32) -> *const u8 {
    FLORA.with_borrow(|f| match which {
        0 => f.points.as_ptr().cast(),
        1 => f.dyes.as_ptr().cast(),
        2 => f.growth.as_ptr().cast(),
        _ => f.index.as_ptr().cast(),
    })
}
#[unsafe(no_mangle)]
pub fn flora_corners() -> usize {
    FLORA.with_borrow(|f| f.index.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn planted(species: f32, kind: f32, compact: f32) -> Flora {
        let mut input = vec![8., 16., 8., 8., 1., 1., compact];
        input.extend((0..81).map(|i| if kind as u32 & SHORE != 0 { 0.01 } else { 0.1 + 0.01 * (i % 9) as f32 }));
        input.extend([4021., 10., 18., kind]);
        input.extend([12.5, 20.25, 0.8, species, 0.731]);
        let mut f = Flora { input, ..Flora::default() };
        f.plant();
        f
    }
    #[test]
    fn every_species_grows_from_the_ground_with_sound_faces() {
        for species in 0..7 {
            for compact in [0., 1.] {
                let f = planted(species as f32, 0., compact);
                assert!(f.points.len() > 60 && f.dyes.len() == f.points.len() && f.growth.len() == f.points.len());
                assert!(f.index.len() % 3 == 0 && f.index.iter().all(|&i| (i as usize) < f.points.len()));
                let (low, high) = f.points.iter().fold((9f32, -9f32), |(l, h), p| (l.min(p[1]), h.max(p[1])));
                let y = f.ground(12.5, 20.25);
                assert!((low - (y - 0.04)).abs() < 1e-4, "{low}");
                assert!(high > y + 0.5 && high < y + 1.2, "{species} {high}");
            }
        }
    }
    #[test]
    fn meadows_corn_and_shores_stay_on_their_parcel() {
        for (kind, least) in [(1., 40), (9., 20), (2., 60), (4., 400)] {
            let f = planted(0., kind, 0.);
            let bare = planted(0., 0., 0.).points.len();
            let own = &f.points[bare..];
            assert!(own.len() > least, "{kind} {}", own.len());
            assert!(own.iter().all(|p| p[0] > 9.8 && p[0] < 11.2 && p[2] > 17.8 && p[2] < 19.2));
        }
    }
    #[test]
    fn nothing_is_sown_on_the_strand() {
        for kind in [GRASS, CROP] {
            let mut f = planted(0., kind as f32, 0.);
            let bare = planted(0., 0., 0.).points.len();
            f.input[HEAD..HEAD + 81].fill(0.04);
            f.plant();
            assert_eq!(f.points.len(), bare);
        }
    }
}
