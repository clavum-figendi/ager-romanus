//! Bodies modelled as clay is: round masses pressed into one another, then given
//! a skin. A list of masses becomes one closed mesh (naive surface nets). Each
//! vertex is tied to the two bones nearest it, coloured by the mass it came from
//! and shaded where masses meet.
use super::four::Four;
use std::cell::RefCell;
use std::f32::consts::{FRAC_PI_2, PI, TAU};

/// Words of a mass in the input, of a ripple after it, and of a factor of one.
const MASS: usize = 21;
const RIPPLE: usize = 3;
const FACTOR: usize = 5;
/// Samples along the edge of a block. A block far from every mass is one answer.
const BLOCK: usize = 4;
/// How far apart the nearest masses may run before one no longer matters.
const SLOPE: f32 = 1.6;
const HOLLOW: f32 = 0.09;

/// Near enough to the sine for folds a few millimetres deep.
fn sin(x: Four) -> Four {
    let t = x * (1. / TAU);
    let t = t - (t + 0.5).floor();
    let y = t * (Four::all(8.) - t.abs() * 16.);
    y * (y.abs() * 0.225 + 0.775)
}
/// The angle about the upright axis, zero towards the face.
fn turn(x: Four, z: Four) -> Four {
    let (a, b, none) = (x.abs(), z.abs(), Four::all(0.));
    let r = a.min(b) / a.max(b).max(Four::all(1e-9));
    let s = r * r;
    let t = [0.05265332, -0.11643287, 0.19354346, -0.33262347, 0.99997726].iter().fold(Four::all(-0.01172120), |t, &k| t * s + k) * r;
    let t = b.below(a, Four::all(FRAC_PI_2) - t, t);
    let t = z.below(none, Four::all(PI) - t, t);
    x.below(none, none - t, t)
}

/// A product of waves over the skin, `deep` at most, fading out above `from`.
struct Ripple {
    deep: f32,
    from: f32,
    waves: [[f32; FACTOR]; 3],
    count: usize,
}
struct Mass {
    egg: bool,
    a: [f32; 3],
    /// The inverse half-axes of an egg; the axis of a limb.
    b: [f32; 3],
    flat: f32,
    long: f32,
    thick: f32,
    taper: f32,
    hem: f32,
    /// Width over which it runs into its neighbours.
    blend: f32,
    lean: f32,
    lean_from: f32,
    bone: u32,
    dye: [f32; 4],
    ripples: Vec<Ripple>,
    /// The deepest of its folds.
    fold: f32,
}
impl Mass {
    fn distance(&self, [x, y, z]: [Four; 3]) -> Four {
        let none = Four::all(0.);
        let (px, py, pz) = (x + -self.a[0], y + -self.a[1], z + -self.a[2]);
        let [bx, by, bz] = self.b;
        let long = |x: Four, y: Four, z: Four| (x * x + y * y + z * z).sqrt();
        let mut d = if self.egg {
            let (nx, ny, nz) = (px * bx, py * by, pz * bz);
            let n = long(nx, ny, nz);
            let g = long(nx * bx, ny * by, nz * bz);
            g.below(Four::all(1e-9), Four::all(self.thick), n * (n + -1.) / g)
        } else {
            let qx = px * self.flat;
            let t = ((qx * bx + py * by + pz * bz) * self.long).max(none).min(Four::all(1.));
            long(qx - t * bx, py - t * by, pz - t * bz) - (t * self.taper + self.thick)
        };
        for r in &self.ripples {
            let fade = ((Four::all(r.from) - y) * 3.).max(none).min(Four::all(1.));
            if fade.lanes() == [0.; 4] {
                continue;
            }
            d = d + r.waves[..r.count].iter().fold(fade * r.deep, |v, w| {
                let at = x * w[0] + y * w[1] + z * w[2] + w[4];
                v * sin(if w[3] == 0. { at } else { at + turn(x, z) * w[3] })
            });
        }
        if self.lean != 0. {
            d = d + (z + -self.lean_from).max(none) * self.lean;
        }
        // A hem is cut straight.
        d.max(Four::all(self.hem) - y)
    }
}

