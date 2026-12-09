//! JavaScript-compatible value model. State is a shared object graph exactly like the JS core
//! (aliasing included), numbers are IEEE doubles, and object keys follow ECMAScript ordering
//! (array-index keys ascending, then insertion order), so saves and hashes are byte-identical.
use std::cell::RefCell;
use std::fmt;
use std::rc::Rc;

#[derive(Debug, Clone, PartialEq)]
pub struct Error(pub String);
impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result { f.write_str(&self.0) }
}
impl std::error::Error for Error {}
pub type R<T> = Result<T, Error>;

#[macro_export]
macro_rules! throw { ($($t:tt)*) => { return Err($crate::value::Error(format!($($t)*))) }; }

pub type Key = Rc<str>;
#[derive(Default, Debug)]
pub struct Obj { pub entries: Vec<(Key, V)> }

#[derive(Clone, Default)]
pub enum V {
    #[default]
    Undef,
    Null,
    Bool(bool),
    Num(f64),
    Str(Rc<str>),
    Arr(Rc<RefCell<Vec<V>>>),
    Obj(Rc<RefCell<Obj>>),
}
use V::*;

/// Canonical array index per ECMAScript (0 ..= 2^32-2, no leading zeros).
pub fn array_index(k: &str) -> Option<u32> {
    let b = k.as_bytes();
    if b.is_empty() || b.len() > 10 || (b.len() > 1 && b[0] == b'0') || !b.iter().all(u8::is_ascii_digit) { return None; }
    let n: u64 = k.parse().ok()?;
    (n < 4294967295).then_some(n as u32)
}

/// Key equality with cheap rejects (length, first byte) before comparing bytes: most probes miss.
#[inline(always)]
fn key_eq(a: &str, b: &str) -> bool {
    let (a, b) = (a.as_bytes(), b.as_bytes());
    let n = a.len();
    if n != b.len() { return false; }
    if a.as_ptr() == b.as_ptr() { return true; }
    // Word-wise inline comparison: keys are short identifiers, a libc call costs more than the work.
    let mut i = 0;
    while i + 8 <= n { if u64::from_ne_bytes(a[i..i + 8].try_into().unwrap()) != u64::from_ne_bytes(b[i..i + 8].try_into().unwrap()) { return false; } i += 8; }
    while i < n { if a[i] != b[i] { return false; } i += 1; }
    true
}
thread_local! {
    /// Inline-cache analogue: last slot at which a key (by literal address) was found. Objects of one
    /// shape (tiles, cohorts, events…) share layouts, so most probes hit with a single comparison.
    static SLOTS: [std::cell::Cell<u16>; 4096] = const { [const { std::cell::Cell::new(0) }; 4096] };
}
impl Obj {
    #[inline]
    pub fn position(&self, k: &str) -> Option<usize> {
        let h = ((k.as_ptr() as u64 ^ k.len() as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15) >> 52) as usize;
        let slot = SLOTS.with(|s| s[h].get()) as usize;
        if let Some((x, _)) = self.entries.get(slot) { if key_eq(x, k) { return Some(slot); } }
        let i = self.entries.iter().position(|(x, _)| key_eq(x, k))?;
        if i < 65536 { SLOTS.with(|s| s[h].set(i as u16)); }
        Some(i)
    }
    #[inline]
    pub fn get(&self, k: &str) -> Option<&V> { self.position(k).map(|i| &self.entries[i].1) }
    /// Lookup with a call-site inline cache (`ic!`): one comparison when the shape repeats.
    #[inline(always)]
    pub fn get_ic(&self, k: &str, slot: &std::sync::atomic::AtomicU16) -> Option<&V> {
        use std::sync::atomic::Ordering::Relaxed;
        let i = slot.load(Relaxed) as usize;
        if let Some((x, v)) = self.entries.get(i) { if key_eq(x, k) { return Some(v); } }
        let i = self.entries.iter().position(|(x, _)| key_eq(x, k))?;
        slot.store(i as u16, Relaxed);
        Some(&self.entries[i].1)
    }
    pub fn set(&mut self, k: &str, v: V) {
        if let Some(i) = self.position(k) { self.entries[i].1 = v; return; }
        match array_index(k) {
            None => self.entries.push((k.into(), v)),
            Some(n) => {
                let at = self.entries.iter().position(|(x, _)| array_index(x).is_none_or(|m| m > n)).unwrap_or(self.entries.len());
                self.entries.insert(at, (k.into(), v));
            }
        }
    }
    /// `o[k]` as a number (NaN when absent), without cloning.
    #[inline]
    pub fn num(&self, k: &str) -> f64 { self.get(k).map_or(f64::NAN, V::n) }
    /// Run `f` on the nested record `o[k]`, if it is one.
    #[inline]
    pub fn sub<T>(&self, k: &str, f: impl FnOnce(&Obj) -> T) -> Option<T> { match self.get(k) { Some(Obj(o)) => Some(f(&o.borrow())), _ => None } }
    /// Append a key known to be absent (fresh literals); array-index keys keep ECMAScript order.
    #[inline]
    pub fn push_new(&mut self, k: &str, v: V) { if array_index(k).is_some() { self.set(k, v) } else { self.entries.push((k.into(), v)) } }
    pub fn remove(&mut self, k: &str) -> Option<V> { self.position(k).map(|i| self.entries.remove(i).1) }
}

