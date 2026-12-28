//! Monthly household accounts. Income precedes rent and debt collection.
//! Market receipts are credited only after the last household bids.
use std::cmp::Reverse;
#[derive(Clone, Copy, Default)]
pub struct Group {
    pub cohort: usize,
    pub controller: Option<usize>,
    pub tie: usize,
    pub count: i64,
    pub wealth: i64,
    pub debt: i64,
    pub claims: i64,
    pub inventory: i64,
    pub health: i64,
    pub food: i64,
    pub hungry: i64,
}
#[derive(Default)]
pub struct Meal {
    pub group: usize,
    pub need: i64,
    pub fed: i64,
    pub purchase: i64,
    pub borrowed: i64,
    pub limited: bool,
    pub cut: bool,
    pub access: i64,
    pub leaving: i64,
}
pub struct Farm {
    pub grain: i64,
    pub seed: i64,
    pub owner: usize,
}
impl Farm {
    fn offered(&self) -> i64 {
        (self.grain - self.seed).max(0)
    }
}
/// Largest remainders in stable input order. Use wide products for
/// quantities whose product exceeds the exact range of a JavaScript number.
pub fn allocate(total: i64, weights: &[i64]) -> Vec<i64> {
    let mut shares = vec![0; weights.len()];
    if total == 0 || weights.is_empty() {
        return shares;
    }
    let sum = weights.iter().sum::<i64>();
    if sum == 0 {
        let count = weights.len() as i64;
        for (i, q) in shares.iter_mut().enumerate() {
            *q = total / count + ((i as i64) < total % count) as i64
        }
        return shares;
    }
    let mut left = total;
    let mut order = Vec::with_capacity(weights.len());
    for (i, &w) in weights.iter().enumerate() {
        let p = total as i128 * w as i128;
        shares[i] = (p / sum as i128) as i64;
        left -= shares[i];
        order.push((Reverse(p % sum as i128), i));
    }
    if left > 0 {
        order.sort_unstable();
        for &(_, i) in order.iter().take(left as usize) {
            shares[i] += 1
        }
    }
    shares
}
pub fn income(
    groups: &mut [Group],
    counts: &[i64],
    tax: i64,
    levy: i64,
    labor: i64,
    markets: bool,
    lean: bool,
    hard: bool,
) -> i64 {
    let creditor = groups.iter().position(|g| g.cohort == 3).unwrap();
    let mut collected = 0;
    let share = (100 - levy * 100 / labor.max(1)).max(50);
    for (id, &count) in counts.iter().enumerate() {
        let weights: Vec<_> = groups
            .iter()
            .filter(|g| g.cohort == id)
            .map(|g| g.count)
            .collect();
        let rate = if lean && id == 0 {
            if hard { 160 } else { 200 }
        } else {
            [420, 200, 500, 400][id]
        };
        let wage = count * rate * if id == 0 && markets { 110 } else { 100 } / 10000;
        let earned = wage * share / 100;
        let wages = allocate(earned, &weights);
        let dues = allocate(count * tax / 20, &weights);
        if id == 0 {
            groups[creditor].wealth -= groups[creditor].wealth.min(earned * 70 / 100)
        }
        let mut j = 0;
        for k in 0..groups.len() {
            if groups[k].cohort != id {
                continue;
            }
            let mut amount = wages[j];
            if let Some(c) = groups[k].controller {
                groups[c].wealth += amount - amount / 5;
                amount /= 5
            }
            groups[k].wealth += amount;
            let paid = groups[k].wealth.min(dues[j]);
            groups[k].wealth -= paid;
            collected += paid;
            j += 1;
        }
    }
    collected
}
#[derive(Default)]
pub struct Market {
    pub price: i64,
    pub ration: i64,
    pub share: i64,
    pub lean: bool,
    pub water: bool,
    pub targeted: bool,
    pub imports: i64,
    pub meals: Vec<Meal>,
}
impl Market {
    pub fn clear(&mut self, groups: &mut [Group], farms: &mut [Farm]) {
        let creditor = groups.iter().position(|g| g.cohort == 3).unwrap();
        let artisan = groups.iter().position(|g| g.cohort == 2).unwrap();
        self.meals.clear();
        self.imports = 0;
        if self.ration > 0 && !self.targeted {
            let mut eligible: Vec<_> = groups
                .iter()
                .enumerate()
                .filter_map(|(i, g)| (g.count > 0 && g.wealth < g.count * 20).then_some(i))
                .collect();
            if eligible.is_empty() {
                eligible.extend(0..groups.len())
            }
            let weights: Vec<_> = eligible.iter().map(|&k| groups[k].count).collect();
            for (i, q) in eligible.into_iter().zip(allocate(self.ration, &weights)) {
                groups[i].inventory += q
            }
        }
        let mut order: Vec<_> = (0..groups.len()).collect();
        order.sort_unstable_by(|&i, &j| {
            let (a, b) = (groups[i], groups[j]);
            (b.wealth as i128 * a.count.max(1) as i128)
                .cmp(&(a.wealth as i128 * b.count.max(1) as i128))
                .then(a.tie.cmp(&b.tie))
        });
        let mut receipts = vec![0; groups.len()];
        let mut stock = farms.iter().map(Farm::offered).sum::<i64>();
        for i in order {
            let mut g = groups[i];
            let need = g.count * 3;
            let own = need.min(g.inventory);
            g.inventory -= own;
            let missing = (need - own).min(need * self.share / 100);
            if let Some(c) = g.controller {
                let q = groups[c]
                    .wealth
                    .min(((missing.min(stock) * self.price + 99) / 100 - g.wealth).max(0));
                groups[c].wealth -= q;
                g.wealth += q;
            }
            let mut purchase = missing.min(g.wealth * 100 / self.price).min(stock);
            let mut borrowed = 0;
            let credit = i != creditor && g.controller.is_none();
            if credit && purchase < missing && stock > purchase {
                borrowed = (((missing - purchase) * self.price + 99) / 100)
                    .min((g.count * if self.lean { 2 } else { 8 } - g.debt).max(0))
                    .min(groups[creditor].wealth);
                groups[creditor].wealth -= borrowed;
                g.wealth += borrowed;
                g.debt += borrowed;
                purchase = missing.min(g.wealth * 100 / self.price).min(stock);
            }
            if purchase > 0 {
                let cost = (purchase * self.price + 99) / 100;
                let offered: Vec<_> = farms.iter().map(Farm::offered).collect();
                let sales = allocate(purchase, &offered);
                let payments = allocate(cost, &sales);
                for (k, f) in farms.iter_mut().enumerate() {
                    f.grain -= sales[k];
                    receipts[f.owner] += payments[k]
                }
                g.wealth -= cost;
                stock -= purchase;
            }
            let fed = own + purchase;
            self.meals.push(Meal {
                group: i,
                need,
                fed,
                purchase,
                borrowed,
                limited: fed < need && stock == 0,
                cut: self.share < 100 && fed < need && purchase == missing,
                ..Default::default()
            });
            let unsecured = (g.debt - g.claims).max(0);
            if credit && unsecured > 0 && g.wealth > g.count * 5 {
                let pay = unsecured.min(g.wealth / 10);
                g.wealth -= pay;
                g.debt -= pay;
                groups[creditor].wealth += pay;
            }
            g.debt += (unsecured / 100).min((g.count * 32 - g.debt).max(0));
            groups[i] = g;
        }
        if self.targeted && self.ration > 0 {
            let gaps: Vec<_> = self.meals.iter().map(|m| m.need - m.fed).collect();
            self.ration = self.ration.min(gaps.iter().sum());
            for (m, q) in self.meals.iter_mut().zip(allocate(self.ration, &gaps)) {
                m.fed += q
            }
        }
        for m in &mut self.meals {
            let g = &mut groups[m.group];
            m.access = if m.need == 0 {
                100
            } else {
                m.fed * 100 / m.need
            };
            g.food = (g.food + m.access * 2) / 3;
            g.hungry = if m.access < 85 { g.hungry + 1 } else { 0 };
            let nourishment = if g.food >= 85 {
                1
            } else if g.food >= 70 {
                -1
            } else {
                -3
            };
            g.health = (g.health + nourishment + if self.water { 1 } else { -2 }).clamp(10, 100);
            if g.food < 35 && g.count > 5 && g.controller.is_none() {
                m.leaving = (g.count / 100).max(1);
                g.count -= m.leaving
            }
        }
        for (g, paid) in groups.iter_mut().zip(receipts) {
            g.wealth += paid
        }
        for i in 0..groups.len() {
            let g = groups[i];
            if g.controller.is_some() {
                continue;
            }
            let spare = g.wealth - g.count * [12, 20, 60, 400][g.cohort];
            if spare < 5 {
                continue;
            }
            let spent = spare / 5;
            let target = if g.cohort == 2 { creditor } else { artisan };
            groups[i].wealth -= spent;
            groups[target].wealth += spent / 2;
            self.imports += spent - spent / 2;
        }
    }
}
#[cfg(target_arch = "wasm32")]
mod bridge {
    use super::*;
    use std::cell::RefCell;
    thread_local! {static IO:RefCell<Vec<f64>>=RefCell::default();}
    #[unsafe(no_mangle)]
    pub extern "C" fn accounts(n: usize) -> *mut f64 {
        IO.with_borrow_mut(|v| {
            v.resize(n, 0.);
            v.as_mut_ptr()
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn settle_income(n: usize, markets: bool, lean: bool, hard: bool) {
        IO.with_borrow_mut(|v| {
            let mut groups = read(v, n);
            let counts = [v[0] as i64, v[1] as i64, v[2] as i64, v[3] as i64];
            v[0] = income(
                &mut groups,
                &counts,
                v[4] as i64,
                v[5] as i64,
                v[6] as i64,
                markets,
                lean,
                hard,
            ) as f64;
            for (i, g) in groups.iter().enumerate() {
                v[8 + 11 * i + 4] = g.wealth as f64
            }
        })
    }
    fn read(v: &[f64], n: usize) -> Vec<Group> {
        v[8..8 + n * 11]
            .chunks_exact(11)
            .map(|a| Group {
                cohort: a[0] as usize,
                controller: (a[1] >= 0.).then_some(a[1] as usize),
                tie: a[2] as usize,
                count: a[3] as i64,
                wealth: a[4] as i64,
                debt: a[5] as i64,
                claims: a[6] as i64,
                inventory: a[7] as i64,
                health: a[8] as i64,
                food: a[9] as i64,
                hungry: a[10] as i64,
            })
            .collect()
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn settle_market(
        n: usize,
        count: usize,
        lean: bool,
        water: bool,
        targeted: bool,
    ) {
        IO.with_borrow_mut(|v| {
            let mut groups = read(v, n);
            let offset = 8 + n * 11;
            let mut farms: Vec<_> = v[offset..offset + count * 3]
                .chunks_exact(3)
                .map(|a| Farm {
                    grain: a[0] as i64,
                    seed: a[1] as i64,
                    owner: a[2] as usize,
                })
                .collect();
            let mut m = Market {
                price: v[0] as i64,
                ration: v[1] as i64,
                share: v[2] as i64,
                lean,
                water,
                targeted,
                ..Default::default()
            };
            m.clear(&mut groups, &mut farms);
            v[0] = m.ration as f64;
            v[1] = m.imports as f64;
            for (i, g) in groups.iter().enumerate() {
                let j = 8 + i * 11;
                for (k, q) in [
                    g.count,
                    g.wealth,
                    g.debt,
                    g.inventory,
                    g.health,
                    g.food,
                    g.hungry,
                ]
                .into_iter()
                .enumerate()
                {
                    v[j + k] = q as f64
                }
            }
            for (i, f) in farms.iter().enumerate() {
                v[offset + 3 * i] = f.grain as f64
            }
            for (i, row) in m.meals.iter().enumerate() {
                let j = offset + count * 3 + i * 9;
                for (k, q) in [
                    row.group as i64,
                    row.need,
                    row.fed,
                    row.purchase,
                    row.borrowed,
                    row.limited as i64,
                    row.cut as i64,
                    row.access,
                    row.leaving,
                ]
                .into_iter()
                .enumerate()
                {
                    v[j + k] = q as f64
                }
            }
        })
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ties_and_large_products() {
        assert_eq!(allocate(2, &[3, 3, 3]), [1, 1, 0]);
        assert_eq!(allocate(3, &[0, 0]), [2, 1]);
        assert_eq!(
            allocate(1_000_000_001, &[2_000_000_000, 2_000_000_000]),
            [500_000_001, 500_000_000]
        );
    }
}

#[path = "cohort_ledger.rs"]
mod cohort_ledger;
