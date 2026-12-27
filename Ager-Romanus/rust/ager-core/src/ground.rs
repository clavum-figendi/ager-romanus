//! Settlement geography. Two directional sweeps give exact capped cardinal
//! distances. The sea flood is restricted to wide water before adding shores.
use super::{SCENE, distance};
const WATER: u8 = 1;
const ROCK: u8 = 2;
const PLAIN: u8 = 4;
const FOREST: u8 = 8;
const LOW: u8 = 16;
const FREE: u8 = 32;
const SEA: u8 = 64;
const OPEN: u8 = 128;

// Continue the host's JSON prefix hash with the decimal parcel or basin ID.
fn draw(mut h: u32, id: usize) -> u32 {
    let mut divisor = 1;
    while divisor <= id / 10 {
        divisor *= 10
    }
    while divisor != 0 {
        h = (h ^ (48 + ((id / divisor) % 10) as u32)).wrapping_mul(16777619);
        divisor /= 10;
    }
    h = (h ^ 93).wrapping_mul(16777619);
    h = (h ^ (h >> 16)).wrapping_mul(0x7feb352d);
    h = (h ^ (h >> 15)).wrapping_mul(0x846ca68b);
    (h ^ (h >> 16)) % 100
}

fn classify(a: &mut [u8], w: usize, forum: usize, pooled: bool, seed: u32) {
    let n = a.len();
    if n == 0 {
        return;
    }
    let h = n / w;
    let mut stack = Vec::new();
    for i in 0..n {
        if a[i] & WATER == 0 {
            continue;
        }
        let (x, y) = (i % w, i / w);
        // Outside the window counts as water.
        let mut dry = 0;
        for row in y.saturating_sub(2)..=(y + 2).min(h - 1) {
            for col in x.saturating_sub(2)..=(x + 2).min(w - 1) {
                dry += (a[row * w + col] & WATER == 0) as usize;
            }
        }
        if dry <= 5 {
            a[i] |= OPEN;
            if x == 0 || x + 1 == w || y == 0 || y + 1 == h {
                stack.push(i as u16);
            }
        }
    }
    let mut sea = vec![0u8; n];
    while let Some(id) = stack.pop() {
        let i = id as usize;
        if sea[i] != 0 {
            continue;
        }
        sea[i] = 1;
        let mut visit = |k: usize| {
            if a[k] & OPEN != 0 && sea[k] == 0 {
                stack.push(k as u16)
            }
        };
        if i >= w {
            visit(i - w)
        }
        if i + w < n {
            visit(i + w)
        }
        if i % w > 0 {
            visit(i - 1)
        }
        if i % w + 1 < w {
            visit(i + 1)
        }
    }
    drop(stack);
    // Expand exactly twice, only through water (never through a sandbar).
    for depth in 1..=2 {
        for i in 0..n {
            if sea[i] == 0
                && a[i] & WATER != 0
                && (i >= w && sea[i - w] == depth
                    || i + w < n && sea[i + w] == depth
                    || i % w > 0 && sea[i - 1] == depth
                    || i % w + 1 < w && sea[i + 1] == depth)
            {
                sea[i] = depth + 1
            }
        }
    }
    for (t, wet) in a.iter_mut().zip(sea) {
        if wet != 0 {
            *t |= SEA
        }
    }
    let coast = distance(a, w, SEA, 2);
    let broad = distance(a, w, OPEN, 3);
    let rock = pooled.then(|| distance(a, w, ROCK, 3));
    let inland = distance(a, w, WATER, 12);
    let hill = distance(a, w, PLAIN, 6);
    let mut marsh = 0;
    for (i, t) in a.iter_mut().enumerate() {
        let (x, y) = (i % w, i / w);
        let elevation = if *t & WATER != 0 {
            0
        } else if *t & ROCK != 0 {
            (4 + hill[i]).min(9)
        } else {
            (inland[i] / 2 + (*t & FOREST != 0) as u8).min(5)
        };
        let urban = forum < n && x.abs_diff(forum % w) < 12 && y.abs_diff(forum / w) < 12;
        let kind = if *t & SEA != 0 {
            1
        } else if *t & FREE == 0 || *t & WATER != 0 {
            0
        } else {
            let wet = marsh < 160
                && *t & LOW != 0
                && elevation <= 1
                && !urban
                && if let Some(r) = &rock {
                    let row = y / 4;
                    r[i] > 2
                        && draw(seed, row * 64 + (x + row % 2 * 2) / 5)
                            < if broad[i] < 3 { 45 } else { 15 }
                } else {
                    draw(seed, i) < if broad[i] < 3 { 55 } else { 25 }
                };
            if wet {
                marsh += 1;
                2
            } else if coast[i] == 1 {
                3
            } else {
                0
            }
        };
        *t = elevation | (kind << 4);
    }
}
#[unsafe(no_mangle)]
pub fn prepare_ground(width: usize, forum: usize, pooled: bool, seed: u32) {
    SCENE.with_borrow_mut(|s| classify(&mut s.tiles, width, forum, pooled, seed))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn enclosed_lake_and_ocean() {
        let mut lake = vec![PLAIN | FREE; 121];
        for y in 2..9 {
            for x in 2..9 {
                lake[11 * y + x] |= WATER
            }
        }
        classify(&mut lake, 11, 121, false, 1);
        assert!(lake.iter().all(|x| x >> 4 == 0));
        let mut ocean = vec![PLAIN | WATER; 121];
        ocean[60] = PLAIN | FREE;
        classify(&mut ocean, 11, 121, false, 1);
        assert_eq!(ocean[60], 48);
        assert_eq!(ocean[61], 16);
    }
}