impl fmt::Debug for V {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result { f.write_str(&crate::json::stringify(self)) }
}

impl From<f64> for V { fn from(n: f64) -> V { Num(n) } }
impl From<i64> for V { fn from(n: i64) -> V { Num(n as f64) } }
impl From<i32> for V { fn from(n: i32) -> V { Num(n as f64) } }
impl From<u32> for V { fn from(n: u32) -> V { Num(n as f64) } }
impl From<usize> for V { fn from(n: usize) -> V { Num(n as f64) } }
impl From<bool> for V { fn from(b: bool) -> V { Bool(b) } }
impl From<&str> for V { fn from(s: &str) -> V { Str(s.into()) } }
impl From<String> for V { fn from(s: String) -> V { Str(s.into()) } }
impl From<Rc<str>> for V { fn from(s: Rc<str>) -> V { Str(s) } }
impl From<&Rc<str>> for V { fn from(s: &Rc<str>) -> V { Str(s.clone()) } }
impl From<&V> for V { fn from(v: &V) -> V { v.clone() } }
impl From<Vec<V>> for V { fn from(v: Vec<V>) -> V { V::arr(v) } }
impl<T: Into<V>> From<Option<T>> for V { fn from(v: Option<T>) -> V { v.map_or(Undef, Into::into) } }

/// `obj!{"a" => 1, "b" => x}` builds a fresh object (keys in literal order).
#[macro_export]
macro_rules! obj {
    () => { $crate::value::V::obj() };
    ($($k:expr => $v:expr),+ $(,)?) => {{ let o = $crate::value::V::obj(); $( o.push_new($k, $v); )+ o }};
}
/// `ic!(obj, "key")`: `obj.get_ic("key")` with a per-call-site slot (hot scans over same-shaped records).
#[macro_export]
macro_rules! ic { ($o:expr, $k:literal) => {{ static SLOT: std::sync::atomic::AtomicU16 = std::sync::atomic::AtomicU16::new(0); $o.get_ic($k, &SLOT) }}; }
/// `arr![a, b]` builds a fresh array.
#[macro_export]
macro_rules! arr {
    () => { $crate::value::V::arr(Vec::new()) };
    ($($v:expr),+ $(,)?) => { $crate::value::V::arr(vec![$($crate::value::V::from($v)),+]) };
}

impl V {
    pub fn obj() -> V { Obj(Rc::new(RefCell::new(Obj::default()))) }
    pub fn arr(v: Vec<V>) -> V { Arr(Rc::new(RefCell::new(v))) }
    pub fn str(s: &str) -> V { Str(s.into()) }
    pub fn from_entries<I: IntoIterator<Item = (K, V)>, K: AsRef<str>>(it: I) -> V {
        let o = V::obj(); for (k, v) in it { o.set(k.as_ref(), v); } o
    }

