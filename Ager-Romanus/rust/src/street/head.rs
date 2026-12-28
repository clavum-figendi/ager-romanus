//! A painted head: horizontal sections of a skull with the brow, nose, lips and
//! lids raised on it, and the coordinates that lay a face of the sheet over it.
use std::cell::RefCell;
use std::f32::consts::{PI, TAU};

/// Height, half width, front and back of the skull in millimetres. The chin
/// projects forward of the neck.
const SECTIONS: [[f32; 4]; 16] = [
    [-26., 2., 75., 74.], [-23., 24., 86., 47.], [-13., 43., 92., 14.], [5., 58., 93., -23.],
    [25., 65., 94., -53.], [44., 67., 94., -75.], [65., 73., 93., -93.], [82., 75., 92., -102.],
    [101., 74., 92., -107.], [118., 75., 95., -109.], [140., 77., 91., -105.], [163., 76., 80., -94.],
    [181., 68., 64., -82.], [196., 53., 46., -66.], [207., 32., 24., -43.], [212., 1., -9., -11.],
];
/// Where each face of the two sheets has its middle, its chin and its eyes, and how many pixels of it make a millimetre.
const CENTRES: [f32; 6] = [267., 261., 262., 268., 263., 266.];
const NEIGHBOURS: [[f32; 3]; 6] = [[262., 422., 2.2], [261., 424., 2.18], [261., 415., 1.92], [263., 417., 2.17], [266., 416., 2.18], [260., 404., 1.9]];
const EYES: [f32; 6] = [208., 212., 227., 211., 210., 220.];
const MOUTHS: [f32; 6] = [365., 370., 365., 364., 361., 350.];

fn bell(x: f32) -> f32 {
    (-x * x).exp()
}
fn smooth(x: f32, a: f32, b: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0., 1.);
    t * t * (3. - 2. * t)
}

/// The same painted face with other bones.
#[derive(Clone, Copy)]
struct Build {
    wide: f32,
    jaw: f32,
    nose: f32,
}
#[derive(Default)]
struct Head {
    points: Vec<[f32; 3]>,
    normals: Vec<[f32; 3]>,
    uvs: Vec<[f32; 2]>,
    /// How far each vertex is skin of the neck and scalp instead of painting.
    skin: Vec<f32>,
    /// Vertices whose picture is drawn down when the eyes close: vertex, height, share.
    lids: Vec<[f32; 3]>,
    faces: Vec<u16>,
}

