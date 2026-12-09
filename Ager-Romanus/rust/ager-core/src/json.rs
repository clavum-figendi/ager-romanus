//! JSON.parse / JSON.stringify, canonical serialisation and the kernel fingerprints.
use crate::value::{num_to_string, Error, R, V};
use std::fmt::Write;

pub fn quote(s: &str, out: &mut String) {
    if s.bytes().all(|b| b >= 0x20 && b != b'"' && b != b'\\') { out.reserve(s.len() + 2); out.push('"'); out.push_str(s); out.push('"'); return; }
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""), '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"), '\r' => out.push_str("\\r"), '\t' => out.push_str("\\t"),
            '\u{8}' => out.push_str("\\b"), '\u{c}' => out.push_str("\\f"),
            c if (c as u32) < 0x20 => { let _ = write!(out, "\\u{:04x}", c as u32); }
            c => out.push(c),
        }
    }
    out.push('"');
}
pub fn quoted(s: &str) -> String { let mut o = String::with_capacity(s.len() + 2); quote(s, &mut o); o }

/// Number text as `String(n)`, with an allocation-free path for safe integers (nearly all state).
#[inline]
fn push_num(n: f64, out: &mut String) {
    if n.fract() != 0.0 || n.abs() >= 9007199254740992.0 { out.push_str(&num_to_string(n)); return; }
    let (mut u, mut buf, mut i) = ((n as i64).unsigned_abs(), [0u8; 20], 20);
    loop { i -= 1; buf[i] = b'0' + (u % 10) as u8; u /= 10; if u == 0 { break; } }
    if n < 0.0 { i -= 1; buf[i] = b'-'; }
    // SAFETY: ASCII digits and sign only.
    out.push_str(unsafe { std::str::from_utf8_unchecked(&buf[i..]) });
}
fn num(n: f64, out: &mut String) { if n.is_finite() { push_num(n, out) } else { out.push_str("null") } }

/// `JSON.stringify(v)` (undefined properties omitted, undefined in arrays → null).
pub fn stringify(v: &V) -> String { let mut o = String::new(); write_json(v, &mut o, None, 0); o }
/// `JSON.stringify(v,null,indent)`
pub fn stringify_pretty(v: &V, indent: usize) -> String { let mut o = String::new(); write_json(v, &mut o, Some(indent), 0); o }

fn newline(out: &mut String, indent: Option<usize>, depth: usize) { if let Some(n) = indent { out.push('\n'); out.extend(std::iter::repeat_n(' ', n * depth)); } }
fn write_json(v: &V, out: &mut String, indent: Option<usize>, depth: usize) {
    match v {
        V::Undef | V::Null => out.push_str("null"),
        V::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        V::Num(n) => num(*n, out),
        V::Str(s) => quote(s, out),
        V::Arr(a) => {
            let a = a.borrow();
            if a.is_empty() { out.push_str("[]"); return; }
            out.push('[');
            for (i, x) in a.iter().enumerate() { if i > 0 { out.push(',') } newline(out, indent, depth + 1); write_json(x, out, indent, depth + 1) }
            newline(out, indent, depth); out.push(']');
        }
        V::Obj(o) => {
            let o = o.borrow(); let mut first = true;
            out.push('{');
            for (k, x) in o.entries.iter().filter(|(_, x)| !x.is_undef()) {
                if !first { out.push(',') } first = false;
                newline(out, indent, depth + 1); quote(k, out); out.push(':'); if indent.is_some() { out.push(' ') } write_json(x, out, indent, depth + 1);
            }
            if !first { newline(out, indent, depth) } out.push('}');
        }
    }
}

