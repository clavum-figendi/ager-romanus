//! Tailored close figures, in metres in the rest pose of stage/creatures.js.
//! Each section shares its edge with the next. Twin bones bend elbows, knees
//! and the nape, while straps, fingers and toes stay on a single rigid bone.
use std::cell::RefCell;
use std::f32::consts::{PI, TAU};

// Shared with the garment table in src/stage/tailor.js.
const ROBE: u32 = 1;
const ARMOUR: u32 = 2;
const BARE: u32 = 4;
const CLOAK: u32 = 8;
const DRESS: u32 = 16;
const BELT: u32 = 32;
const GRIP: u32 = 64;
const BOOTS: u32 = 128;
const BREECHES: u32 = 256;

type Point = [f32; 3];
type Dye = [f32; 4];
type Tie = [f32; 3];

// The fourth component selects a per-instance colour in the crowd shader.
// A fractional part marks a woven guard. Solid fittings keep their own dye.
const SKIN: Dye = [0.458, 0.21, 0.12, 4.];
const LINEN: Dye = [1., 1., 1., 1.];
const MANTLE: Dye = [1., 1., 1., 2.];
const GUARD: Dye = [1., 1., 1., 1.32];
const BRAID: Dye = [1., 1., 1., 2.32];
const HIDE: Dye = [0.13, 0.052, 0.024, 0.];
const EDGE: Dye = [0.26, 0.114, 0.045, 0.];
const SOLE: Dye = [0.058, 0.024, 0.012, 0.];
const MAIL: Dye = [0.166, 0.164, 0.147, -1.];

fn fixed(b: usize) -> Tie {
    [b as f32, b as f32, 0.]
}
fn blend(a: usize, b: usize, weight: f32) -> Tie {
    [a as f32, b as f32, weight.clamp(0., 1.)]
}
fn shade(mut dye: Dye, k: f32) -> Dye {
    for c in &mut dye[..3] {
        *c *= k;
    }
    dye
}

#[derive(Default)]
struct Figure {
    // xyz, dye, bone pair and weight. Normals are calculated once on unpack.
    points: Vec<[f32; 10]>,
    triangles: Vec<u16>,
    fine: bool,
}
impl Figure {
    fn sides(&self, n: usize) -> usize {
        if self.fine { n } else { (n / 2).max(5) }
    }
    // Sections run from crown towards sole, or from heel towards toe.
    fn surface(
        &mut self,
        sides: usize,
        rows: usize,
        section: impl FnMut(usize, f32) -> (Point, Dye, Tie),
    ) {
        self.sections(sides, rows, 0, section);
    }
    // Economy skips interior rings while preserving cuffs, silhouettes,
    // boundaries between dyes and the joints where two bones meet.
    fn sections(
        &mut self,
        sides: usize,
        rows: usize,
        omit: u32,
        mut section: impl FnMut(usize, f32) -> (Point, Dye, Tie),
    ) {
        let start = self.points.len();
        for j in 0..rows {
            if !self.fine && omit & (1 << j) != 0 {
                continue;
            }
            let base = self.points.len();
            for i in 0..sides {
                let (p, dye, t) = section(j, TAU * i as f32 / sides as f32);
                self.points.push([
                    p[0], p[1], p[2], dye[0], dye[1], dye[2], dye[3], t[0], t[1], t[2],
                ]);
                if base > start {
                    let a = base - sides + i;
                    let b = if i + 1 == sides { a + 1 - sides } else { a + 1 };
                    let (a, b, c, d) = (a as u16, b as u16, (a + sides) as u16, (b + sides) as u16);
                    self.triangles.extend([a, c, b, b, c, d]);
                }
            }
        }
    }

    fn neck(&mut self) {
        // The narrow throat sits behind the jaw. The nape rises into the
        // skull and follows its rotation, the base stays under the collar.
        let rows = [
            (1.623, 0.046, 0.054, -0.018, 1., 0.63),
            (1.584, 0.054, 0.066, -0.015, 0.95, 0.68),
            (1.545, 0.049, 0.058, -0.01, 0.66, 0.71),
            (1.515, 0.053, 0.057, -0.005, 0.34, 0.79),
            (1.487, 0.063, 0.062, -0.006, 0.12, 0.92),
            (1.463, 0.082, 0.074, -0.006, 0., 0.83),
            (1.417, 0.115, 0.095, -0.009, 0., 0.7),
        ];
        self.surface(self.sides(24), rows.len(), |i, a| {
            let (y, w, d, z, k, ao) = rows[i];
            let (s, c) = a.sin_cos();
            let tendon = ((s.abs() - 0.44 - 0.18 * k).abs() * 6.).min(1.);
            let lift = (1. - tendon) * c.max(0.);
            (
                [s * w, y, z + c * d + 0.002 * lift],
                shade(SKIN, ao * (1. + 0.11 * lift - 0.21 * c.max(0.) * k)),
                blend(1, 2, k),
            )
        });
    }

