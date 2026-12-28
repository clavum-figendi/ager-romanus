// Runtime for the embedded media blocks in the single-file build. Keep one
// URL per image for the lifetime of the document. Repeated panels and texture
// loads share it, and HTML strings never have to carry megabytes of base64.
const cache = new Map();
export function media(id) {
  if (!cache.has(id)) {
    const block = document.getElementById('ager-media-' + id);
    const type = block.dataset.mime;
    const url = type.startsWith('image/') && block.readBytes && globalThis.URL?.createObjectURL
      ? URL.createObjectURL(new Blob([block.readBytes()], { type }))
      : 'data:' + type + ';base64,' + (block.readBase64 ? block.readBase64() : block.textContent);
    cache.set(id, url);
  }
  return cache.get(id);
}

// Standalone illustrations are used only in URL slots (img.src, CSS and
// HTML). Like a URL object, turn into a string only at that boundary, so an
// import alone never unpacks a picture.
export const picture = id => ({ toString: () => media(id) });

let sounds;
export const apart = id => (sounds ??= new Promise((done, fail) => {
  const script = document.createElement('script');
  script.src = 'Ager%20Romanus%20sounds.js';
  script.onload = () => done(globalThis.agerSounds);
  script.onerror = fail;
  document.head.append(script);
})).then(all => all[id]);
