//! Clockwise boundaries of the union of water parcels. At a diagonal
//! contact two edges leave one vertex. Consume them last-in-first-out
//! while starting loops in the original parcel and side order.
use super::SCENE;
use std::cell::RefCell;

#[derive(Default)]
struct Shore {
    edges: Vec<u8>,
    starts: Vec<u16>,
    points: Vec<u16>,
}
impl Shore {
    fn edge(&mut self, vertex: usize, direction: u8) {
        let e = &mut self.edges[vertex];
        if *e == 0 {
            self.starts.push(vertex as u16);
        }
        *e = (*e << 4) | direction;
    }
    fn trace(&mut self, water: &[u8], w: usize) {
        let stride = w + 1;
        let size = stride * (water.len() / w + 1);
        assert!(size < u16::MAX as usize);
        self.edges.resize(size, 0);
        self.starts.clear();
        self.points.clear();
        for (i, &wet) in water.iter().enumerate() {
            if wet == 0 {
                continue;
            }
            let x = i % w;
            let v = i + i / w;
            if i < w || water[i - w] == 0 {
                self.edge(v, 1);
            }
            if x + 1 == w || water[i + 1] == 0 {
                self.edge(v + 1, 2);
            }
            if i + w >= water.len() || water[i + w] == 0 {
                self.edge(v + stride + 1, 3);
            }
            if x == 0 || water[i - 1] == 0 {
                self.edge(v + stride, 4);
            }
        }
        for &start in &self.starts {
            let mut v = start as usize;
            while self.edges[v] != 0 {
                let base = self.points.len();
                self.points.push(0);
                loop {
                    self.points.push(v as u16);
                    let dir = self.edges[v] & 15;
                    self.edges[v] >>= 4;
                    v = match dir {
                        1 => v + 1,
                        2 => v + stride,
                        3 => v - 1,
                        4 => v - stride,
                        _ => unreachable!(),
                    };
                    if v == start as usize {
                        break;
                    }
                }
                self.points[base] = (self.points.len() - base - 1) as u16;
            }
        }
        self.points.push(0);
    }
}
thread_local! {static SHORE:RefCell<Shore>=RefCell::default();}
#[unsafe(no_mangle)]
pub fn shoreline(width: usize) -> *const u16 {
    SCENE.with_borrow(|scene| {
        SHORE.with_borrow_mut(|s| {
            s.trace(&scene.tiles, width);
            s.points.as_ptr()
        })
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn holes_and_reuse() {
        let mut shore = Shore::default();
        shore.trace(&[1, 1, 1, 1, 0, 1, 1, 1, 1], 3);
        assert_eq!(shore.points[0], 12);
        assert_eq!(shore.points[13], 4);
        shore.trace(&[0; 4], 2);
        assert_eq!(shore.points, [0]);
    }
}
