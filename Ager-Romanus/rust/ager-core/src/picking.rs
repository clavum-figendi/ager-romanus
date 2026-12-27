//! Terrain picking broad phase. Survey order preserves seam tie breaking.
//! Group eight consecutive boxes into each parent. Only leaf ranges touching
//! the ray cross back to Three for the exact material, face, normal and UV.
use std::cell::RefCell;
const RUN: usize = 32 * 3;
const FAN: usize = 8;
const CHUNK: usize = RUN * 16;
#[derive(Clone, Copy)]
struct Bounds {
    lo: [f32; 3],
    hi: [f32; 3],
}
impl Bounds {
    const EMPTY: Self = Self {
        lo: [f32::INFINITY; 3],
        hi: [f32::NEG_INFINITY; 3],
    };
    fn extend(&mut self, p: &[f32]) {
        for (k, &v) in p.iter().enumerate() {
            self.lo[k] = self.lo[k].min(v);
            self.hi[k] = self.hi[k].max(v);
        }
    }
    fn hit(&self, origin: &[f64; 3], inv: &[f64; 3]) -> bool {
        let mut near = 0f64;
        let mut far = f64::INFINITY;
        for k in 0..3 {
            let a = self.lo[k] as f64 - origin[k];
            let b = self.hi[k] as f64 - origin[k];
            if inv[k].is_infinite() {
                if a > 0. || b < 0. {
                    return false;
                }
            } else {
                let l = a * inv[k];
                let h = b * inv[k];
                near = near.max(l.min(h));
                far = far.min(l.max(h));
                if far < near {
                    return false;
                }
            }
        }
        true
    }
}
struct Tree {
    levels: Vec<Vec<Bounds>>,
}
impl Tree {
    fn new(count: usize) -> Self {
        Self {
            levels: vec![Vec::with_capacity(count.div_ceil(RUN))],
        }
    }
    fn add(&mut self, points: &[[f32; 3]]) {
        for group in points.chunks(RUN) {
            let mut b = Bounds::EMPTY;
            for p in group {
                b.extend(p);
            }
            self.levels[0].push(b);
        }
    }
    fn finish(&mut self) {
        while self.levels.last().unwrap().len() > FAN {
            let children = self.levels.last().unwrap();
            let mut parents = Vec::with_capacity(children.len().div_ceil(FAN));
            for group in children.chunks(FAN) {
                let mut b = Bounds::EMPTY;
                for child in group {
                    b.extend(&child.lo);
                    b.extend(&child.hi);
                }
                parents.push(b);
            }
            self.levels.push(parents);
        }
    }
    fn visit(
        &self,
        level: usize,
        start: usize,
        origin: &[f64; 3],
        inv: &[f64; 3],
        hits: &mut Vec<u32>,
    ) {
        let nodes = &self.levels[level];
        for i in start..(start + FAN).min(nodes.len()) {
            if !nodes[i].hit(origin, inv) {
                continue;
            }
            if level > 0 {
                self.visit(level - 1, i * FAN, origin, inv, hits);
                continue;
            }
            let first = (i * RUN) as u32;
            if hits.last() == Some(&first) {
                *hits.last_mut().unwrap() += RUN as u32;
            } else {
                hits.extend([first, first + RUN as u32]);
            }
        }
    }
}
thread_local! {
 static POINTS:RefCell<[[f32;3];CHUNK]>=const{RefCell::new([[0.;3];CHUNK])};
 static TREES:RefCell<Vec<Option<Tree>>>=const{RefCell::new(Vec::new())};
 static HITS:RefCell<Vec<u32>>=const{RefCell::new(Vec::new())};
}
#[unsafe(no_mangle)]
pub fn points_buffer() -> *mut [f32; 3] {
    POINTS.with_borrow_mut(|p| p.as_mut_ptr())
}
#[unsafe(no_mangle)]
pub fn chunk_size() -> usize {
    CHUNK
}
#[unsafe(no_mangle)]
pub fn new_tree(count: usize) -> usize {
    TREES.with_borrow_mut(|all| {
        let tree = Some(Tree::new(count));
        if let Some(i) = all.iter().position(Option::is_none) {
            all[i] = tree;
            i
        } else {
            all.push(tree);
            all.len() - 1
        }
    })
}
#[unsafe(no_mangle)]
pub fn release(i: usize) {
    TREES.with_borrow_mut(|all| all[i] = None);
}
#[unsafe(no_mangle)]
pub fn append(i: usize, count: usize, last: bool) {
    TREES.with_borrow_mut(|all| {
        let t = all[i].as_mut().unwrap();
        POINTS.with_borrow(|p| t.add(&p[..count]));
        if last {
            t.finish();
        }
    })
}
#[unsafe(no_mangle)]
pub fn query(i: usize, x: f64, y: f64, z: f64, dx: f64, dy: f64, dz: f64) -> usize {
    TREES.with_borrow(|all| {
        HITS.with_borrow_mut(|hits| {
            let t = all[i].as_ref().unwrap();
            hits.clear();
            t.visit(
                t.levels.len() - 1,
                0,
                &[x, y, z],
                &[1. / dx, 1. / dy, 1. / dz],
                hits,
            );
            hits.len()
        })
    })
}
#[unsafe(no_mangle)]
pub fn ranges() -> *const u32 {
    HITS.with_borrow(|h| h.as_ptr())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn parallel_ray_and_touching_runs() {
        let mut tree = Tree::new(10 * RUN);
        for i in 0..10 {
            tree.add(&[[i as f32, 0., 0.]; RUN]);
        }
        tree.finish();
        let mut hits = Vec::new();
        tree.visit(
            1,
            0,
            &[2., 0., 0.],
            &[1., f64::INFINITY, f64::NEG_INFINITY],
            &mut hits,
        );
        assert_eq!(hits, vec![(2 * RUN) as u32, (10 * RUN) as u32]);
    }
}
