// A busy page that reloads moments after a save can lose its last localStorage write (seen in Chromium
// with the standalone file). Every recovery write is mirrored to IndexedDB, whose transactions are
// durable once complete, and a missing local save is restored from the mirror when the game starts.
const DB = 'ager-romanus-mirror', STORE = 'kv';
const ready = new Promise(resolve => {
  try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(null); }
  catch { resolve(null); }
});
/** Mirrors a local write; `value` null deletes the key. */
export function mirror(key, value) {
  ready.then(db => { if (!db) return; try { const s = db.transaction(STORE, 'readwrite').objectStore(STORE); value === null ? s.delete(key) : s.put(value, key); } catch { /* mirror unavailable */ } });
}
/** Restores every mirrored key under `prefix` when local storage has none of them; resolves true if it did. */
export async function restoreMirror(prefix) {
  const db = await ready; if (!db) return false;
  try { if (Object.keys(localStorage).some(k => k.startsWith(prefix))) return false; } catch { return false; }
  const store = db.transaction(STORE, 'readonly').objectStore(STORE);
  const [keys, values] = await Promise.all([store.getAllKeys(), store.getAll()].map(r => new Promise(res => { r.onsuccess = () => res(r.result); r.onerror = () => res([]); })));
  let restored = false;
  for (const [i, k] of keys.entries()) if (String(k).startsWith(prefix)) { try { localStorage.setItem(k, values[i]); restored = true; } catch { return false; } }
  return restored;
}
