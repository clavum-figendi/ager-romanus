//! Weather, prices, upkeep and regional consumption. JS numbers are doubles.
//! Preserve the historical intermediate rounding and signed zero of memory.
#[unsafe(no_mangle)]
pub fn climate_memory(memory: f64, anomaly: f64) -> f64 {
    ((memory * 2. + anomaly) / 3.).trunc().clamp(-25., 25.)
}
#[unsafe(no_mangle)]
pub fn season_weather(memory: i32, bias: i32, modern: bool, storm: bool) -> i32 {
    let lean = -4 * bias.signum();
    let mut forecast = (100 + memory + bias).clamp(40, 125);
    let dry = if modern {
        memory <= lean - 10
    } else {
        forecast < 82
    };
    if modern && dry {
        forecast = (100 + memory + bias - 12).clamp(40, 125);
    }
    let rain = if modern {
        memory >= lean + 10
    } else {
        forecast > 112
    };
    let kind = if dry {
        1
    } else if storm {
        3
    } else if rain {
        2
    } else {
        0
    };
    forecast | (kind << 8)
}
#[unsafe(no_mangle)]
pub fn market_price(population: f64, stock: f64, price: f64) -> f64 {
    let target =
        (70. + (population * 36. * 65. / (stock + 3500.).max(2000.)).floor()).clamp(85., 400.);
    ((price + target) / 2.).floor()
}
#[unsafe(no_mangle)]
pub fn neighbor_price(grain: f64) -> f64 {
    (180. - (grain / 150.).floor()).clamp(75., 240.)
}
#[unsafe(no_mangle)]
pub fn meals(population: f64, grain: f64) -> f64 {
    grain.min((population / 3.).floor())
}
#[unsafe(no_mangle)]
pub fn harvest(population: f64, forecast: f64) -> f64 {
    (population * 9. * forecast / 100.).floor()
}
#[unsafe(no_mangle)]
pub fn spoilage(grain: f64, granary: bool, crowded: f64) -> f64 {
    (grain / if granary { 1000. } else { 100. }).floor() + (crowded / 10.).floor()
}
#[unsafe(no_mangle)]
pub fn condition(current: f64, private: bool, paid: bool, road: bool) -> f64 {
    let delta = if private {
        1.
    } else {
        (if paid { 1. } else { -1. }) * (if road { 1. } else { 2. })
    };
    (current + delta).clamp(if road { 10. } else { 0. }, 100.)
}
#[unsafe(no_mangle)]
pub fn hazard(dry: bool, water: bool, crowded: bool, draw: u32) -> bool {
    draw < (if dry { 35 } else { 18 }) + if water { 0 } else { 30 } + if crowded { 15 } else { 0 }
}
#[unsafe(no_mangle)]
pub fn damage(water: bool, watch: bool, care: bool) -> u32 {
    let fire = if watch {
        8
    } else if water {
        20
    } else {
        40
    };
    let fever = if care {
        3
    } else if water {
        7
    } else {
        14
    };
    fire | (fever << 8) | ((if watch { 5 } else { 25 }) << 16)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn drought_is_relative() {
        assert_eq!(season_weather(0, -38, true, false), 62);
        assert_eq!(season_weather(0, -38, false, false), 62 | 256);
        assert_eq!(season_weather(-6, -38, true, true), 44 | 256);
        assert_eq!(season_weather(5, 12, true, true), 117 | 768);
    }
}

#[path = "almanac.rs"]
mod almanac;
#[unsafe(no_mangle)]
pub fn ahead_target(year: i32) -> i32 {
    almanac::target(year)
}
#[unsafe(no_mangle)]
pub fn civil(day: i32, start: i32, even: bool) -> *const i32 {
    almanac::date(day, start, even)
}

#[path = "weather.rs"]
mod weather;

