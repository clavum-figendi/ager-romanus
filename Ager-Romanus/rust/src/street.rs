//! Street-scale scenery. Each stand uses its own seed and a local frame whose
//! +Z points into the street. All distances are in parcels (about ten metres).
//! The entire neighbourhood shares one indexed draw, including painted cloth.
#[path = "street/atelier.rs"]
mod atelier;
#[path = "street/clay.rs"]
mod clay;
#[path = "street/four.rs"]
mod four;
#[path = "street/head.rs"]
mod head;

use std::cell::RefCell;
use std::f32::consts::TAU;

type Point = [f32; 3];
type Colour = u32;
const WOOD: Colour = 0x805034;
const OAK: Colour = 0x543726;
const STRAW: Colour = 0xc4995e;
const LEAF: Colour = 0x769044;
const CLAY: [Colour; 5] = [0xbd6340, 0xd98956, 0xa4462b, 0xe7ac76, 0x85513c];
const MAX_VERTICES: usize = 60_000;
const ROW: usize = 7;

struct Dice(u32);
impl Dice {
    fn next(&mut self) -> u32 {
        self.0 = self.0.wrapping_mul(1664525).wrapping_add(1013904223);
        self.0 ^ (self.0 >> 16)
    }
    fn unit(&mut self) -> f32 {
        (self.next() >> 8) as f32 / 16777216.
    }
    fn range(&mut self, a: f32, b: f32) -> f32 {
        a + (b - a) * self.unit()
    }
    fn pick(&mut self, colours: &[Colour]) -> Colour {
        colours[self.next() as usize % colours.len()]
    }
}

#[derive(Default)]
struct Street {
    sites: Vec<[f32; ROW]>,
    vertices: Vec<[f32; 9]>,
    indices: Vec<u16>,
    origin: Point,
    cos: f32,
    sin: f32,
    fine: bool,
    season: u32,
}

