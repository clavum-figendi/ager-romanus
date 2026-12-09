//! Port of src/kernel.js: event heap and keyed randomness.
use crate::json::keyed_random;
use crate::value::V;

pub fn compare_events(a: &V, b: &V) -> f64 {
    let d = a.f("day") - b.f("day"); if d != 0.0 { return d; }
    let p = a.f("phase") - b.f("phase"); if p != 0.0 { return p; }
    let q = a.f("priority") - b.f("priority"); if q != 0.0 { return q; }
    a.f("seq") - b.f("seq")
}
pub fn push_event(heap: &V, event: V) {
    let V::Arr(h) = heap else { return };
    let mut h = h.borrow_mut();
    let mut i = h.len(); h.push(event.clone());
    while i > 0 { let p = (i - 1) >> 1; if compare_events(&h[p], &event) <= 0.0 { break; } h[i] = h[p].clone(); i = p; }
    h[i] = event;
}
pub fn pop_event(heap: &V) -> V {
    let V::Arr(h) = heap else { return V::Null };
    let mut h = h.borrow_mut();
    if h.is_empty() { return V::Null; }
    let first = h[0].clone(); let last = h.pop().unwrap();
    if !h.is_empty() {
        let n = h.len(); let mut i = 0;
        while i * 2 + 1 < n {
            let mut c = i * 2 + 1;
            if c + 1 < n && compare_events(&h[c + 1], &h[c]) < 0.0 { c += 1; }
            if compare_events(&last, &h[c]) <= 0.0 { break; }
            h[i] = h[c].clone(); i = c;
        }
        h[i] = last;
    }
    first
}
/// `keyedRandom(seed,system,id)%limit`
pub fn roll(w: &V, system: &str, id: &V, limit: f64) -> f64 { (keyed_random(&[w.get("seed"), V::from(system), id.clone()]) as f64) % limit }
pub fn roll_n(w: &V, system: &str, id: f64, limit: f64) -> f64 { roll(w, system, &V::from(id), limit) }
pub fn keyed(parts: &[V]) -> f64 { keyed_random(parts) as f64 }
