//! Parcel relief and regional map layout. Quantize at the same points as the
//! Float32 terrain buffers used for scenery, foundations and picking.
#[path = "ground.rs"]
mod ground;
use std::cell::RefCell;
const PRESENT: u8 = 1;
const WATER: u8 = 2;
const HILL: u8 = 4;
const FOREST: u8 = 8;
const WORKED: u8 = 16;

fn noise(x: u32, z: u32) -> f64 {
    let n = x.wrapping_mul(374761393) ^ z.wrapping_mul(668265263);
    let n = (n ^ (n >> 13)).wrapping_mul(1274126177);
    (n ^ (n >> 16)) as f64 / 4294967296.
}
fn smooth(v: f64) -> f64 {
    let t = v.clamp(0., 1.);
    t * t * (3. - 2. * t)
}
fn rolling(x: f64, z: f64, seed: u32) -> f64 {
    let (a, b) = (smooth(x.fract()), smooth(z.fract()));
    let (i, j) = (x as u32 + seed * 131, z as u32);
    let line = |k| noise(i, k) * (1. - a) + noise(i + 1, k) * a;
    line(j) * (1. - b) + line(j + 1) * b
}
// Exact capped Manhattan distance in two linear passes, without a heap.
fn distance(tiles: &[u8], w: usize, mask: u8, cap: u8) -> Vec<u8> {
    let mut d = vec![cap; tiles.len()];
    for i in 0..d.len() {
        if tiles[i] & mask != 0 {
            d[i] = 0;
            continue;
        }
        if i >= w {
            d[i] = d[i].min(d[i - w] + 1);
        }
        if i % w > 0 {
            d[i] = d[i].min(d[i - 1] + 1);
        }
    }
    for i in (0..d.len()).rev() {
        if i + w < d.len() {
            d[i] = d[i].min(d[i + w] + 1);
        }
        if i % w + 1 < w {
            d[i] = d[i].min(d[i + 1] + 1);
        }
    }
    d
}
// Level parcels enclosed by a hill ring belong to its plateau.
fn plateau(tiles: &[u8], w: usize) -> Vec<bool> {
    let mut open = vec![false; tiles.len()];
    let mut stack = Vec::new();
    let enter = |i: usize, open: &mut [bool], stack: &mut Vec<usize>| {
        if !open[i] && tiles[i] & HILL == 0 {
            open[i] = true;
            stack.push(i);
        }
    };
    for i in 0..tiles.len() {
        if i < w || i + w >= tiles.len() || i % w == 0 || i % w == w - 1 {
            enter(i, &mut open, &mut stack);
        }
    }
    while let Some(i) = stack.pop() {
        if i >= w {
            enter(i - w, &mut open, &mut stack);
        }
        if i + w < tiles.len() {
            enter(i + w, &mut open, &mut stack);
        }
        if i % w > 0 {
            enter(i - 1, &mut open, &mut stack);
        }
        if i % w + 1 < w {
            enter(i + 1, &mut open, &mut stack);
        }
    }
    open
}
fn average(a: &[f32], w: usize, i: usize, center: f64) -> f64 {
    let (x, y) = (i % w, i / w);
    let mut sum = a[i] as f64 * center;
    let mut weight = center;
    for z in y.saturating_sub(1)..=(y + 1).min(a.len() / w - 1) {
        for u in x.saturating_sub(1)..=(x + 1).min(w - 1) {
            let j = z * w + u;
            if j != i || center == 0. {
                sum += a[j] as f64;
                weight += 1.;
            }
        }
    }
    sum / weight
}
#[derive(Default)]
struct Scene {
    tiles: Vec<u8>,
    params: Vec<f64>,
    output: Vec<f32>,
}
impl Scene {
    fn heights(&mut self, w: usize, h: usize) {
        let [lift, wood, inland, roll, ramps @ ..] = self.params.as_slice() else {
            unreachable!()
        };
        let shaped = *wood != 0. || *inland != 0. || *roll != 0. || !ramps.is_empty();
        let size = w.max(h) as f64;
        let tiles = &self.tiles;
        let open = plateau(tiles, w);
        let tame = shaped.then(|| distance(tiles, w, WORKED | WATER, 8));
        let shore = shaped.then(|| distance(tiles, w, WATER, 24));
        let stride = w + 1;
        let len = stride * (h + 1);
        let mut share = vec![0f32; len];
        let mut trees = vec![0f32; len];
        let mut wild = vec![0f32; len];
        let mut dry = vec![0f32; len];
        let mut wet = vec![0u8; len];
        for i in 0..len {
            let (x, z) = (i % stride, i / stride);
            let mut n = 0f64;
            let mut far = 0.;
            let mut shore_distance = 0.;
            for y in z.saturating_sub(1)..(z + 1).min(h) {
                for u in x.saturating_sub(1)..(x + 1).min(w) {
                    let j = y * w + u;
                    let t = tiles[j];
                    if t & PRESENT == 0 {
                        continue;
                    }
                    n += 1.;
                    if t & HILL != 0 || (!open[j] && t & WATER == 0) {
                        share[i] += 1.;
                    }
                    if t & FOREST != 0 {
                        trees[i] += 1.;
                    }
                    if t & WATER != 0 {
                        wet[i] += 1;
                    }
                    if let (Some(a), Some(b)) = (&tame, &shore) {
                        far += a[j] as f64;
                        shore_distance += b[j] as f64;
                    }
                }
            }
            n = n.max(1.);
            share[i] /= n as f32;
            trees[i] /= n as f32;
            wild[i] = smooth((far / n - 1.) / 6.) as f32;
            dry[i] = (shore_distance / n / 20.).min(1.) as f32;
        }
        if *wood != 0. {
            let mut tmp = vec![0.; len];
            for _ in 0..3 {
                for (i, v) in tmp.iter_mut().enumerate() {
                    *v = average(&trees, stride, i, 0.) as f32;
                }
                std::mem::swap(&mut trees, &mut tmp);
            }
        }
        self.output.resize(len, 0.);
        for (i, value) in self.output.iter_mut().enumerate() {
            let (x, z) = (i % stride, i / stride);
            if wet[i] > 0 {
                let around = (1 + (x > 0 && x < w) as u8) * (1 + (z > 0 && z < h) as u8);
                *value = if wet[i] >= around {
                    -0.035
                } else if wet[i] * 4 >= around * 3 {
                    -0.05
                } else if wet[i] * 2 >= around {
                    -0.004
                } else {
                    0.03
                };
                continue;
            }
            *value = (0.075
                + smooth(average(&share, stride, i, 4.)) * lift
                + noise(x as u32, z as u32) * 0.025) as f32;
            if !shaped || wild[i] == 0. {
                continue;
            }
            let (x, z) = (x as f64, z as f64);
            let mut rise = wood * trees[i] as f64
                + inland * dry[i] as f64
                + roll
                    * (rolling(x * 0.09, z * 0.09, 3) + 0.5 * rolling(x * 0.21, z * 0.21, 5) - 0.5);
            for r in ramps.chunks_exact(3) {
                let side = r[0] as u8;
                let (from, along) = match side {
                    b'n' => (z, x),
                    b's' => (h as f64 - z, x),
                    b'w' => (x, z),
                    _ => (w as f64 - x, z),
                };
                rise += r[1]
                    * smooth(1. - from / (r[2] * size))
                    * (0.55 + 0.75 * rolling(along * 0.07, from * 0.05, side as u32));
            }
            *value = (*value as f64 + rise.max(-0.02) * wild[i] as f64) as f32;
        }
    }
}
thread_local! {static SCENE:RefCell<Scene>=RefCell::new(Scene::default());}
#[unsafe(no_mangle)]
pub fn tiles(n: usize) -> *mut u8 {
    SCENE.with_borrow_mut(|s| {
        s.tiles.resize(n, 0);
        s.tiles.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn params(n: usize) -> *mut f64 {
    SCENE.with_borrow_mut(|s| {
        s.params.resize(n, 0.);
        s.params.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn heights(w: usize, h: usize) -> *const f32 {
    SCENE.with_borrow_mut(|s| {
        s.heights(w, h);
        s.output.as_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn label(
    cx: f64,
    cy: f64,
    dx: f64,
    dy: f64,
    w: f64,
    width: f64,
    height: f64,
    priority: bool,
) -> bool {
    SCENE.with_borrow_mut(|s| {
        let data = &mut s.params;
        let side = dx / 2. + 4.;
        let gap = dy / 2. + 3.;
        for row in 0..if priority { 8 } else { 1 } {
            let d = row as f64 * 24.;
            for (x, y) in [
                (cx - w / 2., cy + gap + d),
                (cx - w / 2., cy - gap - 23. - d),
                (cx + side, cy - 11. + d),
                (cx - side - w, cy - 11. - d),
            ] {
                if x < 3. || x + w > width - 3. || y < 50. || y + 23. > height - 30. {
                    continue;
                }
                if data[2..]
                    .chunks_exact(4)
                    .any(|b| b[0] < x + w && b[2] > x && b[1] < y + 23. && b[3] > y)
                {
                    continue;
                }
                data[0] = x;
                data[1] = y;
                return true;
            }
        }
        false
    })
}

// Equal costs retain insertion order on ascent and prefer the left child on
// descent. Changing this also changes the road drawn across a flat plain.
#[derive(Default)]
struct Frontier(Vec<(f64, usize)>);
impl Frontier {
    fn push(&mut self, c: f64, i: usize) {
        let mut k = self.0.len();
        self.0.push((c, i));
        while k > 0 {
            let p = (k - 1) / 2;
            if self.0[p].0 <= c {
                break;
            }
            self.0.swap(k, p);
            k = p;
        }
    }
    fn pop(&mut self) -> Option<(f64, usize)> {
        if self.0.is_empty() {
            return None;
        }
        let first = self.0.swap_remove(0);
        let mut k = 0;
        loop {
            let left = k * 2 + 1;
            let right = left + 1;
            let mut next = k;
            if left < self.0.len() && self.0[left].0 < self.0[next].0 {
                next = left;
            }
            if right < self.0.len() && self.0[right].0 < self.0[next].0 {
                next = right;
            }
            if next == k {
                break;
            }
            self.0.swap(k, next);
            k = next;
        }
        Some(first)
    }
}
// Grid flags use bit 0 for traversable cells and bit 1 for destinations.
// Params holds Float64 start pairs followed by the sampled heights. The
// winning chain is written over that input in reverse to avoid another copy.
#[unsafe(no_mangle)]
pub fn course(
    cols: usize,
    starts: usize,
    km: f64,
    horizontal: f64,
    diagonal: f64,
    relief: bool,
) -> usize {
    SCENE.with_borrow_mut(|s| {
        let n = s.tiles.len();
        let rows = n / cols;
        let mut cost = vec![f64::INFINITY; n];
        let mut prev = vec![usize::MAX; n];
        let mut heap = Frontier::default();
        for pair in s.params[..2 * starts].chunks_exact(2) {
            let i = pair[0] as usize;
            cost[i] = pair[1];
            heap.push(pair[1], i);
        }
        while let Some((c, i)) = heap.pop() {
            if c > cost[i] {
                continue;
            }
            if s.tiles[i] & 2 != 0 {
                let mut k = 0;
                let mut j = i;
                while j != usize::MAX {
                    s.params[k] = j as f64;
                    k += 1;
                    j = prev[j];
                }
                return k;
            }
            let (x, y) = (i % cols, i / cols);
            for v in y.saturating_sub(1)..=(y + 1).min(rows - 1) {
                for u in x.saturating_sub(1)..=(x + 1).min(cols - 1) {
                    let j = v * cols + u;
                    if j == i || s.tiles[j] == 0 {
                        continue;
                    }
                    let distance = if x == u {
                        1.
                    } else if y == v {
                        horizontal
                    } else {
                        diagonal
                    };
                    let grade = if relief {
                        (s.output[j] as f64 - s.output[i] as f64).abs() / (1000. * distance * km)
                    } else {
                        0.
                    };
                    let d = c + distance * (1. + 140. * grade * grade);
                    if d < cost[j] {
                        cost[j] = d;
                        prev[j] = i;
                        heap.push(d, j);
                    }
                }
            }
        }
        0
    })
}
#[unsafe(no_mangle)]
pub fn elevations(n: usize) -> *mut f32 {
    SCENE.with_borrow_mut(|s| {
        s.output.resize(n, 0.);
        s.output.as_mut_ptr()
    })
}

// Project both eight-point ground patches together. The unit circle comes
// from the browser so the final coordinates agree with its trig functions.
#[unsafe(no_mangle)]
pub fn patches(id: u32, x: f64, z: f64, cos: f64, sin: f64) {
    SCENE.with_borrow_mut(|s| {
        for k in 0..2u32 {
            let cx = x + 0.3 + noise(id, 830 + k) * 0.4;
            let cz = z + 0.3 + noise(id, 840 + k) * 0.4;
            for j in 0..8 {
                let r = 0.78 + 0.22 * noise(id, j + 850 + k * 8);
                let at = j as usize * 2;
                let u = s.params[at] * (0.2 + 0.07 * k as f64) * r;
                let v = s.params[at + 1] * 0.12 * r;
                let out = 16 + k as usize * 16 + at;
                s.params[out] = cx + u * cos - v * sin;
                s.params[out + 1] = cz + u * sin + v * cos;
            }
        }
    })
}

// Layer classes index renderer-specific palettes. Road reach is the same
// Manhattan distance as the original road-by-parcel scan, capped at four.
#[unsafe(no_mangle)]
pub fn overlay(width: usize, mode: u32, canvas: bool) -> *const u8 {
    SCENE.with_borrow_mut(|s| {
        if mode == 3 {
            let d = distance(&s.tiles, width, 1, 4);
            for (t, steps) in s.tiles.iter_mut().zip(d) {
                *t = match steps {
                    0..=1 => 0,
                    2..=3 => 1,
                    _ => 2,
                };
            }
        } else {
            for t in &mut s.tiles {
                let b = *t;
                *t = match mode {
                    1 => b & 3,
                    2 => (b & 2 != 0) as u8,
                    4 => match b & 7 {
                        1 => 1,
                        2 => 2,
                        _ if canvas && b & 8 != 0 => 3,
                        3 => 4,
                        4 if !canvas => 5,
                        _ => 0,
                    },
                    5 => {
                        if b & 2 != 0 {
                            2
                        } else {
                            b & 1
                        }
                    }
                    _ => 0,
                };
            }
        }
        s.tiles.as_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn camera_reset(width: f64, height: f64, w: f64, h: f64) {
    let fit = ((width - 60.) / ((w + h) * 36. + 60.)).min((height - 130.) / ((w + h) * 18. + 90.));
    let zoom = (fit * 1.32).clamp(0.34, 1.25);
    SCENE.with_borrow_mut(|s| {
        s.params[..3].copy_from_slice(&[
            width * 0.5 - (w - h) * 18. * zoom,
            height * 0.5 - (w + h) * 9. * zoom + 15.,
            zoom,
        ])
    });
}
#[unsafe(no_mangle)]
pub fn camera_zoom(x: f64, y: f64, zoom: f64, ax: f64, ay: f64, factor: f64) {
    let a = (ax - x) / (36. * zoom);
    let b = (ay - y) / (18. * zoom);
    let u = (a + b) / 2.;
    let v = (b - a) / 2.;
    let next = (zoom * factor).clamp(0.2, 2.8);
    SCENE.with_borrow_mut(|s| {
        s.params[..3].copy_from_slice(&[
            x + (ax - (x + (u - v) * 36. * next)),
            y + (ay - (y + (u + v) * 18. * next)),
            next,
        ])
    });
}
#[unsafe(no_mangle)]
pub fn pick_tile(x: f64, y: f64, zoom: f64, sx: f64, sy: f64, w: f64, h: f64) -> i32 {
    let a = (sx - x) / (36. * zoom);
    let b = (sy - y) / (18. * zoom);
    let u = ((a + b) / 2. + 1e-10).floor();
    let v = ((b - a) / 2. + 1e-10).floor();
    if u >= 0. && v >= 0. && u < w && v < h {
        (v * w + u) as i32
    } else {
        -1
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn capped_distance_does_not_wrap_rows() {
        assert_eq!(
            distance(&[0, 0, 1, 0, 0, 0], 3, 1, 4),
            vec![2, 1, 0, 3, 2, 1]
        );
    }
    #[test]
    fn plateau_is_open_only_at_a_gap() {
        let mut map = [PRESENT | HILL; 9];
        map[4] = PRESENT;
        assert!(!plateau(&map, 3)[4]);
        map[1] = PRESENT;
        assert!(plateau(&map, 3)[4]);
    }
}

#[path = "flora.rs"]
mod flora;
#[path = "country_scene.rs"]
mod country_scene;

#[path = "shoreline.rs"]
mod shoreline;