impl Street {
    // Position, linear RGB, UV (-1 for solid colour), wind displacement.
    fn vertex(
        &mut self,
        [x, y, z]: Point,
        colour: Colour,
        light: f32,
        uv: [f32; 2],
        wind: f32,
    ) -> u16 {
        let c = |shift: u32| {
            let v = ((colour >> shift) & 255) as f32 / 255.;
            v * v * light
        };
        let [a, b, d] = self.origin;
        let i = self.vertices.len() as u16;
        self.vertices.push([
            a + x * self.cos + z * self.sin,
            b + y,
            d + z * self.cos - x * self.sin,
            c(16),
            c(8),
            c(0),
            uv[0],
            uv[1],
            wind,
        ]);
        i
    }
    fn quad(&mut self, p: [Point; 4], colour: Colour, light: f32) {
        let i = self.vertices.len() as u16;
        for v in p {
            self.vertex(v, colour, light, [-1., 0.], 0.);
        }
        self.indices.extend([i, i + 1, i + 2, i, i + 2, i + 3]);
    }
    fn box_at(&mut self, [x, y, z]: Point, [w, h, d]: Point, colour: Colour) {
        let ring = |v| {
            [
                [x - w / 2., v, z + d / 2.],
                [x + w / 2., v, z + d / 2.],
                [x + w / 2., v, z - d / 2.],
                [x - w / 2., v, z - d / 2.],
            ]
        };
        let (a, b) = (ring(y), ring(y + h));
        for j in 0..4 {
            let k = (j + 1) % 4;
            self.quad([a[j], a[k], b[k], b[j]], colour, [0.91, 0.68, 0.8, 0.72][j]);
        }
        self.quad(b, colour, 1.14);
        self.quad(a, colour, 0.55);
    }
    // Turn the vessel, including the slip decoration and the dark inside of its mouth.
    fn lathe(
        &mut self,
        [x, y, z]: Point,
        h: f32,
        r: f32,
        profile: &[(f32, f32, Colour)],
        n: usize,
    ) {
        let base = self.vertices.len();
        for (row, &(v, w, colour)) in profile.iter().enumerate() {
            for j in 0..n {
                let (s, c) = (TAU * j as f32 / n as f32).sin_cos();
                let i = self.vertex(
                    [x + w * r * s, y + v * h, z + w * r * c],
                    colour,
                    0.65 + 0.35 * v,
                    [-1., 0.],
                    0.,
                );
                if row > 0 {
                    let k = (base + row * n + (j + 1) % n) as u16;
                    self.indices
                        .extend([i - n as u16, k - n as u16, k, k, i, i - n as u16]);
                }
            }
        }
    }
    fn pot(&mut self, at: Point, h: f32, r: f32, clay: Colour) {
        let ink = 0x5e2c22;
        self.lathe(
            at,
            h,
            r,
            &[
                (0., 0.51, clay),
                (0.07, 0.54, clay),
                (0.31, 0.83, clay),
                (0.43, 0.94, ink),
                (0.50, 0.97, ink),
                (0.54, 0.99, 0xf5c990),
                (0.57, 1., ink),
                (0.70, 0.98, clay),
                (0.86, 0.71, clay),
                (0.91, 0.67, ink),
                (0.94, 0.8, clay),
                (1., 0.8, clay),
                (1., 0.62, 0x874737),
                (0.8, 0.56, 0x361c16),
                (0.78, 0., 0x281b15),
            ],
            if self.fine { 16 } else { 10 },
        );
    }
    fn basket(&mut self, [x, y, z]: Point, rng: &mut Dice) {
        let a = 0x936339;
        self.lathe(
            [x, y, z],
            0.036,
            0.046,
            &[
                (0., 0.63, a),
                (0.15, 0.7, STRAW),
                (0.3, 0.73, a),
                (0.47, 0.84, STRAW),
                (0.6, 0.91, a),
                (0.83, 0.96, STRAW),
                (0.9, 1., a),
                (1., 1., STRAW),
                (1., 0.9, a),
                (0.8, 0., OAK),
            ],
            12,
        );
        // Apples, quinces, green figs and dark ones: no two of a basket are quite alike.
        let [ripe, green] = [
            [0x8f3a28, 0xb58a3f],
            [0xd39a37, 0xb7a045],
            [0x8a9040, 0xa39a4c],
            [0x5f3b4c, 0x7d5a48],
        ][rng.next() as usize % 4];
        for i in 0..13 {
            let fruit = if rng.unit() < 0.3 { green } else { ripe };
            let (s, c) = (i as f32 * 2.4).sin_cos();
            let d = 0.009 * (i as f32).sqrt();
            self.lathe(
                [x + d * s, y + 0.051 - d * 0.68, z + d * c],
                0.019,
                rng.range(0.008, 0.011),
                &[
                    (0., 0.24, fruit),
                    (0.42, 1., fruit),
                    (0.85, 0.77, fruit),
                    (1., 0.1, fruit),
                ],
                if self.fine { 8 } else { 5 },
            );
        }
    }
    // Narrow, folded leaves, each catching a different amount of light.
    fn spray(&mut self, [x, y, z]: Point, h: f32, rng: &mut Dice, n: usize, flower: bool) {
        let green = match self.season {
            1 => 0xb49b45,
            2 => 0x967340,
            3 => 0x60734a,
            _ => LEAF,
        };
        for j in 0..n {
            let (s, c) = (j as f32 * 2.4 + rng.unit()).sin_cos();
            let l = h * rng.range(0.39, 1.1);
            let d = l * rng.range(0.3, 1.1);
            let w = h * rng.range(0.021, 0.077);
            let k = rng.range(0.55, 1.3);
            let i = self.vertex([x, y, z], green, 0.24, [-1., 0.], 0.);
            for e in [-1., 1.] {
                self.vertex(
                    [
                        x + d * c * 0.4 + e * s * w,
                        y + l * 0.74,
                        z + d * s * 0.4 - e * c * w,
                    ],
                    green,
                    k + e * 0.24,
                    [-1., 0.],
                    l * 0.045,
                );
            }
            self.vertex(
                [x + d * c, y + l * rng.range(0.63, 1.03), z + d * s],
                green,
                k * 1.35,
                [-1., 0.],
                l * 0.09,
            );
            self.indices.extend([i, i + 1, i + 2, i + 2, i + 1, i + 3]);
        }
        if flower && self.season < 2 {
            let petal = rng.pick(&[0xcc3726, 0xec562c, 0xf3bd25, 0xfaf2d8, 0x9671ae]);
            for _ in 0..3 {
                let top = [
                    x + h * rng.range(-0.4, 0.4),
                    y + h * rng.range(0.8, 1.25),
                    z + h * rng.range(-0.4, 0.4),
                ];
                let [a, b, c] = top;
                self.quad(
                    [[x, y, z], [x + 0.001, y, z], [a + 0.001, b, c], top],
                    green,
                    1.,
                );
                // Five cupped petals around a dark central disk.
                let start = rng.unit() * TAU;
                let r = h * rng.range(0.068, 0.12);
                for k in 0..5 {
                    let (u, v) = (start + TAU * k as f32 / 5.).sin_cos();
                    let p = |rad: f32, side: f32, up: f32| {
                        [
                            a + r * (rad * u + side * v),
                            b + r * up,
                            c + r * (rad * v - side * u),
                        ]
                    };
                    self.quad(
                        [
                            p(0., 0., 0.),
                            p(0.65, -0.56, 0.36),
                            p(1., 0., 0.62),
                            p(0.65, 0.56, 0.37),
                        ],
                        petal,
                        rng.range(0.79, 1.21),
                    );
                }
                self.lathe(
                    top,
                    r * 0.42,
                    r * 0.34,
                    &[
                        (0., 0.3, 0x523416),
                        (0.73, 1., 0x673712),
                        (1., 0., 0xf5ab30),
                    ],
                    5,
                );
            }
        }
    }
    // Row breaks measured on the painted sheet. Inset the sampling rect so
    // borders remain clean under mipmapping. Hang cloth in shallow folds.
    fn panel(&mut self, [x, y, z]: Point, w: f32, h: f32, tile: u32) {
        let fabric = tile >= 6;
        let row = (tile / 3) as usize;
        let breaks = [0., 0.322, 0.632, 1.];
        let n = if fabric { 16 } else { 1 };
        for j in 0..=n {
            let u = j as f32 / n as f32;
            let fold = if fabric { (u * TAU * 3.).sin() } else { 0. };
            for v in [0., 1.] {
                let p = [
                    x + w * (u - 0.5),
                    y + h * v - fold * h * 0.035 * (1. - v),
                    z + fold * w * 0.018,
                ];
                let uv = [
                    ((tile % 3) as f32 + 0.017 + u * 0.966) / 3.,
                    1. - breaks[row + 1] + 0.006 + v * (breaks[row + 1] - breaks[row] - 0.012),
                ];
                let i = self.vertex(
                    p,
                    0xffffff,
                    1. - 0.16 * fold,
                    uv,
                    if fabric { (1. - v) * 0.004 } else { 0. },
                );
                if j > 0 && v > 0. {
                    self.indices.extend([i - 3, i - 1, i, i, i - 2, i - 3]);
                }
            }
        }
    }
    fn sign(&mut self, x: f32, z: f32, y: f32, tile: u32) {
        self.box_at([x, y, z], [0.012, 0.237, 0.013], OAK);
        self.box_at([x, y + 0.134, z], [0.103, 0.103, 0.016], WOOD);
        self.panel([x, y + 0.139, z + 0.0083], 0.093, 0.093, tile);
        self.box_at([x, y + 0.234, z], [0.115, 0.008, 0.023], OAK);
        self.box_at([x, y, z], [0.039, 0.046, 0.039], 0x988470);
    }
    fn frontage(&mut self, rng: &mut Dice, trade: bool) {
        let side = if rng.next() % 2 == 0 { 1. } else { -1. };
        let x = side * 0.305;
        let cloth = rng.next() % 3 + 6;
        if trade || rng.unit() < 0.45 {
            // A self-supporting drying frame, clear of the doorway.
            for s in [-1., 1.] {
                self.box_at([x + s * 0.119, -0.016, 0.494], [0.011, 0.309, 0.012], WOOD);
                self.box_at([x + s * 0.119, 0., 0.494], [0.025, 0.062, 0.025], 0x93806a);
            }
            self.box_at([x, 0.28, 0.494], [0.274, 0.012, 0.018], OAK);
            self.panel([x, 0.167, 0.5], 0.213, 0.117, cloth);
            if trade {
                self.sign(-x, 0.492, 0., rng.next() % 6);
            }
        }
        self.pot([x, -0.003, 0.543], 0.082, 0.039, rng.pick(&CLAY));
        self.spray([x, 0.07, 0.543], 0.082, rng, 20, true);
        if trade || rng.unit() < 0.52 {
            self.basket([x - side * 0.092, 0., 0.531], rng);
        } else {
            self.pot([x - side * 0.074, 0., 0.514], 0.053, 0.027, rng.pick(&CLAY));
        }
        if !trade {
            self.spray([-x, 0., 0.46], 0.075, rng, 20, false);
        }
    }
    fn build(&mut self, fine: bool, season: u32) {
        self.vertices.clear();
        self.indices.clear();
        self.fine = fine;
        self.season = season;
        for i in 0..self.sites.len() {
            let [kind, seed, x, y, z, c, s] = self.sites[i];
            if !self.sites[i].iter().all(|v| v.is_finite()) {
                continue;
            }
            let mut rng = Dice(seed as u32);
            self.origin = [x, y, z];
            self.cos = c;
            self.sin = s;
            let (before, indices) = (self.vertices.len(), self.indices.len());
            match kind as u32 {
                1 => self.frontage(&mut rng, false),
                2 => self.frontage(&mut rng, true),
                3 => {
                    // Market counters and valances. Vertical scale is 0.52 in scene-architecture.
                    for j in 0..3 {
                        let u = 0.31 * (j as f32 - 1.);
                        let v = if j == 1 { 0.13 } else { -0.16 };
                        self.panel(
                            [u, 0.19, v + 0.189],
                            0.262,
                            0.078,
                            6 + (j + rng.next() % 3) % 3,
                        );
                        self.panel([u, 0.026, v + 0.098], 0.232, 0.066, 6 + j);
                    }
                    self.sign(-0.435, 0.132, 0.012, rng.next() % 6);
                    self.basket([0.03, 0.014, -0.234], &mut rng);
                }
                4 => {
                    // Temple offerings, either side of the processional stair.
                    for side in [-1., 1.] {
                        let p = [side * 0.376, 0., 0.477];
                        self.pot(p, 0.097, 0.04, 0xac542e);
                        self.spray([p[0], 0.082, p[2]], 0.115, &mut rng, 23, true);
                    }
                }
                5 => {
                    // A public square or a water point.
                    self.pot([0., -0.004, 0.], 0.075, 0.03, rng.pick(&CLAY));
                    self.basket([0.074, 0., 0.], &mut rng);
                    self.pot([-0.052, 0., 0.013], 0.046, 0.019, rng.pick(&CLAY));
                }
                6 | 7 => {
                    // Meadows and river margins.
                    let reeds = kind == 7.;
                    let h = rng.range(0.017, 0.056) * if reeds { 2.7 } else { 1. };
                    let blooms = !reeds && rng.unit() < 0.34;
                    self.spray(
                        [0., -0.006, 0.],
                        h,
                        &mut rng,
                        if fine { 17 } else { 9 },
                        blooms,
                    );
                }
                8 => {
                    // Chips and small fieldstones accumulated at the road edge.
                    for _ in 0..if fine { 6 } else { 3 } {
                        let r = rng.range(0.003, 0.016);
                        let hue = rng.pick(&[0x998267, 0xcca374, 0xab9d80, 0x8e816e]);
                        self.lathe(
                            [rng.range(-0.04, 0.04), -0.002, rng.range(-0.02, 0.02)],
                            r * 0.78,
                            r,
                            &[(0., 1., hue), (0.7, 0.74, hue), (1., 0., hue)],
                            5,
                        );
                    }
                }
                9 => {
                    // Ceramic, wool and grain sellers' open benches.
                    self.box_at([0., 0.057, 0.], [0.215, 0.01, 0.082], WOOD);
                    for side in [-1., 1.] {
                        self.box_at([side * 0.085, -0.008, 0.], [0.017, 0.067, 0.066], OAK);
                    }
                    self.panel([0., 0.018, 0.042], 0.15, 0.05, 6 + rng.next() % 3);
                    self.basket([-0.046, 0.067, 0.], &mut rng);
                    self.pot([0.05, 0.067, 0.], 0.051, 0.027, rng.pick(&CLAY));
                }
                _ => {}
            }
            // Never drop half a prop or wrap a 16-bit index. Nearest sites arrive first.
            if self.vertices.len() > if fine { MAX_VERTICES } else { 24_000 } {
                self.vertices.truncate(before);
                self.indices.truncate(indices);
                break;
            }
        }
    }
}

