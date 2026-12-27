//! Civic v7. The host owns the live town and its narrative records. Callbacks
//! publish effects in order, so a report or vote sees all preceding changes.
//! No world snapshot, JSON conversion or second copy of the map is required.
#[link(wasm_import_module = "civic")]
unsafe extern "C" {
    fn begin(day: i32) -> i32;
    fn dispatch(harvest_first: bool) -> i32;
    fn provision(harvest_pending: bool);
    fn society();
    fn governance();
    fn economy() -> u32;
    fn realm();
    fn threats() -> bool;
    fn world();
    fn market();
    fn fire();
    fn promise_day() -> i32;
    fn judge();
    fn homes();
    fn peers();
    fn release_day() -> u32;
    fn chronicle();
    fn polity();
    fn plea_count() -> i32;
    fn plea_day(index: i32) -> i32;
    fn plea_mood(index: i32) -> i32;
    fn household(index: i32) -> bool;
    fn reversed(index: i32) -> bool;
    fn recall(index: i32, delta: i32, reversed: bool);
    fn note_count() -> i32;
    fn balance(index: i32) -> f64;
    fn due(index: i32) -> i32;
    fn treasury() -> f64;
    fn settle(index: i32, amount: f64, trust: i32, report: bool);
    fn games_due() -> i32;
    fn family_wealth() -> f64;
    fn games_warning();
    fn games_fine(fine: f64, people: i32, council: i32, gods: i32);
    fn speech(since: i32);
    fn watch() -> i32;
    fn morale(value: i32);
    fn has_case() -> bool;
    fn hearing(stage: i32);
    fn unanswered(stage: i32) -> bool;
    fn lapse(stage: i32, penalty: i32);
    fn deadline() -> i32;
    fn legacy();

    fn terrain(id: usize) -> i32;
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_advance(start: i32, days: i32) {
    // All imports are synchronous and bound to the current campaign by the host.
    unsafe {
        for day in start + 1..=start + days {
            // Drain same-day events, including ones inserted by a callback.
            // Harvest follows phase two and must precede the first later event.
            let mut phase = begin(day);
            let mut pending = true;
            while phase >= 0 {
                let harvest = pending && phase > 2;
                pending &= !harvest;
                phase = dispatch(harvest);
            }
            provision(pending);
            society();
            governance();
            let flags = economy();
            if flags & 1 != 0 { realm(); }
            // A change in the realm can create the first threat today.
            if threats() { world(); }
            if flags & 2 != 0 && day % 8 == 0 { market(); }
            if flags & 4 != 0 { fire(); }
            if flags & 8 != 0 && day == promise_day() { judge(); }
            for i in 0..plea_count() {
                let elapsed = day - plea_day(i);
                if elapsed != 360 && (elapsed != 720 || household(i)) {
                    continue;
                }
                let mood = plea_mood(i);
                let withdrawn = mood > 0 && reversed(i);
                let delta = if withdrawn {
                    -1
                } else if elapsed == 360 {
                    mood
                } else {
                    mood.signum()
                };
                recall(i, delta, withdrawn);
            }
            for i in 0..note_count() {
                let debt = balance(i);
                if debt == 0.0 || due(i) > day {
                    continue;
                }
                let paid = debt.min(treasury());
                let on_time = day == due(i);
                let trust = if !on_time {
                    0
                } else if paid < debt {
                    -15
                } else {
                    4
                };
                settle(i, paid, trust, on_time || paid == debt);
            }
            let games = games_due();
            if games == day + 60 {
                games_warning();
            }
            if games == day {
                games_fine(family_wealth().min(200.0), -6, -2, -8);
            }
            if day >= 180 {
                speech(day - 180);
            }
            if day % 30 == 0 {
                let m = watch();
                if m >= 0 {
                    morale(m + (60 - m).clamp(-3, 3));
                }
            }
            if has_case() {
                match day {
                    20 => hearing(0),
                    80 => hearing(1),
                    50 if unanswered(0) => lapse(0, -3),
                    110 if unanswered(1) => lapse(1, -3),
                    _ => {}
                }
                if day == deadline() {
                    legacy();
                }
            }
            homes();
            if flags & 16 != 0 { peers(); }
            // Orders issued by the constitution use tomorrow's reservations.
            let end = release_day();
            if end & 1 != 0 {
                if end & 2 != 0 { chronicle(); }
                polity();
                homes();
            }
        }
    }
}

/// Periodic work, in the order used by the constitution. Harvest varies by town.
#[unsafe(no_mangle)]
pub extern "C" fn civic_calendar(day: i32, harvest: i32) -> u32 {
    let season = day % 360;
    let mut tasks = 0;
    for (bit, due) in [
        day % 30 == 1,
        day == 1,
        day % 8 == 0,
        season == harvest,
        season == 255,
        day % 30 == 0,
        season == 0,
    ]
    .into_iter()
    .enumerate()
    {
        if due {
            tasks |= 1 << bit;
        }
    }
    tasks
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_appraisal(
    grain: f64,
    fed: i32,
    trust: f64,
    coins: f64,
    arrears: bool,
) -> i32 {
    (grain / 80.0).floor().clamp(0.0, 30.0) as i32
        + (fed / 5).max(0)
        + (trust / 5.0).floor().max(0.0) as i32
        + (coins / 75.0).floor().clamp(0.0, 20.0) as i32
        + if arrears { 0 } else { 10 }
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_opinion(
    wanted: i32,
    tie: i32,
    need: i32,
    family: bool,
    budget: f64,
    treasury: f64,
    pledge: i32,
    speech: i32,
    stubborn: bool,
    agreement: bool,
    draw: i32,
) -> i32 {
    let chest = if family {
        18
    } else if budget > treasury {
        -40
    } else if budget * 3.0 > treasury {
        -10
    } else {
        6
    };
    wanted + tie / 3 + need + chest + pledge + (speech - 45) / 4
        - if stubborn && pledge == 0 { 6 } else { 0 }
        + if agreement { 20 } else { 0 }
        + draw
        - 10
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_benches(size: i32, yes: i32, no: i32) -> i32 {
    let present = yes + no;
    if present == 0 {
        return 0;
    }
    ((size - present).max(0) as f64 * yes as f64 / present as f64).round() as i32
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_appeal(
    standing: i32,
    speech: i32,
    past: bool,
    draw: i32,
    allied: bool,
    governs: bool,
    support: i32,
    sway: i32,
    come: i32,
    men: i32,
) -> i32 {
    let cap = if come * 2 < men { 20 } else { 14 };
    (standing * 2).div_euclid(3)
        + speech.div_euclid(5)
        + 6 * past as i32
        + draw
        + 4 * allied as i32
        + if governs { (support - 50) / 6 } else { 0 }
        + sway.clamp(-cap, cap)
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_delegate(
    day: i32,
    opened: i32,
    due: i32,
    grave: bool,
    after: bool,
    ask: bool,
) -> bool {
    day > opened && (!grave || after) && (!ask || day >= due - 1)
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_office(
    day: i32,
    elective: bool,
    due: bool,
    incumbents: i32,
    seats: i32,
) -> i32 {
    if !due && incumbents >= seats {
        return 0;
    }
    if !elective {
        return 1;
    }
    if due || incumbents == 0 {
        return 2;
    }
    if day % 30 == 0 { 3 } else { 0 }
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_close_decree(
    day: i32,
    until: i32,
    budget: f64,
    spent: f64,
    limit: f64,
) -> bool {
    day > until || (budget > 0.0 && spent >= budget && limit == 0.0)
}

// Bounded multi-source shortest paths for bread and water. Only the cost field
// is needed here. Detailed delivery routes still retain their predecessors.
use std::cell::RefCell;
#[derive(Default)]
struct Streets {
    costs: Vec<u8>,
    // Elevations 0..9 plus two cost bits. Parcel IDs fit in 14 bits.
    cells: Vec<i8>,
    buckets: Vec<Vec<u16>>,
}
thread_local! { static FIELD: RefCell<Streets> = RefCell::default(); }
const UNKNOWN: i8 = i8::MIN;
#[unsafe(no_mangle)]
pub extern "C" fn civic_sources(count: usize, limit: usize) {
    FIELD.with_borrow_mut(|f| {
        f.costs.resize(count, 255);
        f.costs.fill(255);
        f.cells.resize(count, UNKNOWN);
        f.cells.fill(UNKNOWN);
        f.buckets.resize_with(limit + 1, Vec::new);
        for b in &mut f.buckets {
            b.clear();
        }
    });
}
#[unsafe(no_mangle)]
pub extern "C" fn civic_source(id: usize) {
    FIELD.with_borrow_mut(|f| {
        f.costs[id] = 0;
        f.buckets[0].push(id as u16);
    });
}
impl Streets {
    fn cell(&mut self, id: usize) -> i32 {
        if self.cells[id] == UNKNOWN {
            self.cells[id] = unsafe { terrain(id) } as i8;
        }
        self.cells[id] as i32
    }
    fn visit(&mut self, id: usize, height: i32, cost: usize) {
        if self.costs[id] as usize <= cost + 1 {
            return;
        }
        let cell = self.cell(id);
        let step = cell & 3;
        if step == 0 {
            return;
        }
        let next = cost + (step + 2 * ((cell >> 2) - height).max(0)) as usize;
        if next < self.buckets.len() && next < self.costs[id] as usize {
            self.costs[id] = next as u8;
            self.buckets[next].push(id as u16);
        }
    }
}
#[unsafe(no_mangle)]
pub extern "C" fn civic_distances(width: usize) -> *const u8 {
    FIELD.with_borrow_mut(|f| {
        for cost in 0..f.buckets.len() {
            for j in 0..f.buckets[cost].len() {
                let id = f.buckets[cost][j] as usize;
                if f.costs[id] as usize != cost {
                    continue;
                }
                let height = f.cell(id) >> 2;
                if id >= width {
                    f.visit(id - width, height, cost);
                }
                if id % width + 1 < width {
                    f.visit(id + 1, height, cost);
                }
                if id + width < f.costs.len() {
                    f.visit(id + width, height, cost);
                }
                if id % width != 0 {
                    f.visit(id - 1, height, cost);
                }
            }
        }
        f.costs.as_ptr()
    })
}

// Market and district ledgers. Integers remain exact in f64 throughout the
// game's save range. One reusable allocation covers the whole market round.
thread_local! { static LEDGER: RefCell<Vec<f64>> = RefCell::default(); }
#[unsafe(no_mangle)]
pub extern "C" fn civic_ledger(len: usize) -> *mut f64 {
    LEDGER.with_borrow_mut(|v| {
        v.resize(len, 0.0);
        v.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn civic_market(price: f64, shut: bool, cohorts: usize) {
    LEDGER.with_borrow_mut(|v| {
        // Output: sold, unmet need. Each buyer: count, wealth, inventory.
        // Each farm district: grain, debt, households, travel days.
        let (totals, data) = v.split_at_mut(2);
        totals.fill(0.0);
        let (buyers, sellers) = data.split_at_mut(3 * cohorts);
        for d in sellers.chunks_exact_mut(4) {
            if shut && d[3] > 1.0 {
                continue;
            }
            let mut spare = ((d[0] - d[2] * 12.0) / (12.0 + d[3] * 6.0)).floor();
            for i in (0..buyers.len()).step_by(3) {
                if spare <= 0.0 {
                    break;
                }
                let need = buyers[i] * 3.0 - buyers[i + 2];
                let affordable = ((buyers[i + 1] - buyers[i]) * 100.0 / price).floor();
                let q = spare.min(need).min(affordable);
                if q <= 0.0 {
                    continue;
                }
                let paid = (q * price / 100.0).ceil();
                let debt = d[1].min(paid);
                buyers[i + 1] -= paid;
                buyers[i + 2] += q;
                // Creditors and craftsmen can spend the receipts later in this very round.
                buyers[10] += debt;
                buyers[7] += paid - debt;
                d[0] -= q;
                d[1] -= debt;
                spare -= q;
                totals[0] += q;
            }
        }
        totals[1] = buyers
            .chunks_exact(3)
            .map(|c| (c[0] * 3.0 - c[2]).max(0.0))
            .sum();
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_districts(levy: bool) {
    LEDGER.with_borrow_mut(|v| {
        // grain, debt, mood, homes, settlers, tenants, voters, two seeded draws,
        // departures, foreclosures. The host owns the deterministic roll stream.
        for d in v.chunks_exact_mut(11) {
            let homes = d[3];
            let need = 3.0 * homes;
            let ate = d[0].min(need);
            d[0] -= ate;
            let short = if need > 0.0 {
                ((need - ate) * 100.0 / need).floor()
            } else {
                0.0
            };
            let hunger = if short > 40.0 {
                -6.0
            } else if short > 10.0 {
                -2.0
            } else if d[2] < 55.0 {
                1.0
            } else {
                0.0
            };
            d[2] = (d[2] + hunger
                - if d[1] > homes * 30.0 { 2.0 } else { 0.0 }
                - if levy { 1.0 } else { 0.0 })
            .clamp(0.0, 100.0);
            d[9] = 0.0;
            d[10] = 0.0;
            if short > 40.0 {
                d[1] += 2.0 * homes;
                if homes > 12.0 && d[7] < short / 4.0 {
                    let k = if d[4] > 0.0 {
                        4
                    } else if d[5] > 0.0 {
                        5
                    } else {
                        6
                    };
                    d[9] = d[k].min(1.0 + (homes / 40.0).floor());
                    d[k] -= d[9];
                }
            }
            if d[1] > homes * 40.0 && d[4] + d[6] > 4.0 && d[8] == 0.0 {
                let k = if d[4] > 0.0 { 4 } else { 6 };
                d[k] -= 1.0;
                d[5] += 1.0;
                d[1] = (d[1] * 9.0 / 10.0).floor();
                d[10] = 1.0;
            }
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_unrest(stage: i32, force: i32, promise: bool, broken: bool) -> i32 {
    let step = if promise {
        0
    } else if broken && force > 20 {
        2
    } else if force >= 26 + stage * 6 {
        1
    } else if force < 18 {
        -2
    } else {
        -1
    };
    (stage + step).clamp(0, 6)
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_upkeep(structures: i32, roads: i32, residents: i32) -> i32 {
    8 + structures * 3 + roads / 8 + residents
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_field(
    soil: i32,
    drain: i32,
    slope: i32,
    far: i32,
    plan: i32,
    wet: i32,
    hands: i32,
) -> i32 {
    let losses = [
        wet.max(0) * (100 - drain) / 60,
        (-wet).max(0) * (slope + 14) / 58,
        far * 4 + (slope >> 3),
        (100 - hands) / 2,
        (100 - soil).max(0),
        (-plan).max(0),
    ];
    let harvest = (soil + plan - losses[..4].iter().sum::<i32>()).clamp(5, 160);
    let mut worst = 7;
    let mut reason = 0;
    for (i, &v) in losses.iter().enumerate() {
        if v > worst {
            worst = v;
            reason = i as i32 + 1;
        }
    }
    harvest | (reason << 8)
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_slot(occupied: u32, parts: u32) -> i32 {
    if parts > 4 {
        return -1;
    }
    let mask = (1 << parts) - 1;
    (0..=4 - parts)
        .find(|i| occupied & (mask << i) == 0)
        .map_or(-1, |i| i as i32)
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_speech(part: usize, voice: usize, heard: i32, throat: i32) -> i32 {
    const FIT: [[i32; 3]; 5] = [
        [100, 60, 30],
        [100, 75, 45],
        [55, 100, 75],
        [70, 100, 60],
        [40, 75, 100],
    ];
    (25 + heard * 75 / 9) * FIT[part][voice] * if throat < 0 { 55 } else { 100 } / 10000
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_pledge(target: i32, faction: i32, kept: bool) -> i32 {
    match (target == faction, kept) {
        (true, true) => 4,
        (true, false) => -7,
        (false, true) => 0,
        (false, false) => -1,
    }
}

// Only a handful of candidates run. Insertion sort avoids pulling two
// general-purpose sorting implementations into the small browser module.
fn rank_by<T: Ord>(rank: &mut [usize], key: impl Fn(usize) -> T) {
    for i in 1..rank.len() {
        let mut j = i;
        while j > 0 && key(rank[j]) < key(rank[j - 1]) {
            rank.swap(j, j - 1);
            j -= 1;
        }
    }
}

/// Rank each electoral unit separately, then elect by units won and total
/// score. The host supplies the locale order of names as the final tie break.
/// Input: tie ranks and one row of appeal scores per group. Output: group
/// rankings in place, followed by units won, aggregate scores and final order.
#[unsafe(no_mangle)]
pub extern "C" fn civic_poll(candidates: usize, groups: usize, seats: usize) {
    LEDGER.with_borrow_mut(|v| {
        let (ties, rest) = v.split_at_mut(candidates);
        let (ballots, results) = rest.split_at_mut(candidates * groups);
        let (units, rest) = results.split_at_mut(candidates);
        let (points, order) = rest.split_at_mut(candidates);
        units.fill(0.0);
        points.fill(0.0);
        let mut rank: Vec<usize> = (0..candidates).collect();
        for row in ballots.chunks_exact_mut(candidates) {
            rank_by(&mut rank, |i| (-(row[i] as i64), ties[i] as usize));
            for &i in rank.iter().take(seats) {
                units[i] += 1.0;
            }
            for (i, &candidate) in rank.iter().enumerate() {
                points[i] += row[i];
                row[i] = candidate as f64;
            }
        }
        rank_by(&mut rank, |i| {
            (-(units[i] as i64), -(points[i] as i64), ties[i] as usize)
        });
        for (out, &id) in order.iter_mut().zip(&rank) {
            *out = id as f64;
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_turnout(men: i32, serving: i32, travel: i32, harvest: bool) -> i32 {
    let turnout = if travel < 0 {
        75
    } else {
        (85 - travel * 18 - 30 * harvest as i32).clamp(5, 85)
    };
    (men - serving).max(0) * turnout / 100
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_case_weight(
    sum: f64,
    judges: f64,
    price: f64,
    treasury: f64,
    word: f64,
    trust: f64,
    draw: f64,
) -> f64 {
    let cost = if price > 0.0 {
        (price * 10.0 / treasury.max(120.0)).trunc()
    } else {
        0.0
    };
    (sum / judges).trunc() - cost + if word != 0.0 { word + trust } else { 0.0 } + draw
}

#[unsafe(no_mangle)]
pub extern "C" fn civic_regard(sum: f64, weight: f64, worst: f64) -> f64 {
    ((sum * 2.0 / weight + worst) / 3.0).floor()
}