    // ---- type tests ----
    pub fn is_undef(&self) -> bool { matches!(self, Undef) }
    pub fn is_nullish(&self) -> bool { matches!(self, Undef | Null) }
    pub fn is_null(&self) -> bool { matches!(self, Null) }
    pub fn is_num(&self) -> bool { matches!(self, Num(_)) }
    pub fn is_str(&self) -> bool { matches!(self, Str(_)) }
    pub fn is_bool(&self) -> bool { matches!(self, Bool(_)) }
    pub fn is_arr(&self) -> bool { matches!(self, Arr(_)) }
    /// `typeof v==='object' && v && !Array.isArray(v)`
    pub fn is_obj(&self) -> bool { matches!(self, Obj(_)) }
    /// `typeof v==='object' && v!==null` (objects and arrays)
    pub fn is_object_like(&self) -> bool { matches!(self, Obj(_) | Arr(_)) }
    pub fn type_of(&self) -> &'static str {
        match self { Undef => "undefined", Null | Arr(_) | Obj(_) => "object", Bool(_) => "boolean", Num(_) => "number", Str(_) => "string" }
    }
    pub fn truthy(&self) -> bool {
        match self { Undef | Null => false, Bool(b) => *b, Num(n) => *n != 0.0 && !n.is_nan(), Str(s) => !s.is_empty(), _ => true }
    }
    /// `Number.isSafeInteger`
    pub fn is_safe_int(&self) -> bool { matches!(self, Num(n) if n.fract() == 0.0 && n.abs() <= 9007199254740991.0) }
    /// `Number.isSafeInteger(v) && v>=min && v<=max`
    pub fn int_in(&self, min: f64, max: f64) -> bool { self.is_safe_int() && self.n() >= min && self.n() <= max }

    // ---- coercions ----
    /// `Number(v)` / unary plus.
    pub fn n(&self) -> f64 {
        match self {
            Num(n) => *n, Bool(b) => *b as u8 as f64, Null => 0.0, Undef => f64::NAN,
            Str(s) => { let t = s.trim(); if t.is_empty() { 0.0 } else { t.parse().unwrap_or(f64::NAN) } }
            Arr(a) => { let a = a.borrow(); match a.len() { 0 => 0.0, 1 => a[0].n(), _ => f64::NAN } }
            Obj(_) => f64::NAN,
        }
    }
    pub fn i(&self) -> i64 { self.n() as i64 }
    pub fn u(&self) -> usize { self.n() as usize }
    pub fn b(&self) -> bool { self.truthy() }
    /// `String(v)`
    pub fn s(&self) -> Rc<str> {
        match self { Str(s) => s.clone(), _ => self.to_js_string().into() }
    }
    pub fn to_js_string(&self) -> String {
        match self {
            Undef => "undefined".into(), Null => "null".into(), Bool(b) => b.to_string(), Num(n) => num_to_string(*n),
            Str(s) => s.to_string(),
            Arr(a) => a.borrow().iter().map(|x| if x.is_nullish() { String::new() } else { x.to_js_string() }).collect::<Vec<_>>().join(","),
            Obj(_) => "[object Object]".into(),
        }
    }
    pub fn as_str(&self) -> &str { match self { Str(s) => s, _ => "" } }
    pub fn str_eq(&self, s: &str) -> bool { matches!(self, Str(x) if &**x == s) }

    // ---- identity / equality ----
    /// `===`
    pub fn same(&self, o: &V) -> bool {
        match (self, o) {
            (Undef, Undef) | (Null, Null) => true,
            (Bool(a), Bool(b)) => a == b,
            (Num(a), Num(b)) => a == b,
            (Str(a), Str(b)) => a == b,
            (Arr(a), Arr(b)) => Rc::ptr_eq(a, b),
            (Obj(a), Obj(b)) => Rc::ptr_eq(a, b),
            _ => false,
        }
    }
    /// SameValueZero (`includes`, `Set`, `Map`).
    pub fn same_zero(&self, o: &V) -> bool {
        match (self, o) { (Num(a), Num(b)) if a.is_nan() && b.is_nan() => true, _ => self.same(o) }
    }

    // ---- property access ----
    /// `v[k]` (undefined when absent or not an object; arrays accept index strings and `length`).
    pub fn get(&self, k: &str) -> V {
        match self {
            Obj(o) => o.borrow().get(k).cloned().unwrap_or(Undef),
            Arr(a) => {
                if k == "length" { return Num(a.borrow().len() as f64); }
                array_index(k).and_then(|i| a.borrow().get(i as usize).cloned()).unwrap_or(Undef)
            }
            Str(s) if k == "length" => Num(js_len(s) as f64),
            _ => Undef,
        }
    }
    /// `v?.a?.b?.c`
    pub fn path(&self, keys: &[&str]) -> V {
        let mut v = self.clone();
        for k in keys { v = v.get(k); if v.is_undef() { break; } }
        v
    }
    /// `v[k]` with a value key (numbers index arrays).
    pub fn getv(&self, k: &V) -> V {
        match (self, k) {
            (Arr(a), Num(n)) => if *n >= 0.0 && n.fract() == 0.0 { a.borrow().get(*n as usize).cloned().unwrap_or(Undef) } else { Undef },
            _ => self.get(&k.s()),
        }
    }
    pub fn at(&self, i: usize) -> V { match self { Arr(a) => a.borrow().get(i).cloned().unwrap_or(Undef), _ => self.get(&i.to_string()) } }
    /// `Array.prototype.at` (negative from end).
    pub fn at_rel(&self, i: i64) -> V { let n = self.len() as i64; let j = if i < 0 { n + i } else { i }; if j < 0 || j >= n { Undef } else { self.at(j as usize) } }
    pub fn last(&self) -> V { self.at_rel(-1) }
    /// `Object.hasOwn`
    pub fn has(&self, k: &str) -> bool {
        match self { Obj(o) => o.borrow().position(k).is_some(), Arr(a) => array_index(k).is_some_and(|i| (i as usize) < a.borrow().len()), _ => false }
    }
    pub fn push_new<T: Into<V>>(&self, k: &str, v: T) { if let Obj(o) = self { o.borrow_mut().push_new(k, v.into()) } }
    pub fn set<T: Into<V>>(&self, k: &str, v: T) {
        match self {
            Obj(o) => o.borrow_mut().set(k, v.into()),
            Arr(a) => if let Some(i) = array_index(k) { let v = v.into(); let mut a = a.borrow_mut(); let i = i as usize; if i >= a.len() { a.resize(i + 1, Undef); } a[i] = v; } else if k == "length" { a.borrow_mut().truncate(v.into().n() as usize) },
            _ => {}
        }
    }
    pub fn setv<T: Into<V>>(&self, k: &V, v: T) { match (self, k) { (Arr(_), Num(n)) => self.set_at(*n as usize, v), _ => self.set(&k.s(), v) } }
    pub fn set_at<T: Into<V>>(&self, i: usize, v: T) {
        if let Arr(a) = self { let v = v.into(); let mut a = a.borrow_mut(); if i >= a.len() { a.resize(i + 1, Undef); } a[i] = v; } else { self.set(&i.to_string(), v) }
    }
    /// `delete v[k]`
    pub fn delete(&self, k: &str) -> V { match self { Obj(o) => o.borrow_mut().remove(k).unwrap_or(Undef), _ => Undef } }
    /// `v[k]=(v[k]??0)+d` returning the new value (JS `+=` on numbers).
    pub fn add(&self, k: &str, d: f64) -> f64 { let n = self.get(k).n() + d; self.set(k, n); n }
    /// `v[k]=(v[k]||0)+d`
    pub fn add_or0(&self, k: &str, d: f64) -> f64 { let c = self.get(k); let n = if c.truthy() { c.n() } else { 0.0 } + d; self.set(k, n); n }

    // ---- collections ----
    pub fn len(&self) -> usize {
        match self { Arr(a) => a.borrow().len(), Obj(o) => o.borrow().entries.len(), Str(s) => js_len(s), _ => 0 }
    }
    pub fn is_empty(&self) -> bool { self.len() == 0 }
    pub fn push<T: Into<V>>(&self, v: T) -> usize { if let Arr(a) = self { let mut a = a.borrow_mut(); a.push(v.into()); a.len() } else { 0 } }
    pub fn pop(&self) -> V { if let Arr(a) = self { a.borrow_mut().pop().unwrap_or(Undef) } else { Undef } }
    pub fn shift(&self) -> V { if let Arr(a) = self { let mut a = a.borrow_mut(); if a.is_empty() { Undef } else { a.remove(0) } } else { Undef } }
    pub fn unshift<T: Into<V>>(&self, v: T) { if let Arr(a) = self { a.borrow_mut().insert(0, v.into()) } }
    /// Snapshot of array elements (cheap Rc clones) — JS iteration semantics for arrays mutated in loops differ only where noted by callers.
    /// Borrow the record behind this value without cloning fields (None for non-records).
    #[inline]
    pub fn with<T>(&self, f: impl FnOnce(&Obj) -> T) -> Option<T> { if let Obj(o) = self { Some(f(&o.borrow())) } else { None } }
    /// Visit array elements in place (read-only scans: the callback must not grow or shrink this array).
    #[inline]
    pub fn each(&self, mut f: impl FnMut(&V)) { if let Arr(a) = self { for v in a.borrow().iter() { f(v) } } }
    pub fn items(&self) -> Vec<V> { match self { Arr(a) => a.borrow().clone(), _ => Vec::new() } }
    pub fn keys(&self) -> Vec<Key> {
        match self { Obj(o) => o.borrow().entries.iter().map(|(k, _)| k.clone()).collect(), Arr(a) => (0..a.borrow().len()).map(|i| i.to_string().into()).collect(), _ => Vec::new() }
    }
    pub fn values(&self) -> Vec<V> { match self { Obj(o) => o.borrow().entries.iter().map(|(_, v)| v.clone()).collect(), Arr(_) => self.items(), _ => Vec::new() } }
    pub fn entries(&self) -> Vec<(Key, V)> {
        match self { Obj(o) => o.borrow().entries.clone(), Arr(a) => a.borrow().iter().enumerate().map(|(i, v)| (i.to_string().into(), v.clone())).collect(), _ => Vec::new() }
    }
    pub fn includes(&self, x: &V) -> bool {
        match self { Arr(a) => a.borrow().iter().any(|v| v.same_zero(x)), Str(s) => s.contains(x.as_str()), _ => false }
    }
    pub fn includes_str(&self, x: &str) -> bool { match self { Arr(a) => a.borrow().iter().any(|v| v.str_eq(x)), Str(s) => s.contains(x), _ => false } }
    pub fn index_of(&self, x: &V) -> i64 { match self { Arr(a) => a.borrow().iter().position(|v| v.same(x)).map_or(-1, |i| i as i64), _ => -1 } }
    pub fn find(&self, mut f: impl FnMut(&V) -> bool) -> V { match self { Arr(a) => { for v in a.borrow().clone() { if f(&v) { return v; } } Undef } _ => Undef } }
    pub fn find_index(&self, mut f: impl FnMut(&V) -> bool) -> i64 { self.items().iter().position(|v| f(v)).map_or(-1, |i| i as i64) }
    pub fn some(&self, mut f: impl FnMut(&V) -> bool) -> bool { self.items().iter().any(|v| f(v)) }
    pub fn every(&self, mut f: impl FnMut(&V) -> bool) -> bool { self.items().iter().all(|v| f(v)) }
    pub fn filter(&self, mut f: impl FnMut(&V) -> bool) -> V { V::arr(self.items().into_iter().filter(|v| f(v)).collect()) }
    pub fn map(&self, f: impl FnMut(V) -> V) -> V { V::arr(self.items().into_iter().map(f).collect()) }
    pub fn count(&self, mut f: impl FnMut(&V) -> bool) -> usize { match self { Arr(a) => a.borrow().iter().filter(|v| f(v)).count(), _ => 0 } }
    pub fn sum(&self, mut f: impl FnMut(&V) -> f64) -> f64 { match self { Arr(a) => a.borrow().iter().fold(0.0, |s, v| s + f(v)), _ => 0.0 } }
    /// `slice(start,end)` with JS negative semantics.
    pub fn slice(&self, start: i64, end: Option<i64>) -> V {
        let items = self.items(); let n = items.len() as i64;
        let norm = |x: i64| if x < 0 { (n + x).max(0) } else { x.min(n) };
        let (s, e) = (norm(start), norm(end.unwrap_or(n)));
        V::arr(if s < e { items[s as usize..e as usize].to_vec() } else { Vec::new() })
    }
    /// `splice(start, count, ...items)` returning removed elements.
    pub fn splice(&self, start: i64, count: usize, insert: Vec<V>) -> V {
        if let Arr(a) = self {
            let mut a = a.borrow_mut(); let n = a.len() as i64;
            let s = if start < 0 { (n + start).max(0) } else { start.min(n) } as usize;
            let e = (s + count).min(a.len());
            V::arr(a.splice(s..e, insert).collect())
        } else { V::arr(Vec::new()) }
    }
    pub fn concat(&self, o: &V) -> V { let mut v = self.items(); if o.is_arr() { v.extend(o.items()) } else { v.push(o.clone()) } V::arr(v) }
    /// Stable in-place sort with a JS comparator.
    pub fn sort_by(&self, mut f: impl FnMut(&V, &V) -> f64) -> V {
        if let Arr(a) = self {
            let mut items = a.borrow().clone();
            items.sort_by(|x, y| ord(f(x, y)));
            *a.borrow_mut() = items;
        }
        self.clone()
    }
    /// `sort()` without comparator: string comparison by UTF-16 code units, undefined last.
    pub fn sort_default(&self) -> V {
        self.sort_by(|a, b| match (a.is_undef(), b.is_undef()) {
            (true, true) => 0.0, (true, false) => 1.0, (false, true) => -1.0,
            _ => { let (x, y) = (a.s(), b.s()); utf16_cmp(&x, &y) as i8 as f64 }
        })
    }
    pub fn reverse(&self) -> V { if let Arr(a) = self { a.borrow_mut().reverse(); } self.clone() }
    pub fn join(&self, sep: &str) -> String { self.items().iter().map(|v| if v.is_nullish() { String::new() } else { v.to_js_string() }).collect::<Vec<_>>().join(sep) }

    /// `structuredClone` / JSON round-trip deep copy (drops `undefined` object properties like JSON).
    pub fn deep_clone(&self) -> V {
        match self {
            Arr(a) => V::arr(a.borrow().iter().map(V::deep_clone).collect()),
            Obj(o) => { let o = o.borrow(); Obj(Rc::new(RefCell::new(crate::value::Obj { entries: o.entries.iter().map(|(k, v)| (k.clone(), v.deep_clone())).collect() }))) }
            _ => self.clone(),
        }
    }
    /// `{...a}` shallow copy.
    pub fn shallow(&self) -> V {
        match self { Obj(o) => Obj(Rc::new(RefCell::new(crate::value::Obj { entries: o.borrow().entries.clone() }))), Arr(a) => V::arr(a.borrow().clone()), _ => V::obj() }
    }
    /// `Object.assign(this, src)` returning this.
    pub fn assign(&self, src: &V) -> V { for (k, v) in src.entries() { self.set(&k, v); } self.clone() }
    /// `{...self, ...src}`
    pub fn merged(&self, src: &V) -> V { self.shallow().assign(src) }
    pub fn ptr_id(&self) -> usize { match self { Arr(a) => Rc::as_ptr(a) as *const u8 as usize, Obj(o) => Rc::as_ptr(o) as *const u8 as usize, _ => 0 } }
}