// One allocation per buffer, reused across moves. The host writes site records,
// then copies the finished mesh before the next build can grow Wasm memory.
thread_local! { static STREET: RefCell<Street> = RefCell::new(Street::default()); }
#[unsafe(no_mangle)]
pub fn sites(n: usize) -> *mut f32 {
    STREET.with_borrow_mut(|s| {
        s.sites.resize(n.min(2048), [0.; ROW]);
        s.sites.as_mut_ptr().cast()
    })
}
#[unsafe(no_mangle)]
pub fn build(fine: bool, season: u32) -> *const f32 {
    STREET.with_borrow_mut(|s| {
        s.build(fine, season);
        s.vertices.as_ptr().cast()
    })
}
#[unsafe(no_mangle)]
pub fn vertices() -> usize {
    STREET.with_borrow(|s| s.vertices.len())
}
#[unsafe(no_mangle)]
pub fn indices() -> *const u16 {
    STREET.with_borrow(|s| s.indices.as_ptr())
}
#[unsafe(no_mangle)]
pub fn count() -> usize {
    STREET.with_borrow(|s| s.indices.len())
}

// Seamless height, dry aggregate, and dressed basalt channels. Generated only
// once for the economy renderer, replacing per-fragment Voronoi searches.
const SIZE: usize = 256;
thread_local! {static SURFACE: RefCell<Vec<u8>>=const{RefCell::new(Vec::new())};}
fn aggregate(x: f32, z: f32, n: i32) -> (f32, f32, f32) {
    let u = x * n as f32;
    let v = z * n as f32;
    let (mut first, mut second, mut id) = (9., 9., 0.);
    for i in u as i32 - 1..=u as i32 + 1 {
        for j in v as i32 - 1..=v as i32 + 1 {
            let seed = i.rem_euclid(n) * 11743 + j.rem_euclid(n) * 2963;
            let mut rng = Dice(seed as u32);
            let dx = i as f32 - u + rng.range(0.12, 0.88);
            let dz = j as f32 - v + rng.range(0.12, 0.88);
            let d = dx * dx + dz * dz;
            if d < first {
                second = first;
                first = d;
                id = rng.unit();
            } else if d < second {
                second = d;
            }
        }
    }
    (first.sqrt(), second.sqrt() - first.sqrt(), id)
}
#[unsafe(no_mangle)]
pub fn surface() -> *const u8 {
    SURFACE.with_borrow_mut(|data| {
        if data.is_empty() {
            let mut rng = Dice(7);
            data.reserve(SIZE * SIZE * 4);
            for z in 0..SIZE {
                for x in 0..SIZE {
                    let (u, v) = (x as f32 / SIZE as f32, z as f32 / SIZE as f32);
                    let (d, _, grain) = aggregate(u, v, 37);
                    let (_, edge, block) = aggregate(u, v, 11);
                    let grit = rng.unit();
                    let pebble = (1. - d * (2.9 - grain)).max(0.).sqrt();
                    let stone = (edge * 8.).min(1.);
                    data.extend([
                        (grit * 100. + grain * 50. + pebble * 105.) as u8,
                        (pebble * 165. + grit * 57. + grain * 31.) as u8,
                        (stone * 180. + block * 50. + grit * 25.) as u8,
                        (block * 255.) as u8,
                    ]);
                }
            }
        }
        data.as_ptr()
    })
}

