//! Stable binary event heap over live records. Read only the ordering key
//! of visited nodes. Moving an event transfers a reference, never its payload.
type Key = [f64; 4];

#[unsafe(no_mangle)]
pub fn compare_event(
    day: f64,
    phase: f64,
    priority: f64,
    seq: f64,
    d: f64,
    p: f64,
    r: f64,
    s: f64,
) -> f64 {
    for difference in [day - d, phase - p, priority - r] {
        if difference != 0. && !difference.is_nan() {
            return difference;
        }
    }
    seq - s
}

trait Storage {
    fn key(&self, slot: usize) -> Key;
    fn copy(&mut self, src: usize, dst: usize);
}

// The last item stays available at index n until the caller fills the
// returned hole. The same contract works for insertion and extraction.
fn sift(heap: &mut impl Storage, n: usize, insert: bool) -> usize {
    let last = heap.key(n);
    if insert {
        let mut i = n;
        while i > 0 {
            let parent = (i - 1) / 2;
            if heap.key(parent) <= last {
                break;
            }
            heap.copy(parent, i);
            i = parent;
        }
        i
    } else {
        let mut i = 0;
        while i < n / 2 {
            let mut child = 2 * i + 1;
            let mut key = heap.key(child);
            if child + 1 < n {
                let right = heap.key(child + 1);
                if right < key {
                    child += 1;
                    key = right;
                }
            }
            if last <= key {
                break;
            }
            heap.copy(child, i);
            i = child;
        }
        i
    }
}

#[cfg(target_arch = "wasm32")]
mod bridge {
    use super::*;
    #[link(wasm_import_module = "timeline")]
    unsafe extern "C" {
        fn read_key(slot: usize, out: *mut f64);
        fn copy_event(src: usize, dst: usize);
    }
    struct Host;
    impl Storage for Host {
        fn key(&self, slot: usize) -> Key {
            let mut key = [0.; 4];
            // The import writes four doubles synchronously and never retains out.
            unsafe { read_key(slot, key.as_mut_ptr()) };
            key
        }
        fn copy(&mut self, src: usize, dst: usize) {
            unsafe { copy_event(src, dst) }
        }
    }
    #[unsafe(no_mangle)]
    pub fn sift_event(n: usize, insert: bool) -> usize {
        sift(&mut Host, n, insert)
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    impl Storage for Vec<Key> {
        fn key(&self, i: usize) -> Key {
            self[i]
        }
        fn copy(&mut self, src: usize, dst: usize) {
            self[dst] = self[src];
        }
    }
    #[test]
    fn stable_phase_and_priority() {
        let mut heap = Vec::new();
        for i in 0..1024 {
            let event = [
                (i % 4) as f64,
                (i % 3) as f64,
                ((i % 7) - 3) as f64,
                i as f64,
            ];
            let n = heap.len();
            heap.push(event);
            let slot = sift(&mut heap, n, true);
            heap[slot] = event;
        }
        let mut expected = heap.clone();
        expected.sort_by(|a, b| a.partial_cmp(b).unwrap());
        for event in expected {
            let n = heap.len() - 1;
            assert_eq!(heap[0], event);
            let slot = sift(&mut heap, n, false);
            heap[slot] = heap[n];
            heap.pop();
        }
    }
}