    fn arm(&mut self, sign: f32, sleeve: f32, wrap: bool, grip: bool) {
        let bone = if sign > 0. { 3 } else { 5 };
        let lower = fixed(bone + 1);
        // Local axis along the abducted arm, with u towards the back
        // of the hand and v towards the thumb.
        let at = |t: f32, u: f32, v: f32| {
            let taper = ((0.165 - t) / 0.22).clamp(0., 1.);
            [
                sign * (0.19 + 0.620986 * t - 0.014 * taper) + 0.783822 * u,
                1.43 - 0.783822 * t + sign * 0.620986 * u - 0.021 * taper,
                v,
            ]
        };
        let rows = [
            (-0.055, 0.004, 0.006, 0.),
            (-0.041, 0.033, 0.04, 0.),
            (-0.018, 0.054, 0.061, 0.),
            (0.026, 0.061, 0.067, 0.),
            (0.105, 0.053, 0.058, 0.),
            (0.18, 0.046, 0.055, 0.006),
            (0.237, 0.038, 0.042, 0.002),
            (0.267, 0.041, 0.043, -0.006),
            (0.294, 0.039, 0.043, 0.001),
            (0.333, 0.04, 0.045, 0.007),
            (0.39, 0.035, 0.039, 0.01),
            (0.473, 0.023, 0.031, 0.012),
            (0.495, 0.023, 0.032, 0.012),
            (0.506, 0.021, 0.031, 0.012),
            (0.537, 0.021, 0.042, 0.013),
            (0.564, 0.018, 0.043, 0.013),
            (0.581, 0.015, 0.038, 0.014),
            (0.588, 0.009, 0.032, 0.015),
            (0.59, 0.003, 0.018, 0.015),
        ];
        // Only the visible part of the upper arm needs skin under a sleeve.
        let rows = &rows[rows
            .iter()
            .position(|&(t, _, _, _)| t >= sleeve - 0.095)
            .unwrap_or(0)..];
        self.surface(self.sides(12), rows.len(), |j, a| {
            let (t, w, d, z) = rows[j];
            let (s, c) = a.sin_cos();
            let tie = if t < 0.08 {
                blend(1, bone, (t + 0.04) / 0.12)
            } else {
                blend(bone, bone + 1, (t - 0.22) / 0.089)
            };
            let light = if t < sleeve + 0.012 {
                0.72
            } else if t > 0.506 {
                0.91 + 0.09 * s * sign
            } else {
                0.95
            };
            (at(t, s * w, z + c * d), shade(SKIN, light), tie)
        });
        if sleeve > 0. {
            let colour = if wrap { MANTLE } else { LINEN };
            let edge = if wrap { BRAID } else { GUARD };
            let cut = [
                (-0.059, 0.012, colour),
                (-0.045, 0.038, colour),
                (-0.025, 0.055, colour),
                (-0.008, 0.065, colour),
                (0.03, 0.07, colour),
                (sleeve * 0.45, 0.074, colour),
                (sleeve - 0.044, 0.072, colour),
                (sleeve - 0.034, 0.073, edge),
                (sleeve - 0.014, 0.076, edge),
                (sleeve - 0.01, 0.077, colour),
                (sleeve, 0.078, colour),
                (sleeve - 0.002, 0.066, shade(colour, 0.48)),
                (sleeve - 0.015, 0.034, shade(colour, 0.31)),
            ];
            self.sections(
                self.sides(22),
                cut.len(),
                (1 << 1) | (1 << 3) | (1 << 5) | (1 << 9) | (1 << 11),
                |j, a| {
                    let (t, r, dye) = cut[j];
                    let (s, c) = a.sin_cos();
                    let hang = (t / sleeve).max(0.);
                    let fold = 0.005 * (a * 6. + t * 9.).cos() * hang;
                    let tie = if t < 0.08 {
                        blend(1, bone, (t + 0.038) / 0.118)
                    } else {
                        blend(bone, bone + 1, (t - 0.21) / 0.11)
                    };
                    (
                        at(
                            t,
                            (r + fold) * s - sign * 0.004 * hang,
                            (r + fold) * c + 0.01 * hang,
                        ),
                        shade(dye, 1. + fold * 26.),
                        tie,
                    )
                },
            );
        }
        // Offset metacarpals and tapered phalanges. Index and thumb close
        // round a pole, the last two fingers curl first in a resting hand.
        let fingers = [
            (0.043, 0.081, 0.0105),
            (0.023, 0.089, 0.0101),
            (0.003, 0.082, 0.0097),
            (-0.016, 0.066, 0.0084),
        ];
        for (finger, &(v, len, r)) in fingers.iter().enumerate() {
            let curl = if grip {
                1.38
            } else {
                0.19 + finger as f32 * 0.082
            };
            let rows = [
                (0., 0.9),
                (0.19, 1.),
                (0.43, 0.86),
                (0.52, 0.93),
                (0.76, 0.78),
                (0.92, 0.73),
                (1., 0.33),
                (1.01, 0.001),
            ];
            self.sections(
                self.sides(7),
                rows.len(),
                (1 << 2) | (1 << 4) | (1 << 6),
                |j, a| {
                    let (f, thick) = rows[j];
                    let (s, c) = a.sin_cos();
                    let (bend, straight) = (f * curl * 1.72).sin_cos();
                    let t = 0.566 + len * bend / (curl * 1.72);
                    let u = 0.001 - len * (1. - straight) / (curl * 1.72);
                    let p = at(
                        t + s * r * thick * sign * bend,
                        sign * u + s * r * thick * straight,
                        v + (v - 0.013) * 0.18 * f + c * r * thick,
                    );
                    (
                        p,
                        shade(
                            SKIN,
                            if j >= 5 && s * sign > 0.45 {
                                1.29
                            } else {
                                0.84 + 0.12 * s * sign
                            },
                        ),
                        lower,
                    )
                },
            );
        }
        let thumb = [
            (0.512, -0.002, 0.034, 0.012),
            (0.535, -0.01, 0.044, 0.017),
            (0.551, -0.017, 0.051, 0.014),
            (0.566, -0.024, 0.056, 0.012),
            (0.582, -0.03, 0.058, 0.011),
            (0.59, -0.031, 0.058, 0.006),
            (0.592, -0.031, 0.058, 0.001),
        ];
        self.sections(self.sides(8), thumb.len(), (1 << 2) | (1 << 5), |j, a| {
            let (t, u, v, r) = thumb[j];
            let (s, c) = a.sin_cos();
            (
                at(
                    t,
                    sign * u + r * s,
                    v + r * c - if grip { j as f32 * 0.004 } else { 0. },
                ),
                shade(SKIN, 0.95 + 0.09 * c),
                lower,
            )
        });
    }