/// Two masses run into each other over the width of the later one.
fn blend(d: Four, e: Four, width: f32) -> Four {
    let h = (Four::all(width) - (d - e).abs()).max(Four::all(0.));
    d.min(e) - h * h * (0.25 / width)
}
fn field(masses: &[Mass], near: &[u16], at: [Four; 3]) -> Four {
    near.iter().fold(Four::all(1e3), |d, &i| {
        let m = &masses[i as usize];
        blend(d, m.distance(at), m.blend)
    })
}

#[derive(Default)]
struct Clay {
    input: Vec<f32>,
    points: Vec<[f32; 3]>,
    normals: Vec<[f32; 3]>,
    dyes: Vec<[f32; 4]>,
    ties: Vec<[f32; 3]>,
    faces: Vec<u32>,
    values: Vec<f32>,
    slots: Vec<u32>,
}

impl Clay {
    fn masses(&self, count: usize) -> Vec<Mass> {
        let mut at = 0;
        (0..count)
            .map(|_| {
                let v: [f32; MASS] = self.input[at..at + MASS].try_into().unwrap();
                at += MASS;
                let egg = v[0] != 0.;
                let (r, flat) = ([v[4], v[5], v[6]], 1. / v[9]);
                let b = if egg { r.map(|r| 1. / r) } else { [r[0] * flat, r[1], r[2]] };
                let ripples: Vec<Ripple> = (0..v[20] as usize)
                    .map(|_| {
                        let (deep, from, n) = (self.input[at], self.input[at + 1], self.input[at + 2] as usize);
                        at += RIPPLE;
                        let mut waves = [[0.; FACTOR]; 3];
                        for w in &mut waves[..n] {
                            w.copy_from_slice(&self.input[at..at + FACTOR]);
                            at += FACTOR;
                        }
                        Ripple { deep, from, waves, count: n }
                    })
                    .collect();
                Mass {
                    egg,
                    a: [v[1], v[2], v[3]],
                    b,
                    flat,
                    long: 1. / (b[0] * b[0] + b[1] * b[1] + b[2] * b[2]).max(1e-12),
                    thick: if egg { -r[0].min(r[1]).min(r[2]) } else { v[7] },
                    taper: v[8] - v[7],
                    hem: v[10],
                    blend: v[11],
                    lean: v[12],
                    lean_from: v[13],
                    bone: v[14] as u32,
                    dye: [v[15], v[16], v[17], v[18]],
                    fold: ripples.iter().map(|r| r.deep.abs()).sum::<f32>() + v[12].abs() * v[19],
                    ripples,
                }
            })
            .collect()
    }

