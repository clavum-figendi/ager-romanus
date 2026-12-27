//! Weather, prices, upkeep and regional consumption. JS numbers are doubles.
//! Preserve the historical intermediate rounding and signed zero of memory.
#[unsafe(no_mangle)]
pub fn climate_memory(memory: f64, anomaly: f64) -> f64 {
    ((memory * 2. + anomaly) / 3.).trunc().clamp(-25., 25.)
}
#[unsafe(no_mangle)]
pub fn season_weather(memory: i32, bias: i32, modern: bool, storm: bool) -> i32 {
    let lean = -4 * bias.signum();
    let mut forecast = (100 + memory + bias).clamp(40, 125);
    let dry = if modern {
        memory <= lean - 10
    } else {
        forecast < 82
    };
    if modern && dry {
        forecast = (100 + memory + bias - 12).clamp(40, 125);
    }
    let rain = if modern {
        memory >= lean + 10
    } else {
        forecast > 112
    };
    let kind = if dry {
        1
    } else if storm {
        3
    } else if rain {
        2
    } else {
        0
    };
    forecast | (kind << 8)
}
#[unsafe(no_mangle)]
pub fn market_price(population: f64, stock: f64, price: f64) -> f64 {
    let target =
        (70. + (population * 36. * 65. / (stock + 3500.).max(2000.)).floor()).clamp(85., 400.);
    ((price + target) / 2.).floor()
}
#[unsafe(no_mangle)]
pub fn neighbor_price(grain: f64) -> f64 {
    (180. - (grain / 150.).floor()).clamp(75., 240.)
}
#[unsafe(no_mangle)]
pub fn meals(population: f64, grain: f64) -> f64 {
    grain.min((population / 3.).floor())
}
#[unsafe(no_mangle)]
pub fn harvest(population: f64, forecast: f64) -> f64 {
    (population * 9. * forecast / 100.).floor()
}
#[unsafe(no_mangle)]
pub fn spoilage(grain: f64, granary: bool, crowded: f64) -> f64 {
    (grain / if granary { 1000. } else { 100. }).floor() + (crowded / 10.).floor()
}
#[unsafe(no_mangle)]
pub fn condition(current: f64, private: bool, paid: bool, road: bool) -> f64 {
    let delta = if private {
        1.
    } else {
        (if paid { 1. } else { -1. }) * (if road { 1. } else { 2. })
    };
    (current + delta).clamp(if road { 10. } else { 0. }, 100.)
}
#[unsafe(no_mangle)]
pub fn hazard(dry: bool, water: bool, crowded: bool, draw: u32) -> bool {
    draw < (if dry { 35 } else { 18 }) + if water { 0 } else { 30 } + if crowded { 15 } else { 0 }
}
#[unsafe(no_mangle)]
pub fn damage(water: bool, watch: bool, care: bool) -> u32 {
    let fire = if watch {
        8
    } else if water {
        20
    } else {
        40
    };
    let fever = if care {
        3
    } else if water {
        7
    } else {
        14
    };
    fire | (fever << 8) | ((if watch { 5 } else { 25 }) << 16)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn drought_is_relative() {
        assert_eq!(season_weather(0, -38, true, false), 62);
        assert_eq!(season_weather(0, -38, false, false), 62 | 256);
        assert_eq!(season_weather(-6, -38, true, true), 44 | 256);
        assert_eq!(season_weather(5, 12, true, true), 117 | 768);
    }
}