impl Head {
    fn build(&mut self, index: usize, close: bool, Build { wide, jaw, nose }: Build, street: bool, walker: bool) {
        *self = Head::default();
        let [centre, chin, pixels] = if street { NEIGHBOURS[index] } else { [CENTRES[index], 411., 2.045] };
        // Spend the vertices on the front and the eyes. A bonnet or hair covers most of the back of a walker's head.
        let (sides, rings) = match (walker, close) {
            (true, true) => (56, 53),
            (true, false) => (26, 22),
            (false, true) => (80, 64),
            (false, false) => (24, 18),
        };
        let eyes = (chin - if street { EYES[index] } else { 214. }) / pixels;
        let mouth = (chin - if street { MOUTHS[index] } else { 357. }) / pixels;
        let level = |t: f32| {
            if !walker {
                -26. + 238. * t
            } else if t < 0.14 {
                -26. + 43. * t / 0.14
            } else if t < 0.79 {
                17. + 101. * (t - 0.14) / 0.65
            } else {
                118. + 94. * (t - 0.79) / 0.21
            }
        };
        let (column, row) = ((index % 3) as f32, (index / 3) as f32);
        for j in 0..=rings {
            let y = level(j as f32 / rings as f32);
            let k = SECTIONS.iter().position(|s| s[0] >= y).unwrap_or(SECTIONS.len() - 1);
            let (a, b) = (SECTIONS[k.max(1) - 1], SECTIONS[k]);
            let ratio = if b[0] > a[0] { (y - a[0]) / (b[0] - a[0]) } else { 0. };
            let [_, w, front, back]: [f32; 4] = std::array::from_fn(|i| a[i] + (b[i] - a[i]) * ratio);
            for i in 0..=sides {
                let u = 2. * i as f32 / sides as f32 - 1.;
                let angle = PI * if walker { u * 0.51 + 0.49 * u.powi(5) } else { u };
                let (sine, cos) = angle.sin_cos();
                let flat = w * sine;
                let x = flat * wide * (1. + (jaw - 1.) * bell((y - 8.) / 34.));
                let ax = flat.abs();
                let mut z = (front + back) / 2. + (front - back) * cos / 2.;
                if cos > 0. {
                    z += if walker { features(x, ax, y - eyes, y - mouth, cos, nose) } else { plain(x, ax, y, cos, nose) };
                }
                if walker {
                    // Turn under the jaw towards the throat without projecting the
                    // beard, neckline or the studio backdrop around the skull.
                    let under = 1. - smooth(y, -25., 59.);
                    let side = 1. - smooth(cos, -0.38, 0.54);
                    let temple = 1. - smooth(cos, -0.22, 0.42);
                    self.skin.push(temple.max(side * under).max(1. - smooth(y, -21., 6.)));
                    z -= under * side * 12.;
                }
                self.points.push([x * 0.001, y * 0.001, z * 0.001]);
                // The temple passes into hair behind the ear. Keep the rear inside
                // the hair of the picture even along the back of the neck.
                let temple = smooth(-cos, 0.01, 0.49) * if y < 25. { smooth(y, -5., 25.) } else { 1. };
                let at = centre + flat * if street { 2.03 } else { 1.93 };
                let v = (chin - y * pixels).clamp(5., 468.);
                let scalp = 16. + 35. * bell((y - 101.) / 82.);
                let sample = if walker { v } else { v + (scalp - v) * temple };
                self.uvs.push([(column + at / 512.) / 3., 1. - (row + sample / 512.) / 2.]);
                if close && cos > 0.5 && ax > 14. && ax < 51. && v > 192. && v < 235. {
                    let up = self.uvs[self.uvs.len() - 1][1];
                    self.lids.push([self.uvs.len() as f32 - 1., up, bell((ax - 33.) / 16.) * bell((v - 214.) / 13.)]);
                }
                if i > 0 && j > 0 {
                    let (d, s) = ((j * (sides + 1) + i) as u16, sides as u16);
                    self.faces.extend([d - s - 2, d - s - 1, d, d - s - 2, d, d - 1]);
                }
            }
        }
        if walker {
            self.ears(close, wide, [(column + centre / 512.) / 3., 1. - (row + 0.58) / 2.]);
        }
        self.shade();
    }

    /// Concha, inner fold, raised helix and soft lobe. They share the head's own
    /// draw, even when a helmet takes the place of separate hair.
    fn ears(&mut self, close: bool, wide: f32, [middle, height]: [f32; 2]) {
        const PROFILE: [[f32; 2]; 8] = [[0.02, 80.], [0.38, 81.], [0.52, 86.], [0.67, 84.], [0.86, 91.], [1., 87.], [0.98, 78.], [0.72, 68.]];
        let steps = if close { 18 } else { 10 };
        for sign in [-1f32, 1.] {
            let start = self.points.len();
            for (j, [r, depth]) in PROFILE.into_iter().enumerate() {
                for i in 0..steps {
                    let (sn, c) = (sign * TAU * i as f32 / steps as f32).sin_cos();
                    let y = 86. + r * 27. * c;
                    let z = 8. + r * (14. + 3. * c) * sn - 5. * r * c;
                    let x = sign * ((depth - 3. + 2.6 * r * c - 4. * r * c * c) * wide - z * 0.29);
                    self.points.push([x * 0.001, y * 0.001, z * 0.001]);
                    self.uvs.push([middle + sign * 98. / 512. / 3., height]);
                    self.skin.push(1.);
                    if j > 0 {
                        let (a, b) = ((start + j * steps + i) as u16, (start + j * steps + (i + 1) % steps) as u16);
                        let s = steps as u16;
                        self.faces.extend([a - s, a, b - s, b - s, a, b]);
                    }
                }
            }
        }
    }

    fn shade(&mut self) {
        self.normals.resize(self.points.len(), [0.; 3]);
        for f in self.faces.chunks_exact(3) {
            let [a, b, c] = [f[0], f[1], f[2]].map(|i| self.points[i as usize]);
            let (u, v): ([f32; 3], [f32; 3]) = (std::array::from_fn(|i| c[i] - b[i]), std::array::from_fn(|i| a[i] - b[i]));
            let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            for &i in f {
                for (s, n) in self.normals[i as usize].iter_mut().zip(n) {
                    *s += n;
                }
            }
        }
        for n in &mut self.normals {
            let long = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt();
            if long > 0. {
                *n = n.map(|v| v / long);
            }
        }
    }
}