    fn sculpt(&mut self, count: usize, cell: f32) {
        let masses = self.masses(count);
        let (mut low, mut high) = ([1e9f32; 3], [-1e9f32; 3]);
        for v in self.extents(count) {
            for i in 0..3 {
                low[i] = low[i].min(v[0][i] - cell * 2.5);
                high[i] = high[i].max(v[1][i] + cell * 2.5);
            }
        }
        let size: [usize; 3] = std::array::from_fn(|i| ((high[i] - low[i]) / cell).ceil() as usize + 1);
        let [nx, ny, nz] = size;
        let layer = nx * ny;
        self.values.clear();
        self.values.resize(layer * nz, 1.);
        self.slots.clear();
        self.slots.resize(layer * nz, u32::MAX);
        for v in [&mut self.points, &mut self.normals, &mut self.ties] {
            v.clear();
        }
        self.dyes.clear();
        self.faces.clear();

        // What can touch a block, seen from its middle. `reach` covers the way to
        // its corners, and the steepest that a distance is known to change.
        let half = (BLOCK - 1) as f32 * cell * 0.5;
        let reach = half * 3f32.sqrt() * SLOPE;
        let (mut away, mut near) = (vec![[0f32; 4]; count], Vec::with_capacity(count));
        let mut blocks: Vec<([usize; 3], Vec<u16>)> = Vec::new();
        let middle = |axis: usize, at: usize| low[axis] + at as f32 * cell + half;
        for bz in (0..nz).step_by(BLOCK) {
            for by in (0..ny).step_by(BLOCK) {
                for four in (0..nx).step_by(BLOCK * 4) {
                    let at = [Four::new(std::array::from_fn(|i| middle(0, four + i * BLOCK))), Four::all(middle(1, by)), Four::all(middle(2, bz))];
                    let (mut nearest, mut whole) = (Four::all(1e9), Four::all(1e3));
                    for (away, m) in away.iter_mut().zip(&masses) {
                        let d = m.distance(at);
                        whole = blend(whole, d, m.blend);
                        nearest = nearest.min(d + m.fold);
                        *away = d.lanes();
                    }
                    let (nearest, whole) = (nearest.lanes(), whole.lanes());
                    for (lane, bx) in (four..nx).step_by(BLOCK).take(4).enumerate() {
                        let gather = |near: &mut Vec<u16>, far: f32| {
                            near.clear();
                            near.extend((0..count).filter(|&i| away[i][lane] - masses[i].fold - masses[i].blend < nearest[lane] + far * 2.).map(|i| i as u16));
                        };
                        let d = whole[lane];
                        let (ex, ey, ez) = ((bx + BLOCK).min(nx), (by + BLOCK).min(ny), (bz + BLOCK).min(nz));
                        let rows = (bz..ez).flat_map(|k| (by..ey).map(move |j| (j, k)));
                        if d.abs() > reach + 0.03 {
                            for (j, k) in rows {
                                let at = j * nx + k * layer;
                                self.values[at + bx..at + ex].fill(d);
                            }
                            continue;
                        }
                        gather(&mut near, reach);
                        let mut touched = false;
                        for (j, k) in rows {
                            let row = Four::new([0., 1., 2., 3.]) * cell + (low[0] + bx as f32 * cell);
                            let d = field(&masses, &near, [row, Four::all(low[1] + j as f32 * cell), Four::all(low[2] + k as f32 * cell)]).lanes();
                            let at = j * nx + k * layer;
                            self.values[at + bx..at + ex].copy_from_slice(&d[..ex - bx]);
                            touched |= d.iter().any(|d| d.abs() < cell * 3.5);
                        }
                        if touched {
                            gather(&mut near, reach + HOLLOW);
                            blocks.push(([bx, by, bz], near.clone()));
                        }
                    }
                }
            }
        }

        // A vertex in every cell that the skin passes through.
        let corner = [0, 1, nx, nx + 1, layer, layer + 1, layer + nx, layer + nx + 1];
        const EDGES: [[usize; 2]; 12] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
        for ([bx, by, bz], near) in &blocks {
            let first = self.points.len();
            for z in *bz..(bz + BLOCK).min(nz - 1) {
                for y in *by..(by + BLOCK).min(ny - 1) {
                    for x in *bx..(bx + BLOCK).min(nx - 1) {
                        let i = x + y * nx + z * layer;
                        let v = corner.map(|c| self.values[i + c]);
                        let inside = v.iter().filter(|&&v| v < 0.).count();
                        if inside == 0 || inside == 8 {
                            continue;
                        }
                        let (mut sum, mut n) = ([0f32; 3], 0.);
                        for [a, b] in EDGES {
                            if (v[a] < 0.) == (v[b] < 0.) {
                                continue;
                            }
                            let t = v[a] / (v[a] - v[b]);
                            for (axis, s) in sum.iter_mut().enumerate() {
                                let (p, q) = ((a >> axis & 1) as f32, (b >> axis & 1) as f32);
                                *s += p + (q - p) * t;
                            }
                            n += 1.;
                        }
                        self.slots[i] = self.points.len() as u32;
                        let p = std::array::from_fn(|k| low[k] + ([x, y, z][k] as f32 + sum[k] / n) * cell);
                        self.finish(&masses, near, p, cell);
                    }
                }
            }
            self.shade(&masses, near, first);
        }
        let step = [1, nx, layer];
        for ([bx, by, bz], _) in &blocks {
            for z in (*bz).max(1)..(bz + BLOCK).min(nz - 1) {
                for y in (*by).max(1)..(by + BLOCK).min(ny - 1) {
                    for x in (*bx).max(1)..(bx + BLOCK).min(nx - 1) {
                        let i = x + y * nx + z * layer;
                        let here = self.values[i] < 0.;
                        for axis in 0..3 {
                            if here == (self.values[i + step[axis]] < 0.) {
                                continue;
                            }
                            let (u, v) = (step[(axis + 1) % 3], step[(axis + 2) % 3]);
                            let [a, b, c, d] = [i, i - u, i - u - v, i - v].map(|i| self.slots[i]);
                            if a.max(b).max(c).max(d) == u32::MAX {
                                continue;
                            }
                            self.faces.extend(if here { [a, b, c, a, c, d] } else { [a, c, b, a, d, c] });
                        }
                    }
                }
            }
        }
    }

