//! Compact household ledger shared by native tests and the Wasm client.
//! Households never exceed six residents. Keep each family inline to avoid
//! allocating a vector for every house during a census.
#[derive(Clone, Copy, Default)]
pub struct Person {
    pub id: u32,
    pub since: u32,
    pub born: bool,
}
impl Person {
    fn adult(&self, day: u32) -> bool {
        !self.born || day - self.since >= 5400
    }
}
#[derive(Clone, Copy, Default)]
pub struct Home {
    pub id: u32,
    pub group: usize,
    pub tile: i32,
    pub size: usize,
    pub people: [Person; 6],
}
impl Home {
    fn add(&mut self, p: Person) {
        self.people[self.size] = p;
        self.size += 1
    }
    fn remove(&mut self, i: usize) -> Person {
        let p = self.people[i];
        self.people.copy_within(i + 1..self.size, i);
        self.size -= 1;
        p
    }
    pub fn head(&self, day: u32) -> usize {
        let people = &self.people[..self.size];
        people
            .iter()
            .position(|p| p.adult(day) && p.id % 2 == 1)
            .or_else(|| people.iter().position(|p| p.adult(day)))
            .unwrap_or(0)
    }
}
#[derive(Default)]
pub struct Roll {
    pub next: u32,
    pub day: u32,
    pub seed: u32,
    pub homes: Vec<Home>,
    pub groups: Vec<(usize, i32)>,
    pub vital: Vec<(u32, Person, bool)>,
}
fn draw(day: u32, seed: u32, stratum: usize, index: u32, salt: u32, count: usize) -> usize {
    let x = (day ^ seed).wrapping_mul(2654435761)
        ^ (index + 1).wrapping_mul(1597334677)
        ^ (stratum as u32 + salt).wrapping_mul(2246822519);
    let n = (x ^ (x >> 16)).wrapping_mul(3266489917);
    (n ^ (n >> 13)) as usize % count
}
impl Roll {
    /// Preserve people within their original cohort when groups merge or split.
    pub fn balance(&mut self, dwellings: &[i32]) {
        let mut gap: Vec<_> = self.groups.iter().map(|g| g.1).collect();
        for h in &self.homes {
            gap[h.group] -= h.size as i32
        }
        if gap.iter().all(|&n| n == 0) {
            return;
        }
        let mut pool: Vec<Vec<Person>> =
            vec![Vec::new(); self.groups.iter().map(|g| g.0).max().unwrap_or(0) + 1];
        for h in self.homes.iter_mut().rev() {
            while gap[h.group] < 0 && h.size > 0 {
                h.size -= 1;
                pool[self.groups[h.group].0].push(h.people[h.size]);
                gap[h.group] += 1;
            }
        }
        self.homes.retain(|h| h.size != 0);
        for (group, n) in gap.into_iter().enumerate() {
            if n <= 0 {
                continue;
            }
            let mut last = self.homes.iter().rposition(|h| h.group == group);
            for _ in 0..n {
                if last.is_none_or(|k| self.homes[k].size >= 5) {
                    let len = self.homes.len();
                    let tile = if dwellings.is_empty() {
                        -1
                    } else {
                        dwellings[len % dwellings.len()]
                    };
                    self.homes.push(Home {
                        id: self.next,
                        group,
                        tile,
                        ..Home::default()
                    });
                    self.next += 1;
                    last = Some(len);
                }
                let resident = pool[self.groups[group].0].pop().unwrap_or_else(|| {
                    self.next += 1;
                    Person {
                        id: self.next - 1,
                        since: self.day,
                        born: false,
                    }
                });
                self.homes[last.unwrap()].add(resident);
            }
        }
    }
    pub fn turnover(&mut self, stratum: usize, births: u32, deaths: u32) {
        let mut eligible = Vec::new();
        for i in 0..deaths {
            eligible.clear();
            for (k, h) in self.homes.iter().enumerate() {
                if self.groups[h.group].0 == stratum && h.size != 0 {
                    eligible.push(k)
                }
            }
            if eligible.is_empty() {
                break;
            }
            let k = eligible[draw(self.day, self.seed, stratum, i, 1, eligible.len())];
            let h = &mut self.homes[k];
            let p = h.remove(draw(self.day, self.seed, stratum, i, 6, h.size));
            self.vital.push((h.id, p, false));
        }
        for i in 0..births {
            eligible.clear();
            for (k, h) in self.homes.iter().enumerate() {
                if self.groups[h.group].0 == stratum
                    && h.size < 6
                    && h.people[..h.size].iter().any(|p| p.adult(self.day))
                {
                    eligible.push(k)
                }
            }
            let k = if eligible.is_empty() {
                let Some(source) = self
                    .homes
                    .iter_mut()
                    .find(|h| self.groups[h.group].0 == stratum && h.size > 1)
                else {
                    break;
                };
                let mut h = Home {
                    group: source.group,
                    tile: source.tile,
                    id: self.next,
                    ..Home::default()
                };
                self.next += 1;
                h.add(source.remove(0));
                self.homes.push(h);
                self.homes.len() - 1
            } else {
                eligible[draw(self.day, self.seed, stratum, i, 11, eligible.len())]
            };
            let child = Person {
                id: self.next,
                since: self.day,
                born: true,
            };
            self.next += 1;
            let home = &mut self.homes[k];
            home.add(child);
            self.vital.push((home.id, child, true));
        }
        self.homes.retain(|h| h.size != 0);
    }
    /// Rotate the first household each month. Round credit against the
    /// remaining population, so the final family receives the exact remainder.
    pub fn meals(&self, group: usize, fed: i64, mut credit: i64, out: &mut Vec<i32>) {
        let mut total = self.groups[group].1 as i64;
        if total == 0 {
            return;
        }
        let houses: Vec<_> = self
            .homes
            .iter()
            .enumerate()
            .filter(|(_, h)| h.group == group)
            .collect();
        if houses.is_empty() {
            return;
        }
        let start = self.day as usize / 30 % houses.len();
        let mut left = fed % total;
        let share = fed / total;
        for &(i, h) in houses[start..].iter().chain(&houses[..start]) {
            let n = h.size as i64;
            let extra = left.min(n);
            let loan = (credit * n + total - 1) / total;
            out.extend([
                i as i32,
                h.head(self.day) as i32,
                (share * n + extra) as i32,
                loan as i32,
            ]);
            left -= extra;
            credit -= loan;
            total -= n;
        }
    }
}
#[cfg(target_arch = "wasm32")]
#[path = "provisions.rs"]
mod provisions;
#[cfg(target_arch = "wasm32")]
mod bridge {
    use super::*;
    use std::cell::RefCell;
    thread_local! {static IO:RefCell<Vec<i32>>=RefCell::default();}
    #[unsafe(no_mangle)]
    pub extern "C" fn buffer(len: usize) -> *mut i32 {
        IO.with_borrow_mut(|v| {
            v.resize(len, 0);
            v.as_mut_ptr()
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn census(mode: i32, stratum: usize, births: u32, deaths: u32) -> *const i32 {
        IO.with_borrow_mut(|v| {
            let mut r = Roll {
                next: v[0] as u32,
                day: v[1] as u32,
                seed: v[2] as u32,
                groups: Vec::with_capacity(v[3] as usize),
                homes: Vec::with_capacity(v[4] as usize),
                ..Default::default()
            };
            let mut i = 5;
            for _ in 0..v[3] {
                r.groups.push((v[i] as usize, v[i + 1]));
                i += 2
            }
            for _ in 0..v[4] {
                let mut h = Home {
                    id: v[i] as u32,
                    group: v[i + 1] as usize,
                    tile: v[i + 2],
                    size: v[i + 3] as usize,
                    ..Default::default()
                };
                i += 4;
                for p in &mut h.people[..h.size] {
                    *p = Person {
                        id: v[i] as u32,
                        since: v[i + 1] as u32,
                        born: v[i + 2] != 0,
                    };
                    i += 3;
                }
                r.homes.push(h);
            }
            if mode == 2 {
                let mut out = vec![0];
                for row in v[i..].chunks_exact(3) {
                    r.meals(row[0] as usize, row[1] as i64, row[2] as i64, &mut out)
                }
                out[0] = out.len() as i32;
                *v = out;
            } else {
                if mode == 1 {
                    r.turnover(stratum, births, deaths)
                } else {
                    r.balance(&v[i..])
                }
                v.clear();
                v.extend([r.next as i32, r.homes.len() as i32, r.vital.len() as i32]);
                for h in r.homes {
                    v.extend([h.id as i32, h.group as i32, h.tile, h.size as i32]);
                    for p in &h.people[..h.size] {
                        v.extend([p.id as i32, p.since as i32, p.born as i32])
                    }
                }
                for (id, p, born) in r.vital {
                    v.extend([
                        id as i32,
                        p.id as i32,
                        p.since as i32,
                        p.born as i32,
                        born as i32,
                    ])
                }
            }
            v.as_ptr()
        })
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn split_then_merge_keeps_residents_and_balances_grain() {
        let mut r = Roll {
            next: 1,
            groups: vec![(0, 12), (0, 0)],
            ..Default::default()
        };
        r.balance(&[7, 8]);
        assert_eq!(
            r.homes.iter().map(|h| h.tile).collect::<Vec<_>>(),
            [7, 8, 7]
        );
        let last = r.homes[2].people[1].id;
        r.groups = vec![(0, 5), (0, 7)];
        r.balance(&[]);
        assert_eq!(r.homes[2].people[1].id, last);
        let mut a = Vec::new();
        r.meals(1, 19, 4, &mut a);
        assert_eq!(a[2] + a[6], 19);
        assert_eq!(a[3] + a[7], 4);
    }
}
