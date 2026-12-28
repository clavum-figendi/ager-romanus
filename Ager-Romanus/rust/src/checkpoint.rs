//! Streaming Latin-1 LZW. The encoder indexes transitions by open addressing.
//! The decoder walks those same prefix links backwards into the output slice.
const LIMIT: usize = 32768;
const CHUNK: usize = 8192;
const BASE: u16 = 32;
struct Codec {
    input: [u16; CHUNK],
    output: [u16; LIMIT + CHUNK],
    slots: [u16; LIMIT * 2],
    links: [u32; LIMIT],
    next: usize,
    previous: u16,
    first: u16,
    consumed: usize,
}
const EMPTY: u16 = u16::MAX;
impl Codec {
    const fn new() -> Self {
        Self {
            input: [0; CHUNK],
            output: [0; LIMIT + CHUNK],
            slots: [0; LIMIT * 2],
            links: [0; LIMIT],
            next: 0,
            previous: 0,
            first: 0,
            consumed: 0,
        }
    }
    fn clear(&mut self) {
        self.next = 256;
        self.slots.fill(0);
    }
    fn encode(&mut self, n: usize, last: bool) -> usize {
        let mut used = 0;
        for i in 0..n {
            let byte = self.input[i];
            if self.previous != EMPTY {
                let key = ((self.previous as u32) << 8) | byte as u32;
                let mut slot = (key.wrapping_mul(2654435761) >> 16) as usize;
                while self.slots[slot] != 0 && self.links[self.slots[slot] as usize] != key {
                    slot = (slot + 1) & 65535;
                }
                if self.slots[slot] != 0 {
                    self.previous = self.slots[slot];
                    continue;
                }
                self.output[used] = self.previous + BASE;
                used += 1;
                if self.next < LIMIT {
                    self.links[self.next] = key;
                    self.slots[slot] = self.next as u16;
                    self.next += 1;
                } else {
                    self.clear();
                }
            }
            self.previous = byte;
        }
        if last && self.previous != EMPTY {
            self.output[used] = self.previous + BASE;
            used += 1;
        }
        self.consumed = n;
        used
    }
    fn decode(&mut self, n: usize, offset: usize) -> i32 {
        let mut used = 0;
        self.consumed = 0;
        for &word in &self.input[offset..offset + n] {
            if used >= CHUNK {
                break;
            }
            let code = word.wrapping_sub(BASE);
            if code as usize > self.next
                || code as usize >= LIMIT
                || (self.previous == EMPTY && code >= 256)
            {
                return -1;
            }
            let start = used;
            let mut cursor = code;
            // The encoder can emit the phrase being defined: previous + its first byte.
            if code as usize == self.next {
                self.output[used] = self.first;
                used += 1;
                cursor = self.previous;
            }
            while cursor >= 256 {
                let link = self.links[cursor as usize];
                self.output[used] = (link & 255) as u16;
                used += 1;
                cursor = (link >> 8) as u16;
            }
            self.output[used] = cursor;
            used += 1;
            self.output[start..used].reverse();
            if self.previous != EMPTY {
                if self.next < LIMIT {
                    self.links[self.next] = ((self.previous as u32) << 8) | cursor as u32;
                    self.next += 1;
                } else {
                    self.next = 256;
                }
            }
            self.previous = code;
            self.first = cursor;
            self.consumed += 1;
        }
        used as i32
    }
}
thread_local! {static CODEC:std::cell::RefCell<Codec>=const{std::cell::RefCell::new(Codec::new())};}
#[unsafe(no_mangle)]
pub fn begin_pack(encode: bool) -> *mut u16 {
    CODEC.with_borrow_mut(|c| {
        c.previous = EMPTY;
        c.next = 256;
        if encode {
            c.clear();
        }
        c.input.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn output() -> *const u16 {
    CODEC.with_borrow(|c| c.output.as_ptr())
}
#[unsafe(no_mangle)]
pub fn consumed() -> usize {
    CODEC.with_borrow(|c| c.consumed)
}
#[unsafe(no_mangle)]
pub fn convert(n: usize, encode: bool, last: bool, offset: usize) -> i32 {
    CODEC.with_borrow_mut(|c| {
        if encode {
            c.encode(n, last) as i32
        } else {
            c.decode(n, offset)
        }
    })
}
