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