    /// The box of each mass, before folds.
    fn extents(&self, count: usize) -> Vec<[[f32; 3]; 2]> {
        let mut at = 0;
        (0..count)
            .map(|_| {
                let v = &self.input[at..];
                at += MASS;
                for _ in 0..v[20] as usize {
                    at += RIPPLE + self.input[at + 2] as usize * FACTOR;
                }
                let (a, b, ra, rb) = ([v[1], v[2], v[3]], [v[4], v[5], v[6]], v[7], v[8]);
                if v[0] != 0. {
                    [std::array::from_fn(|i| a[i] - b[i]), std::array::from_fn(|i| a[i] + b[i])]
                } else {
                    [
                        std::array::from_fn(|i| (a[i] - ra).min(a[i] + b[i] - rb)),
                        std::array::from_fn(|i| (a[i] + ra).max(a[i] + b[i] + rb)),
                    ]
                }
            })
            .collect()
    }

    /// Which way the skin faces, what it is dyed and what it moves with.
    fn finish(&mut self, masses: &[Mass], near: &[u16], [x, y, z]: [f32; 3], cell: f32) {
        // Four probes at the corners of a tetrahedron tell the slope; their mean is the distance in their middle.
        const PROBE: [[f32; 4]; 3] = [[1., -1., -1., 1.], [-1., -1., 1., 1.], [-1., 1., -1., 1.]];
        let probes: [Four; 3] = std::array::from_fn(|i| Four::new(PROBE[i]) * (cell * 0.5) + [x, y, z][i]);
        // The two nearest bones: the nearest mass of each speaks for it.
        let (mut first, mut second, mut of) = ((u32::MAX, 1e9f32), (u32::MAX, 1e9f32), 0);
        let mut f = Four::all(1e3);
        for &i in near {
            let m = &masses[i as usize];
            let v = m.distance(probes);
            f = blend(f, v, m.blend);
            let d = v.lanes().iter().sum::<f32>() * 0.25;
            if m.bone == first.0 {
                if d < first.1 {
                    first.1 = d;
                    of = i as usize;
                }
            } else if d < first.1 {
                second = first;
                first = (m.bone, d);
                of = i as usize;
            } else if d < second.1 {
                second = (m.bone, d);
            }
        }
        if second.0 == u32::MAX {
            second.0 = first.0;
        }
        let g = PROBE.map(|s| (Four::new(s) * f).lanes().iter().sum::<f32>());
        let long = (g[0] * g[0] + g[1] * g[1] + g[2] * g[2]).sqrt();
        self.points.push([x, y, z]);
        self.normals.push(if long > 0. { g.map(|v| v / long) } else { [0., 1., 0.] });
        self.dyes.push(masses[of].dye);
        self.ties.push([first.0 as f32, second.0 as f32, 0.5 * (-(second.1 - first.1) * 22.).exp()]);
    }

    /// Where masses meet less of the sky is seen: how much room there is before the skin darkens its dye.
    fn shade(&mut self, masses: &[Mass], near: &[u16], first: usize) {
        for at in (first..self.points.len()).step_by(4) {
            let before = std::array::from_fn(|axis| {
                Four::new(std::array::from_fn(|i| {
                    let i = (at + i).min(self.points.len() - 1);
                    self.points[i][axis] + self.normals[i][axis] * HOLLOW
                }))
            });
            let deep = field(masses, near, before).lanes();
            for (dye, deep) in self.dyes[at..].iter_mut().zip(deep) {
                let hollow = (0.35 + 0.65 * deep / HOLLOW).clamp(0.35, 1.);
                for v in &mut dye[..3] {
                    *v *= hollow;
                }
            }
        }
    }
}