/// Split bridge and rounded tip, alae and the hollow under the septum; orbital
/// rim, lids, cheek and lips. `h` is counted from the eyes and `l` from the mouth.
fn features(x: f32, ax: f32, h: f32, l: f32, cos: f32, nose: f32) -> f32 {
    let tip = l - 30.;
    let ridge = (12. * bell(x / 11.) * bell((tip - 17.) / 29.) + 15. * bell(x / 12.) * bell(tip / 10.)) * (0.73 + 0.27 * nose);
    11. * (1. - cos) * cos * 3. + ridge + 6.6 * bell((ax - 13.) / 6.7) * bell((tip + 4.) / 6.)
        - 2.2 * bell((ax - 9.) / 4.) * bell((tip + 8.) / 3.2)
        + bell((ax - 32.) / 22.) * (5.6 * bell((h - 14.) / 9.) - 6.8 * bell(h / 11.) + 5. * bell((h + 22.) / 16.))
        + bell((ax - 32.) / 12.) * (3.1 * bell(h / 5.) - 1.5 * bell((h - 6.) / 2.3) + 1.2 * bell((h + 5.) / 2.8))
        + bell(x / 23.) * (3.7 * bell((l - 3.) / 3.3) + 4.2 * bell((l + 4.) / 4.3) - 2.4 * bell((l + 13.) / 5.))
        - 1.4 * bell(x / 3.2) * bell((l - 11.) / 6.)
        - 2.5 * bell((ax - 26.) / 5.) * bell(l / 4.)
}
/// The face of a head seen from some way off.
fn plain(x: f32, ax: f32, y: f32, cos: f32, nose: f32) -> f32 {
    13. * (1. - cos) * cos * 3.
        + (17. * bell(x / 10.) * bell((y - 77.) / 34.) + 18. * bell(x / 13.) * bell((y - 63.) / 11.)) * (0.6 + 0.4 * nose)
        + 7. * bell((ax - 13.) / 6.) * bell((y - 58.) / 7.)
        + bell((ax - 32.) / 21.) * (5. * bell((y - 112.) / 9.) - 7. * bell((y - 97.) / 10.) + 5. * bell((y - 75.) / 15.))
        + bell(x / 26.) * (4. * bell((y - 32.) / 4.) + 5. * bell((y - 23.) / 5.) - 3. * bell((y - 14.) / 6.))
}

thread_local! { static HEAD: RefCell<Head> = RefCell::new(Head::default()); }
/// Shapes a head and answers how many vertices it has.
#[unsafe(no_mangle)]
pub fn head(index: usize, close: bool, wide: f32, jaw: f32, nose: f32, street: bool, walker: bool) -> usize {
    HEAD.with_borrow_mut(|h| {
        h.build(index, close, Build { wide, jaw, nose }, street, walker);
        h.points.len()
    })
}
/// Points, normals, picture, skin, lids and faces by number, each with its length in words.
#[unsafe(no_mangle)]
pub fn head_part(which: u32) -> *const f32 {
    HEAD.with_borrow(|h| match which {
        0 => h.points.as_ptr().cast(),
        1 => h.normals.as_ptr().cast(),
        2 => h.uvs.as_ptr().cast(),
        3 => h.skin.as_ptr(),
        4 => h.lids.as_ptr().cast(),
        _ => h.faces.as_ptr().cast(),
    })
}
#[unsafe(no_mangle)]
pub fn head_words(which: u32) -> usize {
    HEAD.with_borrow(|h| match which {
        0 => h.points.len() * 3,
        1 => h.normals.len() * 3,
        2 => h.uvs.len() * 2,
        3 => h.skin.len(),
        4 => h.lids.len() * 3,
        _ => h.faces.len(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn heads_look_forward() {
        for walker in [false, true] {
            for close in [false, true] {
                let mut h = Head::default();
                h.build(1, close, Build { wide: 1., jaw: 1., nose: 1. }, walker, walker);
                assert_eq!(h.points.len(), h.uvs.len());
                assert_eq!(h.skin.len(), if walker { h.points.len() } else { 0 });
                assert_eq!(h.lids.is_empty(), !close);
                assert!(h.faces.iter().all(|&i| (i as usize) < h.points.len()));
                // The nose is the foremost part, and the skin of the face looks at whoever stands before it.
                let front = h.points.iter().enumerate().max_by(|a, b| a.1[2].total_cmp(&b.1[2])).unwrap();
                assert!(front.1[0].abs() < 0.008 && front.1[1] > 0.05 && front.1[1] < 0.085, "{front:?}");
                assert!(h.uvs.iter().flatten().all(|v| (0. ..=1.).contains(v)));
            }
        }
    }
}
