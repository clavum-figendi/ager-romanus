//! Deterministic raid simulator. Coordinates are tenths of a metre.
//! Scan order is part of the simulation: it breaks ties and orders random draws.
use std::collections::VecDeque;
#[cfg(target_arch = "wasm32")]
#[path = "combat/bridge.rs"]
mod bridge;
const FREE: u8 = 0;
const SOLID: u8 = 1;
const WALL: u8 = 2;
const GATE: u8 = 3;
const FAR: i32 = 1_000_000_000;
const NEAR: [(i32, i32); 8] = [
    (1, 0),
    (-1, 0),
    (0, 1),
    (0, -1),
    (1, 1),
    (1, -1),
    (-1, 1),
    (-1, -1),
];
const CELL: i32 = 50;
const FOE: usize = 3;
const SALLY: usize = 2;
const STAND: usize = 1;
const CHARGE: usize = 2;
const FORUM: usize = 3;
const DEFEND: usize = 0;
const REACH: usize = 0;
const ENTRY: usize = 1;
const SCALE: usize = 2;
const AWAY: usize = 3;
const HUNT: usize = 4;
const HOME: usize = 5;
const POST: usize = 6;
const HOLD: usize = 8;
const NONE: usize = usize::MAX;
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum State {
    Go,
    Sleep,
    Hack,
    Ladder,
    Loot,
    Hurt,
    Dead,
    Gone,
}
use State::*;
#[derive(Clone, Copy, Debug)]
pub struct Man {
    pub x: i32,
    pub y: i32,
    pub fx: i32,
    pub fy: i32,
    pub hp: i32,
    pub shots: i32,
    pub rest: i32,
    pub state: State,
    pub wait: i32,
    pub up: bool,
    pub load: usize,
    pub amount: i32,
    pub goal: usize,
    pub hit: i32,
    pub moved: bool,
    pub group: usize,
    pub arms: usize,
    pub post: usize,
    pub slot: usize,
}
impl Man {
    fn foe(self) -> bool {
        self.group == FOE
    }
    fn gone(self) -> bool {
        matches!(self.state, Hurt | Dead | Gone)
    }
    fn touch(self, e: Man) -> bool {
        self.up == e.up
            || e.state == Ladder && e.wait > 14
            || self.state == Ladder && self.wait > 14
    }
    fn face(&mut self, x: i32, y: i32) {
        self.fx = x - self.x;
        self.fy = y - self.y
    }
}
#[derive(Default, Clone, Copy)]
pub struct Gate {
    pub x: i32,
    pub y: i32,
    pub open: bool,
    pub hold: i32,
}
#[derive(Default)]
pub struct Ground {
    pub w: i32,
    pub h: i32,
    pub kind: Vec<u8>,
    pub inside: Vec<u8>,
    pub gate_at: Vec<u8>,
    pub gates: Vec<Gate>,
}
#[derive(Default, Clone, Copy)]
pub struct Site {
    pub x: i32,
    pub y: i32,
    pub tile: i32,
    pub kind: usize,
    pub left: i32,
    pub door: usize,
    pub burning: bool,
    pub stale: bool,
}
#[derive(Default, Clone, Copy)]
pub struct Ramp {
    pub cell: usize,
    pub x: i32,
    pub y: i32,
    pub fx: i32,
    pub fy: i32,
    pub up: bool,
    pub ready: i32,
    pub man: usize,
}
#[derive(Default)]
pub struct Plan {
    pub ground: Ground,
    pub sites: Vec<Site>,
    pub forum: (i32, i32),
    pub from: (i32, i32),
    pub muster: (i32, i32),
    pub seed: u32,
    pub camp: bool,
    pub field: bool,
    pub ladders: bool,
    pub shy: i32,
    pub enemy: usize,
    pub arms: i32,
    pub barred: bool,
    pub walls: i32,
    pub reserve: bool,
    pub counts: [usize; 5],
    pub stats: [[i32; 6]; 7],
}
fn root(d: i32) -> i32 {
    (d as f64).sqrt() as i32
}
fn sq(x: i32, y: i32) -> i32 {
    x * x + y * y
}
fn mix(mut n: u32) -> u32 {
    n = (n ^ (n >> 15)).wrapping_mul(2246822507);
    n = (n ^ (n >> 13)).wrapping_mul(3266489909);
    n ^ (n >> 16)
}
impl Ground {
    fn cell(&self, x: i32, y: i32) -> usize {
        (y.div_euclid(CELL) * self.w + x.div_euclid(CELL)) as usize
    }
    fn center(&self, c: usize) -> (i32, i32) {
        (
            (c as i32 % self.w) * CELL + 25,
            (c as i32 / self.w) * CELL + 25,
        )
    }
    fn at(&self, x: i32, y: i32) -> Option<usize> {
        (x >= 0 && y >= 0 && x < self.w && y < self.h).then_some((y * self.w + x) as usize)
    }
    fn near(&self, (x, y): (i32, i32), reach: &[i32]) -> (i32, i32) {
        for r in 0i32..12 {
            for dy in -r..=r {
                for dx in -r..=r {
                    if dx.abs().max(dy.abs()) != r {
                        continue;
                    }
                    if let Some(c) = self.at(x.div_euclid(CELL) + dx, y.div_euclid(CELL) + dy) {
                        if self.kind[c] == FREE && (reach.is_empty() || reach[c] < FAR) {
                            return self.center(c);
                        }
                    }
                }
            }
        }
        (x, y)
    }
    fn shut(&self, c: usize) -> bool {
        self.kind[c] == GATE && !self.gates[self.gate_at[c] as usize].open
    }
    fn outside(&self, c: usize) -> bool {
        self.kind[c] == FREE && self.inside[c] == 0
    }
    fn blocked(&self, c: usize, n: usize, diagonal: bool, town: bool) -> bool {
        let w = self.w as usize;
        self.kind[n] == SOLID
            || diagonal
                && (self.kind[c] == WALL
                    || self.kind[n] == WALL
                    || self.kind[c / w * w + n % w] == SOLID
                    || self.kind[n / w * w + c % w] == SOLID)
            || town
                && (self.kind[n] == WALL && self.outside(c)
                    || self.kind[c] == WALL && self.outside(n))
    }
    fn crossing(&self, d: &[i32], mut c: usize) -> usize {
        for _ in 0..2000 {
            if d[c] == 0 || d[c] >= FAR {
                break;
            }
            let mut best = c;
            for (dx, dy) in NEAR {
                if let Some(n) = self.at(c as i32 % self.w + dx, c as i32 / self.w + dy) {
                    if d[n] < d[best] {
                        best = n
                    }
                }
            }
            if best == c {
                break;
            }
            c = best;
            if !self.outside(c) {
                break;
            }
        }
        c
    }
}
/// Dial's algorithm. The maximum edge cost is 173. Clear by draining,
/// retaining bucket capacity for the next charge instead of allocating a heap.
pub struct Search {
    rings: [VecDeque<usize>; 256],
}
impl Default for Search {
    fn default() -> Self {
        Self {
            rings: std::array::from_fn(|_| VecDeque::new()),
        }
    }
}
impl Search {
    pub fn field(
        &mut self,
        g: &Ground,
        d: &mut Vec<i32>,
        goals: &[usize],
        town: bool,
        away: bool,
        ladders: bool,
    ) {
        d.clear();
        d.resize(g.kind.len(), FAR);
        let mut pending = 0;
        for &c in goals {
            if c < d.len() && d[c] != 0 {
                d[c] = 0;
                self.rings[0].push_back(c);
                pending += 1
            }
        }
        let mut cost = 0;
        while pending > 0 {
            while let Some(c) = self.rings[cost as usize & 255].pop_front() {
                pending -= 1;
                if d[c] != cost {
                    continue;
                }
                let x = c as i32 % g.w;
                let y = c as i32 / g.w;
                let shut = g.shut(c);
                for (k, (dx, dy)) in NEAR.iter().enumerate() {
                    let Some(n) = g.at(x + dx, y + dy) else {
                        continue;
                    };
                    let mut t = cost + if k > 3 { 3 } else { 2 };
                    if d[n] <= t || g.blocked(c, n, k > 3, town) {
                        continue;
                    }
                    if away {
                        if (g.kind[c] == WALL || shut) && g.outside(n) {
                            continue;
                        }
                    } else if !town {
                        if g.kind[c] == WALL && g.kind[n] != WALL {
                            t += if g.inside[n] != 0 {
                                6
                            } else if ladders {
                                24
                            } else {
                                150
                            }
                        } else if shut && g.kind[n] != GATE {
                            t += if ladders { 170 } else { 34 }
                        }
                    }
                    if t < d[n] {
                        d[n] = t;
                        self.rings[t as usize & 255].push_back(n);
                        pending += 1
                    }
                }
            }
            cost += 1;
        }
    }
}
#[derive(Default, Clone, Copy)]
pub struct Order {
    pub kind: usize,
    pub point: Option<(i32, i32)>,
}
#[derive(Default)]
pub struct Fight {
    pub plan: Plan,
    pub men: Vec<Man>,
    pub ramps: Vec<Ramp>,
    pub breaches: Vec<usize>,
    pub loot: [i32; 4],
    pub tick: i32,
    pub seed: u32,
    pub over: bool,
    pub rout: [bool; 2],
    pub orders: [Order; 3],
    pub points: Vec<usize>,
    pub events: Vec<[i32; 4]>,
    pub within: bool,
    fields: [Vec<i32>; 11],
    search: Search,
    goals: Vec<usize>,
    buckets: Vec<Vec<usize>>,
    active: Vec<usize>,
    silent: bool,
}
impl Fight {
    pub fn chance(&mut self, n: i32) -> i32 {
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.seed >> 8) as i32 % n
    }
    fn event(&mut self, kind: i32, a: i32, b: i32, c: i32) {
        if !self.silent {
            self.events.push([kind, a, b, c])
        }
    }
    fn map(&mut self, index: usize) {
        self.search.field(
            &self.plan.ground,
            &mut self.fields[index],
            &self.goals,
            index >= HUNT,
            index == AWAY,
            index == REACH || index == SCALE,
        );
        self.goals.clear();
    }
    fn aim(&mut self) {
        for p in &self.plan.sites {
            if p.left > 0 {
                self.goals.push(p.door)
            }
        }
        if self.goals.is_empty() {
            let (x, y) = self.plan.forum;
            self.goals.push(self.plan.ground.cell(x, y))
        }
        if self.scale() {
            self.search.field(
                &self.plan.ground,
                &mut self.fields[SCALE],
                &self.goals,
                false,
                false,
                true,
            )
        }
        self.map(ENTRY);
        let (x, y) = self.plan.from;
        self.goals.push(self.plan.ground.cell(x, y));
        self.map(AWAY);
    }
    fn scale(&self) -> bool {
        self.plan.ladders && !self.plan.ground.gates.is_empty()
    }
    pub fn new(mut p: Plan) -> Self {
        for gate in &mut p.ground.gates {
            gate.hold = if gate.open {
                0
            } else {
                (if p.barred { 900 } else { 600 }) + 80 * p.walls
            }
        }
        let mut s = Self {
            seed: mix(p.seed),
            plan: p,
            ..Default::default()
        };
        let (x, y) = s.plan.from;
        let from = s.plan.ground.cell(x, y);
        s.goals.push(from);
        s.map(REACH);
        let muster = s.plan.ground.near(s.plan.muster, &s.fields[REACH]);
        for (i, (group, arms)) in [
            (FOE, s.plan.enemy),
            (0, 0),
            (0, 2),
            (1, 1),
            (
                SALLY,
                if s.plan.counts[1] > s.plan.counts[3] {
                    0
                } else {
                    1
                },
            ),
        ]
        .into_iter()
        .enumerate()
        {
            let (x, y) = if i == 0 { s.plan.from } else { muster };
            let count = s.plan.counts[i] as i32;
            let wide = 4.max(root(count * 2));
            let [_, _, hp, shots, _, _] = s.plan.stats[arms];
            for j in 0..count {
                let (xx, yy) = (x + (j % wide - wide / 2) * 9, y + j / wide * 9 - 12);
                let open = s
                    .plan
                    .ground
                    .at(xx.div_euclid(CELL), yy.div_euclid(CELL))
                    .is_some_and(|c| s.plan.ground.kind[c] == FREE && s.fields[REACH][c] < FAR);
                let rest = s.chance(6);
                s.men.push(Man {
                    x: if open { xx } else { x + j % 7 * 3 - 9 },
                    y: if open { yy } else { y + j % 5 * 4 - 8 },
                    fx: 0,
                    fy: 1,
                    hp,
                    shots,
                    rest,
                    state: Go,
                    wait: 0,
                    up: false,
                    load: NONE,
                    amount: 0,
                    goal: NONE,
                    hit: 0,
                    moved: false,
                    group,
                    arms,
                    post: NONE,
                    slot: NONE,
                });
            }
        }
        if s.plan.camp {
            for i in 0..s.plan.counts[0] {
                s.men[i].state = Sleep;
                s.men[i].wait = 30 + s.chance(40)
            }
        }
        for (i, o) in s.orders.iter_mut().enumerate() {
            o.kind = if s.plan.field || s.plan.camp && i == SALLY {
                CHARGE
            } else if i == SALLY {
                STAND
            } else {
                DEFEND
            }
        }
        for site in &mut s.plan.sites {
            let (x, y) = s.plan.ground.near((site.x, site.y), &s.fields[REACH]);
            site.door = s.plan.ground.cell(x, y);
            if s.fields[REACH][site.door] >= FAR {
                site.left = 0
            }
        }
        s.fields[REACH].clear();
        s.fields.swap(REACH, ENTRY);
        s.aim();
        if !s.plan.camp {
            s.post(from, muster)
        }
        s
    }
    fn post(&mut self, from: usize, muster: (i32, i32)) {
        let mut slots = [Vec::new(), Vec::new()];
        for index in [ENTRY, SCALE] {
            if self.fields[index].is_empty() {
                continue;
            }
            let point = self.plan.ground.crossing(&self.fields[index], from);
            if self.points.contains(&point) {
                continue;
            }
            let k = self.points.len();
            self.points.push(point);
            self.goals.push(point);
            self.map(POST + k);
            let d = &self.fields[POST + k];
            let g = &self.plan.ground;
            let on = if g.kind[point] == FREE { FREE } else { WALL };
            for (c, &v) in d.iter().enumerate() {
                if g.kind[c] == on && v < if on == FREE { 14 } else { 36 } {
                    slots[k].push(c)
                }
            }
            slots[k].sort_unstable_by_key(|&c| (d[c], c));
        }
        let start = self.plan.counts[0];
        for i in 0..self.men.len() - start - self.plan.counts[4] {
            let k = i % self.points.len();
            let list = &slots[k];
            self.men[start + i].post = k;
            if list.is_empty() {
                continue;
            }
            let c = list[i / self.points.len() / 2 % list.len()];
            self.men[start + i].slot = c;
            if self.plan.enemy != 4 && (!self.plan.reserve || i % 3 != 0) {
                let (x, y) = self.plan.ground.center(c);
                self.men[start + i].x = x - 15 + self.chance(30);
                self.men[start + i].y = y - 15 + self.chance(30);
                self.men[start + i].up = self.plan.ground.kind[c] == WALL;
            }
        }
        let (x, y) = self.plan.from;
        if let Some(d) = self
            .plan
            .ground
            .gates
            .iter()
            .min_by_key(|d| sq(d.x - x, d.y - y))
        {
            let (dx, dy) = (x - d.x, y - d.y);
            let len = root(sq(dx, dy)).max(1);
            let at = self.plan.ground.near(
                (
                    d.x + (dx * 220).div_euclid(len),
                    d.y + (dy * 220).div_euclid(len),
                ),
                &[],
            );
            if !self.plan.field {
                self.orders[SALLY] = Order {
                    kind: STAND,
                    point: Some(at),
                }
            }
            for m in &mut self.men {
                if m.group == SALLY {
                    m.x += at.0 - muster.0;
                    m.y += at.1 - muster.1
                }
            }
        }
    }
    pub fn command(&mut self, group: usize, kind: usize, x: i32, y: i32) -> bool {
        if self.over || group >= FOE || kind > FORUM {
            return false;
        }
        self.orders[group] = Order {
            kind,
            point: (kind == STAND).then(|| self.plan.ground.near((x, y), &[])),
        };
        self.fields[HOLD + group].clear();
        true
    }
    fn go(&mut self, i: usize, x: i32, y: i32, pace: i32) {
        let m = &mut self.men[i];
        let g = &self.plan.ground;
        let dx = x - m.x;
        let dy = y - m.y;
        let len = root(sq(dx, dy));
        if len < 2 {
            return;
        }
        let step = pace.min(len);
        let xx = m.x + dx * step / len;
        let yy = m.y + dy * step / len;
        let c = g.cell(m.x, m.y);
        let pass = |x: i32, y: i32| {
            let Some(n) = g.at(x.div_euclid(CELL), y.div_euclid(CELL)) else {
                return false;
            };
            g.kind[n] != SOLID
                && (g.kind[n] != WALL || matches!(g.kind[c], WALL | GATE) || g.inside[c] != 0)
                && !(m.foe() && g.kind[c] != GATE && g.shut(n))
        };
        if pass(xx, yy) {
            m.x = xx;
            m.y = yy
        } else if pass(xx, m.y) {
            m.x = xx
        } else if pass(m.x, yy) {
            m.y = yy
        } else {
            return;
        }
        m.fx = dx;
        m.fy = dy;
        m.moved = true;
        m.up = g.kind[g.cell(m.x, m.y)] == WALL;
    }
    fn walk(&mut self, i: usize, index: usize, pace: i32) {
        let m = &mut self.men[i];
        let g = &mut self.plan.ground;
        let dist = &self.fields[index];
        let cx = m.x.div_euclid(CELL);
        let cy = m.y.div_euclid(CELL);
        let c = g.cell(m.x, m.y);
        let flight = index == AWAY && g.outside(c);
        let mut best = c;
        for (k, (dx, dy)) in NEAR.iter().enumerate() {
            let Some(n) = g.at(cx + dx, cy + dy) else {
                continue;
            };
            if dist[n] >= dist[best]
                || flight && (g.kind[n] == WALL || g.shut(n))
                || g.blocked(c, n, k > 3, !m.foe())
            {
                continue;
            }
            best = n;
        }
        if best == c {
            return;
        }
        if m.foe() && g.kind[c] != GATE && g.shut(best) {
            let gate = g.gate_at[best] as usize;
            if g.inside[c] != 0 {
                g.gates[gate].open = true
            } else {
                m.state = Hack;
                m.goal = gate
            }
            return;
        }
        if m.foe() && g.kind[best] == WALL && g.kind[c] != WALL && g.inside[c] == 0 {
            m.state = Ladder;
            m.goal = best;
            m.wait = 0;
            return;
        }
        let lane = ((i * 37 % 7) as i32 - 3) * 6;
        let (x, y) = g.center(best);
        self.go(
            i,
            x + if i & 1 != 0 { lane } else { 0 },
            y + if i & 1 == 0 { lane } else { 0 },
            pace,
        );
    }
    fn hurt(&mut self, i: usize) {
        self.men[i].hp -= 1;
        if self.men[i].hp > 0 {
            self.men[i].hit = 2;
            return;
        }
        self.fall(i);
    }
    fn fall(&mut self, i: usize) {
        let state = if self.chance(3) != 0 { Hurt } else { Dead };
        let m = &mut self.men[i];
        m.state = state;
        m.wait = self.tick;
        if m.load != NONE {
            self.loot[m.load] -= m.amount;
            m.load = NONE
        }
        self.event(0, i as i32, 0, 0);
    }
    fn attack(&mut self, i: usize, j: usize, gap: i32, throw: bool) {
        let m = self.men[i];
        let e = self.men[j];
        self.men[i].face(e.x, e.y);
        self.men[i].hit = 3;
        let mut skill = self.plan.stats[m.arms][0];
        let mut armour = self.plan.stats[e.arms][1];
        if throw {
            self.men[i].shots -= 1;
            self.men[i].rest = 7 + self.chance(5);
            self.event(1, i as i32, e.x, e.y);
            skill += 12 * m.up as i32 - 28 * e.up as i32 - gap / 10;
            armour += 14;
        } else {
            self.men[i].rest = 4 + self.chance(3);
            skill +=
                14 * (m.up as i32 - e.up as i32) + 40 * (self.plan.camp && e.state == Sleep) as i32;
            if !m.foe() {
                skill += self.plan.arms
            }
            if !e.foe() {
                armour += self.plan.arms
            }
        }
        if self.chance(100) < skill && self.chance(100) >= armour {
            self.hurt(j)
        }
        if !throw && self.men[j].state == Sleep {
            self.men[j].wait = 0
        }
    }
    fn hack(&mut self, i: usize) {
        let m = self.men[i];
        let d = self.plan.ground.gates[m.goal];
        if d.open {
            self.men[i].state = Go;
            return;
        }
        self.men[i].face(d.x, d.y);
        if m.rest != 0 {
            return;
        }
        self.men[i].rest = 2;
        self.men[i].hit = 2;
        self.plan.ground.gates[m.goal].hold -= 2 + self.chance(3);
        if self.chance(6) == 0 {
            self.event(3, m.goal as i32, 0, 0)
        }
        if self.plan.ground.gates[m.goal].hold <= 0 {
            self.plan.ground.gates[m.goal].open = true;
            self.breaches.push(m.goal);
            self.event(4, m.goal as i32, d.x, d.y);
            self.aim()
        }
    }
    fn climb(&mut self, i: usize) {
        let m = self.men[i];
        let k = if let Some(k) = self.ramps.iter().position(|l| l.cell == m.goal) {
            k
        } else if self.ramps.iter().filter(|l| l.up).count()
            >= self.plan.counts[0].div_ceil(18).max(1)
        {
            let k = self.ramps.iter().position(|l| l.up).unwrap();
            self.men[i].goal = self.ramps[k].cell;
            k
        } else {
            let (x, y) = self.plan.ground.center(m.goal);
            self.ramps.push(Ramp {
                cell: m.goal,
                x,
                y,
                fx: m.x,
                fy: m.y,
                up: false,
                ready: self.tick + 16,
                man: NONE,
            });
            self.event(5, x, y, 0);
            self.ramps.len() - 1
        };
        let l = self.ramps[k];
        if self.tick < l.ready {
            return;
        }
        self.ramps[k].up = true;
        if l.man != i {
            if l.man != NONE && self.men[l.man].state == Ladder {
                self.go(i, l.fx, l.fy, 6);
                return;
            }
            self.ramps[k].man = i;
            self.men[i].wait = 1;
            self.men[i].x = l.fx;
            self.men[i].y = l.fy;
        }
        self.men[i].face(l.x, l.y);
        self.men[i].wait += 1;
        if self.men[i].wait > 9
            && self.men[self.plan.counts[0]..]
                .iter()
                .any(|e| !e.gone() && e.up && sq(e.x - l.x, e.y - l.y) < 3600)
            && self.chance(100) < 5
        {
            self.ramps[k].ready = self.tick + 30;
            self.ramps[k].up = false;
            self.ramps[k].man = NONE;
            self.men[i].wait = 0;
            self.event(6, l.x, l.y, 0);
            if self.chance(100) < 45 {
                self.men[i].hp -= 1;
                if self.men[i].hp <= 0 {
                    self.fall(i);
                    return;
                }
            }
            self.men[i].state = Go;
            return;
        }
        if self.men[i].wait >= 17 {
            self.men[i].x = l.x;
            self.men[i].y = l.y;
            self.men[i].up = true;
            self.men[i].state = Go;
            self.ramps[k].man = NONE;
            self.event(7, l.x, l.y, 0)
        }
    }
    fn loot(&mut self, i: usize) {
        let m = self.men[i];
        let p = self.plan.sites[m.goal];
        self.men[i].face(p.x, p.y);
        if self.tick < m.wait {
            return;
        }
        self.men[i].state = Go;
        if p.left <= 0 {
            return;
        }
        self.plan.sites[m.goal].left -= 1;
        if p.left == 1 {
            self.plan.sites[m.goal].stale = true
        }
        let (load, amount) = match p.kind {
            0 => (0, 7),
            1 => (1, 8),
            2 => (2, 2),
            _ if self.chance(5) == 0 => (3, 1),
            _ => (0, 5),
        };
        self.men[i].load = load;
        self.men[i].amount = amount;
        self.loot[load] += amount;
        self.event(8, p.tile, load as i32, 0);
        if !p.burning && self.chance(100) < if self.plan.enemy == 6 { 10 } else { 18 } {
            self.plan.sites[m.goal].burning = true;
            self.event(9, p.tile, 0, 0)
        }
    }
    fn refresh(&mut self) {
        if self.plan.sites.iter().any(|p| p.stale) {
            for p in &mut self.plan.sites {
                p.stale = false
            }
            self.aim()
        }
        self.within = false;
        for m in &self.men[..self.plan.counts[0]] {
            if m.gone() {
                continue;
            }
            if m.up {
                self.within = true
            } else if m.state != Ladder {
                let c = self.plan.ground.cell(m.x, m.y);
                self.goals.push(c);
                self.within |= self.plan.ground.inside[c] != 0;
            }
        }
        if !self.goals.is_empty() {
            self.map(HUNT)
        }
        if self.fields[HOME].is_empty() {
            let g = &self.plan.ground;
            let (x, y) = g.near(self.plan.forum, &[]);
            self.goals.push(g.cell(x, y));
            self.map(HOME);
        }
        for i in 0..3 {
            if let Some((x, y)) = self.orders[i].point {
                if self.fields[HOLD + i].is_empty() {
                    self.goals.push(self.plan.ground.cell(x, y));
                    self.map(HOLD + i)
                }
            }
        }
    }
    fn stride(&self) -> i32 {
        (self.plan.ground.w + 3) / 4 + 1
    }
    fn nearest(&self, m: Man, far: i32) -> Option<(usize, i32)> {
        let mut best = NONE;
        let mut least = far * far + 1;
        let r = (far + 199) / 200;
        let (bx, by) = (m.x.div_euclid(200), m.y.div_euclid(200));
        for y in by - r..=by + r {
            for x in bx - r..=bx + r {
                let Some(bucket) = self.buckets.get((y * self.stride() + x + 1) as usize) else {
                    continue;
                };
                for &j in bucket {
                    let e = &self.men[j];
                    if e.foe() == m.foe() || e.gone() {
                        continue;
                    }
                    let d = sq(e.x - m.x, e.y - m.y);
                    if d < least {
                        least = d;
                        best = j
                    }
                }
            }
        }
        (best != NONE).then(|| (best, root(least)))
    }
    fn act(&mut self, i: usize) {
        let mut m = self.men[i];
        if m.gone() {
            return;
        }
        if m.state == Sleep {
            if self.tick < m.wait {
                return;
            }
            self.men[i].state = Go;
            m.state = Go
        }
        let [_, _, _, _, walk, run] = self.plan.stats[m.arms];
        let seen = self.nearest(
            m,
            if m.shots > 0 && m.load == NONE {
                if m.up { 300 } else { 240 }
            } else {
                60
            },
        );
        let fleeing = self.rout[(!m.foe()) as usize] || m.load != NONE;
        if let Some((j, gap)) = seen {
            let e = self.men[j];
            if gap <= 14 && m.touch(e) && (!fleeing || self.chance(3) == 0) {
                if matches!(m.state, Hack | Loot) {
                    self.men[i].state = Go
                }
                if m.rest == 0 {
                    self.attack(i, j, gap, false)
                } else {
                    self.men[i].face(e.x, e.y)
                }
                if !fleeing && m.state != Ladder {
                    return;
                }
            }
            if m.shots > 0
                && !fleeing
                && m.rest == 0
                && gap > 30
                && !matches!(m.state, Ladder | Loot)
            {
                self.attack(i, j, gap, true);
                return;
            }
        }
        let g = &self.plan.ground;
        let c = g.cell(m.x, m.y);
        if m.foe() {
            if fleeing {
                self.men[i].state = Go;
                if sq(m.x - self.plan.from.0, m.y - self.plan.from.1) < 14400 {
                    self.men[i].state = Gone;
                    if m.load != NONE {
                        self.event(2, i as i32, m.load as i32, 0)
                    }
                    return;
                }
                self.walk(i, AWAY, if matches!(m.load, 2 | 3) { walk } else { run });
                return;
            }
            match m.state {
                Hack => return self.hack(i),
                Ladder => return self.climb(i),
                Loot => return self.loot(i),
                _ => {}
            }
            let scale = self.scale() && g.inside[c] == 0 && i % 3 == 0;
            let site = self.plan.sites.iter().position(|p| {
                if p.left <= 0 || p.door.abs_diff(c) % g.w as usize > 1 {
                    return false;
                }
                let (x, y) = g.center(p.door);
                sq(m.x - x, m.y - y) < 3000
            });
            let pursue = i % 4 != 0 || self.tick > 40 && g.inside[c] == 0;
            let pressed = if pursue { self.nearest(m, 300) } else { None };
            if let Some((j, d)) = pressed {
                let e = self.men[j];
                if i % 4 != 0 && (site.is_some() || d < 160) && m.touch(e) {
                    return self.go(i, e.x, e.y, run);
                }
            }
            if let Some(k) = site {
                self.men[i].state = Loot;
                self.men[i].goal = k;
                self.men[i].wait =
                    self.tick + if self.plan.field { 60 } else { 30 } + self.chance(20);
                return;
            }
            if let Some((j, d)) = seen {
                let e = self.men[j];
                if d < 60 && m.touch(e) && !e.up {
                    return self.go(i, e.x, e.y, run);
                }
            }
            self.walk(
                i,
                if scale { SCALE } else { ENTRY },
                if g.inside[c] != 0 || self.tick > 40 && pressed.is_some() {
                    run
                } else {
                    walk
                },
            );
        } else {
            let what = self.orders[m.group].kind;
            if self.rout[1] {
                return self.walk(i, HOME, run);
            }
            if let Some((j, d)) = seen {
                let e = self.men[j];
                if what != FORUM
                    && d < 60
                    && (m.touch(e) || m.up && !e.up && g.inside[g.cell(e.x, e.y)] != 0)
                {
                    return self.go(i, e.x, e.y, run);
                }
            }
            let charge = !self.fields[HUNT].is_empty();
            let guard = !self.points.is_empty()
                && g.kind[self.points[if m.post == NONE { 0 } else { m.post }]] != FREE;
            let hunt = what == CHARGE
                || what == DEFEND && self.within && !(m.up && i % 3 == 0)
                || (what == STAND || what == DEFEND && !guard)
                    && !self.plan.camp
                    && charge
                    && self.fields[HUNT][c]
                        < if what == DEFEND {
                            60
                        } else if m.group == SALLY {
                            40
                        } else {
                            14
                        };
            if hunt && charge {
                self.walk(i, HUNT, run)
            } else if what == DEFEND && !self.points.is_empty() {
                if m.slot != NONE && self.fields[POST + m.post][c] > 34 {
                    self.walk(i, POST + m.post, run)
                }
            } else if what == FORUM {
                self.walk(i, HOME, run)
            } else if what == STAND && !self.fields[HOLD + m.group].is_empty() {
                if self.fields[HOLD + m.group][c] > 2 {
                    self.walk(i, HOLD + m.group, run)
                }
            } else if charge && g.gates.is_empty() {
                self.walk(i, HUNT, run)
            }
        }
    }
    fn separate(&mut self) {
        let g = &self.plan.ground;
        let shift = |m: &mut Man, dx: i32, dy: i32| {
            let x = m.x + dx;
            let y = m.y + dy;
            if g.kind.get(g.cell(x, y)) == g.kind.get(g.cell(m.x, m.y)) {
                m.x = x;
                m.y = y
            }
        };
        for &k in &self.active {
            let b = &self.buckets[k];
            for (a, &i) in b.iter().enumerate() {
                for &j in b[a + 1..b.len().min(a + 9)].iter() {
                    let p = self.men[i];
                    let q = self.men[j];
                    if p.gone()
                        || q.gone()
                        || p.up != q.up
                        || p.state == Ladder
                        || q.state == Ladder
                    {
                        continue;
                    }
                    let dx = q.x - p.x;
                    let dy = q.y - p.y;
                    if sq(dx, dy) >= 49 {
                        continue;
                    }
                    let sx = if dx == 0 { 2 } else { dx.signum() * 2 };
                    let sy = if dy == 0 {
                        if i & 1 != 0 { 2 } else { -2 }
                    } else {
                        dy.signum() * 2
                    };
                    shift(&mut self.men[j], sx, sy);
                    shift(&mut self.men[i], -sx, -sy);
                }
            }
        }
    }
    fn judge(&mut self) {
        let foes = self.plan.counts[0];
        let town = self.men.len() - foes;
        let dead = self.men[..foes]
            .iter()
            .filter(|m| matches!(m.state, Dead | Hurt))
            .count();
        let lost = self.men[foes..].iter().filter(|m| m.gone()).count();
        if !self.rout[0]
            && (dead * 100 > foes * self.plan.shy as usize
                || self.tick > 1500
                || self.plan.sites.iter().all(|p| p.left <= 0))
        {
            self.rout[0] = true;
            self.event(10, 0, 0, 0)
        }
        if !self.rout[1]
            && lost * 100
                > town
                    * if self.plan.camp {
                        40
                    } else if self.plan.field {
                        34
                    } else {
                        48
                    }
        {
            self.rout[1] = true;
            self.event(10, 1, 0, 0)
        }
        if self.men[..foes].iter().all(|m| m.gone())
            || self.plan.camp && self.rout[1]
            || self.tick >= 3600
        {
            for m in &mut self.men[..foes] {
                if !m.gone() && (m.load != NONE || self.rout[0]) {
                    m.state = Gone
                }
            }
            self.over = true;
            self.event(11, 0, 0, 0)
        }
    }
    pub fn step(&mut self) {
        if self.over {
            return;
        }
        self.tick += 1;
        for k in self.active.drain(..) {
            self.buckets[k].clear()
        }
        let stride = self.stride();
        for (i, m) in self.men.iter_mut().enumerate() {
            if m.gone() {
                continue;
            }
            let k = (m.y.div_euclid(200) * stride + m.x.div_euclid(200) + 1) as usize;
            if k >= self.buckets.len() {
                self.buckets.resize_with(k + 1, Vec::new)
            }
            if self.buckets[k].is_empty() {
                self.active.push(k)
            }
            self.buckets[k].push(i);
            m.moved = false;
            if m.rest > 0 {
                m.rest -= 1
            }
            if m.hit > 0 {
                m.hit -= 1
            }
        }
        if self.tick % 40 == 1 {
            self.refresh()
        }
        for i in 0..self.men.len() {
            self.act(i)
        }
        self.separate();
        self.judge();
    }
    pub fn until(&mut self, tick: i32) {
        self.silent = true;
        while !self.over && self.tick < tick {
            self.step()
        }
        self.silent = false;
    }
    pub fn outcome(&self) -> [i32; 10] {
        let n = self.plan.counts[0];
        let mut lost = [0; 3];
        let mut away = 0;
        let mut taken = [0; 4];
        for m in &self.men {
            if m.foe() {
                if !matches!(m.state, Dead | Hurt) {
                    away += 1;
                    if m.load != NONE {
                        taken[m.load] += m.amount
                    }
                }
            } else if m.state == Dead {
                lost[m.arms] += 1
            }
        }
        let won = if self.plan.camp {
            self.rout[0] && !self.rout[1] || away == 0
        } else {
            taken[0] + taken[1] + taken[2] + taken[3] * 8 < 10
                && !self.plan.sites.iter().any(|p| p.burning)
        };
        [
            won as i32,
            n as i32 - away,
            away,
            lost[0],
            lost[2],
            lost.iter().sum(),
            taken[0],
            taken[1],
            taken[2],
            taken[3],
        ]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn no_diagonal_shortcut_or_climb_from_outside() {
        let mut g = Ground {
            w: 2,
            h: 2,
            kind: vec![0, WALL, SOLID, FREE],
            inside: vec![0; 4],
            gate_at: vec![255; 4],
            gates: vec![],
        };
        let mut search = Search::default();
        let mut d = Vec::new();
        search.field(&g, &mut d, &[3], true, false, false);
        assert_eq!(d[0], FAR);
        g.kind[1] = FREE;
        search.field(&g, &mut d, &[3], true, false, false);
        assert_eq!(d[0], 4);
        g.kind[2] = FREE;
        search.field(&g, &mut d, &[3], true, false, false);
        assert_eq!(d[0], 3);
    }
}