thread_local! { static CLAY: RefCell<Clay> = RefCell::new(Clay::default()); }
#[unsafe(no_mangle)]
pub fn clay_input(words: usize) -> *mut f32 {
    CLAY.with_borrow_mut(|c| {
        c.input.resize(words, 0.);
        c.input.as_mut_ptr()
    })
}
/// Models the masses of the input and answers how many vertices the skin has.
#[unsafe(no_mangle)]
pub fn clay(count: usize, cell: f32) -> usize {
    CLAY.with_borrow_mut(|c| {
        c.sculpt(count, cell);
        c.points.len()
    })
}
#[unsafe(no_mangle)]
pub fn clay_part(which: u32) -> *const f32 {
    CLAY.with_borrow(|c| match which {
        0 => c.points.as_ptr().cast(),
        1 => c.normals.as_ptr().cast(),
        2 => c.dyes.as_ptr().cast(),
        _ => c.ties.as_ptr().cast(),
    })
}
#[unsafe(no_mangle)]
pub fn clay_faces() -> *const u32 {
    CLAY.with_borrow(|c| c.faces.as_ptr())
}
#[unsafe(no_mangle)]
pub fn clay_corners() -> usize {
    CLAY.with_borrow(|c| c.faces.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn mass(egg: bool, a: [f32; 3], b: [f32; 3], ra: f32, rb: f32, bone: f32) -> Vec<f32> {
        let mut v = vec![egg as u8 as f32];
        v.extend(a);
        v.extend(b);
        v.extend([ra, rb, 1., -1e9, 0.05, 0., 0., bone, 1., 0.5, 0.25, 2., 0., 0.]);
        assert_eq!(v.len(), MASS);
        v
    }
    fn model(masses: &[Vec<f32>], cell: f32) -> Clay {
        let mut c = Clay { input: masses.concat(), ..Clay::default() };
        c.sculpt(masses.len(), cell);
        c
    }

    #[test]
    fn a_skin_is_closed_and_faces_outwards() {
        let c = model(&[mass(true, [0., 1., 0.], [0.2, 0.3, 0.1], 0., 0., 1.), mass(false, [0., 1.2, 0.], [0.4, 0.1, 0.], 0.08, 0.05, 3.)], 0.02);
        assert!(c.points.len() > 500);
        // Each edge belongs to two faces that run along it in opposite directions.
        let mut edges = std::collections::HashMap::new();
        for f in c.faces.chunks(3) {
            for (a, b) in [(f[0], f[1]), (f[1], f[2]), (f[2], f[0])] {
                *edges.entry((a.min(b), a.max(b))).or_insert(0) += if a < b { 1 } else { -1 };
            }
        }
        assert!(edges.values().all(|&n| n == 0));
        for f in c.faces.chunks(3) {
            let [a, b, q] = [f[0], f[1], f[2]].map(|i| c.points[i as usize]);
            let (u, v): ([f32; 3], [f32; 3]) = (std::array::from_fn(|i| b[i] - a[i]), std::array::from_fn(|i| q[i] - a[i]));
            let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            let out = c.normals[f[0] as usize];
            let along = n[0] * out[0] + n[1] * out[1] + n[2] * out[2];
            assert!(along > -1e-6, "a face looks inwards");
        }
        assert!(c.ties.iter().all(|t| (t[0] == 1. || t[0] == 3.) && (t[1] == 1. || t[1] == 3.) && t[2] <= 0.5));
    }

    #[test]
    fn far_masses_change_nothing() {
        // The masses gathered for a block give the field that all of them give.
        let input: Vec<_> = (0..14).map(|i| mass(i % 2 == 0, [(i as f32 * 0.7).sin() * 0.3, i as f32 * 0.12, (i as f32 * 1.3).cos() * 0.2], [0.09, 0.12, 0.07], 0.06, 0.04, i as f32)).collect();
        let c = model(&input, 0.024);
        let masses = c.masses(input.len());
        let every: Vec<u16> = (0..input.len() as u16).collect();
        for p in &c.points {
            assert!(field(&masses, &every, p.map(Four::all)).lanes()[0].abs() < 0.012);
        }
    }

    #[test]
    fn waves_are_near_enough() {
        for i in -4000..4000 {
            let x = i as f32 * 0.01;
            assert!((sin(Four::all(x)).lanes()[0] - x.sin()).abs() < 1.2e-3, "{x}");
            let (a, b) = ((i as f32 * 0.37).sin(), (i as f32 * 0.91).cos());
            assert!((turn(Four::all(a), Four::all(b)).lanes()[0] - a.atan2(b)).abs() < 3e-4, "{a} {b}");
        }
    }
}