    fn leg(&mut self, sign: f32, hem: f32, boot: bool, breeches: bool) {
        let b = if sign > 0. { 7 } else { 9 };
        let foot = fixed(b + 1);
        let x = 0.1 * sign;
        let shin = [
            (0.82, 0.076, 0.086, 0.),
            (0.632, 0.06, 0.074, 0.001),
            (0.55, 0.055, 0.062, 0.008),
            (0.518, 0.053, 0.057, 0.014),
            (0.49, 0.049, 0.049, 0.014),
            (0.45, 0.048, 0.051, 0.004),
            (0.384, 0.05, 0.059, -0.009),
            (0.34, 0.047, 0.056, -0.011),
            (0.268, 0.036, 0.045, -0.01),
            (0.167, 0.028, 0.036, -0.009),
            (0.112, 0.029, 0.035, -0.008),
            (0.088, 0.032, 0.037, -0.005),
            (0.066, 0.031, 0.043, 0.),
            (0.043, 0.028, 0.032, 0.),
        ];
        let start = shin
            .iter()
            .position(|&(y, _, _, _)| y < hem + 0.15)
            .unwrap_or(0)
            .saturating_sub(1);
        let rows = &shin[start..];
        self.surface(self.sides(14), rows.len(), |i, a| {
            let (y, w, d, z) = rows[i];
            let (s, c) = a.sin_cos();
            let ridge = if y < 0.44 && y > 0.18 {
                0.003 * c.max(0.).powi(8)
            } else {
                0.
            };
            let shade_k = 0.64 + 0.33 * ((hem - y) * 8.).clamp(0., 1.);
            let clothed = breeches && y > 0.11;
            let (w, d) = if clothed {
                (w + 0.014, d + 0.014)
            } else {
                (w, d)
            };
            (
                [x + s * w, y, z + c * d + ridge],
                shade(if clothed { LINEN } else { SKIN }, shade_k),
                blend(b, b + 1, (0.56 - y) / 0.12),
            )
        });

        // A sole follows the instep and widens at the ball. A stitched
        // welt separates the two layers of leather at the perimeter.
        self.sections(self.sides(22), 7, (1 << 1) | (1 << 5), |j, a| {
            let (s, c) = a.sin_cos();
            let (y, k, col) = [
                (0.021, 0.003, HIDE),
                (0.019, 0.86, HIDE),
                (0.016, 1., EDGE),
                (0.012, 1., HIDE),
                (0.003, 0.99, SOLE),
                (0.001, 0.88, SOLE),
                (0.001, 0.0001, SOLE),
            ][j];
            let w = 0.058 + 0.009 * c - 0.005 * (c * PI * 2.).cos();
            (
                [
                    x + sign * 0.006 * c * k + s * k * w,
                    y + 0.003 * c.max(0.).powi(5),
                    0.06 + 0.128 * c * k,
                ],
                col,
                foot,
            )
        });
        // Cross-sections from heel to toes. Keep the toes free in open caligae.
        let outline = [
            (-0.061, 0.0001, 0.0142),
            (-0.058, 0.011, 0.05),
            (-0.049, 0.027, 0.069),
            (-0.029, 0.033, 0.09),
            (0., 0.034, 0.104),
            (0.029, 0.035, 0.095),
            (0.054, 0.038, 0.077),
            (0.079, 0.043, 0.061),
            (0.105, 0.047, 0.052),
            (0.125, 0.046, 0.047),
            (0.141, 0.038, 0.041),
            (0.168, 0.025, 0.037),
            (0.175, 0.0001, 0.0142),
        ];
        let shoe = if boot { HIDE } else { SKIN };
        self.sections(
            self.sides(14),
            if boot { 13 } else { 11 },
            (1 << 2) | (1 << 5) | (1 << 8),
            |j, a| {
                let (z, w, top) = outline[j];
                let (s, c) = a.sin_cos();
                (
                    [
                        x + sign * z * 0.049 + s * w,
                        0.014 + (top - 0.014) * (0.5 + 0.5 * c),
                        z,
                    ],
                    shade(shoe, 0.81 + 0.16 * c),
                    foot,
                )
            },
        );
        if !boot {
            for i in 0..5 {
                let w = if i == 0 {
                    0.0125
                } else {
                    0.0105 - i as f32 * 0.0007
                };
                let offset = [-0.029, -0.007, 0.011, 0.027, 0.041][i];
                let end = [0.171, 0.175, 0.168, 0.159, 0.145][i];
                self.sections(self.sides(6), 5, (1 << 1) | (1 << 3), |j, a| {
                    let (f, thick) = [
                        (0., 1.02),
                        (0.51, 1.),
                        (0.78, 0.98),
                        (0.94, 0.7),
                        (1., 0.001),
                    ][j];
                    let (s, c) = a.sin_cos();
                    let p = [
                        x + sign * offset + s * w * thick,
                        0.015 + w * (1. + c * thick),
                        0.116 + f * (end - 0.116),
                    ];
                    (
                        p,
                        shade(SKIN, if c > 0.6 && j > 1 { 1.31 } else { 0.87 }),
                        foot,
                    )
                });
            }
        }
        // Two curved straps cross the instep and return into the sole.
        for side in [-1., 1.] {
            self.sections(self.sides(22), 4, 1 << 1, |j, a| {
                let (s, c) = a.sin_cos();
                let (delta, col) =
                    [(-0.009, SOLE), (-0.007, EDGE), (0.007, HIDE), (0.009, SOLE)][j];
                let z = 0.08 + side * 0.054 * s + delta;
                // Trace the foot sections so the leather meets the skin even at the sides.
                let i = outline.partition_point(|&(at, _, _)| at < z);
                let (lo, width, height) = outline[i - 1];
                let (hi, w, top) = outline[i];
                let f = (z - lo) / (hi - lo);
                let (w, top) = (width + (w - width) * f, height + (top - height) * f);
                let h = 0.009 + (top - 0.005) * (0.5 + 0.5 * c) + 0.001 * side;
                ([x + sign * z * 0.049 + s * (w + 0.002), h, z], col, foot)
            });
        }
        // Side stays run from the ankle buckle to the welt.
        for side in [-1., 1.] {
            self.surface(self.sides(6), 4, |j, a| {
                let (s, c) = a.sin_cos();
                let (y, z, w) = [
                    (0.107, -0.009, 0.03),
                    (0.084, -0.019, 0.031),
                    (0.05, -0.032, 0.034),
                    (0.015, -0.039, 0.032),
                ][j];
                (
                    [x + side * w + 0.003 * s, y, z + 0.012 * c],
                    if j == 0 { EDGE } else { HIDE },
                    foot,
                )
            });
        }
        self.surface(self.sides(14), 4, |j, a| {
            let (s, c) = a.sin_cos();
            let (y, col) = [(0.115, EDGE), (0.112, HIDE), (0.096, HIDE), (0.094, SOLE)][j];
            (
                [x + s * 0.031, y - 0.014 * c, -0.006 + c * 0.038],
                col,
                foot,
            )
        });
    }
}