/// JS comparator result → Ordering (NaN and 0 are Equal).
pub fn ord(x: f64) -> std::cmp::Ordering { if x < 0.0 { std::cmp::Ordering::Less } else if x > 0.0 { std::cmp::Ordering::Greater } else { std::cmp::Ordering::Equal } }
/// UTF-16 length (`string.length`).
pub fn js_len(s: &str) -> usize { if s.is_ascii() { s.len() } else { s.encode_utf16().count() } }
/// UTF-16 code-unit order. UTF-8 byte order agrees up to the first differing byte when that byte is ASCII.
pub fn utf16_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    let (x, y) = (a.as_bytes(), b.as_bytes());
    match x.iter().zip(y).position(|(p, q)| p != q) {
        None => x.len().cmp(&y.len()),
        Some(i) if x[i] < 0x80 && y[i] < 0x80 => x[i].cmp(&y[i]),
        Some(_) => a.encode_utf16().cmp(b.encode_utf16()),
    }
}
/// FxHash: a fast, deterministic hasher for the core's internal string-keyed tables.
#[derive(Default, Clone, Copy)]
pub struct Fx(u64);
impl std::hash::Hasher for Fx {
    #[inline] fn finish(&self) -> u64 { self.0 }
    #[inline] fn write(&mut self, bytes: &[u8]) { for c in bytes.chunks(8) { let mut w = [0u8; 8]; w[..c.len()].copy_from_slice(c); self.0 = (self.0.rotate_left(5) ^ u64::from_le_bytes(w)).wrapping_mul(0x51_7c_c1_b7_27_22_0a_95); } }
    #[inline] fn write_u8(&mut self, i: u8) { self.0 = (self.0.rotate_left(5) ^ i as u64).wrapping_mul(0x51_7c_c1_b7_27_22_0a_95); }
    #[inline] fn write_usize(&mut self, i: usize) { self.0 = (self.0.rotate_left(5) ^ i as u64).wrapping_mul(0x51_7c_c1_b7_27_22_0a_95); }
}
pub type FxBuild = std::hash::BuildHasherDefault<Fx>;
pub type FxMap<K, T> = std::collections::HashMap<K, T, FxBuild>;
pub type FxSet<K> = std::collections::HashSet<K, FxBuild>;
/// `a<b` for strings, as a comparator value.
pub fn str_cmp(a: &str, b: &str) -> f64 { utf16_cmp(a, b) as i8 as f64 }
/// `localeCompare` for the ASCII identifiers used by the core (ICU root collation agrees on these).
pub fn locale_cmp(a: &str, b: &str) -> f64 {
    let fold = |s: &str| s.chars().map(|c| c.to_lowercase().next().unwrap_or(c)).collect::<String>();
    let (x, y) = (fold(a), fold(b));
    match x.cmp(&y) { std::cmp::Ordering::Equal => str_cmp(b, a), o => o as i8 as f64 }
}

