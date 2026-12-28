import * as THREE from 'three';
import { textureImage } from './texture-image.js';
import { faces, surfaces, shields } from './material-images.js';

let samples;
function decode(src) {
  const img = new Image();
  img.src = src;
  return img;
}
// The company, household, street and portraits can all see the same sheet.
// Three shares the allocation within a WebGL context and counts its users.
const sheets = new Map();
function sheet(url) {
  let entry = sheets.get(url);
  if (entry) return entry;
  const img = decode(url), source = new THREE.TextureSource();
  const loaded = new Promise(resolve => {
    const ready = async () => {
      source.data = await textureImage(img);
      resolve();
    };
    if (img.naturalWidth) ready();
    else img.addEventListener('load', ready, {once:true});
  });
  sheets.set(url, entry = {source, loaded});
  return entry;
}
/** A texture on a shared sheet of pictures; `onReady` is called once a sheet that was still on its way has come. */
export function sheetMap(url, onReady) {
  const t = new THREE.Texture();
  if (typeof Image === 'undefined') return t;
  const shared = sheet(url);
  // A second portrait can be built AND drawn in the same task. Even
  // a resolved promise would leave its texture empty until after the draw.
  t.source = shared.source;
  if (t.image) t.needsUpdate = true;
  else shared.loaded.then(() => { t.needsUpdate = true; onReady?.(); });
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const faceMap = onReady => sheetMap(faces, onReady), shieldMap = onReady => sheetMap(shields, onReady);

export function sampleMap(cell, repeat = 1) {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return new THREE.Texture();
  const img = samples ??= decode(surfaces);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ede4d6'; ctx.fillRect(0,0,512,512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.repeat.set(repeat,1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const ready = () => {
    ctx.drawImage(img, 512*(cell%3)+4, 512*Math.floor(cell/3)+4, 504,504,0,0,512,512);
    // The plank was photographed freshly oiled. Oak and pine out of doors are duller and paler.
    if (cell === 4) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = .5; ctx.fillStyle = '#808080'; ctx.fillRect(0,0,512,512); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .2; ctx.fillStyle = '#c9b494'; ctx.fillRect(0,0,512,512); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    t.needsUpdate = true;
  };
  if (img.naturalWidth) ready(); else img.addEventListener('load', ready, {once:true});
  return t;
}
