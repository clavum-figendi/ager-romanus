//! The public outlook determines the year's harvest. Local weather drives
//! roofs, river journeys, furrow moisture and the visible sky.
fn draw(seed: u32, day: u32, stream: u32) -> u32 {
    let n = (seed ^ day.wrapping_mul(374761393)).wrapping_mul(668265263)
        ^ stream.wrapping_mul(1597334677);
    let n = (n ^ (n >> 13)).wrapping_mul(1274126177);
    (n ^ (n >> 16)) % 100
}
struct Weather {
    sky: u32,
    frost: bool,
    wind: u32,
    breeze: u32,
    loss: i32,
    rain: i32,
}
fn weather(seed: u32, day: u32, wet: u32, heat: u32, wind: u32, outlook: u32) -> Weather {
    let season = (day % 360) / 90;
    let seed = seed.wrapping_add(((wet & 255) * 100 + ((wet >> 16) & 255)) * 71 + wind);
    let spell = day / 2;
    let chance = (((wet >> (season * 8)) & 255) as i32
        + match outlook {
            1 => -9,
            2 => 12,
            3 => 14,
            _ => 0,
        })
    .clamp(1, 65);
    let rain = draw(seed, spell, 1) < chance as u32;
    let storm = rain && draw(seed, day, 2) < if outlook == 3 { 38 } else { 12 };
    let frost = season == 3 && heat <= 1 && draw(seed, spell, 3) < if heat > 0 { 14 } else { 69 };
    let wind = (wind + draw(seed, spell, 4) / 20 + 6) % 8;
    let breeze = if storm { 3 } else { draw(seed, day, 5) / 34 };
    let sky = if storm {
        3
    } else if rain {
        2
    } else if season == 1 && (heat >= 2 || outlook == 1) {
        1
    } else {
        0
    };
    let loss = if frost {
        0
    } else {
        ([3, 6, 3, 1][season as usize] + heat as i32 - 1 + breeze as i32).max(1)
    };
    Weather {
        sky,
        frost,
        wind,
        breeze,
        loss,
        rain: if storm {
            26
        } else if rain {
            13
        } else {
            0
        },
    }
}
#[unsafe(no_mangle)]
pub fn local_day(seed: u32, day: u32, wet: u32, heat: u32, wind: u32, outlook: u32) -> u32 {
    let w = weather(seed, day, wet, heat, wind, outlook);
    w.sky
        | ((w.frost as u32) << 2)
        | (w.wind << 3)
        | (w.breeze << 6)
        | ((w.loss as u32) << 8)
        | ((w.rain as u32) << 16)
}
#[unsafe(no_mangle)]
pub fn river(seed: u32, day: u32, wet: u32, heat: u32, wind: u32, outlook: u32) -> u32 {
    let mut level = 100 + [12, -22, 4, 14][(day % 360 / 90) as usize];
    for d in day.saturating_sub(12)..=day {
        level += match weather(seed, d, wet, heat, wind, outlook).sky {
            3 => 14,
            2 => 7,
            _ => -3,
        };
    }
    if level < 72 {
        1
    } else if level > 138 {
        3
    } else {
        0
    }
}
#[unsafe(no_mangle)]
pub fn balance(value: i32, band: i32, rain: i32, loss: i32) -> i32 {
    let drying = loss
        + if band >= 6 {
            2
        } else if band <= 2 {
            -1
        } else {
            0
        };
    (value + (rain * (14 - band)).div_euclid(12) - drying.max(0)).clamp(0, 100)
}
#[unsafe(no_mangle)]
pub fn moisture(
    seed: u32,
    day: u32,
    wet: u32,
    heat: u32,
    wind: u32,
    outlook: u32,
    band: i32,
) -> i32 {
    let mut value = 62 - 3 * band
        + match outlook {
            1 => -17,
            2 => 16,
            3 => 20,
            _ => 0,
        };
    for d in day.saturating_sub(9)..=day {
        let w = weather(seed, d, wet, heat, wind, outlook);
        value = balance(value, band, w.rain, w.loss);
    }
    value
}
#[unsafe(no_mangle)]
pub fn points(water: i32, frost: bool, mulch: bool) -> i32 {
    if frost {
        0
    } else if (mulch && water < 45) || (!mulch && water > 58) {
        2
    } else if (35..=65).contains(&water) {
        1
    } else {
        0
    }
}