/// ECMAScript Number::toString(10).
pub fn num_to_string(n: f64) -> String {
    if n.is_nan() { return "NaN".into(); }
    if n == 0.0 { return "0".into(); }
    if n.is_infinite() { return if n > 0.0 { "Infinity" } else { "-Infinity" }.into(); }
    if n.fract() == 0.0 && n.abs() < 1e21 { return format!("{}", n as i128); }
    // Shortest round-trip digits, then ECMAScript layout.
    let e = format!("{:e}", n.abs());
    let (mant, exp) = e.split_once('e').unwrap();
    let digits: String = mant.chars().filter(|c| *c != '.').collect();
    let k = digits.len() as i32;
    let point: i32 = exp.parse::<i32>().unwrap() + 1;
    let sign = if n < 0.0 { "-" } else { "" };
    let body = if k <= point && point <= 21 { format!("{}{}", digits, "0".repeat((point - k) as usize)) }
    else if 0 < point && point <= 21 { format!("{}.{}", &digits[..point as usize], &digits[point as usize..]) }
    else if -6 < point && point <= 0 { format!("0.{}{}", "0".repeat((-point) as usize), digits) }
    else {
        let ex = point - 1; let es = if ex >= 0 { format!("+{ex}") } else { ex.to_string() };
        if k == 1 { format!("{digits}e{es}") } else { format!("{}.{}e{}", &digits[..1], &digits[1..], es) }
    };
    format!("{sign}{body}")
}

