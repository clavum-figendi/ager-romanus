//! Offline map rasterization. No game state, allocator or network imports.
#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}
unsafe extern "C" {
    safe fn sin(x: f64) -> f64;
    safe fn cos(x: f64) -> f64;
}
// JS reserves a contiguous region above __heap_base, input first then RGBA.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn coast(ptr: *mut f32, w: usize, h: usize) {
    let d = unsafe { core::slice::from_raw_parts_mut(ptr, w * h) };
    for reverse in [false, true] {
        for j in 0..d.len() {
            let i = if reverse { d.len() - 1 - j } else { j };
            if d[i] == 0.0 {
                continue;
            }
            let x = j % w;
            let at = |delta: usize| d[if reverse { i + delta } else { i - delta }] as f64;
            let mut v = d[i] as f64;
            if x > 0 {
                v = v.min(at(1) + 1.0);
            }
            if j >= w {
                v = v.min(at(w) + 1.0);
                if x > 0 {
                    v = v.min(at(w + 1) + 1.4142);
                }
                if x + 1 < w {
                    v = v.min(at(w - 1) + 1.4142);
                }
            }
            d[i] = v as f32;
        }
    }
}
fn byte(v: f64) -> u8 {
    (v + 0.5) as u8
}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn shade(
    ptr: *mut f32,
    w: usize,
    h: usize,
    west: f64,
    north: f64,
    sx: f64,
    sy: f64,
    strength: f64,
    fade: bool,
) {
    let (a, px) = unsafe { (core::slice::from_raw_parts(ptr, w * h), core::slice::from_raw_parts_mut(ptr.add(w * h) as *mut u8, w * h * 4)) };
    let at = |i: usize| a[i].max(0.0) as f64;
    for y in 0..h {
        let lat = north - (y as f64 + 0.5) * sy;
        let arid = ((33.5 - lat) / 3.5).clamp(0.0, 1.0);
        let field_phase = sin(lat * 67.0);
        let field_amp = cos(lat * 131.0);
        for x in 0..w {
            let i = y * w + x;
            let out = &mut px[4 * i..4 * i + 4];
            if a[i] < 0.0 {
                out.fill(0);
                continue;
            }
            let z = at(i);
            let lon = west + (x as f64 + 0.5) * sx;
            let dx = (at(if x + 1 < w { i + 1 } else { i }) - at(if x > 0 { i - 1 } else { i }))
                * strength
                / 500.0;
            let dy = (at(if y + 1 < h { i + w } else { i }) - at(if y > 0 { i - w } else { i }))
                * strength
                / 665.0;
            let grain = (sin(lon * 2467.0 + lat * 1739.0) + sin(lon * 813.0 - lat * 1521.0)) * 0.9;
            let fields =
                sin(lon * 119.0 + field_phase) * field_amp * if z < 180.0 { 4.0 } else { 1.0 };
            let light = (1.03 - dx * 0.70 - dy * 0.74).clamp(0.50, 1.35);
            let blend = (z / 520.0).min(1.0);
            let rock = ((z - 850.0) / 900.0).clamp(0.0, 1.0);
            for c in 0..3 {
                let base =
                    [153.0, 163.0, 111.0][c] * (1.0 - blend) + [119.0, 143.0, 105.0][c] * blend;
                let color = byte(
                    (base * (1.0 - rock) + [174.0, 163.0, 140.0][c] * rock + grain + fields)
                        * light,
                );
                let sand = [214.0, 196.0, 150.0][c] * (1.03 - (dx * 0.7 + dy * 0.74));
                out[c] = byte(color as f64 * (1.0 - arid) + sand * arid);
            }
            out[3] = if fade {
                byte(255.0 * x.min(w - 1 - x).min(y).min(h - 1 - y) as f64 / (w as f64 * 0.04))
            } else {
                255
            };
        }
    }
}