impl Figure {
    fn dress(&mut self, hem: f32, flags: u32) {
        let robe = flags & ROBE != 0;
        let mail = flags & ARMOUR != 0;
        let bare = flags & BARE != 0;
        let mantle = flags & CLOAK != 0;
        let women = flags & DRESS != 0;
        let k = if women { 0.91 } else { 1. };
        let chest = if bare {
            SKIN
        } else if mail {
            MAIL
        } else {
            LINEN
        };
        let throat = if bare { SKIN } else { GUARD };
        // Neck opening, reinforced selvage, shoulders, bloused waist.
        let rows = [
            (1.463, 0.058, 0.054, throat, 0.65),
            (1.494, 0.073, 0.067, throat, 0.9),
            (1.496, 0.081, 0.074, throat, 1.),
            (1.493, 0.091, 0.079, throat, 1.),
            (1.481, 0.096, 0.083, chest, 0.94),
            (1.474, 0.133, 0.092, chest, 1.),
            (1.46, 0.184, 0.099, chest, 0.98),
            (1.43, 0.217, 0.106, chest, 0.98),
            (1.389, 0.208, 0.119, chest, 1.),
            (1.342, 0.19, 0.132, chest, 1.),
            (1.298, 0.185, 0.133, chest, 1.),
            (1.236, 0.174, 0.125, chest, 0.93),
            (1.17, 0.167, 0.121, chest, 0.96),
            (1.124, 0.174, 0.13, chest, 0.9),
            (1.095, 0.177, 0.133, chest, 0.9),
            (1.078, 0.167, 0.124, chest, 0.78),
            (1.062, 0.156, 0.119, chest, 0.64),
            (1.035, 0.158, 0.118, chest, 0.65),
        ];
        self.sections(
            self.sides(40),
            rows.len(),
            (1 << 2) | (1 << 5) | (1 << 8) | (1 << 10) | (1 << 13) | (1 << 16),
            |i, a| {
                let (y, w, d, dye, light) = rows[i];
                let (s, c) = a.sin_cos();
                let gather = if bare || mail {
                    0.
                } else {
                    (0.008 * (a * 13. + y * 4.).sin() + 0.004 * (a * 7. - y * 9.).sin())
                        * ((1.5 - y) * 2.5).clamp(0., 1.)
                };
                let hollow = (1. - i as f32 / 8.).max(0.) * c.max(0.).powi(3);
                let broad = if i < 6 {
                    1.
                } else if i < 9 {
                    0.52 + 0.48 * k
                } else {
                    k
                };
                let p = [
                    s * w * broad + s * gather,
                    y - 0.045 * hollow,
                    c * (d + gather) - 0.005,
                ];
                (
                    p,
                    shade(dye, light * (1. + gather * 11.)),
                    blend(0, 1, (y - 1.08) * 9.),
                )
            },
        );
        let cloth = if robe { MANTLE } else { LINEN };
        let border = if robe { BRAID } else { GUARD };
        let skirt = [
            (1.075, 0.154, 0.117, cloth, 0.64),
            (1.036, 0.16, 0.12, cloth, 0.76),
            (0.975, 0.176, 0.135, cloth, 0.98),
            (0.898, 0.191, 0.151, cloth, 0.94),
            (0.817, 0.196, 0.158, cloth, 0.98),
            (0.817 - (0.742 - hem) * 0.46, 0.208, 0.174, cloth, 1.),
            (hem + 0.078, 0.224, 0.19, cloth, 0.99),
            (hem + 0.054, 0.225, 0.192, cloth, 1.),
            (hem + 0.05, 0.226, 0.193, border, 1.),
            (hem + 0.024, 0.228, 0.194, border, 1.),
            (hem + 0.019, 0.228, 0.194, cloth, 0.95),
            (hem + 0.007, 0.228, 0.194, cloth, 0.92),
            (hem, 0.227, 0.193, border, 0.94),
            (hem + 0.001, 0.222, 0.188, cloth, 0.46),
            (hem + 0.045, 0.214, 0.18, cloth, 0.26),
        ];
        let pleats = if self.fine {
            if women {
                17.
            } else if robe {
                10.
            } else {
                13.
            }
        } else if women {
            11.
        } else {
            9.
        };
        self.sections(
            self.sides(56),
            skirt.len(),
            (1 << 3) | (1 << 6) | (1 << 11) | (1 << 13),
            |i, a| {
                let (y, w, d, dye, light) = skirt[i];
                let (s, c) = a.sin_cos();
                let fullness = ((1.055 - y) * 3.3).clamp(0., 1.);
                let wave = (a * pleats + 2.6 * y + 0.43 * (a * 5. + 4. * y).cos()).cos();
                let ridge = (0.011 * wave + 0.005 * (a * 8. - 3. * y).cos()) * (0.24 + fullness);
                let sway = 0.009 * fullness * (a * 3. + 0.5).sin();
                // Let a long skirt follow the shin at each side of the
                // stride. At centre front and back the two panels meet at rest.
                let shin = if y < 0.49 { 1 } else { 0 };
                let leg = if s > 0. { 7 + shin } else { 9 + shin };
                let follow = fullness * (s.abs() * 2.9).min(1.) * (0.72 + 0.23 * (0.6 - y).max(0.));
                let tie = blend(0, leg, follow);
                let shade_k = light * (0.94 + 0.09 * wave);
                (
                    [s * (w * k + ridge), y + sway, c * (d + ridge)],
                    shade(dye, shade_k),
                    tie,
                )
            },
        );
        if flags & BELT != 0 {
            self.sections(self.sides(36), 6, (1 << 2) | (1 << 3), |j, a| {
                let (s, c) = a.sin_cos();
                let (y, r, dye) = [
                    (1.077, 0.99, SOLE),
                    (1.074, 1., EDGE),
                    (1.069, 1., HIDE),
                    (1.04, 1., HIDE),
                    (1.036, 1., EDGE),
                    (1.034, 0.98, SOLE),
                ][j];
                (
                    [s * 0.17 * k * r, y + 0.004 * s, c * 0.13 * r],
                    dye,
                    fixed(0),
                )
            });
        }
        if mantle {
            // A cloak falls down the back and curls forward on both sides.
            // The broad arcs follow the chest while the lower folds follow the pelvis.
            let low = if women { 0.74 } else { 0.81 };
            self.surface(self.sides(44), 10, |j, a| {
                let (s, c) = a.sin_cos();
                let f = j as f32 / 9.;
                let y = 1.476 + (low - 1.476) * f;
                let fold = 0.009 * (a * 11. + y * 4.).cos();
                let w = 0.19 + 0.05 * f + fold;
                let d = 0.12 + 0.055 * f + fold;
                let z = c * d - 0.029 - 0.14 * f * c.max(0.);
                let dye = if j == 8 { BRAID } else { MANTLE };
                (
                    [
                        s * w,
                        y + 0.02 * s * f - 0.045 * c.max(0.) - 0.027 * s * s * (1. - f),
                        z,
                    ],
                    shade(dye, 0.87 + fold * 9.),
                    blend(0, 1, (y - 0.92) * 3.),
                )
            });
        }
        if robe {
            // A curved sinus of wool under the right arm, gathered in
            // narrower folds at the opposite shoulder.
            self.sections(self.sides(26), 18, 0xaaaa, |j, a| {
                let f = j as f32 / 17.;
                let (s, c) = a.sin_cos();
                let drop = (f * PI).sin();
                let r = 0.038 + drop * 0.046;
                let fold = 0.008 * (a * 5. + f * 2.).cos();
                let x = 0.12 - 0.27 * f;
                let y = 1.445 - 0.349 * f - 0.103 * drop;
                let z = 0.041 + 0.09 * drop;
                let dye = if s > 0.8 { BRAID } else { MANTLE };
                (
                    [
                        x + s * (r + fold),
                        y - s * (r + fold) * 0.72,
                        z + c * (0.042 + fold),
                    ],
                    shade(dye, 0.94 + fold * 8.),
                    blend(0, 1, (y - 1.04) * 5.),
                )
            });
        }
    }

