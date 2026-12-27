//! One browser session per Wasm instance. Credentials never leave the host.
//! The epoch is advanced on every attempt or disconnect, including when the
//! same saved token is presented again. An old request cannot clear a new one.
use std::cell::Cell;
#[derive(Clone, Copy, PartialEq)]
enum Phase {
    Idle,
    Hello,
    Claim,
    Reconnect,
    State,
    Online,
}
#[derive(Clone, Copy)]
struct Session {
    epoch: u32,
    phase: Phase,
    returning: bool,
}
impl Session {
    const fn new() -> Self {
        Self {
            epoch: 0,
            phase: Phase::Idle,
            returning: false,
        }
    }
    fn joining(self) -> bool {
        !matches!(self.phase, Phase::Idle | Phase::Online)
    }
    fn next(&mut self) {
        self.epoch = self.epoch.wrapping_add(1).max(1);
    }
    fn start(&mut self, returning: bool) -> u32 {
        if self.joining() {
            return 0;
        }
        self.next();
        self.phase = Phase::Hello;
        self.returning = returning;
        self.epoch
    }
    fn progress(&mut self, epoch: u32) -> u32 {
        if epoch != self.epoch {
            return 0;
        }
        self.phase = match self.phase {
            Phase::Hello if self.returning => Phase::Reconnect,
            Phase::Hello => Phase::Claim,
            Phase::Claim => Phase::State,
            Phase::State | Phase::Reconnect => Phase::Online,
            _ => return 0,
        };
        match self.phase {
            Phase::Claim => 1,
            Phase::State => 2,
            Phase::Reconnect => 3,
            Phase::Online => 4,
            _ => 0,
        }
    }
}
thread_local! {static CLIENT:Cell<Session>=const{Cell::new(Session::new())};}
fn update<T>(f: impl FnOnce(&mut Session) -> T) -> T {
    CLIENT.with(|cell| {
        let mut s = cell.get();
        let result = f(&mut s);
        cell.set(s);
        result
    })
}
#[unsafe(no_mangle)]
pub fn generation() -> u32 {
    CLIENT.with(|cell| cell.get().epoch)
}
#[unsafe(no_mangle)]
pub fn joining() -> bool {
    CLIENT.with(|cell| cell.get().joining())
}
#[unsafe(no_mangle)]
pub fn begin(returning: bool) -> u32 {
    update(|s| s.start(returning))
}
#[unsafe(no_mangle)]
pub fn progress(epoch: u32) -> u32 {
    update(|s| s.progress(epoch))
}
#[unsafe(no_mangle)]
pub fn abort_attempt(epoch: u32) {
    update(|s| {
        if epoch == s.epoch {
            s.phase = Phase::Idle;
        }
    })
}
#[unsafe(no_mangle)]
pub fn disconnect() {
    update(|s| {
        s.next();
        s.phase = Phase::Idle;
    })
}
#[unsafe(no_mangle)]
pub fn heartbeat(epoch: u32) -> bool {
    CLIENT.with(|cell| {
        let s = cell.get();
        s.epoch == epoch && s.phase == Phase::Online
    })
}
#[unsafe(no_mangle)]
pub fn compatible(contracts: bool, evidence: bool, matching: bool) -> u32 {
    if contracts {
        1
    } else if evidence {
        2
    } else if !matching {
        3
    } else {
        0
    }
}
#[unsafe(no_mangle)]
pub fn region_header(
    slot: f64,
    day: f64,
    speed: f64,
    host: f64,
    seats: f64,
    routes: f64,
    contracts: f64,
) -> bool {
    let int = |n: f64, a: f64, b: f64| n >= a && n <= b && n.trunc() == n;
    int(seats, 2., 8.)
        && int(slot, 0., seats - 1.)
        && int(host, 0., seats - 1.)
        && int(day, 0., 1e9)
        && matches!(speed, 1. | 2. | 4. | 8.)
        && int(routes, 0., 28.)
        && int(contracts, 0., 4096.)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cancelled_request_cannot_rejoin() {
        let mut s = Session::new();
        let first = s.start(false);
        assert_eq!(s.progress(first), 1);
        assert_eq!(s.start(false), 0);
        s.next();
        s.phase = Phase::Idle;
        let second = s.start(true);
        assert_eq!(s.progress(first), 0);
        assert_eq!(s.progress(second), 3);
        assert_eq!(s.progress(second), 4);
        assert!(!s.joining());
    }
}

// Keep numbers as f64 until validation. Direct i32 arguments would truncate
// fractions and wrap oversized untrusted values before they can be rejected.
fn whole(value: f64, limit: f64) -> bool {
    value >= 0. && value <= limit && value.trunc() == value
}
#[unsafe(no_mangle)]
pub fn route_record(
    id: f64,
    a: f64,
    b: f64,
    seats: f64,
    capacity: f64,
    days: f64,
    until: f64,
    start: f64,
    end: f64,
) -> bool {
    whole(id, 27.)
        && whole(a, seats - 1.)
        && whole(b, seats - 1.)
        && [capacity, days, until, start, end]
            .into_iter()
            .all(|v| whole(v, 1e9))
}
#[unsafe(no_mangle)]
pub fn contract_record(
    seats: f64,
    seller: f64,
    buyer: f64,
    quantity: f64,
    cost: f64,
    days: f64,
    price: f64,
    route: f64,
    window: f64,
    goods: f64,
    grain: f64,
    coins: f64,
    freight: f64,
    rate: f64,
    created: f64,
    expires: f64,
    reroutes: f64,
    arrival: f64,
    path_len: f64,
) -> bool {
    whole(seller, seats - 1.)
        && whole(buyer, seats - 1.)
        && seller != buyer
        && whole(path_len, 8.)
        && [
            quantity, cost, days, price, route, window, goods, grain, coins, freight, rate,
            created, expires, reroutes, arrival,
        ]
        .into_iter()
        .all(|v| whole(v, 1e9))
}
#[unsafe(no_mangle)]
pub fn conditions_record(
    harvest: f64,
    disruption: f64,
    road: f64,
    sea: f64,
    demand: f64,
    supply: f64,
    until: f64,
) -> bool {
    whole(harvest, 200.)
        && whole(-road, 10000.)
        && whole(-sea, 10000.)
        && [disruption, demand, supply, until]
            .into_iter()
            .all(|v| whole(v, 1e9))
}
#[cfg(test)]
mod validation {
    use super::*;
    #[test]
    fn invalid_wire_numbers() {
        for v in [f64::NAN, f64::INFINITY, 1.25, 4294967296., -1.] {
            assert!(!route_record(0., 0., 1., 2., v, 0., 0., 0., 0.));
        }
        assert!(conditions_record(200., 0., -10000., 0., 0., 0., 1e9));
        assert!(!conditions_record(200., 0., 1., 0., 0., 0., 1e9));
    }
}