// Frontier boats change direction at delivery, including an empty return.
// Pack the current node, delivery flag and duration of the next leg together.
#[unsafe(no_mangle)]
pub fn voyage(leg: u32, fish: bool, coast: bool, buy: bool) -> u32 {
    let end = if coast { 2 } else { 1 };
    let stages = if fish {
        1
    } else if coast {
        3
    } else {
        2
    };
    let node = if fish {
        3
    } else if leg == 0 {
        if buy { end } else { 0 }
    } else if leg == stages {
        if buy { 0 } else { end }
    } else if leg > stages {
        4
    } else if leg == 1 {
        if coast { 5 } else { 6 }
    } else {
        7
    };
    let duration = if leg >= if fish { 1 } else { stages * 2 } {
        0
    } else if fish {
        2
    } else if coast {
        3
    } else if buy == (leg < stages) {
        2
    } else {
        4
    };
    node | ((leg == stages) as u32) << 4 | duration << 8 | stages << 16
}
#[unsafe(no_mangle)]
pub fn navigable(
    day: u32,
    coast: bool,
    open: bool,
    condition: f64,
    until: f64,
    storm: bool,
    dry: bool,
) -> bool {
    open && condition > 0.
        && until <= day as f64
        && !storm
        && if coast {
            (30..=300).contains(&(day % 360))
        } else {
            !dry
        }
}

// Outward and return legs share one set of conditions. Four triples
// (duration, price per hundred, capacity) follow security and openness.
// The caller consumes this scratch record before preparing the next route.
thread_local! {
    static LEGS:std::cell::RefCell<[f64;14]>=const{std::cell::RefCell::new([0.;14])};
}
#[unsafe(no_mangle)]
pub fn legs(
    kind: u32,
    capacity: f64,
    condition: f64,
    days: f64,
    available: bool,
    landing: bool,
    harbors: u32,
    towers: u32,
    water: u32,
    road_delta: f64,
    sea_delta: f64,
    season: f64,
    retained: bool,
) -> *const f64 {
    let river = kind == 2;
    let road = kind == 1;
    let flow = match (river, water) {
        (true, 45) => 45.,
        (true, 140) if harbors == 0 => 35.,
        (true, 140) => 70.,
        _ => 100.,
    };
    let quay = if road {
        10000.
    } else {
        10000. + 3000. * harbors.min(2) as f64
    };
    let cap = (capacity * flow * condition * quay / 100000000.)
        .floor()
        .max(1.);
    let open = available && condition >= 20. && (road || landing);
    let security = if river {
        10000.
    } else {
        (10000. + if road { road_delta } else { sea_delta } + 600. * towers.min(3) as f64)
            .clamp(0., 10000.)
    };
    let travel = if kind == 4 {
        (days * season / 100.).ceil()
    } else {
        days
    };
    let first = (travel / 2.).floor().max(1.);
    let second = (travel - first).max(1.);
    let price = if road {
        9.
    } else if river {
        4.
    } else {
        3.
    };
    let rebate = if !retained {
        0.
    } else if road {
        4.
    } else {
        2.
    };
    let saved = (retained && days >= 4.) as u8 as f64;
    let upstream = if river {
        (cap * 65. / 100.).floor().max(1.)
    } else {
        cap
    };
    let r = river as u8 as f64;
    LEGS.with_borrow_mut(|p| {
        *p = [
            security,
            open as u8 as f64,
            first - saved,
            price - rebate + ((10000. - security) / 1000.).ceil(),
            cap,
            second,
            price,
            cap,
            second + 2. * r,
            price + 4. * r,
            upstream,
            first + r,
            price + 3. * r,
            upstream,
        ];
        p.as_ptr()
    })
}

#[path = "random_key.rs"]
mod random_key;
thread_local! {
 static KEY:std::cell::RefCell<[u16;256]>=const{std::cell::RefCell::new([0;256])};
}
#[unsafe(no_mangle)]
pub fn key_input() -> *mut u16 {
    KEY.with_borrow_mut(|key| key.as_mut_ptr())
}
#[unsafe(no_mangle)]
pub fn key_chunk(mut h: u32, len: usize, end: bool) -> u32 {
    KEY.with_borrow(|key| {
        for &c in &key[..len] {
            h = (h ^ c as u32).wrapping_mul(16777619);
        }
        if end { random_key::finish(h) } else { h }
    })
}
#[unsafe(no_mangle)]
pub fn numbered_key(prefix: u32, id: u32) -> u32 {
    random_key::numbered(prefix, id)
}