// ---- JS Math ----
/// `Math.round` (ties toward +∞, exact for all doubles).
pub fn round(x: f64) -> f64 {
    if !x.is_finite() || x.fract() == 0.0 { return x; }
    let f = x.floor();
    let r = if x - f >= 0.5 { f + 1.0 } else { f };
    if r == 0.0 && x < 0.0 { -0.0 } else { r }
}
pub fn floor(x: f64) -> f64 { x.floor() }
pub fn ceil(x: f64) -> f64 { x.ceil() }
pub fn trunc(x: f64) -> f64 { x.trunc() }
/// `Math.max(a,b)` (NaN-propagating).
pub fn max(a: f64, b: f64) -> f64 { if a.is_nan() || b.is_nan() { f64::NAN } else if a == 0.0 && b == 0.0 { if a.is_sign_negative() { b } else { a } } else { a.max(b) } }
pub fn min(a: f64, b: f64) -> f64 { if a.is_nan() || b.is_nan() { f64::NAN } else if a == 0.0 && b == 0.0 { if a.is_sign_negative() { a } else { b } } else { a.min(b) } }
pub fn maxn(xs: &[f64]) -> f64 { xs.iter().fold(f64::NEG_INFINITY, |a, &b| max(a, b)) }
pub fn minn(xs: &[f64]) -> f64 { xs.iter().fold(f64::INFINITY, |a, &b| min(a, b)) }
pub fn clamp(x: f64, lo: f64, hi: f64) -> f64 { max(lo, min(hi, x)) }
/// `a % b` (JS remainder: sign of dividend).
pub fn rem(a: f64, b: f64) -> f64 { a % b }
pub fn sign(x: f64) -> f64 { if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { x } }
/// ToInt32 / ToUint32 for bit operations.
pub fn to_i32(x: f64) -> i32 { if !x.is_finite() { 0 } else { (x.trunc().rem_euclid(4294967296.0) as u32) as i32 } }
pub fn to_u32(x: f64) -> u32 { to_i32(x) as u32 }

