//! Prepare the Canvas country scene in a single pass. Keep the 360 nearest
//! open fields, ordered by distance then parcel ID, and the farthest exit.
use super::{SCENE, noise};

fn draw(i: u32, salt: u32) -> f64 {
    noise(i * 491 + 113, salt * 719 + 53)
}

// Match the normalized two-argument hypot used by the renderer.
fn distance(id: usize, width: usize, x: usize, y: usize) -> f64 {
    let dx = (id % width).abs_diff(x) as f64;
    let dy = (id / width).abs_diff(y) as f64;
    let scale = dx.max(dy);
    if scale == 0. {
        return 0.;
    }
    let t = dx.min(dy) / scale;
    scale * (1. + t * t).sqrt()
}

#[unsafe(no_mangle)]
pub fn country_scene(width: usize, centre: usize) -> *const f64 {
    SCENE.with_borrow_mut(|scene| {
        let (x, y) = (centre % width, centre / width);
        let mut gate = -1.;
        let mut farthest = -1.;
        const FIELDS: usize = 360;
        let mut fields = [(0., 0usize); FIELDS];
        let mut n = 0;
        for (id, &kind) in scene.tiles.iter().enumerate() {
            let kind = kind & 3;
            if kind == 0 {
                continue;
            }
            let d = distance(id, width, x, y);
            if kind == 1 {
                if d > farthest {
                    farthest = d;
                    gate = id as f64;
                }
                continue;
            }
            if n == FIELDS && d >= fields[FIELDS - 1].0 {
                continue;
            }
            // IDs arrive in ascending order, so equal distances append.
            let at = fields[..n].partition_point(|&(v, _)| v <= d);
            fields.copy_within(at..n.min(FIELDS - 1), at + 1);
            fields[at] = (d, id);
            n = (n + 1).min(FIELDS);
        }
        let out = &mut scene.params;
        out.clear();
        out.push(gate);
        out.push(if n == 0 { 0. } else { 72. });
        if n > 0 {
            for gang in 0..18 {
                let id = fields[(draw(gang, 330) * n as f64) as usize].1;
                let along = draw(gang, 333) < 0.5;
                for j in 0..4 {
                    let i = gang * 4 + j;
                    let off = (j as f64 - 1.5) * 0.42;
                    let x = (id % width) as f64
                        + 0.5
                        + if along { 0. } else { off }
                        + (draw(i, 331) - 0.5) * 0.2;
                    let y = (id / width) as f64
                        + 0.5
                        + if along { off } else { 0. }
                        + (draw(i, 332) - 0.5) * 0.2;
                    out.extend([x, y, if along { 1. } else { 0. }]);
                }
            }
        }
        out.as_ptr()
    })
}

// Freeze road connectivity for the lifetime of the static map. Preserve
// actor indices across gaps so clothing, phase and carts stay in sync.
#[unsafe(no_mangle)]
pub fn road_plan(width: usize, roads: usize) -> usize {
    SCENE.with_borrow_mut(|s| {
        let mut plan = [[0.; 7]; 90];
        let mut count = 0;
        for i in 0..(roads / 2).min(90) {
            let id = s.params[(draw(i as u32, 4) * roads as f64) as usize] as usize;
            let (x, y) = (id % width, id / width);
            let mut steps = [(0., 0.); 4];
            let mut n = 0;
            for (dx, dy) in [(1, 0), (0, 1), (-1, 0), (0, -1)] {
                let (u, v) = (x.wrapping_add_signed(dx), y.wrapping_add_signed(dy));
                if u < width && v < s.tiles.len() / width && s.tiles[v * width + u] & 4 != 0 {
                    steps[n] = (dx as f64, dy as f64);
                    n += 1;
                }
            }
            if n == 0 {
                continue;
            }
            let (dx, dy) = steps[i % n];
            plan[count] = [
                i as f64,
                x as f64 + 0.5,
                y as f64 + 0.5,
                dx,
                dy,
                0.045 + draw(i as u32, 7) * 0.025,
                draw(i as u32, 17),
            ];
            count += 1;
        }
        s.params.clear();
        s.params.extend_from_slice(plan[..count].as_flattened());
        count * 7
    })
}

#[unsafe(no_mangle)]
pub fn road_frame(t: f64) {
    SCENE.with_borrow_mut(|s| {
        for a in s.params.chunks_exact_mut(7) {
            let phase = (t * a[5] + a[6]) % 2.;
            let f = if phase <= 1. { phase } else { 2. - phase };
            let (x, y) = (a[1] + a[3] * f, a[2] + a[4] * f);
            a[1] = x.floor();
            a[2] = y.floor();
            a[3] = (x - y) * 36.;
            a[4] = (x + y) * 18.;
        }
    })
}
