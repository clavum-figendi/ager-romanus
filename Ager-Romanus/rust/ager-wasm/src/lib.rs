//! WebAssembly host for the Rust core: a plain C ABI over linear memory, no bindgen.
//!
//! Strings cross as UTF-8 `(ptr, len)` pairs allocated with `ager_alloc`. Every call returns an
//! `i32`: a handle or `0` on success, `-1` on failure. Text results and error messages are left in
//! a shared output buffer read through `ager_out_ptr` / `ager_out_len` until the next call.
//!
//! `ager_delta` publishes only what changed since the host last saw a world, as `[[path, value]…]`,
//! so a JavaScript mirror stays exact without re-parsing the whole state every simulated day.
#[cfg(target_arch = "wasm32")]
mod civic;
use ager_core::json::{parse, quote, stringify};
use ager_core::{R, V, sim};
use std::cell::RefCell;
use std::rc::Rc;

/// What the host last saw: objects and arrays down to `DEPTH`, then serialised leaves.
enum Seen { Leaf(String), Obj(Vec<Rc<str>>, Vec<Seen>), Arr(Vec<Seen>) }
const DEPTH: usize = 3;
fn seen(v: &V, depth: usize) -> Seen {
    match v {
        V::Obj(o) if depth < DEPTH => { let o = o.borrow(); let live = o.entries.iter().filter(|(_, x)| !x.is_undef()); Seen::Obj(live.clone().map(|(k, _)| k.clone()).collect(), live.map(|(_, x)| seen(x, depth + 1)).collect()) }
        V::Arr(a) if depth < DEPTH => Seen::Arr(a.borrow().iter().map(|x| seen(x, depth + 1)).collect()),
        _ => Seen::Leaf(stringify(v)),
    }
}
enum Seg { Key(Rc<str>), Index(usize) }
struct Delta { out: String, path: Vec<Seg> }
impl Delta {
    fn emit(&mut self, value: &str) {
        self.out.push_str(if self.out.len() > 1 { ",[[" } else { "[[" });
        for (i, s) in self.path.iter().enumerate() {
            if i > 0 { self.out.push(',') }
            match s { Seg::Key(k) => quote(k, &mut self.out), Seg::Index(n) => self.out.push_str(&n.to_string()) }
        }
        self.out.push_str("],"); self.out.push_str(value); self.out.push(']');
    }
    /// Emits patches for `v` against `s`, updating `s`; whole nodes replace changed shapes, and
    /// arrays whose children mostly changed (e.g. a shifted report log) go out whole.
    fn diff(&mut self, v: &V, s: &mut Seen, depth: usize) -> bool {
        match (v, &mut *s) {
            (V::Obj(o), Seen::Obj(keys, kids)) if depth < DEPTH => {
                let o = o.borrow();
                let mut live = o.entries.iter().filter(|(_, x)| !x.is_undef());
                if live.clone().count() == keys.len() && live.clone().zip(keys.iter()).all(|((k, _), q)| k == q) {
                    let mut changed = false;
                    for (i, (k, x)) in live.by_ref().enumerate() { self.path.push(Seg::Key(k.clone())); changed |= self.diff(x, &mut kids[i], depth + 1); self.path.pop(); }
                    return changed;
                }
            }
            (V::Arr(a), Seen::Arr(kids)) if depth < DEPTH => {
                let a = a.borrow();
                if a.len() == kids.len() {
                    let (mark, mut changed) = (self.out.len(), 0);
                    for (i, x) in a.iter().enumerate() { self.path.push(Seg::Index(i)); changed += self.diff(x, &mut kids[i], depth + 1) as usize; self.path.pop(); }
                    if changed * 2 <= a.len() || a.len() < 4 { return changed > 0; }
                    self.out.truncate(mark);
                    let text = stringify(v); self.emit(&text); return true;
                }
            }
            (_, Seen::Leaf(old)) if !matches!(v, V::Obj(_) | V::Arr(_)) || depth >= DEPTH => {
                let text = stringify(v);
                if *old == text { return false; }
                self.emit(&text); *old = text; return true;
            }
            _ => {}
        }
        *s = seen(v, depth); let text = stringify(v); self.emit(&text); true
    }
}
struct Slot { world: V, seen: Option<Seen> }

thread_local! {
    static WORLDS: RefCell<Vec<Option<Slot>>> = const { RefCell::new(Vec::new()) };
    static OUT: RefCell<String> = const { RefCell::new(String::new()) };
}

