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
const neighbours = [[262,422,2.2],[261,424,2.18],[261,415,1.92],[263,417,2.17],[266,416,2.18],[260,404,1.90]];
export function headGeometry(index, close = false, { wide = 1, jaw = 1, nose = 1, street = false, walker = false } = {}) {
  const [centre, chin, pixels] = street ? neighbours[index] : [centres[index],411,2.045];
  const positions=[], uvs=[], indices=[], eyelids=[];
  // Concentrate the budget on the front and eyes. A bonnet or hair covers
  // most of the back of a walker's head. Keep other portrait uses unchanged.
  const sides=walker ? (close ? 56 : 26) : close ? 80 : 24;
  const rings=walker ? (close ? 53 : 22) : close ? 64 : 18;
  const blend=[];
  const eyes=(chin-(street ? [208,212,227,211,210,220][index] : 214))/pixels;
  const mouth=(chin-(street ? [365,370,365,364,361,350][index] : 357))/pixels;
  const arc=u=>u*.51+.49*u**5;
  const level=t=>t<.14 ? -26+43*t/.14 : t<.79 ? 17+101*(t-.14)/.65 : 118+94*(t-.79)/.21;
  for (let j=0; j<=rings; j++) {
    const y = walker ? level(j/rings) : -26+238*j/rings;
    const k = sections.findIndex(row => row[0] >= y);
    const a=sections[Math.max(0,k-1)], b=sections[k];
    const ratio = (y-a[0])/(b[0]-a[0] || 1);
    const [,w,front,back] = a.map((v,i)=>v+(b[i]-v)*ratio);
    for(let i=0;i<=sides;i++) {
      const u0=2*i/sides-1, angle=(walker?arc(u0):u0)*Math.PI, cos=Math.cos(angle);
      const flat=w*Math.sin(angle), x=flat*wide*(1+(jaw-1)*bell((y-8)/34)), ax=Math.abs(flat);
      let z=(front+back)/2 + (front-back)*cos/2;
      if (walker && cos>0) {
        // Split bridge and rounded tip, alae and the hollow under the septum.
        const h=y-eyes, l=y-mouth, tip=y-mouth-30;
        const ridge=(12*bell(x/11)*bell((tip-17)/29)+15*bell(x/12)*bell(tip/10))*(.73+.27*nose);
        z+=11*(1-cos)*cos*3+ridge+6.6*bell((ax-13)/6.7)*bell((tip+4)/6);
        z-=2.2*bell((ax-9)/4)*bell((tip+8)/3.2);
        // Orbital rim, scleral curve below the lid, cheek and lower lip.
        z+=bell((ax-32)/22)*(5.6*bell((h-14)/9)-6.8*bell(h/11)+5*bell((h+22)/16));
        z+=bell((ax-32)/12)*(3.1*bell(h/5)-1.5*bell((h-6)/2.3)+1.2*bell((h+5)/2.8));
        z+=bell(x/23)*(3.7*bell((l-3)/3.3)+4.2*bell((l+4)/4.3)-2.4*bell((l+13)/5));
        z-=1.4*bell(x/3.2)*bell((l-11)/6)+2.5*bell((ax-26)/5)*bell(l/4);
      } else if(cos>0) {
        z += 13*(1-cos)*cos*3;
        z += (17*bell(x/10)*bell((y-77)/34) + 18*bell(x/13)*bell((y-63)/11))*(.6+.4*nose);
        z += 7*bell((ax-13)/6)*bell((y-58)/7);
        z += bell((ax-32)/21)*(5*bell((y-112)/9)-7*bell((y-97)/10)+5*bell((y-75)/15));
        z += bell(x/26)*(4*bell((y-32)/4)+5*bell((y-23)/5)-3*bell((y-14)/6));
      }
      if (walker) {
        // Turn under the jaw towards the throat without projecting the
        // beard, neckline or the studio backdrop around the skull.
        const under=1-THREE.MathUtils.smoothstep(y,-25,59);
        const side=1-THREE.MathUtils.smoothstep(cos,-.38,.54);
        const temple=1-THREE.MathUtils.smoothstep(cos,-.22,.42);
        blend.push(Math.max(temple,side*under,1-THREE.MathUtils.smoothstep(y,-21,6)));
        z-=under*side*12;
      }
      positions.push(x*.001,y*.001,z*.001);
      // The temple passes into hair behind the ear. Keep the rear UVs inside
      // the hair sample even along the back of the neck.
      const temple = THREE.MathUtils.smoothstep(-cos,.01,.49)*(y<25 ? THREE.MathUtils.smoothstep(y,-5,25) : 1);
      const u = centre + flat*(street ? 2.03 : 1.93);
      const v = THREE.MathUtils.clamp(chin-y*pixels,5,468);
      const scalp = 16+35*bell((y-101)/82);
      const sampleY=walker ? v : v+(scalp-v)*temple;
      uvs.push((index%3+u/512)/3,1-(Math.floor(index/3)+sampleY/512)/2);
      if (close && cos>.5 && ax>14 && ax<51 && v>192 && v<235)
        eyelids.push([uvs.length-1,uvs.at(-1),bell((ax-33)/16)*bell((v-214)/13)]);
      if (i && j) {
        const d=j*(sides+1)+i;
        indices.push(d-sides-2,d-sides-1,d,d-sides-2,d,d-1);
      }
    }
  }
  if (walker) for (const sign of [-1,1]) {
    // Concha, inner fold, raised helix and soft lobe. These share the
    // head pass even when a helmet takes the place of separate hair.
    const start=blend.length, steps=close?18:10;
    const profile=[[.02,80],[.38,81],[.52,86],[.67,84],[.86,91],[1,87],[.98,78],[.72,68]];
    for (const [j,[r,depth]] of profile.entries()) for (let i=0;i<steps;i++) {
      const t=sign*2*Math.PI*i/steps, c=Math.cos(t), sn=Math.sin(t);
      const y=86+r*27*c;
      const z=8+r*(14+3*c)*sn-5*r*c;
      positions.push(sign*((depth-3+2.6*r*c-4*r*c*c)*wide-z*.29)*.001,y*.001,z*.001);
      uvs.push((index%3+(centre+sign*98)/512)/3,1-(Math.floor(index/3)+.58)/2);
      blend.push(1);
      const a=start+j*steps+i,b=start+j*steps+(i+1)%steps;
      if(j)indices.push(a-steps,a,b-steps,b-steps,a,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices); g.computeVertexNormals();
  if(walker)g.userData.skin=blend;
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
