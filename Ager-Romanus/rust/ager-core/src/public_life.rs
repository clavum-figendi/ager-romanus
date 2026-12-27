//! Scheduling and decisions for a constitutional town. Person and case
//! records stay in the host. Selection never consumes a mutable random stream.
#[unsafe(no_mangle)]
pub fn tale_due(day: i32, since: i32, draw: i32, busy: i32) -> bool {
    let winter = (265..350).contains(&(day % 360));
    busy < 2 && day - since >= 16 + draw + if winter { 24 } else { 0 }
}

// 0 = no scene, 1 = dated, 2 = returning, 3 = town, 4 = caller.
#[unsafe(no_mangle)]
pub fn scene(due: bool, turn: u32, dated: u32, back: u32, town: u32, callers: u32) -> usize {
    if dated > 0 {
        return 1;
    }
    if !due {
        return 0;
    }
    let counts = [back, town, callers];
    let start = (turn / 2) as usize;
    for offset in 0..3 {
        let slot = (start + offset) % 3;
        if counts[slot] > 0 {
            return slot + 2;
        }
    }
    0
}

#[unsafe(no_mangle)]
pub fn case_lapses(day: i32, due: i32, present: bool) -> bool {
    day >= due - i32::from(!present)
}

#[unsafe(no_mangle)]
pub fn neglect(tale: bool, repeated: bool, household: bool) -> i32 {
    if tale && !repeated {
        0
    } else if household {
        1
    } else {
        2
    }
}

#[unsafe(no_mangle)]
pub fn can_execute(coins: f64, spent: f64, budget: f64, ceiling: f64, after: bool) -> bool {
    after || coins + spent <= ceiling || budget <= ceiling
}

#[unsafe(no_mangle)]
pub fn delegate_option(family: f64, coins: f64, ceiling: f64, treasury: f64) -> bool {
    family <= ceiling && coins <= ceiling && treasury >= coins
}

#[unsafe(no_mangle)]
pub fn delegate_score(weight: f64, fair: f64, law: f64, trade: f64) -> f64 {
    weight + fair * ((law + trade) / 12.).trunc()
}

#[unsafe(no_mangle)]
pub fn release_amount(allowed: f64, grain: f64, reserve: f64) -> f64 {
    allowed.min(grain - reserve).min(60.)
}

// Your proposal takes precedence if you hold office. Otherwise prefer
// another holder present in town, then yourself, then a non-office proposer.
#[unsafe(no_mangle)]
pub fn decree_carrier(proposed: bool, holds: bool, other: bool, alternative: bool) -> u32 {
    if proposed && holds {
        1
    } else if other {
        2
    } else if holds {
        1
    } else if alternative {
        3
    } else {
        0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dates_and_priorities() {
        assert!(!tale_due(265, 249, 0, 0));
        assert!(tale_due(350, 334, 0, 0));
        assert_eq!(scene(false, 4, 1, 1, 1, 1), 1);
        assert_eq!(scene(true, 4, 0, 1, 1, 0), 2);
        assert_eq!(scene(true, 2, 0, 1, 1, 1), 3);
        assert!(!case_lapses(1, 2, true));
        assert!(case_lapses(1, 2, false));
        assert_eq!(decree_carrier(true, true, true, true), 1);
        assert_eq!(decree_carrier(false, true, true, true), 2);
    }
}

// An office check takes precedence over absence or lack of a decree.
// Codes 0 and 4 allow spending within the decree or from the full chest.
#[unsafe(no_mangle)]
pub fn order_gate(
    carry: bool,
    alone: bool,
    agent: bool,
    here: bool,
    visit: bool,
    decree: bool,
    free: bool,
    chest: bool,
) -> u32 {
    if !(carry || alone || agent) {
        1
    } else if !here && !visit {
        2
    } else if !(alone || decree || free) {
        3
    } else if alone && chest {
        4
    } else {
        0
    }
}
#[unsafe(no_mangle)]
pub fn decree_credit(before: f64, after: f64, labour: f64) -> f64 {
    (((before - after).max(0.) / 3.).floor()).min((labour / 6.).floor())
}
#[unsafe(no_mangle)]
pub fn decree_available(budget: f64, spent: f64, limit: f64, used: f64) -> bool {
    budget == 0. || budget > spent || limit > used
}
