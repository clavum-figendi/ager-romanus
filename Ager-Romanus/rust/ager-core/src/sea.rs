//! Small all-pairs graph. Keep distances and adjacency in the existing
//! economy memory. Lowest waypoint index wins an equal-length course.
use std::cell::RefCell;
const MAX: usize = 40;
struct Lanes {
    distance: [[f64; MAX]; MAX],
    edges: [u64; MAX],
}
thread_local! {
    static SEA:RefCell<Lanes>=const{RefCell::new(Lanes{distance:[[0.;MAX];MAX],edges:[0;MAX]})};
}

#[unsafe(no_mangle)]
pub fn sea_init(n: usize) {
    SEA.with_borrow_mut(|s| {
        s.edges.fill(0);
        for i in 0..n {
            s.distance[i][..n].fill(f64::INFINITY);
            s.distance[i][i] = 0.;
        }
    })
}
#[unsafe(no_mangle)]
pub fn sea_lane(i: usize, j: usize, km: f64) {
    SEA.with_borrow_mut(|s| {
        s.edges[i] |= 1 << j;
        s.edges[j] |= 1 << i;
        s.distance[i][j] = km;
        s.distance[j][i] = km;
    })
}
#[unsafe(no_mangle)]
pub fn sea_solve(n: usize) {
    SEA.with_borrow_mut(|s| {
        for k in 0..n {
            for i in 0..n {
                let first = s.distance[i][k];
                if first.is_infinite() {
                    continue;
                }
                for j in 0..n {
                    let via = first + s.distance[k][j];
                    if via < s.distance[i][j] {
                        s.distance[i][j] = via;
                    }
                }
            }
        }
    })
}
#[unsafe(no_mangle)]
pub fn sea_km(i: usize, j: usize) -> f64 {
    SEA.with_borrow(|s| s.distance[i][j])
}
#[unsafe(no_mangle)]
pub fn sea_next(start: usize, at: usize, end: usize) -> i32 {
    SEA.with_borrow(|s| {
        let mut edges = s.edges[at];
        let d = &s.distance;
        while edges != 0 {
            let k = edges.trailing_zeros() as usize;
            if (d[start][at] + d[at][k] + d[k][end] - d[start][end]).abs() < 1e-6 {
                return k as i32;
            }
            edges &= edges - 1;
        }
        -1
    })
}
#[test]
fn course_ties_follow_waypoint_order() {
    sea_init(5);
    for mid in [2, 1] {
        sea_lane(0, mid, 1.);
        sea_lane(mid, 3, 2.);
    }
    sea_solve(5);
    assert_eq!(sea_km(3, 0), 3.);
    assert_eq!(sea_next(0, 0, 3), 1);
    assert_eq!(sea_next(0, 1, 3), 3);
    assert_eq!(sea_next(0, 0, 4), -1);
}
