// Trees for wide views: a trunk and a crown of leaves turned to the light, light enough to stand in thousands. One unit high.
import * as THREE from 'three';
import { noise } from './scene-model.js';

const bark = new THREE.Color('#6b563d');
/** The spray that a kind of tree bears, by its place on the sheet: broad leaves, narrow ones, needles, scales. */
const SPRAY = Object.freeze({ broad: 0, narrow: 1, needle: 2, scale: 3 }), CELL = 128, CUT = .42;
let sheet = null;
/** The four sprays side by side, white, so that the crown gives them its colour. Every smaller picture keeps as much leaf as the first: a crown does not thin out with distance. */
function spraySheet() {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas'), width = canvas.width = CELL * 4, height = canvas.height = CELL, g = canvas.getContext('2d', { willReadFrequently: true }), grey = k => { const v = Math.round(255 * Math.min(1, k)); return `rgb(${v},${v},${v})`; };
  const leaf = (x, y, turn, long, wide, k) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = grey(k); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wide, -long * .42, 0, -long); g.quadraticCurveTo(-wide, -long * .42, 0, 0); g.fill(); g.strokeStyle = grey(k * .8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -long * .85); g.stroke();
    if (wide > 7) {
      g.lineWidth=.7; g.strokeStyle=grey(k*1.12);
      for(let j=1;j<=4;j++) {
        const h=j*.16;
        g.beginPath(); g.moveTo(-wide*.18,-long*(h+.08));
        g.lineTo(0,-long*h); g.lineTo(wide*.18,-long*(h+.08)); g.stroke();
      }
    } g.restore(); };
  const twig = (cx, wide) => { g.strokeStyle = grey(.72); g.lineWidth = wide; g.beginPath(); g.moveTo(cx, CELL - 3); g.lineTo(cx, 14); g.stroke(); };
  // The pairs of a spray lie inside the lozenge that a card shows of its square: `room` is half its width at a height.
  const pairs = (cell, n, draw) => { for (let i = 0; i < n; i++) for (const side of [-1, 1]) { const y = CELL - 10 - (i + (side > 0 ? .3 : 0)) * (CELL - 30) / n, room = CELL / 2 - Math.abs(y - CELL / 2); draw(cell * CELL + CELL / 2, y, side, room, .8 + .22 * noise(i * 2 + (side + 1) / 2, 40 + cell)); } };
  twig(CELL / 2, 3); pairs(SPRAY.broad, 6, (x, y, side, room, k) => leaf(x, y, side * (.75 + .25 * noise(y, 51)), 20 + room * .42, 15 + room * .1, k)); leaf(CELL / 2, 34, 0, 32, 17, .98);
  twig(CELL * 1.5, 2.4); pairs(SPRAY.narrow, 9, (x, y, side, room, k) => leaf(x, y, side * (.55 + .2 * noise(y, 52)), 20 + room * .42, 8.5, k)); leaf(CELL * 1.5, 30, 0, 29, 8, 1);
  twig(CELL * 2.5, 4); pairs(SPRAY.needle, 26, (x, y, side, room, k) => leaf(x, y, side * (.35 + .75 * noise(y, 53)), 16 + room * .5, 3.6, k));
  twig(CELL * 3.5, 9); pairs(SPRAY.scale, 8, (x, y, side, room, k) => { for (let i = 0; i < 5; i++) leaf(x + side * i * room * .1, y - i * room * .11, side * (.62 - i * .04), 15, 11, k * (.86 + .05 * i)); });
  // The bark takes the middle of its square, which is plain white.
  g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(CELL * (i + .5) - 3, CELL / 2 - 3, 6, 6);
  const { data } = g.getImageData(0, 0, width, height), levels = [{ data: new Uint8Array(data.buffer), width, height }]; for (let i = 0; i < data.length; i += 4) if (!data[i + 3]) data[i] = data[i + 1] = data[i + 2] = 225;
  const share = ({ data, width, height }, cell, k) => { const w = width / 4; let n = 0; for (let y = 0; y < height; y++) for (let x = cell * w; x < (cell + 1) * w; x++) if (data[(y * width + x) * 4 + 3] * k > CUT * 255) n++; return n / (w * height); }, full = [0, 1, 2, 3].map(cell => share(levels[0], cell, 1));
  while (levels.at(-1).width > 1) {
    const from = levels.at(-1), w = Math.max(1, from.width >> 1), h = Math.max(1, from.height >> 1), dx = from.width / w, dy = from.height / h, to = { data: new Uint8Array(w * h * 4), width: w, height: h };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { let sum = 0; for (let j = 0; j < dy; j++) for (let i = 0; i < dx; i++) sum += from.data[((y * dy + j) * from.width + x * dx + i) * 4 + c]; to.data[(y * w + x) * 4 + c] = Math.round(sum / dx / dy); }
    if (w >= 8) for (let cell = 0; cell < 4; cell++) { let low = .5, high = 4; for (let i = 0; i < 9; i++) { const k = (low + high) / 2; if (share(to, cell, k) < full[cell]) low = k; else high = k; } for (let y = 0; y < h; y++) for (let x = cell * w / 4; x < (cell + 1) * w / 4; x++) { const at = (y * w + x) * 4 + 3; to.data[at] = Math.min(255, Math.round(to.data[at] * high)); } }
    levels.push(to);
  }
  sheet = new THREE.DataTexture(levels[0].data, width, height); sheet.mipmaps = levels; sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.anisotropy = 4; sheet.needsUpdate = true;
  return sheet;
}
function shaped(position, normal, color, uv, index) { const g = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 4], ['uv', uv, 2]]) if (data.length) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size)); g.setIndex(index); return g; }
/** Crowns are masses [x, y, z, rx, ry, rz]; `leaf` is the length of a leaf spray, and `spray` its place on the sheet for a tree one stands beside. */
function tree(masses, { stem = .3, thick = .035, leaves = 40, leaf = .13, seed = 1, forks = true, spray = -1, palm = false }) {
  const position = [], normal = [], color = [], index = [], uv = [], picture = (u, v) => { if (spray >= 0) uv.push((spray + .5 + (u - .5) * .97) / 4, v); }, v = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), tone = new THREE.Color();
  // Align rings with each limb, including the almost horizontal scaffold of umbrella pines.
  const axis = new THREE.Vector3(), cross = new THREE.Vector3(), binormal = new THREE.Vector3();
  const limb = (a,b,ra,rb,previous) => {
    const base = position.length/3, n = previous?.n ?? (spray < 0 ? 5 : ra > .02 ? 12 : 6);
    axis.fromArray(b).sub(v.fromArray(a)).normalize();
    cross.set(0,0,1);
    if (Math.abs(axis.z) > .92) cross.set(1,0,0);
    cross.cross(axis).normalize();
    binormal.crossVectors(axis,cross);
    // Consecutive segments share a ring so there is no gap at a bend.
    const first = previous?.ring ?? base;
    const ring = previous ? base : base+n;
    for (const [p,r,k] of previous ? [[b,rb,1]] : [[a,ra,.72],[b,rb,1]]) for (let i=0;i<n;i++) {
      const t=i/n*Math.PI*2, grain=noise(i,seed+14);
      v.copy(cross).multiplyScalar(Math.cos(t)).addScaledVector(binormal,Math.sin(t));
      const radius=r*(.87+.27*grain), hue=k*(.71+.48*grain);
      position.push(p[0]+v.x*radius,p[1]+v.y*radius,p[2]+v.z*radius);
      normal.push(v.x,v.y,v.z);
      color.push(bark.r*hue,bark.g*hue,bark.b*hue,0);
      picture(.5,.5);
    }
    for (let i=0;i<n;i++) {
      const j=(i+1)%n;
      index.push(first+i,first+j,ring+i,first+j,ring+j,ring+i);
    }
    return {ring,n};
  };
  const top=[.01,stem,0];
  if (spray<0) {
    limb([0,-.03,0],top,thick,thick*.6);
    if (forks) for (const [x,y,z] of masses.slice(0,3)) limb([.01,stem*.92,0],[x*.8,y*.96,z*.8],thick*.5,thick*.22);
  } else {
    const heel=[-.28*thick,.12*stem,.12*thick],knee=[.45*thick,.55*stem,-.36*thick];
    const foot=limb([0,-.045,0],heel,thick*1.5,thick);
    const middle=limb(heel,knee,thick,thick*.84,foot);
    limb(knee,top,thick*.84,thick*.58,middle);
    for (let i=0;i<5;i++) {
      const a=i*2.4,run=thick*(1.9+noise(i,42));
      limb(heel,[Math.sin(a)*run,-.018,Math.cos(a)*run],thick*.57,thick*.11);
    }
    if (palm) {
      // Each frond is a bowed rib with two swept ranks of pointed leaflets.
      const ranks=leaves>200?22:13;
      for (let frond=0;frond<15;frond++) {
        const a=frond*2.39996,dx=Math.cos(a),dz=Math.sin(a),age=frond/14;
        const reach=.12+age*.32,rise=.23-age*.12,drop=.07+age*.23;
        const at=t=>[top[0]+dx*t*reach,stem+t*(rise-drop*t),dz*t*reach];
        const joint=at(.53),stemBase=limb(top,joint,.009,.005);
        limb(joint,at(1),.005,.001,stemBase);
        for(let i=0;i<ranks;i++){
          const t=.12+.87*i/ranks,root=at(t),edge=at(t+.6/ranks);
          const len=(.032+.065*Math.sin(t*3.14))*(.9+.23*noise(frond,i));
          for(const dir of [-1,1]) {
            const base=position.length/3,tip=at(t+.12);
            tip[0]+=dir*dz*len;tip[2]-=dir*dx*len;tip[1]-=len*(.28+age*.55);
            for(const point of [root,edge,tip]) {
              position.push(...point);normal.push(dx*.3+dz*dir*.4,1,dz*.3-dx*dir*.4);
              const shade=(1.09-age*.48)*(point===tip?1.16:.83);
              color.push(shade,shade,.83*shade,1);picture(.5,.5);
            }
            index.push(base,base+1,base+2);
          }
        }
      }
      return shaped(position, normal, color, uv, index);
    }
    if (!forks) limb(top,[0,.89,0],thick*.58,thick*.05);
    for (const [x,y,z,rx,ry,rz] of masses) {
      const fork=forks?top:[0,Math.max(stem,y-ry),0];
      const elbow=[x*.65,(fork[1]+y)*.47,z*.65],joint=[x,y,z];
      const lower=limb(fork,elbow,thick*.56,thick*.28);
      limb(elbow,joint,thick*.28,thick*.18,lower);
      for(let j=0;j<5;j++){
        const a=j*2.4+x*8;
        const tip=[x+Math.sin(a)*rx*.79,y+ry*(.27+.57*Math.cos(2*a)),z+Math.cos(a)*rz*.79];
        limb(joint,tip,thick*.21,thick*.04);
      }
    }
  }
  const total = masses.reduce((n, m) => n + m[3] * m[4], 0); let k = seed * 97;
  for (const [cx, cy, cz, rx, ry, rz] of masses) for (let i = 0, n = Math.max(6, Math.round(leaves * rx * ry / total)); i < n; i++, k++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.399963 + k * .01, r = Math.sqrt(1 - y * y), deep = .72 + .34 * noise(k, 5); out.set(Math.cos(a) * r, y, Math.sin(a) * r);
    side.set(noise(k, 1) - .5, noise(k, 2) * .6 - .3, noise(k, 3) - .5).cross(out).normalize(); up.crossVectors(out, side).addScaledVector(out, .5).normalize();
    const l = leaf * (spray < 0 ? 1 : 1.93) * (.7 + .6 * noise(k, 7)), w = l * (.62 + .3 * noise(k, 8)), base = position.length / 3, shade = .37 + .64 * Math.max(0, (y + 1) / 2) * (.75 + .25 * noise(k, 9)) + .14 * noise(k, 11);
    for (const [u, t] of [[0, -l], [w, 0], [0, l], [-w, 0]]) { v.set(cx + out.x * rx * deep, cy + y * ry * deep, cz + out.z * rz * deep).addScaledVector(side, u).addScaledVector(up, t); position.push(v.x, v.y, v.z); normal.push(out.x, out.y * .8 + .35, out.z); tone.setRGB(shade, shade, shade * (.92 + .1 * noise(k, 4))); color.push(tone.r, tone.g, tone.b, 1); picture(.5 + .5 * Math.sign(u), .5 - .5 * Math.sign(t)); }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return shaped(position, normal, color, uv, index);
}
/** A clump of reeds: blades bending out from one root. */
function reeds(n, near) {
  const position = [], normal = [], color = [], index = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = .1 + .3 * noise(i, 61), x = Math.cos(a) * r, z = Math.sin(a) * r, tall = .6 + .5 * noise(i, 62), b = position.length / 3; for (const [u, y, k] of [[-.05, 0, .5], [.05, 0, .5], [0, tall, 1.15]]) { position.push(x * (1 + y) - Math.sin(a) * u, y, z * (1 + y) + Math.cos(a) * u); normal.push(Math.cos(a) * .3, 1, Math.sin(a) * .3); color.push(k, k, k, 1); } index.push(b, b + 1, b + 2); }
  return shaped(position, normal, color, near ? Array.from({ length: n * 6 }, (_, i) => i % 2 ? .5 : .125) : [], index);
}
const around = (n, r, y, size, flat = 1, seed = 0) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + seed; return [Math.cos(a) * r, y + (noise(i, seed + 3) - .5) * .12, Math.sin(a) * r, size * (.85 + .3 * noise(i, seed)), size * flat * (.85 + .3 * noise(i, seed + 1)), size * (.85 + .3 * noise(i, seed + 2))]; });
/** Colours of leaf by season: spring, summer, autumn, winter. Evergreens keep theirs. */
export const FOLIAGE = Object.freeze({ oak: ['#7f9a45', '#6b8038', '#a8793a', '#7d7a55'], beech: ['#93ad52', '#7a9340', '#b9853a', '#8a8060'], pine: ['#57743b', '#536d38', '#516a39', '#4c6439'], cypress: ['#3d5a37', '#3c5636', '#3b5335', '#384e34'], olive: ['#93a077', '#8e9a72', '#8d9670', '#868f6c'], poplar: ['#9ab458', '#839b46', '#c09a44', '#8f8a68'], palm: ['#7f9a48', '#7a9344', '#7a9044', '#748a44'], fir: ['#41603f', '#3e5b3c', '#3c573a', '#3a5239'], vine: ['#9ab54e', '#7f9a3c', '#a8652f', '#8a7550'], reed: ['#9aa35c', '#a39a55', '#b39a5c', '#a8965f'], bush: ['#8a9f55', '#7e8d4b', '#8f8750', '#7d8055'] });
/** `fine` for trees seen from a roof, a plain few leaves for a far view, or a number of times the leaves for those one stands under. */
export function treeShapes(fine = true) {
  const near = typeof fine === 'number', k = near ? fine : fine ? 1.75 : .6, grow = (spray, masses, options) => tree(masses, { ...options, spray: near ? SPRAY[spray] : -1 });
  return {
    oak: grow('broad', [[0, .72, 0, .3, .25, .3], ...around(5, .25, .58, .21, .82)], { leaves: 64 * k, leaf: .125 / Math.sqrt(k), stem: .4 }), beech: grow('broad', [[0, .76, 0, .23, .24, .23], ...around(4, .17, .56, .19, 1.1, 2)], { leaves: 56 * k, leaf: .115 / Math.sqrt(k), stem: .42 }),
    pine: grow('needle', [[0, .88, 0, .33, .1, .33], ...around(5, .27, .83, .2, .42, 1)], { leaves: 54 * k, leaf: .11 / Math.sqrt(k), stem: .74, thick: .032 }), cypress: grow('scale', [[0, .36, 0, .1, .28, .1], [0, .62, 0, .085, .28, .085], [0, .84, 0, .05, .18, .05]], { leaves: 46 * k, leaf: .085 / Math.sqrt(k), stem: .12, forks: false }),
    olive: grow('narrow', around(5, .25, .66, .25, .72, 4), { leaves: 50 * k, leaf: .12 / Math.sqrt(k), stem: .36, thick: .07 }), poplar: grow('broad', [[0, .4, 0, .11, .24, .11], [0, .66, 0, .12, .25, .12], [0, .86, 0, .07, .14, .07]], { leaves: 46 * k, leaf: .09 / Math.sqrt(k), stem: .2, forks: false }),
    fir: grow('needle', [[0, .3, 0, .24, .12, .24], [0, .5, 0, .19, .12, .19], [0, .68, 0, .13, .12, .13], [0, .86, 0, .07, .13, .07]], { leaves: 56 * k, leaf: .1 / Math.sqrt(k), stem: .2, forks: false }), palm: grow('needle', around(7, .2, .9, .16, .3, 5), { leaves: 40 * k, leaf: .15 / Math.sqrt(k), stem: .84, thick: .03, forks: false, palm: true }),
    reed: reeds(fine ? 9 : 5, near), bush: grow('broad', [[0, .4, 0, .5, .42, .5]], { leaves: 22 * k, leaf: .3 / Math.sqrt(k), stem: .1, thick: .05, forks: false }), vine: grow('broad', [[0, .72, 0, .34, .2, .16], [.1, .5, .02, .26, .2, .14]], { leaves: 18 * k, leaf: .2 / Math.sqrt(k), stem: .6, thick: .025, forks: false })
  };
}
/** Leaves take the colour of their instance and are lit by the side of the crown they grow on; bark keeps its own. `near`: with the sprays of trees one stands beside. */
export function leafMaterial(near = false, time = null) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...near && { map: spraySheet(), alphaTest: CUT } });
  material.onBeforeCompile = shader => {
    if (time) {
      shader.uniforms.breezeTime=time;
      shader.fragmentShader='varying vec4 vBark;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        // Split the bark into vertical ridges and short fissures. Fade before they alias.
        float bend=sin(31.*vBark.y+9.*vBark.x)+.47*sin(61.*vBark.y-10.*vBark.z);
        float grain=sin(dot(vBark.xz,vec2(507.,217.))+bend)+.64*sin(948.*vBark.z-392.*vBark.x-1.6*bend);
        float detail=(1.-vBark.w)*(1.-smoothstep(.001,.009,length(fwidth(vBark.xyz))));
        diffuseColor.rgb*=1.+detail*(.24*grain-.31*smoothstep(.54,1.22,-grain));
      `);
      shader.vertexShader='varying vec4 vBark; uniform float breezeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vBark=vec4(position,color.a);
        vec3 root=instanceMatrix[3].xyz;
        float phase=dot(root.xz,vec2(2.1,3.7))+breezeTime*1.37;
        float wave=sin(phase+position.y*2.)+.32*sin(phase*2.91+position.z*15.);
        transformed.xz+=vec2(.012,.005)*wave*position.y*position.y*color.a;
      `);
    }
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(color.rgb,1.);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb*=mix(vec3(1.),instanceColor.rgb,color.a);\n#endif');
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb;');
  };
  material.customProgramCacheKey=()=>time?'grove-breeze':'grove';
  return material;
}