fn emit(text: String) { OUT.with(|o| *o.borrow_mut() = text); }
/// SAFETY: the host passes a buffer it obtained from `ager_alloc` and filled with `len` bytes.
fn input<'a>(ptr: *const u8, len: usize) -> &'a str { unsafe { std::str::from_utf8_unchecked(std::slice::from_raw_parts(ptr, len)) } }
fn status(r: R<i32>) -> i32 { r.unwrap_or_else(|e| { emit(e.0); -1 }) }
fn store_seen(world: V, seen: Option<Seen>) -> i32 {
    WORLDS.with(|ws| {
        let mut ws = ws.borrow_mut();
        let slot = ws.iter().position(Option::is_none).unwrap_or_else(|| { ws.push(None); ws.len() - 1 });
        ws[slot] = Some(Slot { world, seen });
        slot as i32 + 1
    })
}
fn store(w: V) -> i32 { store_seen(w, None) }
fn slot<T>(h: i32, f: impl FnOnce(&mut Slot) -> T) -> R<T> {
    WORLDS.with(|ws| ws.borrow_mut().get_mut((h - 1) as usize).and_then(Option::as_mut).map(f)).ok_or_else(|| ager_core::Error(format!("Unknown world handle {h}")))
}
fn world(h: i32) -> R<V> { slot(h, |s| s.world.clone()) }
fn with_world(h: i32, f: impl FnOnce(&V) -> R<Option<String>>) -> i32 { status(world(h).and_then(|w| f(&w)).map(|t| { if let Some(t) = t { emit(t); } 0 })) }

#[unsafe(no_mangle)]
pub extern "C" fn ager_alloc(len: usize) -> *mut u8 { std::mem::ManuallyDrop::new(Vec::<u8>::with_capacity(len)).as_mut_ptr() }
/// SAFETY: `ptr`/`len` must come from `ager_alloc(len)`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ager_free(ptr: *mut u8, len: usize) { drop(unsafe { Vec::from_raw_parts(ptr, 0, len) }); }
#[unsafe(no_mangle)]
pub extern "C" fn ager_out_ptr() -> *const u8 { OUT.with(|o| o.borrow().as_ptr()) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_out_len() -> usize { OUT.with(|o| o.borrow().len()) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_version() -> i32 { emit(env!("CARGO_PKG_VERSION").into()); 0 }

/// `{"seed": n, "options": {...}}` → handle.
#[unsafe(no_mangle)]
pub extern "C" fn ager_create(ptr: *const u8, len: usize) -> i32 {
    status(parse(input(ptr, len)).and_then(|a| sim::create_world(&a.get("seed"), &a.get("options"))).map(store))
}
/// Raw world state (`JSON.stringify(world)` of a live JS world) → handle. The host already holds
/// this state, so later `ager_delta` calls report changes relative to it. Hosts verify the hash.
#[unsafe(no_mangle)]
pub extern "C" fn ager_adopt(ptr: *const u8, len: usize) -> i32 { status(parse(input(ptr, len)).map(|w| { let s = seen(&w, 0); store_seen(w, Some(s)) })) }
/// Save text → handle.
#[unsafe(no_mangle)]
pub extern "C" fn ager_load(ptr: *const u8, len: usize) -> i32 { status(sim::load_world(input(ptr, len)).map(store)) }
/// Replay text → verified world handle.
#[unsafe(no_mangle)]
pub extern "C" fn ager_replay(ptr: *const u8, len: usize) -> i32 { status(sim::play_replay(input(ptr, len)).map(store)) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_release(h: i32) -> i32 {
    WORLDS.with(|ws| { if let Some(s) = ws.borrow_mut().get_mut((h - 1) as usize) { *s = None; } });
    0
}
#[unsafe(no_mangle)]
pub extern "C" fn ager_command(h: i32, ptr: *const u8, len: usize) -> i32 { with_world(h, |w| Ok(Some(stringify(&sim::command(w, &parse(input(ptr, len))?)?)))) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_validate_command(h: i32, ptr: *const u8, len: usize) -> i32 { with_world(h, |w| Ok(Some(stringify(&sim::validate_command(w, &parse(input(ptr, len))?)?)))) }
/// `regional` is the `regionalEconomy` advance option (1 unless the host passes 0).
#[unsafe(no_mangle)]
pub extern "C" fn ager_advance(h: i32, days: f64, regional: i32) -> i32 { with_world(h, |w| sim::advance(w, days, regional != 0).map(|_| None)) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_step_event(h: i32) -> i32 { with_world(h, |w| Ok(Some(stringify(&sim::step_one_event(w)?)))) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_state(h: i32) -> i32 { with_world(h, |w| Ok(Some(stringify(w)))) }
/// Changes since the host's last view as `[[path, value]…]`; an empty path replaces the world.
#[unsafe(no_mangle)]
pub extern "C" fn ager_delta(h: i32) -> i32 {
    status(slot(h, |s| {
        let mut d = Delta { out: String::from("["), path: Vec::new() };
        match &mut s.seen { Some(seen) => { d.diff(&s.world, seen, 0); } None => { s.seen = Some(seen(&s.world, 0)); let text = stringify(&s.world); d.emit(&text); } }
        d.out.push(']'); emit(d.out); 0
    }))
}
#[unsafe(no_mangle)]
pub extern "C" fn ager_hash(h: i32) -> i32 { with_world(h, |w| sim::state_hash(w).map(Some)) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_validate(h: i32) -> i32 { with_world(h, |w| sim::validate_world(w).map(|_| None)) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_save(h: i32) -> i32 { with_world(h, |w| sim::save_world(w).map(Some)) }
#[unsafe(no_mangle)]
pub extern "C" fn ager_export_replay(h: i32) -> i32 { with_world(h, |w| sim::export_replay(w).map(Some)) }