// Apply district scaling to each house before summing. Rounding only once
// after the sum would let fractional beds from different houses combine.
#[unsafe(no_mangle)]
pub fn housing(
    size: f64,
    a: u32,
    b: u32,
    c: u32,
    d: u32,
    ca: f64,
    cb: f64,
    cc: f64,
    cd: f64,
) -> f64 {
    let beds = |n: u32, capacity: f64| n as f64 * (size * capacity / 28.).floor();
    beds(a, ca) + beds(b, cb) + beds(c, cc) + beds(d, cd)
}
#[unsafe(no_mangle)]
pub fn workforce(children: f64, adults: f64, nearby: f64) -> f64 {
    (adults * 90. / 100. + children * 12. / 100.).floor() + (nearby / 3.).floor().min(160.)
}

// Wildlife never exceeds twelve animals per forest parcel. Pack the
// carrying capacity, surviving animals, displacement and births in nibbles.
#[unsafe(no_mangle)]
pub fn habitat(forest: bool, remaining: f64, total: f64, population: u32, season: bool) -> u32 {
    let capacity = if forest {
        (12. * remaining / total.max(1.)).floor() as u32
    } else {
        0
    };
    let kept = population.min(capacity);
    let born = (season && kept < capacity) as u32;
    capacity | ((kept + born) << 4) | ((population - kept) << 8) | (born << 12)
}

#[cfg(test)]
mod totals {
    use super::*;
    #[test]
    fn district_rounding() {
        assert_eq!(housing(15., 1, 2, 1, 0, 28., 34., 40., 48.), 72.);
        assert_eq!(workforce(4., 11., 700.), 170.);
    }
    #[test]
    fn forest_loss_before_birth() {
        assert_eq!(habitat(true, 30., 60., 8, true), 6 | (6 << 4) | (2 << 8));
        assert_eq!(habitat(true, 30., 60., 5, true), 6 | (6 << 4) | (1 << 12));
    }
}

// Save, replay and network fingerprints consume canonical UTF-16 in bounded
// blocks. The caller owns both lanes between calls, including nested hashes.
thread_local! {
    static TEXT: std::cell::RefCell<[u16;4096]> = const { std::cell::RefCell::new([0;4096]) };
    static AGES: std::cell::RefCell<[f64;3]> = const { std::cell::RefCell::new([0.;3]) };
}

#[unsafe(no_mangle)]
pub fn text_input() -> *mut u16 {
    TEXT.with_borrow_mut(|text| text.as_mut_ptr())
}

#[unsafe(no_mangle)]
pub fn fingerprint(mut a: u32, mut b: u32, length: usize) -> u64 {
    TEXT.with_borrow(|text| {
        for &unit in &text[..length] {
            a = (a ^ unit as u32).wrapping_mul(16777619);
            b = (b ^ unit as u32).wrapping_mul(3266489917);
        }
        ((a as u64) << 32) | b as u64
    })
}

// New arrivals are adults. On a decline, remove adults first, then
// children and finally elders. Do not redistribute an unchanged population.
#[unsafe(no_mangle)]
pub fn reconcile_ages(population: f64, children: f64, adults: f64, elders: f64) -> *const f64 {
    let delta = population - (children + adults + elders);
    if delta == 0. {
        return std::ptr::null();
    }
    AGES.with_borrow_mut(|ages| {
        let adult_balance = adults + delta;
        let child_balance = children + adult_balance.min(0.);
        *ages = [
            child_balance.max(0.),
            adult_balance.max(0.),
            (elders + child_balance.min(0.)).max(0.),
        ];
        ages.as_ptr()
    })
}

#[path = "public_life.rs"]
mod public_life;

#[path = "municipal.rs"]
mod municipal;

#[path = "timeline.rs"]
mod timeline;

#[path = "husbandry.rs"]
mod husbandry;

#[path = "sea.rs"]
mod sea;