// A sheet of cloud that repeats: red holds the three sizes of drift that shade
// the ground, green the six that are seen in the sky. Reckoned here once and
// not for every dot of every picture.
const SHEET: usize = 512;
const SHADE: [(usize, f32); 3] = [(8, 0.56), (16, 0.29), (40, 0.15)];
const SKY: [(usize, f32); 6] = [
    (8, 0.46),
    (16, 0.26),
    (32, 0.15),
    (64, 0.08),
    (128, 0.04),
    (256, 0.02),
];
fn drifts(seed: u32, sizes: &[(usize, f32)]) -> Vec<f32> {
    let mut sheet = vec![0.; SHEET * SHEET];
    for &(n, weight) in sizes {
        let mut rng = Dice(seed.wrapping_mul(977) ^ n as u32);
        let lattice: Vec<f32> = (0..n * n).map(|_| rng.unit()).collect();
        let steps: Vec<(usize, usize, f32)> = (0..SHEET)
            .map(|i| {
                let u = (i as f32 + 0.5) * n as f32 / SHEET as f32;
                let k = u as usize;
                let t = u - k as f32;
                (k, (k + 1) % n, t * t * (3. - 2. * t))
            })
            .collect();
        for (row, &(above, below, v)) in sheet.chunks_exact_mut(SHEET).zip(&steps) {
            let (above, below) = (&lattice[above * n..][..n], &lattice[below * n..][..n]);
            for (value, &(left, right, u)) in row.iter_mut().zip(&steps) {
                let top = above[left] + (above[right] - above[left]) * u;
                let low = below[left] + (below[right] - below[left]) * u;
                *value += weight * (top + (low - top) * v);
            }
        }
    }
    sheet
}
#[unsafe(no_mangle)]
pub fn clouds() -> *const u8 {
    thread_local! { static CLOUDS: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) }; }
    CLOUDS.with_borrow_mut(|data| {
        if data.is_empty() {
            let (shade, sky) = (drifts(3, &SHADE), drifts(5, &SKY));
            data.reserve_exact(SHEET * SHEET * 2);
            data.extend(
                shade
                    .iter()
                    .zip(&sky)
                    .flat_map(|(a, b)| [a, b])
                    .map(|v| (v * 255. + 0.5) as u8),
            );
        }
        data.as_ptr()
    })
}

