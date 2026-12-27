//! Daily crew reservations and grain operations. Keep JS number ordering and
//! rounding, including the intermediate division in the harvest multiplier.
use std::cell::RefCell;
// The common case fits in the first Wasm page. Custom maps can spill.
type Project = [f64; 4];
struct Queue {
    small: [Project; 128],
    overflow: Vec<Project>,
    count: usize,
}
impl Queue {
    fn entries(&mut self) -> &mut [Project] {
        if self.count <= self.small.len() {
            &mut self.small[..self.count]
        } else {
            &mut self.overflow
        }
    }
}
thread_local! {
 static PROJECTS:RefCell<Queue>=const{RefCell::new(Queue{small:[[0.;4];128],overflow:Vec::new(),count:0})};
 static FIELD:RefCell<[f64;10]>=const{RefCell::new([0.;10])};
}
#[unsafe(no_mangle)]
pub fn projects(count: usize) -> *mut Project {
    PROJECTS.with_borrow_mut(|q| {
        q.count = count;
        if count > q.small.len() {
            q.overflow.resize(count, [0.; 4]);
        }
        q.entries().as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn reserve(available: f64, festival: bool) -> f64 {
    let mut left = (available - if festival { 12. } else { 0. }).max(0.);
    PROJECTS.with_borrow_mut(|q| {
        let p = q.entries();
        p.sort_unstable_by(|a, b| b[1].total_cmp(&a[1]).then_with(|| a[0].total_cmp(&b[0])));
        for [_, _, crew, outstanding] in p {
            *crew = if festival {
                0.
            } else {
                left.min(*crew).min(outstanding.max(0.))
            };
            left -= *crew;
        }
    });
    left
}
#[unsafe(no_mangle)]
pub fn field() -> *mut f64 {
    FIELD.with_borrow_mut(|f| f.as_mut_ptr())
}
fn operate(data: &mut [f64; 10], mut day: f64, end: f64, ratio: f64, until: f64) -> f64 {
    let [
        labor,
        seed,
        mut grain,
        start,
        stop,
        due,
        mut sow,
        mut tend,
        mut harvest,
        mut spent,
    ] = *data;
    if labor == 0. {
        return 0.;
    }
    let unit = labor * 100.;
    let required = (stop - start + 1.) * unit;
    while day <= end {
        let hands = labor * ratio + if day <= until { 400. } else { 0. };
        // Extra hands catch up missed work, but cannot work ahead or borrow seed.
        if day >= start && day <= stop {
            let next = required.min(sow + ((day - start + 1.) * unit - sow).min(hands));
            let debit = grain.min((seed * next / required).ceil() - spent);
            grain -= debit;
            spent += debit;
            sow = if seed == 0. {
                next
            } else {
                next.min((spent * required / seed).floor())
            };
        } else if day > stop && day < due - 14. {
            tend += ((day - stop) * unit - tend).min(hands);
        } else if day >= due - 14. && day <= due {
            harvest += ((day - due + 15.) * unit - harvest).min(hands);
        }
        day += 1.;
    }
    *data = [
        labor, seed, grain, start, stop, due, sow, tend, harvest, spent,
    ];
    let fraction = |value: f64, total: f64| (value * 10000. / total).floor().min(10000.);
    let plant = fraction(sow, required);
    let care = fraction(tend, (due - 15. - stop).max(1.) * unit);
    let reap = fraction(harvest, 15. * unit);
    (plant * (5000. + (care / 2.).floor()) / 10000. * reap / 10000.).floor()
}
#[unsafe(no_mangle)]
pub fn grain_work(day: f64, end: f64, ratio: f64, until: f64) -> f64 {
    FIELD.with_borrow_mut(|f| operate(f, day, end, ratio, until))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn seed_limits_work() {
        let mut f = [2., 10., 3., 1., 10., 60., 0., 0., 0., 0.];
        assert_eq!(operate(&mut f, 1., 60., 100., 0.), 3000.);
        assert_eq!((f[2], f[6], f[9]), (0., 600., 3.));
    }
}

// The crop multiplier is a balancing assumption for established contracts.
#[unsafe(no_mangle)]
pub fn crop_quantity(
    area: f64,
    output: f64,
    soil: f64,
    forecast: f64,
    labor: f64,
    traction: f64,
    tools: f64,
    variation: f64,
    grain: bool,
    worked: f64,
) -> f64 {
    let effective = if worked >= 0. { 100. } else { labor };
    let base = (area
        * output
        * soil
        * forecast
        * effective
        * traction
        * tools
        * variation
        * (if grain { 140. } else { 100. })
        / 100000000000000.)
        .floor();
    if worked >= 0. {
        (base * worked / 10000.).floor()
    } else {
        base
    }
}

#[unsafe(no_mangle)]
pub fn season(after: f64, harvest: f64, sowing_end: f64) {
    let due =
        (after / 360.).floor() * 360. + harvest + if after % 360. >= harvest { 360. } else { 0. };
    let mut end = due
        - if sowing_end < 0. {
            121.
        } else {
            (harvest - sowing_end + 360.) % 360.
        };
    let mut start = end - 59.;
    // A March opening cannot debit grain before the campaign starts.
    if start < 1. {
        start = 1.;
        end = 30_f64.min(due - 16.);
    }
    FIELD.with_borrow_mut(|f| f[..3].copy_from_slice(&[due, start, end]));
}