// ---- terse accessors used throughout the port ----
impl V {
    /// `v[k]` as a number.
    #[inline] pub fn f(&self, k: &str) -> f64 { self.get(k).n() }
    /// `v[k]` truthiness.
    #[inline] pub fn t(&self, k: &str) -> bool { self.get(k).truthy() }
    /// `v[k]` as a string (empty when not a string).
    #[inline] pub fn sv(&self, k: &str) -> Rc<str> { match self.get(k) { Str(s) => s, _ => "".into() } }
    /// `v[k]===s`
    #[inline] pub fn is(&self, k: &str, s: &str) -> bool { self.get(k).str_eq(s) }
    /// `v[k]??d` numeric.
    #[inline] pub fn f_or(&self, k: &str, d: f64) -> f64 { let x = self.get(k); if x.is_nullish() { d } else { x.n() } }
    /// `v??d` numeric.
    #[inline] pub fn or_n(&self, d: f64) -> f64 { if self.is_nullish() { d } else { self.n() } }
    /// `v??d`
    #[inline] pub fn or(self, d: V) -> V { if self.is_nullish() { d } else { self } }
    /// `v||d`
    #[inline] pub fn or_falsy(self, d: V) -> V { if self.truthy() { self } else { d } }
}
pub const MAX_SAFE: f64 = 9007199254740991.0;
/// `Number.isSafeInteger(n)&&n>=min&&n<=max` on a value.
#[inline] pub fn int(v: &V, min: f64, max: f64) -> bool { v.int_in(min, max) }
/// Default JS `int(n)` helper bounds (0..=1e9).
#[inline] pub fn int0(v: &V) -> bool { v.int_in(0.0, 1e9) }
/// V8 `Math.hypot(a,b)`: max-scaled Kahan sum, then `sqrt(sum)*max`.
pub fn hypot(a: f64, b: f64) -> f64 {
    let (x, y) = (a.abs(), b.abs());
    if x.is_infinite() || y.is_infinite() { return f64::INFINITY; }
    if x.is_nan() || y.is_nan() { return f64::NAN; }
    let m = if x > y { x } else { y };
    if m == 0.0 { return 0.0; }
    let (mut sum, mut comp) = (0.0f64, 0.0f64);
    for v in [x, y] { let n = v / m; let summand = n * n - comp; let pre = sum + summand; comp = (pre - sum) - summand; sum = pre; }
    sum.sqrt() * m
}
