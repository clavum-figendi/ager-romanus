//! Urban paths and regional shipping. The only host operation is reading a
//! parcel; distances, accessibility, queue ordering and predecessors are local.
#[cfg(target_arch = "wasm32")] use std::cell::RefCell;
use std::cmp::Reverse;
use std::collections::BinaryHeap;
const NONE: usize = usize::MAX;
const ROAD: i32 = 1;
const WATER: i32 = 2;
const MARSH: i32 = 4;
const BUILDING: i32 = 8;
const HOUSING: i32 = 16;
const WALL: i32 = 32;
const PUBLIC: i32 = 64;
const ESTATE: i32 = 128;
const ROADS: i32 = 0;
const PAVE: i32 = 1;
const PATROL: i32 = 2;
const BEAT: i32 = 3;
const CARRY: i32 = 4;
#[derive(Default, Clone, Copy)]
struct Tile {
    generation: u16,
    // Eight flags and elevation 0..9. Unweighted paths visit each
    // parcel at most once, weighted service walks have small budgets.
    terrain: i16,
    cost: u16,
    // Urban maps have at most 128 × 128 parcels. -1 marks roots and
    // -2 marks an undiscovered paving destination.
    prev: i16,
}
// Short service walks visit a small fraction of a rural map. Back only
// the 32-parcel strips actually touched, reusing them across searches.
const STRIP: usize = 32;
#[derive(Default)]
pub struct City {
    cells: Vec<Option<Box<[Tile; STRIP]>>>,
    generation: u16,
    order: Vec<u16>,
    buckets: Vec<Vec<u16>>,
}
fn adjacent(id: usize, w: usize, n: usize, mode: i32) -> [usize; 4] {
    let west = if id % w != 0 { id - 1 } else { NONE };
    let east = if id % w + 1 < w { id + 1 } else { NONE };
    let north = id.checked_sub(w).unwrap_or(NONE);
    let south = if id + w < n { id + w } else { NONE };
    match mode {
        BEAT | CARRY => [north, east, south, west],
        PATROL => [north, west, east, south],
        _ => [west, east, north, south],
    }
}
impl City {
    #[inline]
    fn visited(&self, k: usize) -> Tile {
        self.cells[k / STRIP].as_ref().unwrap()[k % STRIP]
    }
    fn get(&mut self, k: usize, read: impl Fn(usize) -> i32) -> &mut Tile {
        let strip = self.cells[k / STRIP].get_or_insert_with(|| Box::new([Tile::default(); STRIP]));
        let t = &mut strip[k % STRIP];
        if t.generation != self.generation {
            *t = Tile {
                generation: self.generation,
                terrain: read(k) as i16,
                cost: u16::MAX,
                prev: -1,
            }
        }
        t
    }
    /// Sparse generation stamps avoid clearing a town for each five-step delivery.
    pub fn search(
        &mut self,
        mode: i32,
        w: usize,
        n: usize,
        limit: usize,
        starts: &[i32],
        targets: &[i32],
        read: impl Fn(usize) -> i32 + Copy,
        out: &mut Vec<i32>,
    ) {
        assert!(n <= i16::MAX as usize);
        self.generation = self.generation.wrapping_add(1);
        if self.generation == 0 {
            self.cells.clear();
            self.generation = 1
        }
        let strips = n.div_ceil(STRIP);
        if self.cells.len() < strips {
            self.cells.resize_with(strips, || None)
        }
        self.order.clear();
        out.clear();
        let weighted = mode == BEAT || mode == CARRY;
        let last = if weighted { limit } else { 0 };
        if self.buckets.len() <= last {
            self.buckets.resize_with(last + 1, Vec::new)
        }
        for b in &mut self.buckets[..=last] {
            b.clear()
        }
        for &id in starts {
            let k = id as usize;
            if k >= n {
                continue;
            }
            let t = self.get(k, read);
            if t.cost == 0 || (mode == ROADS || mode == PATROL) && t.terrain as i32 & ROAD == 0 {
                continue;
            }
            t.cost = 0;
            self.order.push(k as u16);
            self.buckets[0].push(k as u16);
        }
        if mode == PAVE {
            let mut any = false;
            for &id in targets {
                let id = id as usize;
                if id >= n || self.get(id, read).cost == 0 {
                    continue;
                }
                let near = adjacent(id, w, n, mode);
                if near
                    .iter()
                    .any(|&k| k != NONE && self.get(k, read).cost == 0)
                {
                    continue;
                }
                for k in near {
                    if k != NONE {
                        let t = self.get(k, read);
                        if t.terrain as i32 & (ROAD | BUILDING | WATER | PUBLIC | ESTATE) == PUBLIC {
                            t.prev = -2;
                            any = true
                        }
                    }
                }
            }
            if !any {
                return;
            }
        }
        for d in 0..=last {
            let mut j = 0;
            while j < self.buckets[d].len() {
                let id = self.buckets[d][j] as usize;
                j += 1;
                let here = self.visited(id);
                if weighted && here.cost as usize != d {
                    continue;
                }
                if mode == PATROL && here.cost >= 24 {
                    continue;
                }
                for k in adjacent(id, w, n, mode) {
                    if k == NONE {
                        continue;
                    }
                    let t = self.get(k, read);
                    let bits = t.terrain as i32;
                    if t.cost <= here.cost + 1 {
                        continue;
                    }
                    let step = match mode {
                        ROADS | PATROL if bits & ROAD != 0 => 1,
                        PAVE if bits & (ROAD | BUILDING | WATER | PUBLIC | ESTATE) == PUBLIC => 1,
                        BEAT | CARRY => {
                            let road = bits & ROAD != 0;
                            if !road && bits & (WATER | MARSH) != 0 {
                                continue;
                            }
                            let rise = ((bits >> 8) - (here.terrain as i32 >> 8)).max(0);
                            if mode == BEAT {
                                1 + (!road) as i32 + (rise > 0) as i32
                            } else {
                                if bits & WALL != 0
                                    || !road && bits & BUILDING != 0 && bits & HOUSING == 0
                                {
                                    continue;
                                }
                                1 + 2 * (!road) as i32 + 2 * rise
                            }
                        }
                        _ => continue,
                    };
                    let cost = here.cost as i32 + step;
                    if cost >= t.cost as i32 || weighted && cost as usize > limit {
                        continue;
                    }
                    let first = t.cost == u16::MAX;
                    t.cost = cost as u16;
                    let goal = t.prev == -2;
                    t.prev = id as i16;
                    if goal || mode == PATROL && targets.first() == Some(&(k as i32)) {
                        let mut p = k;
                        while self.visited(p).prev >= 0 {
                            out.push(p as i32);
                            p = self.visited(p).prev as usize
                        }
                        if mode == PATROL {
                            out.push(p as i32)
                        }
                        out.reverse();
                        return;
                    }
                    if first {
                        self.order.push(k as u16)
                    }
                    self.buckets[if weighted { cost as usize } else { 0 }].push(k as u16);
                }
            }
        }
        if mode == ROADS {
            out.extend(self.order.iter().map(|&k| k as i32))
        }
        if weighted {
            out.reserve_exact(self.order.len() * 3);
            for &k in &self.order {
                let t = self.visited(k as usize);
                out.extend([k as i32, t.cost as i32, t.prev as i32])
            }
        }
    }
}
/// A compact adjacency table with an edge name pool. The queue contains only
/// scores and the tie key. Build the winning leg list once from predecessors.
const STRIDE: usize = 12;
#[derive(Default)]
pub struct Freight {
    offsets: Vec<usize>,
    edges: Vec<i32>,
    names: Vec<u8>,
    best: Vec<(u64, u32, usize)>,
    queue: BinaryHeap<Reverse<(u64, u32, Vec<u8>, usize, usize)>>,
}
impl Freight {
    pub fn index(&mut self, vertices: usize, edges: &[i32], names: &[u8]) {
        self.offsets.clear();
        self.offsets.resize(vertices + 1, 0);
        self.edges.clear();
        self.edges.extend(edges);
        self.names.clear();
        self.names.extend(names);
        for e in edges.chunks_exact(STRIDE) {
            self.offsets[e[0] as usize + 1] += 1
        }
        for k in 1..self.offsets.len() {
            self.offsets[k] += self.offsets[k - 1]
        }
    }
    pub fn route(
        &mut self,
        src: usize,
        dst: usize,
        day: i32,
        quantity: u64,
        water: i32,
        security: i32,
        allowed: i32,
        io: &mut Vec<i32>,
    ) {
        self.best.clear();
        self.best
            .resize(self.offsets.len() - 1, (u64::MAX, u32::MAX, NONE));
        self.queue.clear();
        self.queue.push(Reverse((0, 0, Vec::new(), src, NONE)));
        while let Some(Reverse((cost, days, key, u, via))) = self.queue.pop() {
            if self.best[u].2 != NONE || u == src && via != NONE {
                continue;
            }
            self.best[u] = (cost, days, via);
            if u == dst {
                break;
            }
            for i in self.offsets[u]..self.offsets[u + 1] {
                let e = &self.edges[i * STRIDE..][..STRIDE];
                let v = e[1] as usize;
                if v == src
                    || self.best[v].2 != NONE
                    || e[2] & allowed == 0
                    || e[6] < security
                    || ((e[5] - io[i]) as i64) < quantity as i64
                {
                    continue;
                }
                let season = day % 360;
                if if e[7] <= e[8] {
                    season < e[7] || season > e[8]
                } else {
                    season < e[7] && season > e[8]
                } {
                    continue;
                }
                if e[2] == 2 && (water < e[9] || water > e[10]) {
                    continue;
                }
                let amount = cost + (quantity * e[4] as u64).div_ceil(100);
                let travel = days + e[3] as u32;
                if (amount, travel) > (self.best[v].0, self.best[v].1) {
                    continue;
                }
                self.best[v].0 = amount;
                self.best[v].1 = travel;
                let name = &self.names[e[11] as usize..];
                let len = name[0] as usize;
                let mut tie = Vec::with_capacity(key.len() + len + 1);
                tie.extend(&key);
                tie.push(b'|');
                tie.extend(&name[1..=len]);
                self.queue.push(Reverse((amount, travel, tie, v, i)));
            }
        }
        self.queue.clear();
        io.clear();
        if dst != src && self.best[dst].2 == NONE {
            return;
        }
        let mut v = dst;
        while v != src {
            let i = self.best[v].2;
            io.push(i as i32);
            v = self.edges[i * STRIDE] as usize
        }
        io.reverse()
    }
}
#[cfg(target_arch = "wasm32")]
mod bridge {
    use super::*;
    #[link(wasm_import_module = "map")]
    unsafe extern "C" {
        fn parcel(k: usize) -> i32;
    }
    thread_local! {
    static INPUT:RefCell<Vec<i32>>=RefCell::default();
    static OUTPUT:RefCell<Vec<i32>>=RefCell::default();
    static CITY:RefCell<City>=RefCell::default();
    static GRAPH:RefCell<Freight>=RefCell::default();
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn buffer(n: usize) -> *mut i32 {
        INPUT.with_borrow_mut(|v| {
            v.resize(n, 0);
            v.as_mut_ptr()
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn result() -> *const i32 {
        OUTPUT.with_borrow(|v| v.as_ptr())
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn search(mode: i32, w: usize, n: usize, limit: usize, count: usize) -> usize {
        INPUT.with_borrow(|v| {
            OUTPUT.with_borrow_mut(|out| {
                CITY.with_borrow_mut(|c| {
                    c.search(
                        mode,
                        w,
                        n,
                        limit,
                        &v[..count],
                        &v[count..],
                        |k| unsafe { parcel(k) },
                        out,
                    );
                    out.len()
                })
            })
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn index(vertices: usize, edges: usize) {
        INPUT.with_borrow(|a| {
            GRAPH.with_borrow_mut(|g| {
                let (rows, tail) = a.split_at(edges * STRIDE);
                let names = unsafe {
                    std::slice::from_raw_parts(tail.as_ptr().cast::<u8>(), tail.len() * 4)
                };
                g.index(vertices, rows, names)
            })
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn route(
        src: usize,
        dst: usize,
        day: i32,
        qty: u32,
        water: i32,
        security: i32,
        allowed: i32,
    ) -> usize {
        INPUT.with_borrow_mut(|v| {
            GRAPH.with_borrow_mut(|g| {
                g.route(src, dst, day, qty as u64, water, security, allowed, v);
                v.len()
            })
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn short_walk_is_sparse_and_wrap_drops_old_parcels() {
        let mut city = City::default();
        let mut out = Vec::new();
        city.search(ROADS, 128, 16384, 0, &[31], &[], |i| {
            if i == 31 || i == 32 { ROAD } else { WALL }
        }, &mut out);
        assert_eq!(out, [31, 32]);
        assert!(city.cells.iter().flatten().count() <= 4);
        city.generation = u16::MAX;
        city.search(ROADS, 128, 16384, 0, &[31], &[], |_| WALL, &mut out);
        assert!(out.is_empty());
    }
    #[test]
    fn first_source_wins_and_scratch_state_is_cleared() {
        let mut city = City::default();
        let mut out = Vec::new();
        city.search(CARRY, 3, 3, 5, &[2, 0], &[], |_| ROAD, &mut out);
        assert_eq!(out, [2, 0, -1, 0, 0, -1, 1, 1, 2]);
        city.search(
            CARRY,
            3,
            3,
            5,
            &[0],
            &[],
            |i| if i == 1 { WALL } else { ROAD },
            &mut out,
        );
        assert_eq!(out, [0, 0, -1]);
        city.search(PATROL, 3, 3, 0, &[0], &[2], |_| ROAD, &mut out);
        assert_eq!(out, [0, 1, 2]);
    }
}
