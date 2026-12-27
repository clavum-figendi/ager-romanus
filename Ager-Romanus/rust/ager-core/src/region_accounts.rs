//! Regional balances for a single synchronous audit. Sum before converting to
//! host numbers. An item in escrow has left its city but not the region.
use std::cell::RefCell;
#[derive(Clone, Copy, Default)]
struct Stock {
    actual: i128,
    expected: i128,
    escrow: i128,
}
impl Stock {
    fn balanced(self, grain: bool) -> bool {
        self.actual == self.expected
            && self.actual.abs() <= 9007199254740991
            && (!grain || self.actual >= 0)
    }
    fn transfer(&mut self, quantity: i128, escrow: i128, open: bool) {
        self.escrow += escrow;
        self.actual += escrow;
        if open {
            self.expected += quantity;
        }
    }
}
#[derive(Default)]
struct Audit {
    goods: Vec<Stock>,
    coins: i128,
    output: [f64; 5],
}
thread_local! {static AUDIT:RefCell<Audit>=RefCell::default();}
#[unsafe(no_mangle)]
pub fn audit_start(n: usize, initial: f64, seats: usize) {
    AUDIT.with_borrow_mut(|a| {
        a.goods.clear();
        a.goods.resize(n + 1, Stock::default());
        a.coins = 0;
        a.goods[0].expected = -(initial as i128) * (seats as i128 - 1);
    })
}
#[unsafe(no_mangle)]
pub fn audit_balance(item: usize, actual: f64, expected: f64) {
    AUDIT.with_borrow_mut(|a| {
        let s = &mut a.goods[item];
        s.actual += actual as i128;
        s.expected += expected as i128;
    })
}
#[unsafe(no_mangle)]
pub fn audit_production(
    initial: f64,
    produced: f64,
    regional: f64,
    consumed: f64,
    shared: f64,
    losses: f64,
    exported: f64,
) {
    AUDIT.with_borrow_mut(|a| {
        a.goods[0].expected += initial as i128 + produced as i128 + regional as i128
            - consumed as i128
            - shared as i128
            - losses as i128
            - exported as i128
    });
}
#[unsafe(no_mangle)]
pub fn audit_contract(item: usize, quantity: f64, escrow: f64, coins: f64, open: bool) {
    AUDIT.with_borrow_mut(|a| {
        a.coins += coins as i128;
        // The grain ledger already records incoming deliveries and refunds.
        a.goods[item].transfer(quantity as i128, escrow as i128, item == 0 || open);
    })
}
#[unsafe(no_mangle)]
pub fn audit_totals(item: usize) -> *const f64 {
    AUDIT.with_borrow_mut(|a| {
        let s = a.goods[item];
        a.output = [
            s.actual as f64,
            s.expected as f64,
            s.escrow as f64,
            if s.balanced(item == 0) { 1. } else { 0. },
            a.coins as f64,
        ];
        a.output.as_ptr()
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn balances_and_bounds() {
        let mut s = Stock::default();
        s.transfer(20, 20, true);
        s.transfer(30, 0, false);
        assert!(s.balanced(false));
        s.actual += 1;
        assert!(!s.balanced(false));
        s.expected = 1 << 53;
        s.actual = s.expected;
        assert!(!s.balanced(true));
    }
}

// What a player can know about one neighbour. Compare by arrival then
// observation ID, keeping the first report for a completely tied key.
#[derive(Default, Clone, Copy)]
struct Report {
    key: Option<(i64, i64)>,
    estimate: f64,
}
thread_local! {static REPORTS:RefCell<[Report;3]>=RefCell::default();}
#[unsafe(no_mangle)]
pub fn clear_reports() {
    REPORTS.with_borrow_mut(|r| *r = [Report::default(); 3]);
}
#[unsafe(no_mangle)]
pub fn report(subject: usize, day: f64, id: f64, estimate: f64) {
    REPORTS.with_borrow_mut(|r| {
        let key = Some((day as i64, id as i64));
        if key > r[subject].key {
            r[subject] = Report { key, estimate };
        }
    })
}
#[unsafe(no_mangle)]
pub fn known(subject: usize) -> f64 {
    REPORTS.with_borrow(|r| {
        let v = r[subject];
        if subject == 1 {
            if v.key.is_some() {
                v.estimate.max(1.)
            } else {
                100.
            }
        } else {
            v.estimate
        }
    })
}

#[test]
fn views_reset_reports_and_resolve_arrival_ties() {
    clear_reports();
    assert_eq!(known(1), 100.);
    report(1, 3., 1., 99.);
    report(1, 3., 2., 0.);
    report(1, 2., 3., 77.);
    assert_eq!(known(1), 1.);
    report(2, 1., 1., 400.);
    clear_reports();
    assert_eq!(known(2), 0.);
}
