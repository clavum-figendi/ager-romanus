//! Four population cohorts and up to 128 ownership groups. The first 24
//! values are pending deltas on entry and public cohort totals on return.
//! A group row is count, wealth, debt, stock, food, health, cohort, enslaved.
use super::allocate;
const FIELDS: usize = 6;
const HEADER: usize = 4 * FIELDS;
const STRIDE: usize = 8;

fn balance(data: &mut [f64], apply: bool) -> bool {
    let (header, rows) = data.split_at_mut(HEADER);
    let mut present = 0;
    for row in rows.chunks_exact(STRIDE) {
        let c = row[6] as usize;
        if c >= 4 || c as f64 != row[6] {
            return false;
        }
        present |= 1 << c;
    }
    if apply && present != 15 {
        return false;
    }
    if apply {
        let mut weights = Vec::new();
        for (c, delta) in header.chunks_exact(FIELDS).enumerate() {
            // Apply all financial changes before the headcount changes.
            for field in [1, 2, 3, 0] {
                let change = delta[field];
                if change == 0. {
                    continue;
                }
                if change.abs() > 1e9 || change.trunc() != change {
                    return false;
                }
                weights.clear();
                for row in rows.chunks_exact(STRIDE).filter(|r| r[6] == c as f64) {
                    let amount = if change < 0. {
                        row[field]
                    } else if field == 2 && row[7] != 0. {
                        0.
                    } else {
                        row[0]
                    };
                    weights.push(amount as i64);
                }
                let shares = allocate(change.abs() as i64, &weights);
                for (row, share) in rows
                    .chunks_exact_mut(STRIDE)
                    .filter(|r| r[6] == c as f64)
                    .zip(shares)
                {
                    row[field] += change.signum() * share as f64;
                }
            }
        }
    }
    let mut totals = [[0.; FIELDS]; 4];
    for row in rows.chunks_exact_mut(STRIDE) {
        let c = row[6] as usize;
        let sum = &mut totals[c];
        for i in 0..4 {
            sum[i] += row[i];
        }
        for i in 4..6 {
            let delta = header[c * FIELDS + i];
            if apply && delta != 0. {
                row[i] = (row[i] + delta).clamp(0., 100.);
            }
            sum[i] += row[i] * row[0];
        }
    }
    for (out, sum) in header.chunks_exact_mut(FIELDS).zip(totals) {
        out[..4].copy_from_slice(&sum[..4]);
        for i in 4..6 {
            out[i] = if sum[0] == 0. {
                0.
            } else {
                (sum[i] / sum[0]).floor()
            };
        }
    }
    true
}

#[cfg(target_arch = "wasm32")]
mod bridge {
    use super::*;
    use std::cell::RefCell;
    // Market and census buffers may still be borrowed by the caller.
    thread_local! {static DATA:RefCell<Vec<f64>>=RefCell::default();}
    #[unsafe(no_mangle)]
    pub fn ledger_data(n: usize) -> *mut f64 {
        DATA.with_borrow_mut(|v| {
            v.resize(n, 0.);
            v.as_mut_ptr()
        })
    }
    #[unsafe(no_mangle)]
    pub fn reconcile_groups(apply: bool) -> bool {
        DATA.with_borrow_mut(|v| balance(v, apply))
    }
    #[unsafe(no_mangle)]
    pub fn apportion(total: f64) {
        DATA.with_borrow_mut(|v| {
            let weights: Vec<_> = v.iter().map(|&x| x as i64).collect();
            for (slot, value) in v.iter_mut().zip(allocate(total as i64, &weights)) {
                *slot = value as f64;
            }
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn old_headcount_and_stock_priority() {
        let mut data = vec![0.; HEADER];
        data[..6].copy_from_slice(&[5., 4., 3., -4., -10., 10.]);
        data.extend([1., 0., 0., 5., 4., 95., 0., 1.]);
        data.extend([3., 0., 0., 0., 80., 75., 0., 0.]);
        for i in 1..4 {
            data.extend([0., 0., 0., 0., 0., 0., i as f64, 0.]);
        }
        assert!(balance(&mut data, true));
        assert_eq!(&data[HEADER..HEADER + 6], &[2., 1., 0., 1., 0., 100.]);
        assert_eq!(&data[..6], &[9., 4., 3., 1., 54., 88.]);
    }
}
