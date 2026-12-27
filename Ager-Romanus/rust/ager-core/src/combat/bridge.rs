//! One battle per instance. Input and output share a reusable word buffer.
//! The three terrain planes are packed as bytes following the input words.
use super::*;
use std::cell::RefCell;
thread_local! {
 static IO:RefCell<Vec<i32>>=RefCell::default();
 static GAME:RefCell<Fight>=RefCell::default();
}
#[unsafe(no_mangle)]
pub extern "C" fn buffer(words: usize) -> *mut i32 {
    IO.with_borrow_mut(|v| {
        v.resize(words, 0);
        v.as_mut_ptr()
    })
}
fn read(v: &[i32]) -> (Ground, &[i32]) {
    let w = v[0];
    let h = v[1];
    let count = v[2] as usize;
    let words = v[3] as usize;
    let pixels = (w * h) as usize;
    let mut gates = Vec::with_capacity(count);
    for a in v[4..4 + 3 * count].chunks_exact(3) {
        gates.push(Gate {
            x: a[0],
            y: a[1],
            open: a[2] != 0,
            hold: 0,
        })
    }
    // All i32 bit patterns are valid as byte slices. Never expose the input
    // buffer after resizing it, including when a later snapshot grows memory.
    let bytes = unsafe {
        std::slice::from_raw_parts(v[words..].as_ptr().cast::<u8>(), (v.len() - words) * 4)
    };
    (
        Ground {
            w,
            h,
            kind: bytes[..pixels].to_vec(),
            inside: bytes[pixels..pixels * 2].to_vec(),
            gate_at: bytes[pixels * 2..pixels * 3].to_vec(),
            gates,
        },
        &v[4 + 3 * count..words],
    )
}
#[unsafe(no_mangle)]
pub extern "C" fn field(side: i32, ladders: bool) -> *const i32 {
    IO.with_borrow(|v| {
        GAME.with_borrow_mut(|s| {
            let (g, goals) = read(v);
            s.goals.clear();
            s.goals.extend(goals.iter().map(|&i| i as usize));
            s.search.field(
                &g,
                &mut s.fields[REACH],
                &s.goals,
                side == 1,
                side == 2,
                ladders,
            );
            s.fields[REACH].as_ptr()
        })
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn start() {
    IO.with_borrow(|v| {
        GAME.with_borrow_mut(|s| {
            // Drop the last battle before allocating the next set of fields.
            *s = Fight::default();
            let (ground, a) = read(v);
            let mut p = Plan {
                ground,
                forum: (a[0], a[1]),
                from: (a[2], a[3]),
                muster: (a[4], a[5]),
                seed: a[6] as u32,
                camp: a[7] != 0,
                field: a[8] != 0,
                ladders: a[9] != 0,
                shy: a[10],
                enemy: a[11] as usize,
                arms: a[12],
                barred: a[13] != 0,
                walls: a[14],
                reserve: a[15] != 0,
                ..Default::default()
            };
            for (n, &q) in p.counts.iter_mut().zip(&a[16..21]) {
                *n = q as usize
            }
            for (row, d) in p.stats.iter_mut().zip(a[21..63].chunks_exact(6)) {
                row.copy_from_slice(d)
            }
            for d in a[63..].chunks_exact(5) {
                p.sites.push(Site {
                    x: d[0],
                    y: d[1],
                    tile: d[2],
                    kind: d[3] as usize,
                    left: d[4],
                    ..Default::default()
                })
            }
            *s = Fight::new(p)
        })
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn order(group: usize, kind: usize, x: i32, y: i32) -> bool {
    GAME.with_borrow_mut(|s| s.command(group, kind, x, y))
}
#[unsafe(no_mangle)]
pub extern "C" fn advance(until: i32) -> bool {
    GAME.with_borrow_mut(|s| {
        if until < 0 {
            s.step()
        } else {
            s.until(until)
        }
        s.over
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn snapshot() -> *const i32 {
    IO.with_borrow_mut(|v| {
        GAME.with_borrow_mut(|s| {
            v.clear();
            v.extend([
                s.tick,
                s.over as i32,
                s.seed as i32,
                s.rout[0] as i32,
                s.rout[1] as i32,
                s.within as i32,
                s.men.len() as i32,
                s.ramps.len() as i32,
                s.breaches.len() as i32,
                s.events.len() as i32,
                s.points.len() as i32,
            ]);
            v.extend(s.loot);
            v.extend(s.outcome());
            v.extend(s.points.iter().map(|&k| k as i32));
            for o in s.orders {
                let (x, y) = o.point.unwrap_or_default();
                v.extend([o.kind as i32, o.point.is_some() as i32, x, y])
            }
            for g in &s.plan.ground.gates {
                v.extend([g.open as i32, g.hold])
            }
            for p in &s.plan.sites {
                v.extend([p.left, p.door as i32, p.burning as i32, p.stale as i32])
            }
            for m in &s.men {
                v.extend([
                    m.x,
                    m.y,
                    m.fx,
                    m.fy,
                    m.hp,
                    m.shots,
                    m.rest,
                    m.state as i32,
                    m.wait,
                    m.up as i32,
                    m.load as i32,
                    m.amount,
                    m.goal as i32,
                    m.hit,
                    m.moved as i32,
                    m.group as i32,
                    m.arms as i32,
                    m.post as i32,
                    m.slot as i32,
                ])
            }
            for l in &s.ramps {
                v.extend([
                    l.cell as i32,
                    l.x,
                    l.y,
                    l.fx,
                    l.fy,
                    l.up as i32,
                    l.ready,
                    l.man as i32,
                ])
            }
            v.extend(s.breaches.iter().map(|&k| k as i32));
            for event in s.events.drain(..) {
                v.extend(event)
            }
            v.as_ptr()
        })
    })
}
