import * as THREE from 'three';
import { textureImage } from './texture-image.js';
import { faces, surfaces, shields } from './material-images.js';

// The two source sheets are decoded once. Individual scenes own the GPU textures.
let portraits, samples, devices;
function decode(src) {
  const img = new Image();
  img.src = src;
  return img;
}
// The company, household, street and portraits can all see the same sheet.
// Three shares the allocation within a WebGL context and counts its users.
function sheet(url) {
  const img = decode(url);
  const source = new THREE.TextureSource();
  const loaded = new Promise(resolve => {
    const ready = async () => {
      source.data = await textureImage(img);
      resolve();
    };
    if (img.naturalWidth) ready();
    else img.addEventListener('load', ready, {once:true});
  });
  return {source, loaded};
}
export function faceMap(shield = false) {
  const t = new THREE.Texture();
  if (typeof Image === 'undefined') return t;
  const shared = shield ? (devices ??= sheet(shields)) : (portraits ??= sheet(faces));
  // A second portrait can be built AND drawn in the same task. Even
  // a resolved promise would leave its texture empty until after the draw.
  t.source = shared.source;
  if (t.image) t.needsUpdate = true;
  else shared.loaded.then(() => { t.needsUpdate = true; });
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

// Horizontal sections of a head in millimetres. Height, half width, front and
// back of skull. The chin projects forward of the neck. The orbit, cheekbone,
// brow, lips and nasal bridge are modelled separately in the front hemisphere.
const sections = [
  [-26, 2, 75, 74], [-23, 24, 86, 47], [-13, 43, 92, 14],
  [5, 58, 93, -23], [25, 65, 94, -53], [44, 67, 94, -75],
  [65, 73, 93, -93], [82, 75, 92,-102], [101, 74, 92,-107],
  [118, 75, 95,-109], [140, 77, 91,-105], [163, 76, 80,-94],
  [181, 68, 64,-82], [196, 53, 46,-66], [207, 32, 24,-43], [212, 1,-9,-11]
];
const centres = [267, 261, 262, 268, 263, 266];
const bell = x => Math.exp(-x*x);
/** `wide`, `jaw` and `nose` give the same painted face other bones. */
export function headGeometry(index, close = false, { wide = 1, jaw = 1, nose = 1 } = {}) {
  const positions=[], uvs=[], indices=[], eyelids=[];
  const sides=close ? 80 : 24, rings=close ? 64 : 18;
  for (let j=0; j<=rings; j++) {
    const y = -26 + 238*j/rings;
    const k = sections.findIndex(row => row[0] >= y);
    const a=sections[Math.max(0,k-1)], b=sections[k];
    const ratio = (y-a[0])/(b[0]-a[0] || 1);
    const [,w,front,back] = a.map((v,i)=>v+(b[i]-v)*ratio);
    for(let i=0;i<=sides;i++) {
      const angle=(2*i/sides-1)*Math.PI, cos=Math.cos(angle);
      const flat=w*Math.sin(angle), x=flat*wide*(1+(jaw-1)*bell((y-8)/34)), ax=Math.abs(flat);
      let z=(front+back)/2 + (front-back)*cos/2;
      if(cos>0) {
        z += 13*(1-cos)*cos*3;
        z += (17*bell(x/10)*bell((y-77)/34) + 18*bell(x/13)*bell((y-63)/11))*(.6+.4*nose);
        z += 7*bell((ax-13)/6)*bell((y-58)/7);
        z += bell((ax-32)/21)*(5*bell((y-112)/9)-7*bell((y-97)/10)+5*bell((y-75)/15));
        z += bell(x/26)*(4*bell((y-32)/4)+5*bell((y-23)/5)-3*bell((y-14)/6));
      }
      positions.push(x*.001,y*.001,z*.001);
      // The temple passes into hair behind the ear. Keep the rear UVs inside
      // the hair sample even along the back of the neck.
      const temple = THREE.MathUtils.smoothstep(-cos,.01,.49)*(y<25 ? THREE.MathUtils.smoothstep(y,-5,25) : 1);
      const u = centres[index] + flat*1.93;
      const v = THREE.MathUtils.clamp(411-y*2.045,5,468);
      const scalp = 16+35*bell((y-101)/82);
      uvs.push((index%3+u/512)/3,1-(Math.floor(index/3)+(v+(scalp-v)*temple)/512)/2);
      if (close && cos>.5 && ax>14 && ax<51 && v>192 && v<235)
        eyelids.push([uvs.length-1,uvs.at(-1),bell((ax-33)/16)*bell((v-214)/13)]);
      if (i && j) {
        const d=j*(sides+1)+i;
        indices.push(d-sides-2,d-sides-1,d,d-sides-2,d,d-1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices); g.computeVertexNormals();
  g.userData.eyelids=eyelids;
  return g;
}

export function blink(g, amount) {
  if (!amount && !g.userData.blinking) return;
  const uv = g.attributes.uv;
  for (const [i,v,weight] of g.userData.eyelids) uv.array[i] = v + weight*amount*.021;
  uv.needsUpdate=true;
  g.userData.blinking=amount>0;
}
