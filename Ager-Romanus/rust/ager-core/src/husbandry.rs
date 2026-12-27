//! Monthly pasture pressure, illness, breeding and slaughter. Process herds
//! sequentially because the second one sees changes to the first headcount.
#[unsafe(no_mangle)]
pub fn graze(
    day: u32,
    count: u32,
    cattle: bool,
    regional: f64,
    pasture: u32,
    nearby: u32,
    grass: i32,
    disease: i32,
    conserve: bool,
    draw: u32,
) -> f64 {
    let crowded = count as u64 * if cattle { 2 } else { 1 } > (40 + nearby * 20 + pasture) as u64
        || regional > (100 + pasture) as f64;
    let grass = (grass + if crowded { -4 } else { 2 } + conserve as i32).clamp(0, 100);
    let mut disease = (disease - 10).max(0);
    if day > 360 && draw < if grass < 30 { 25 } else { 2 } {
        disease = 50;
    }
    let breed = day % 180 == 0 && grass > 50 && disease == 0;
    let cull = (grass < 20 || disease > 0) && count > 5;
    let next = count as u64 + if breed { (count / 20).max(1) as u64 } else { 0 } - cull as u64;
    ((next << 17) | ((cull as u64) << 16) | ((disease as u64) << 8) | grass as u64) as f64
}

#[unsafe(no_mangle)]
pub fn water_coverage(homes: u32, reached: u32, population: f64, springs: f64) -> u32 {
    let own =
        ((homes - reached) as f64 * population.min(springs) / population.max(1.)).floor() as u32;
    let share = if homes == 0 {
        100
    } else {
        (reached + own) * 100 / homes
    };
    own | (share << 16)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn growth_and_culling_are_exclusive() {
        assert_eq!(
            graze(360, 12, true, 24., 0, 0, 49, 10, false, 0),
            (51 | (13 << 17)) as f64
        );
        assert_eq!(
            graze(540, 12, true, 24., 0, 0, 49, 10, false, 1),
            (51 | (50 << 8) | (1 << 16) | (11 << 17)) as f64
        );
        assert_eq!(
            graze(541, 5, false, 101., 0, 0, 21, 0, true, 25),
            (18 | (5 << 17)) as f64
        );
    }
    #[test]
    fn well_rounding() {
        assert_eq!(water_coverage(0, 0, 0., 0.), 100 << 16);
        assert_eq!(water_coverage(11, 2, 10., 5.), 4 | (54 << 16));
    }
}