/// Kernel `canonical`: sorted keys, safe integers only, no undefined.
pub fn canonical(v: &V) -> R<String> { let mut o = String::new(); write_canonical(v, &mut o)?; Ok(o) }
fn write_canonical(v: &V, out: &mut String) -> R<()> {
    match v {
        V::Null => out.push_str("null"),
        V::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        V::Str(s) => quote(s, out),
        V::Num(n) => { if !v.is_safe_int() { return Err(Error("Authority numbers must be safe integers".into())); } push_num(*n, out) }
        V::Arr(a) => { out.push('['); for (i, x) in a.borrow().iter().enumerate() { if i > 0 { out.push(',') } write_canonical(x, out)? } out.push(']') }
        V::Obj(o) => {
            let o = o.borrow();
            let mut keys: Vec<usize> = (0..o.entries.len()).collect();
            keys.sort_by(|&a, &b| crate::value::utf16_cmp(&o.entries[a].0, &o.entries[b].0));
            out.push('{');
            for (i, &k) in keys.iter().enumerate() { if i > 0 { out.push(',') } quote(&o.entries[k].0, out); out.push(':'); write_canonical(&o.entries[k].1, out)? }
            out.push('}');
        }
        V::Undef => return Err(Error("Unsupported state value".into())),
    }
    Ok(())
}
/// Two independent FNV-like lanes over UTF-16 code units of the canonical text.
pub fn canonical_hash(v: &V) -> R<String> { Ok(hash_text(&canonical(v)?)) }
pub fn hash_text(text: &str) -> String {
    let (mut a, mut b) = (2166136261u32, 2246822519u32);
    let mut step = |c: u32| { a = (a ^ c).wrapping_mul(16777619); b = (b ^ c).wrapping_mul(3266489917); };
    if text.is_ascii() { for &c in text.as_bytes() { step(c as u32) } } else { for c in text.encode_utf16() { step(c as u32) } }
    format!("{a:08x}{b:08x}")
}
/// `keyedRandom(seed,...keys)`: FNV over `JSON.stringify([seed,...keys])` then a murmur-style finaliser.
pub fn keyed_random(parts: &[V]) -> u32 {
    let mut text = String::with_capacity(48);
    text.push('[');
    for (i, p) in parts.iter().enumerate() { if i > 0 { text.push(',') } write_json(p, &mut text, None, 0) }
    text.push(']');
    let mut h = 2166136261u32;
    if text.is_ascii() { for &c in text.as_bytes() { h = (h ^ c as u32).wrapping_mul(16777619) } } else { for c in text.encode_utf16() { h = (h ^ c as u32).wrapping_mul(16777619) } }
    h ^= h >> 16; h = h.wrapping_mul(0x7feb352d); h ^= h >> 15; h = h.wrapping_mul(0x846ca68b); h ^= h >> 16;
    h
}