// The turf vertex shader grows seven blades at every slot. Reject a slot
// only when all its blades are outside the view or necessarily have size
// zero. Leave the shader in charge of jitter, filtering, sowing and wind.
#[derive(Default)]
struct Meadow {
    // Six world-space frustum planes, then [grass, grain, min_y, max_y]
    // for the local parcels with a halo for the texture's bilinear taps.
    input: Vec<f32>,
    slots: Vec<[f32; 2]>,
}
impl Meadow {
    fn select(
        &mut self,
        cx: i32,
        cz: i32,
        side: i32,
        cell: f32,
        reach: f32,
        ox: i32,
        oz: i32,
        stride: usize,
    ) {
        self.slots.clear();
        let stride = stride.min(32);
        if stride < 3 || self.input.len() != 24 + stride * stride * 4 {
            return;
        }
        let (planes, plots) = self.input.split_at(24);
        for j in -side / 2..side / 2 {
            let z = (cz + j) as f32 * cell;
            for i in -side / 2..side / 2 {
                let x = (cx + i) as f32 * cell;
                // The focus and seed can each lie anywhere within their
                // respective cells. Corn can shift another furrow across.
                let dx = i as f32 * cell;
                let dz = j as f32 * cell;
                if dx * dx + dz * dz > (reach + cell * 1.5 + 0.13).powi(2) {
                    continue;
                }
                let u = (x.floor() as i32 - ox) as usize;
                let v = (z.floor() as i32 - oz) as usize;
                if u < 1 || u >= stride - 1 || v < 1 || v >= stride - 1 {
                    continue;
                }
                let k = (v * stride + u) * 4;
                // Dry parcels may still receive turf from a neighbour.
                // Keep both sides of any boundary touched by a jittered seed.
                let wx = x - x.floor();
                let wz = z - z.floor();
                let left = k - if wx <= 0.501 { 4 } else { 0 };
                let right = k + if wx + cell >= 0.499 { 4 } else { 0 };
                let above = if wz <= 0.501 { stride * 4 } else { 0 };
                let below = if wz + cell >= 0.499 { stride * 4 } else { 0 };
                let mut live = false;
                let mut low = f32::INFINITY;
                let mut high = f32::NEG_INFINITY;
                for row in (left - above..=left + below).step_by(stride * 4) {
                    for p in (row..=row + (right - left)).step_by(4) {
                        live |= plots[p] > 0. || plots[p + 1] > 0.;
                        low = low.min(plots[p + 2]);
                        high = high.max(plots[p + 3]);
                    }
                }
                if !live {
                    continue;
                }
                // Generous envelope for the tallest ripe corn, including
                // lean, the furrow offset, and the full excursion of wind.
                if planes.chunks_exact(4).any(|p| {
                    let y = if p[1] >= 0. { high } else { low };
                    x * p[0] + y * p[1] + z * p[2] + p[3] < -0.37
                }) {
                    continue;
                }
                self.slots.push([(cx + i) as f32, (cz + j) as f32]);
            }
        }
    }
}
thread_local! { static MEADOW: RefCell<Meadow> = RefCell::new(Meadow::default()); }
#[unsafe(no_mangle)]
pub fn meadow_input(stride: usize) -> *mut f32 {
    MEADOW.with_borrow_mut(|m| {
        m.input.resize(24 + stride.min(32).pow(2) * 4, 0.);
        m.input.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn meadow_select(
    cx: i32,
    cz: i32,
    side: i32,
    cell: f32,
    reach: f32,
    ox: i32,
    oz: i32,
    stride: usize,
) -> *const f32 {
    MEADOW.with_borrow_mut(|m| {
        m.select(cx, cz, side.clamp(0, 256), cell, reach, ox, oz, stride);
        m.slots.as_ptr().cast()
    })
}
#[unsafe(no_mangle)]
pub fn meadow_count() -> usize {
    MEADOW.with_borrow(|m| m.slots.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn meadow_respects_visibility_but_keeps_bilinear_edges_and_corn() {
        let mut m = Meadow {
            input: vec![0.; 24 + 5 * 5 * 4],
            slots: vec![],
        };
        let select = |m: &mut Meadow| m.select(0, 0, 32, 0.0625, 1., -2, -2, 5);
        select(&mut m);
        assert!(m.slots.is_empty());
        let center = 24 + 12 * 4;
        m.input[center] = 255.;
        select(&mut m);
        assert!(m.slots.contains(&[-7., 0.]));
        assert!(!m.slots.contains(&[-15., 0.]));
        m.input[center] = 0.;
        m.input[center + 1] = 255.;
        select(&mut m);
        assert!(m.slots.contains(&[12., 1.]));
        // A plant behind the plane but within sway distance stays visible.
        m.input[0] = 1.;
        m.input[3] = -0.5;
        select(&mut m);
        assert!(m.slots.contains(&[4., 1.]));
        assert!(!m.slots.contains(&[0., 1.]));
        m.input[3] = -2.;
        select(&mut m);
        assert!(m.slots.is_empty());
        m.input.clear();
        select(&mut m);
        assert!(m.slots.is_empty());
    }
    #[test]
    fn bounded_and_repeatable() {
        let mut s = Street::default();
        for fine in [true, false] {
            s.sites = (0..2000)
                .map(|i| [(i % 9 + 1) as f32, i as f32, 1., 2., 3., 0., 1.])
                .collect();
            for season in 0..4 {
                s.build(fine, season);
                assert!(s.vertices.len() <= if fine { MAX_VERTICES } else { 24_000 });
                assert!(s.vertices.len() > 20_000);
                assert!(s.vertices.iter().flatten().all(|v| v.is_finite()));
                assert!(s.indices.iter().all(|i| (*i as usize) < s.vertices.len()));
                assert_eq!(s.indices.len() % 3, 0);
                let old = s.vertices.clone();
                s.build(fine, season);
                assert_eq!(s.vertices, old);
            }
        }
    }
    #[test]
    fn clouds_repeat_and_keep_their_range() {
        for sizes in [&SHADE[..], &SKY[..]] {
            let sheet = drifts(3, sizes);
            assert!(sheet.iter().all(|v| (0. ..=1.).contains(v)));
            // Across the seam a dot differs from its neighbour no more than elsewhere.
            let gap = |a: usize, b: usize| {
                (0..SHEET)
                    .map(|y| (sheet[y * SHEET + a] - sheet[y * SHEET + b]).abs())
                    .fold(0., f32::max)
            };
            let inside = (1..SHEET).map(|x| gap(x - 1, x)).fold(0., f32::max);
            assert!(gap(SHEET - 1, 0) <= inside);
            let mean = sheet.iter().sum::<f32>() / sheet.len() as f32;
            assert!((0.4..0.6).contains(&mean));
        }
    }
    #[test]
    fn texture_wraps() {
        for n in [11, 37] {
            assert_eq!(aggregate(0., 0.5, n), aggregate(1., 0.5, n));
        }
    }
}
