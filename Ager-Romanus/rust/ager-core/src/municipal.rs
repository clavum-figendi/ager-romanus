//! Orders that affect the municipal reserve. The host checks object shape,
//! ownership and content-specific rules before posting transactions.
use std::cell::RefCell;

#[unsafe(no_mangle)]
pub fn benefaction(cost: f64, timber: f64, stone: f64) -> f64 {
    cost + 2. * (timber + stone)
}

#[unsafe(no_mangle)]
pub fn commission(
    private: bool,
    purse: f64,
    treasury: f64,
    timber: f64,
    stone: f64,
    labor: f64,
    cost: f64,
    wood: f64,
    rock: f64,
) -> u32 {
    if private && purse < benefaction(cost, wood, rock) {
        1
    } else if (!private && treasury < cost) || timber < wood || stone < rock {
        2
    } else if labor < 12. {
        3
    } else {
        0
    }
}

#[unsafe(no_mangle)]
pub fn refund(progress: f64, amount: f64) -> f64 {
    (amount * ((100. - progress) / 100.)).floor()
}

#[unsafe(no_mangle)]
pub fn grain_price(quantity: f64, price: f64, freight: f64, road: bool) -> f64 {
    let charge = if freight.is_nan() {
        (quantity * if road { 18. } else { 8. } / 100.).ceil()
    } else {
        freight
    };
    (quantity * price / 100.).ceil() + charge
}

#[unsafe(no_mangle)]
pub fn levy_strength(labor: f64, demand: f64, barracks: bool, share: f64) -> f64 {
    let mut men = (labor / 5. * demand / 10000.).floor();
    if barracks {
        men = (men * share / 10000.).floor();
    }
    labor.min(12f64.max(men))
}

#[unsafe(no_mangle)]
pub fn market_fee(wealth: f64, markets: f64, artisans: f64) -> f64 {
    wealth.min(markets.min(2.) * (artisans / 10.).floor())
}

// There are always four cohorts, in ID order. A targeted ration falls
// back to the whole town if nobody qualifies. The last recipient gets
// the remainder, including when every cohort has zero members.
fn divide(q: f64, ration: bool, counts: [f64; 4], wealth: [f64; 4]) -> [f64; 4] {
    let mut mask = 0;
    if ration {
        for i in 0..4 {
            if wealth[i] < counts[i] * 20. {
                mask |= 1 << i;
            }
        }
    }
    if mask == 0 {
        mask = 15;
    }
    let total = (0..4)
        .filter(|i| mask & (1 << i) != 0)
        .map(|i| counts[i])
        .sum::<f64>()
        .max(1.);
    let mut out = [0.; 4];
    let mut left = q;
    for i in 0..4 {
        if mask & (1 << i) == 0 {
            continue;
        }
        mask ^= 1 << i;
        out[i] = if mask == 0 {
            left
        } else {
            (q * counts[i] / total).floor()
        };
        left -= out[i];
    }
    out
}
thread_local! {static SHARES:RefCell<[f64;4]>=const{RefCell::new([0.;4])};}
#[unsafe(no_mangle)]
pub fn distribute(
    q: f64,
    ration: bool,
    a: f64,
    b: f64,
    c: f64,
    d: f64,
    wa: f64,
    wb: f64,
    wc: f64,
    wd: f64,
) -> *const f64 {
    SHARES.with_borrow_mut(|out| {
        *out = divide(q, ration, [a, b, c, d], [wa, wb, wc, wd]);
        out.as_ptr()
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact_remainder() {
        assert_eq!(
            divide(101., true, [1.; 4], [0., 20., 0., 20.]),
            [50., 0., 51., 0.]
        );
        assert_eq!(divide(101., true, [1.; 4], [20.; 4]), [25., 25., 25., 26.]);
        assert_eq!(divide(4., false, [0.; 4], [0.; 4]), [0., 0., 0., 4.]);
    }
    #[test]
    fn grain_and_freight_round_separately() {
        assert_eq!(grain_price(101., 101., f64::NAN, true), 122.);
        assert_eq!(grain_price(101., 101., 0., true), 103.);
        assert_eq!(grain_price(101., 101., f64::NAN, false), 112.);
    }
}
