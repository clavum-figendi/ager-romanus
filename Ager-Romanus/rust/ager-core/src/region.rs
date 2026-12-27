//! Regional authority. The JS host supplies private city records and commits
//! transactions synchronously, preserving the order of the replay journal.
#[cfg(target_arch = "wasm32")]
#[link(wasm_import_module = "region")]
unsafe extern "C" {
    fn city(index: u32, regional: bool);
    fn synchronize(day: u32);
    fn contract_count() -> u32;
    fn contract(index: u32) -> i32;
    fn refund(index: u32);
    fn shipment(index: u32);
    fn record_day();
}
#[cfg(target_arch = "wasm32")]
#[unsafe(no_mangle)]
pub fn run_region(start: u32, days: u32, cities: u32, joined: u32, journal: u32) -> u32 {
    if joined < 2 {
        return 1;
    }
    if start + days > 36000 || journal + days > 50000 {
        return 2;
    }
    // Every import is bound to one live server for the duration of this call.
    unsafe {
        for day in start + 1..=start + days {
            for i in 0..cities {
                city(i, i == 0);
            }
            synchronize(day);
            for i in 0..contract_count() {
                match contract(i) {
                    -1 => shipment(i),
                    expires if expires > 0 && expires <= day as i32 => refund(i),
                    _ => {}
                }
            }
            record_day();
        }
    }
    0
}
// A shipment can complete a leg and be rerouted on the same day. Release
// escrow only after reaching both the buyer and the agreed delivery date.
#[unsafe(no_mangle)]
pub fn transit(day: f64, arrival: f64, leg_due: f64, has_leg: bool, at_buyer: bool) -> u32 {
    if leg_due >= 0. && has_leg && day >= leg_due {
        1
    } else if !at_buyer && leg_due < 0. {
        2
    } else if at_buyer && day >= arrival {
        3
    } else {
        0
    }
}
#[unsafe(no_mangle)]
pub fn arrival(day: f64, previous: f64, days: f64, remaining: f64) -> f64 {
    previous.max(if days < 0. {
        day + 2.
    } else {
        day + days + remaining
    })
}
#[unsafe(no_mangle)]
pub fn quote(q: f64, price: f64) -> f64 {
    (q * price / 100.).ceil()
}
#[unsafe(no_mangle)]
pub fn freight(cost: f64, rate: f64) -> f64 {
    (cost * rate / 10.).ceil()
}

// Route metadata is shared by method dispatch, authorization and body limits.
// Low byte indexes the method table. Flags indicate authentication, host
// privilege and the larger snapshot limit respectively.
const AUTH: u32 = 256;
const HOST: u32 = AUTH | 512;
const LARGE: u32 = 1024;
fn route(post: bool, path: &[u8]) -> u32 {
    match (post, path) {
        (false, b"/hello") => 1,
        (false, b"/state") => 2,
        (false, b"/save") => 3,
        (false, b"/replay") => 4,
        (true, b"/join") => 5,
        (true, b"/reconnect") => 6 | AUTH,
        (true, b"/heartbeat") => 7 | AUTH,
        (true, b"/disconnect") => 8 | AUTH,
        (true, b"/routine") => 9 | AUTH,
        (true, b"/route-policy") => 10 | AUTH,
        (true, b"/command") => 11 | AUTH,
        (true, b"/trade/propose") => 12 | AUTH,
        (true, b"/trade/accept") => 13 | AUTH,
        (true, b"/trade/cancel") => 14 | AUTH,
        (true, b"/advance") => 15 | HOST,
        (true, b"/clock") => 16 | HOST,
        (true, b"/load") => 17 | HOST | LARGE,
        _ => 0,
    }
}
thread_local! {static PATH:std::cell::RefCell<[u8;32]>=const{std::cell::RefCell::new([0;32])};}
#[unsafe(no_mangle)]
pub fn path_buffer() -> *mut u8 {
    PATH.with_borrow_mut(|p| p.as_mut_ptr())
}
#[unsafe(no_mangle)]
pub fn dispatch(post: bool, n: usize) -> u32 {
    PATH.with_borrow(|p| route(post, &p[..n]))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn host_and_size_limits() {
        assert_eq!(route(true, b"/load"), 17 | HOST | LARGE);
        assert_eq!(route(false, b"/load"), 0);
        assert_eq!(route(true, b"/state"), 0);
        assert_eq!(route(true, b"/trade/accept"), 13 | AUTH);
    }
    #[test]
    fn delayed_delivery() {
        assert_eq!(transit(4., 9., 4., true, false), 1);
        assert_eq!(transit(4., 9., -1., false, true), 0);
        assert_eq!(transit(9., 9., -1., false, true), 3);
        assert_eq!(arrival(8., 9., -1., 0.), 10.);
    }
}

// The server authenticates principals before calling these rules. Preserve
// the order of failures during replay, even if several conditions fail.
#[unsafe(no_mangle)]
pub fn proposal(
    endpoints: bool,
    transit: u32,
    days: u32,
    quantity: u32,
    capacity: f64,
    authorized: bool,
    contracts: u32,
    room: bool,
    stock: f64,
) -> u32 {
    if !endpoints || transit < days || quantity as f64 > capacity {
        1
    } else if !authorized {
        2
    } else if contracts >= 4096 || !room {
        3
    } else if stock < quantity as f64 {
        4
    } else {
        0
    }
}

#[unsafe(no_mangle)]
pub fn purchase(
    proposed: bool,
    expires: u32,
    day: u32,
    authorized: bool,
    cash: f64,
    price: f64,
    room: bool,
) -> u32 {
    if !proposed || expires <= day {
        1
    } else if !authorized {
        2
    } else if cash < price {
        3
    } else if !room {
        4
    } else {
        0
    }
}

#[unsafe(no_mangle)]
pub fn dispatch_funds(cash: f64, price: f64, buyer_pays: bool, cost: f64, rate: f64) -> f64 {
    let fee = freight(cost, rate);
    if cash < fee + if buyer_pays { price } else { 0. } {
        -1.
    } else {
        fee
    }
}

#[cfg(test)]
mod trade_tests {
    use super::*;
    #[test]
    fn funds_and_expiry() {
        assert_eq!(proposal(true, 2, 3, 5, 10., true, 0, true, 5.), 1);
        assert_eq!(proposal(true, 3, 3, 5, 10., true, 0, true, 5.), 0);
        assert_eq!(purchase(true, 30, 30, true, 200., 100., true), 1);
        let fee = freight(10., 10.);
        assert_eq!(dispatch_funds(fee, 100., false, 10., 10.), fee);
        assert_eq!(dispatch_funds(fee, 100., true, 10., 10.), -1.);
    }
}

#[path = "region_accounts.rs"]
mod region_accounts;

#[unsafe(no_mangle)]
pub fn cancel_proposal(principal: bool, proposed: bool, room: bool) -> u32 {
    if !principal {
        1
    } else if !proposed {
        2
    } else if !room {
        3
    } else {
        0
    }
}