    fn build(&mut self, fine: bool, hem: f32, sleeve: f32, flags: u32) {
        self.points.clear();
        self.triangles.clear();
        self.fine = fine;
        self.neck();
        self.dress(hem, flags);
        for sign in [1., -1.] {
            let wrap = flags & ROBE != 0 && sign > 0.;
            self.arm(
                sign,
                if wrap { 0.407 } else { sleeve },
                wrap,
                flags & GRIP != 0,
            );
            self.leg(sign, hem, flags & BOOTS != 0, flags & BREECHES != 0);
        }
    }
}

thread_local! { static FIGURE: RefCell<Figure> = RefCell::new(Figure::default()); }
#[unsafe(no_mangle)]
pub fn tailor(fine: bool, hem: f32, sleeve: f32, flags: u32) -> *const f32 {
    FIGURE.with_borrow_mut(|g| {
        g.build(fine, hem, sleeve, flags);
        g.points.as_ptr().cast()
    })
}
#[unsafe(no_mangle)]
pub fn garment_vertices() -> usize {
    FIGURE.with_borrow(|g| g.points.len())
}
#[unsafe(no_mangle)]
pub fn garment_indices() -> *const u16 {
    FIGURE.with_borrow(|g| g.triangles.as_ptr())
}
#[unsafe(no_mangle)]
pub fn garment_count() -> usize {
    FIGURE.with_borrow(|g| g.triangles.len())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn indexed_figures_share_the_rig_and_reuse_the_workspace() {
        let mut g = Figure::default();
        for fine in [true, false] {
            for (hem, sleeve, flags) in [
                (0.52, 0.192, 32),
                (0.24, 0.181, 1),
                (0.72, 0.426, 424),
                (0.052, 0.28, 24),
                (0.56, 0.184, 194),
                (0.72, 0., 452),
            ] {
                g.build(fine, hem, sleeve, flags);
                assert!(g.points.len() < 6000);
                assert_eq!(g.triangles.len() % 3, 0);
                assert!(g.triangles.iter().all(|&i| (i as usize) < g.points.len()));
                assert!(
                    g.triangles
                        .chunks_exact(3)
                        .all(|t| t[0] != t[1] && t[0] != t[2] && t[1] != t[2])
                );
                for p in &g.points {
                    assert!(p.iter().all(|x| x.is_finite()));
                    for &b in &p[7..=8] {
                        assert!(b.fract() == 0. && (0.0..=10.).contains(&b));
                    }
                    assert!((0.0..=1.).contains(&p[9]));
                }
                let points = g.points.clone();
                let triangles = g.triangles.clone();
                g.build(!fine, 0.64, 0., 32);
                g.build(fine, hem, sleeve, flags);
                assert_eq!(points, g.points);
                assert_eq!(triangles, g.triangles);
            }
        }
    }

    #[test]
    fn collar_and_nape_are_anchored_and_digits_follow_their_limb() {
        let mut g = Figure::default();
        for fine in [true, false] {
            g.build(fine, 0.52, 0.192, 32);
            let throat = |k| {
                g.points
                    .iter()
                    .any(|p| p[7] == 1. && p[8] == 2. && p[9] == k)
            };
            assert!(throat(0.) && throat(1.) && throat(0.66));
            for (sign, hand, foot) in [(1., 4., 8.), (-1., 6., 10.)] {
                assert!(
                    g.points
                        .iter()
                        .any(|p| p[0] * sign > 0.56 && p[7] == hand && p[8] == hand)
                );
                assert!(g.points.iter().any(|p| p[0] * sign > 0.06
                    && p[2] > 0.17
                    && p[6] == 4.
                    && p[7] == foot
                    && p[8] == foot));
                assert!(
                    g.points.iter().any(|p| p[0] * sign > 0.06
                        && p[1] <= 0.0011
                        && p[7] == foot
                        && p[8] == foot)
                );
            }
        }
    }
}
