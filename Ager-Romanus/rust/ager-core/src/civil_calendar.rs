//! Port of src/civil-calendar.js: the republican civil calendar as a pure function of the day count and the
//! starting year. 355 days, a 27-day month put in after the Terminalia when that brings the calendar nearer to
//! where the sources put it, Caesar's long year, and an even year from March 45 BCE. Same integer arithmetic as JS.
use crate::value::floor;

pub const SOLAR_YEAR: f64 = 360.0;
pub const COMMON_YEAR: f64 = 355.0;
const LENGTHS: [f64; 12] = [31.0, 29.0, 31.0, 29.0, 31.0, 29.0, 29.0, 31.0, 29.0, 29.0, 29.0, 28.0];
const AHEAD: [(f64, f64); 6] = [(214.0, 0.0), (190.0, 119.0), (168.0, 74.0), (146.0, 0.0), (64.0, 0.0), (47.0, 80.0)];
const JULIAN_FROM: f64 = 45.0;

/// A civil date: the day the civil year began, its length, the days put in, the month (12 the intercalary month,
/// 13 and 14 Caesar's two) and the day of that month from 1.
pub struct Civil { pub kalends: f64, pub days: f64, pub added: f64, pub month: usize, pub day: f64 }

fn ahead_target(year: f64) -> f64 {
    if year >= AHEAD[0].0 || year <= JULIAN_FROM { return 0.0; }
    let last = AHEAD[AHEAD.len() - 1];
    let (a, b) = match AHEAD.iter().position(|(y, _)| *y < year) { Some(i) => (AHEAD[i - 1], AHEAD[i]), None => (last, last) };
    if a.0 == b.0 { a.1 } else { floor(a.1 + (b.1 - a.1) * (a.0 - year) / (a.0 - b.0) + 0.5) }
}
fn added(year: f64, ahead: f64, count: f64) -> f64 {
    if year <= JULIAN_FROM { SOLAR_YEAR - COMMON_YEAR }
    else if year == 47.0 { 23.0 }
    else if year == 46.0 { 67.0 }
    else if ahead + SOLAR_YEAR - COMMON_YEAR - ahead_target(year - 1.0) > 11.0 { 22.0 + count % 2.0 }
    else { 0.0 }
}
pub fn civil(day_index: f64, start_year: f64) -> Civil {
    let mut year = start_year; let mut ahead = ahead_target(start_year); let mut kalends = -ahead; let mut count = 0.0; let mut extra = added(year, ahead, count);
    while day_index >= kalends + COMMON_YEAR + extra {
        kalends += COMMON_YEAR + extra; ahead += SOLAR_YEAR - COMMON_YEAR - extra; if extra == 22.0 || extra == 23.0 { count += 1.0; }
        year -= 1.0; extra = added(year, ahead, count);
    }
    let of = day_index - kalends; let days = COMMON_YEAR + extra;
    if year <= JULIAN_FROM { return Civil { kalends, days, added: 0.0, month: floor(of / 30.0) as usize, day: of % 30.0 + 1.0 }; }
    let mut months: Vec<(usize, f64)> = LENGTHS.iter().enumerate().map(|(m, n)| (m, if m == 11 && extra != 0.0 && extra < 67.0 { extra + 1.0 } else { *n })).collect();
    if extra == 67.0 { months.splice(9..9, [(13, 33.0), (14, 34.0)]); } else if extra != 0.0 { months.push((12, 27.0)); }
    let mut rest = of;
    for (month, length) in months { if rest < length { return Civil { kalends, days, added: extra, month, day: rest + 1.0 }; } rest -= length; }
    Civil { kalends, days, added: extra, month: 11, day: rest + 1.0 }
}
/// Length in days of the civil year in which a day falls.
pub fn civil_year_days(day_index: f64, start_year: f64) -> f64 { civil(day_index, start_year).days }
/// The day on which the intercalary month begins in the civil year of this day, or −1.
pub fn intercalation_day(day_index: f64, start_year: f64) -> f64 {
    let c = civil(day_index, start_year);
    if c.added == 22.0 || c.added == 23.0 { c.kalends + c.days - 27.0 } else { -1.0 }
}
