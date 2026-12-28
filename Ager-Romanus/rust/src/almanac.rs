//! Republican civil dates and the Julian transition. Solar years remain
//! 360 game days. Count the months without allocating a vector per date.
use std::cell::RefCell;
const ANCHORS: [(i32, i32); 6] = [(214, 0), (190, 119), (168, 74), (146, 0), (64, 0), (47, 80)];
const COMMON: [i32; 12] = [31, 29, 31, 29, 31, 29, 29, 31, 29, 29, 29, 28];
const JULIAN: [i32; 12] = [31, 30, 31, 30, 31, 31, 30, 31, 30, 31, 31, 28];
pub fn target(year: i32) -> i32 {
    if year >= 214 || year <= 45 {
        return 0;
    }
    for pair in ANCHORS.windows(2) {
        let (a, x) = pair[0];
        let (b, y) = pair[1];
        if year > b {
            let width = a - b;
            return (2 * (x * width + (y - x) * (a - year)) + width) / (2 * width);
        }
    }
    80
}
#[derive(Clone, Copy)]
struct Year {
    year: i32,
    ahead: i32,
    first: i32,
    extra: i32,
    odd: bool,
}
impl Year {
    fn added(self, even: bool) -> i32 {
        match self.year {
            ..=45 => 5,
            46 => {
                if even {
                    67
                } else {
                    69
                }
            }
            47 => 23,
            y if self.ahead + 5 - target(y - 1) > 11 => 22 + self.odd as i32,
            _ => 0,
        }
    }
    fn locate(day: i32, start: i32, even: bool) -> Self {
        let ahead = target(start);
        let mut y = Self {
            year: start,
            ahead,
            first: -ahead,
            extra: 0,
            odd: false,
        };
        y.extra = y.added(even);
        while y.year > 45 && day >= y.first + 355 + y.extra {
            y.first += 355 + y.extra;
            y.ahead += 5 - y.extra;
            if matches!(y.extra, 22 | 23) {
                y.odd = !y.odd;
            }
            y.year -= 1;
            y.extra = y.added(even);
        }
        // Skip the whole Julian tail in constant time even for a distant replay.
        if y.year <= 45 && day >= y.first {
            let years = (day - y.first) / 360;
            y.year -= years;
            y.first += years * 360;
        }
        y
    }
    fn month(self, offset: i32, even: bool) -> (i32, i32, i32) {
        let julian = self.year <= 45;
        if julian && even {
            return (offset.div_euclid(30), offset % 30 + 1, 30);
        }
        let mut rest = if julian {
            (offset * 365).div_euclid(360)
        } else {
            offset
        };
        let months = if self.extra > 60 {
            14
        } else if self.extra >= 22 {
            13
        } else {
            12
        };
        for index in 0..months {
            let month = if self.extra > 60 {
                match index {
                    9 => 13,
                    10 => 14,
                    11.. => index - 2,
                    _ => index,
                }
            } else {
                index
            };
            let len = if julian {
                JULIAN[month]
            } else {
                match month {
                    10 if self.extra == 69 => 31,
                    11 if matches!(self.extra, 22 | 23) => self.extra + 1,
                    12 => 27,
                    13 => 33,
                    14 => 34,
                    _ => COMMON[month],
                }
            };
            if rest < len {
                return (month as i32, rest + 1, len);
            }
            rest -= len;
        }
        unreachable!("civil date outside year")
    }
}
// Cache one year for the many displays and offices querying the same date.
// The start and calendar rule are part of the key, never the world identity.
thread_local! {
 static CACHE:RefCell<Option<(i32,bool,Year)>>=const{RefCell::new(None)};
 static DATE:RefCell<[i32;9]>=const{RefCell::new([0;9])};
}
pub fn date(day: i32, start: i32, even: bool) -> *const i32 {
    let y = CACHE.with_borrow_mut(|cache| {
        if let Some((s, e, y)) = *cache {
            if s == start && e == even && day >= y.first && day < y.first + 355 + y.extra {
                return y;
            }
        }
        let y = Year::locate(day, start, even);
        *cache = Some((start, even, y));
        y
    });
    let julian = y.year <= 45;
    let of = day - y.first;
    let (month, d, len) = y.month(of, even);
    DATE.with_borrow_mut(|out| {
        *out = [
            y.year,
            y.first,
            355 + y.extra,
            if julian { 0 } else { y.extra },
            if julian { 0 } else { y.ahead },
            of,
            month,
            d,
            len,
        ];
        out.as_ptr()
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn transition() {
        for even in [false, true] {
            let y = Year::locate(0, 46, even);
            assert_eq!(y.extra, if even { 67 } else { 69 });
            assert_eq!(y.month(354 + y.extra, even), (11, 28, 28));
            let next = Year::locate(y.first + 355 + y.extra, 46, even);
            assert_eq!(next.year, 45);
            assert_eq!(next.month(0, even), (0, 1, if even { 30 } else { 31 }));
        }
    }
}

// A solar year intersects at most 17 civil months, including the short
// intercalary months. Keep the original day-one test for skipped Julian dates.
thread_local! {
    static MARKS:RefCell<[u16;35]>=const{RefCell::new([0;35])};
}
#[unsafe(no_mangle)]
pub fn month_marks(first: i32, start: i32, even: bool) -> *const u16 {
    MARKS.with_borrow_mut(|out| {
        let mut y = Year::locate(first, start, even);
        let mut n = 0;
        for offset in 0..360 {
            let day = first + offset;
            if day >= y.first + 355 + y.extra {
                y = Year::locate(day, start, even);
            }
            let (month, d, _) = y.month(day - y.first, even);
            if offset == 0 || d == 1 {
                out[1 + n * 2] = offset as u16;
                out[2 + n * 2] = month as u16;
                n += 1;
            }
        }
        out[0] = n as u16;
        out.as_ptr()
    })
}
