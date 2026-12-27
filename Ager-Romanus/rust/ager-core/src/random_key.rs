//! Deterministic draws use the UTF-16 units of the JSON key. Common draws
//! share a prefix and can append a decimal integer without formatting a string.
pub fn finish(mut h: u32) -> u32 {
    h = (h ^ (h >> 16)).wrapping_mul(0x7feb352d);
    h = (h ^ (h >> 15)).wrapping_mul(0x846ca68b);
    h ^ (h >> 16)
}
pub fn numbered(mut h: u32, id: u32) -> u32 {
    let mut digits = [0u8; 10];
    let mut value = id;
    let mut i = digits.len();
    loop {
        i -= 1;
        digits[i] = 48 + (value % 10) as u8;
        value /= 10;
        if value == 0 {
            break;
        }
    }
    for &digit in &digits[i..] {
        h = (h ^ digit as u32).wrapping_mul(16777619)
    }
    finish((h ^ 93).wrapping_mul(16777619))
}