/// `JSON.parse`
pub fn parse(text: &str) -> R<V> {
    let mut p = Parser { b: text.as_bytes(), i: 0, s: text };
    p.ws(); let v = p.value(0)?; p.ws();
    if p.i != p.b.len() { return Err(p.err()); }
    Ok(v)
}
struct Parser<'a> { b: &'a [u8], i: usize, s: &'a str }
impl Parser<'_> {
    fn err(&self) -> Error { Error(format!("Unexpected token in JSON at position {}", self.i)) }
    fn ws(&mut self) { while self.i < self.b.len() && matches!(self.b[self.i], b' ' | b'\t' | b'\n' | b'\r') { self.i += 1 } }
    fn eat(&mut self, lit: &str) -> R<()> { if self.s[self.i..].starts_with(lit) { self.i += lit.len(); Ok(()) } else { Err(self.err()) } }
    fn value(&mut self, depth: usize) -> R<V> {
        if depth > 512 { return Err(Error("JSON nesting too deep".into())); }
        match self.b.get(self.i).copied() {
            Some(b'{') => {
                self.i += 1; let o = V::obj(); self.ws();
                if self.b.get(self.i) == Some(&b'}') { self.i += 1; return Ok(o); }
                loop {
                    self.ws(); if self.b.get(self.i) != Some(&b'"') { return Err(self.err()); }
                    let k = self.string()?; self.ws(); self.eat(":")?; self.ws();
                    let v = self.value(depth + 1)?; o.set(&k, v); self.ws();
                    match self.b.get(self.i) { Some(b',') => self.i += 1, Some(b'}') => { self.i += 1; return Ok(o) } _ => return Err(self.err()) }
                }
            }
            Some(b'[') => {
                self.i += 1; let mut items = Vec::new(); self.ws();
                if self.b.get(self.i) == Some(&b']') { self.i += 1; return Ok(V::arr(items)); }
                loop {
                    self.ws(); items.push(self.value(depth + 1)?); self.ws();
                    match self.b.get(self.i) { Some(b',') => self.i += 1, Some(b']') => { self.i += 1; return Ok(V::arr(items)) } _ => return Err(self.err()) }
                }
            }
            Some(b'"') => Ok(V::Str(self.string()?.into())),
            Some(b't') => { self.eat("true")?; Ok(V::Bool(true)) }
            Some(b'f') => { self.eat("false")?; Ok(V::Bool(false)) }
            Some(b'n') => { self.eat("null")?; Ok(V::Null) }
            Some(c) if c == b'-' || c.is_ascii_digit() => {
                let start = self.i; if c == b'-' { self.i += 1 }
                let digits = |p: &mut Self| { let s = p.i; while p.i < p.b.len() && p.b[p.i].is_ascii_digit() { p.i += 1 } p.i > s };
                if self.b.get(self.i) == Some(&b'0') { self.i += 1 } else if !digits(self) { return Err(self.err()) }
                if self.b.get(self.i) == Some(&b'.') { self.i += 1; if !digits(self) { return Err(self.err()) } }
                if matches!(self.b.get(self.i), Some(b'e' | b'E')) { self.i += 1; if matches!(self.b.get(self.i), Some(b'+' | b'-')) { self.i += 1 } if !digits(self) { return Err(self.err()) } }
                self.s[start..self.i].parse::<f64>().map(V::Num).map_err(|_| self.err())
            }
            _ => Err(self.err()),
        }
    }
    fn hex4(&mut self) -> R<u32> {
        let h = self.s.get(self.i..self.i + 4).ok_or_else(|| self.err())?;
        let v = u32::from_str_radix(h, 16).map_err(|_| self.err())?; self.i += 4; Ok(v)
    }
    fn string(&mut self) -> R<String> {
        self.i += 1; let mut out = String::new();
        loop {
            let start = self.i;
            while self.i < self.b.len() && self.b[self.i] != b'"' && self.b[self.i] != b'\\' && self.b[self.i] >= 0x20 { self.i += 1 }
            out.push_str(&self.s[start..self.i]);
            match self.b.get(self.i) {
                Some(b'"') => { self.i += 1; return Ok(out) }
                Some(b'\\') => {
                    self.i += 1; let c = *self.b.get(self.i).ok_or_else(|| self.err())?; self.i += 1;
                    match c {
                        b'"' => out.push('"'), b'\\' => out.push('\\'), b'/' => out.push('/'), b'b' => out.push('\u{8}'), b'f' => out.push('\u{c}'),
                        b'n' => out.push('\n'), b'r' => out.push('\r'), b't' => out.push('\t'),
                        b'u' => {
                            let mut cp = self.hex4()?;
                            if (0xD800..0xDC00).contains(&cp) && self.s[self.i..].starts_with("\\u") {
                                let save = self.i; self.i += 2; let lo = self.hex4()?;
                                if (0xDC00..0xE000).contains(&lo) { cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00) } else { self.i = save }
                            }
                            out.push(char::from_u32(cp).unwrap_or('\u{FFFD}'));
                        }
                        _ => return Err(self.err()),
                    }
                }
                _ => return Err(self.err()),
            }
        }
    }
}
