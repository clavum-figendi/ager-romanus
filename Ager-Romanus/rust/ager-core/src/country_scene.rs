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
