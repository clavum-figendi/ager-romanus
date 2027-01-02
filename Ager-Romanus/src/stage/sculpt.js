// Bodies modelled as clay is: round masses pressed into one another, then given a skin. A list of masses becomes one
// closed mesh (rust/src/street/clay.rs), each vertex tied to the two bones nearest it, coloured by the mass it
// came from and shaded where masses meet. A few straight-edged parts (straps, wheels, poles) are added as they are.
import * as THREE from 'three';
import { streetCore } from '../street-core.js';
import { grain, hideSurface, portraitSurface, skinSurface, hammered, shieldPaint, locks } from './figure-surfaces.js';

/** A limb: from a to b, thick ra to rb. `dye` is [colour, slot]; slots 1 to 4 take the colours of the person wearing them, 5 is metal where armour is drawn. */
export const limb = (a, b, ra, rb, bone, dye, more) => ({ a, b: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, bone, dye, k: .05, ...more });
/** A mass: an egg of half-axes r about c. */
export const mass = (c, r, bone, dye, more) => ({ c, r, bone, dye, k: .05, ...more });
/**
 * Folds and curls over a mass: a product of waves, `deep` at most, that fades out below the height `from`. Each wave is
 * [along x, along y, along z, round the upright axis, phase] in radians.
 */
export const ripple = (deep, waves, from = 1e9) => ({ ripples: [{ deep, from, waves: waves.map(w => [0, 1, 2, 3, 4].map(i => w[i] ?? 0)) }] });
/** Cloth cut away before the face: forward of `from` it lies deeper by `gain` for each step. */
export const cutaway = (from, gain) => ({ ripples: [], lean: [gain, from] });
export const folds = (...list) => ({ ripples: list.flatMap(f => f.ripples), lean: list.find(f => f.lean)?.lean });

const colour = new THREE.Color(), PLAIN = { ripples: [] }, MASS = 21, RIPPLE = 3, WAVE = 5, HOLLOW = .09;
/** Indices in the smallest numbers that hold them. */
const indexed = (list, vertices) => new THREE.BufferAttribute(vertices > 65535 ? Uint32Array.from(list) : Uint16Array.from(list), 1);
/**
 * The skin of the masses, on a grid of the given cell, shaded where others stand within `reach`. The engine shades within HOLLOW: what is small,
 * a hand or a bone, is modelled as much larger as its reach is shorter, and made small again.
 */
export function sculpt(clay, cell, reach = HOLLOW) {
  const big = HOLLOW / reach, to = v => v.map(x => x * big), core = streetCore(), words = clay.reduce((n, { fold = PLAIN }) => fold.ripples.reduce((n, r) => n + RIPPLE + WAVE * r.waves.length, n + MASS), 0);
  // Making room may move the memory: ask for the place first.
  const place = core.clay_input(words), input = new Float32Array(core.memory.buffer, place, words); let at = 0;
  for (const m of clay) {
    const { ripples, lean: [gain, edge] = [0, 0] } = m.fold ?? PLAIN; colour.set(m.dye[0]);
    input.set(m.r ? [1, ...to([...m.c, ...m.r]), 0, 0] : [0, ...to([...m.a, ...m.b, m.ra, m.rb])], at);
    input.set([m.r ? 1 : m.flat ?? 1, (m.hem ?? -1e9) * big, m.k * big, gain, edge * big, m.bone, colour.r, colour.g, colour.b, m.dye[1] ?? 0, .2, ripples.length], at + 9); at += MASS;
    for (const { deep, from, waves } of ripples) { input.set([deep * big, from * big, waves.length], at); at += RIPPLE; for (const [x, y, z, round, phase] of waves) { input.set([x / big, y / big, z / big, round, phase], at); at += WAVE; } }
  }
  const count = core.clay(clay.length, cell * big), read = (part, size) => new Float32Array(core.memory.buffer, core.clay_part(part), count * size).slice();
  // The pull of the second bone fades with the distance, and that was `big` times as long.
  const skin = read(0, 3), tie = read(3, 3); if (big !== 1) { for (let i = 0; i < skin.length; i++) skin[i] /= big; for (let i = 2; i < tie.length; i += 3) tie[i] = .5 * (2 * tie[i]) ** (1 / big); }
  return geometry(skin, read(1, 3), read(2, 4), tie, indexed(new Uint32Array(core.memory.buffer, core.clay_faces(), core.clay_corners()), count));
}
function geometry(position, normal, dye, tie, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('dye', new THREE.BufferAttribute(dye, 4)); g.setAttribute('tie', new THREE.BufferAttribute(tie, 3));
  g.setIndex(index);
  return g;
}
/** An ordinary geometry tied to one bone and dyed one colour. */
export function part(shape, bone, dye, matrix) {
  if (matrix) shape.applyMatrix4(matrix);
  const { position, normal } = shape.attributes, n = position.count, { r, g, b } = colour.set(dye[0]), one = [r, g, b, dye[1] ?? 0], dyes = new Float32Array(n * 4), ties = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { dyes.set(one, i * 4); ties[i * 3] = ties[i * 3 + 1] = bone; }
  return geometry(position.array, normal.array, dyes, ties, shape.index?.clone() ?? indexed({ length: n, [Symbol.iterator]: () => Array(n).keys() }, n));
}
/** A curved shaft with the end drawn to a point, in the same rig as the body. */
export function tapered(points,radius,steps,sides,power) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve,steps,radius,sides);
  const v = new THREE.Vector3(), p = g.attributes.position;
  for (let j = 0; j <= steps; j++) {
    const centre = curve.getPointAt(j/steps), k = 1-.995*(j/steps)**power;
    for (let i = j*(sides+1); i < (j+1)*(sides+1); i++) {
      v.fromBufferAttribute(p,i).sub(centre).multiplyScalar(k).add(centre);
      p.setXYZ(i,v.x,v.y,v.z);
    }
  }
  return g;
}

export function weld(...pieces) {
  const join = (name, size) => {
    const out = new Float32Array(pieces.reduce((n, g) => n + g.attributes[name].count, 0) * size); let at = 0;
    for (const g of pieces) { out.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    return out;
  };
  const vertices = pieces.reduce((n, g) => n + g.attributes.position.count, 0), index = new (vertices > 65535 ? Uint32Array : Uint16Array)(pieces.reduce((n, g) => n + g.index.count, 0));
  let base = 0, at = 0;
  for (const g of pieces) { for (const i of g.index.array) index[at++] = i + base; base += g.attributes.position.count; }
  const g = geometry(join('position', 3), join('normal', 3), join('dye', 4), join('tie', 3), new THREE.BufferAttribute(index, 1));
  // Only shield bearers need the local coordinates of a painted blank.
  if (pieces.some(p => p.attributes.uv)) {
    const uv = new Float32Array(vertices * 2);
    let offset = 0;
    for (const { attributes } of pieces) {
      if (attributes.uv) uv.set(attributes.uv.array,offset);
      offset += attributes.position.count * 2;
    }
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  }
  for (const p of pieces) p.dispose();
  return g;
}
/** Takes off the skin what `cut` says at each place, inwards: fine forms that are no waves. */
export function carve(shape, cut) {
  const { position: p, normal: n } = shape.attributes;
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], out = [n.getX(i), n.getY(i), n.getZ(i)]; let d = 0;
    for (let k = 0; k < 3; k++) d = cut(...at.map((v, j) => v - out[j] * d));
    p.setXYZ(i, ...at.map((v, j) => v - out[j] * d));
  }
  shape.computeVertexNormals(); return shape;
}
/** The same shape without what hangs on one bone, for something finer to take its place. */
export function without(shape, bone) {
  const g = new THREE.BufferGeometry(), { array } = shape.index, tie = shape.attributes.tie, index = []; for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  for (let i = 0; i < array.length; i += 3) if (tie.getX(array[i]) !== bone || tie.getX(array[i + 1]) !== bone || tie.getX(array[i + 2]) !== bone) index.push(array[i], array[i + 1], array[i + 2]); g.setIndex(index); return g;
}
export const placed = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const STILL = [0, 0, 0];
/** Bones: [parent, pivot, spread]. Arms are modelled held away from the body by `spread` and let down again here. A pose is { move: [x, y, z], bone: [rx, ry, rz] ... } by bone number; a turn may also be a quaternion, and `fixed` puts a bone somewhere whatever its parent does. */
export class Rig {
  constructor(bones) { this.bones = bones; this.at = bones.map(() => new THREE.Matrix4()); this.turn = new THREE.Matrix4(); this.euler = new THREE.Euler(); this.back = new THREE.Matrix4(); }
  /** Writes a pose as three rows a bone into `out` from `offset`. */
  write(pose, out, offset) {
    this.bones.forEach(([parent, [x, y, z], spread = 0], i) => {
      const m = this.at[i], r = pose[i] ?? STILL, held = i ? this.bones[parent][2] ?? 0 : 0;
      if (r.isQuaternion) m.makeRotationFromQuaternion(r); else m.makeRotationFromEuler(this.euler.set(...r));
      if (spread) m.multiply(this.turn.makeRotationZ(-spread));
      if (held) m.premultiply(this.turn.makeRotationZ(held));
      m.setPosition(x + (i ? 0 : pose.move?.[0] ?? 0), y + (i ? 0 : pose.move?.[1] ?? 0), z + (i ? 0 : pose.move?.[2] ?? 0));
      m.multiply(this.back.makeTranslation(-x, -y, -z));
      if (pose.fixed?.[i]) m.copy(pose.fixed[i]); else if (i) m.premultiply(this.at[parent]);
      const e = m.elements;
      for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) out[offset + (i * 3 + row) * 4 + c] = e[c * 4 + row];
    });
  }
}
/** The poses of a kind of body, one a row, read by the vertex shader. */
export class Poses {
  constructor(rig, rows) {
    this.rig = rig; this.width = rig.bones.length * 3; this.data = new Float32Array(this.width * 4 * rows);
    this.texture = new THREE.DataTexture(this.data, this.width, rows, THREE.RGBAFormat, THREE.FloatType);
    this.texture.needsUpdate = true;
  }
  set(row, pose) { this.rig.write(pose, this.data, row * this.width * 4); this.texture.needsUpdate = true; }
}

const skinning = `
attribute vec4 dye; attribute vec3 tie; attribute float row; attribute vec3 wearA, wearB, wearC, wearD;
uniform highp sampler2D poses;
varying vec4 vDye; varying vec3 vRest;
mat4 boneAt(float b, int r){int c=int(b+.5)*3;return transpose(mat4(texelFetch(poses,ivec2(c,r),0),texelFetch(poses,ivec2(c+1,r),0),texelFetch(poses,ivec2(c+2,r),0),vec4(0.,0.,0.,1.)));}
mat4 posed(){
 int r=int(floor(row));float f=fract(row);
 mat4 a=boneAt(tie.x,r);
 if(tie.z>0.&&tie.x!=tie.y)a=a*(1.-tie.z)+boneAt(tie.y,r)*tie.z;
 if(f<.02)return a;
 mat4 b=boneAt(tie.x,r+1);
 if(tie.z>0.&&tie.x!=tie.y)b=b*(1.-tie.z)+boneAt(tie.y,r+1)*tie.z;
 return a*(1.-f)+b*f;
}
`;
/** A standard material whose vertices follow the poses, and its twin for shadows. */
export function bodyMaterial(poses, { map = null, roughness = .82, cloth = true, street = false, armour = false, animal = false, hand = false } = {}) {
  const uniforms = { poses: { value: poses.texture } };
  const portrait=street&&!!map;
  const extra=portrait ? 'varying vec3 vThroat, vScalp;\n' : street && cloth ? 'varying float vStyle;\n' : '';
  // On street figures -1 is mail, -2 is solid metal. Within the second
  // dye, 2.4 marks a checked cloak and 2.48 a painted shield (no weave).
  const fittings = street && cloth && !portrait;
  // Whether a tunic has stripes, and how broad, follows from the wearer's colours: the same for one person wherever he is met.
  const detail=portrait ? 'vThroat=wearA*dye.rgb;vScalp=wearB;' : street && cloth ?
    'if(dye.a>2.45&&dye.a<2.5)vRest=vec3(uv,0.);vStyle=floor(4.*fract(dot(wearA,vec3(3.,7.,13.))+dot(wearB,vec3(11.,5.,17.))));' : '';
  const pose = (shader, limbs) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = extra + skinning + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'mat4 limbs=posed();vec3 objectNormal=mat3(limbs)*normal;')
      .replace('#include <begin_vertex>', `vec3 transformed=(${limbs}*vec4(position,1.)).xyz;
       vRest=position;${detail}vec3 wear=dye.a<.5?vec3(1.):dye.a<1.5?wearA:dye.a<2.5?wearB:dye.a<3.5?wearC:${armour ? 'dye.a>4.5?vec3(1.):' : ''}wearD;vDye=vec4(dye.rgb*wear,dye.a);`);
  };
  const material = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0 });
  material.onBeforeCompile = shader => {
    pose(shader, 'limbs');
    shader.fragmentShader = extra + 'varying vec4 vDye; varying vec3 vRest;\n' + shader.fragmentShader.replace('void main() {',grain+'\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
       diffuseColor.rgb*=vDye.rgb;
       ${portrait ? `
        float skinMask=clamp(vDye.a-4.,0.,1.);
        float nape=smoothstep(1.59,1.655,vRest.y)*smoothstep(.012,.068,-vRest.z);
        vec3 bare=mix(vec3(.347,.163,.098)*vThroat,vScalp,nape);
        float chin=1.-smoothstep(1.523,1.567,vRest.y);
        float ear=smoothstep(.072,.086,abs(vRest.x))*(1.-smoothstep(.013,.029,abs(vRest.z)));
        bare*=mix(vec3(1.),vec3(1.09,.87,.79),ear);
        diffuseColor.rgb=mix(diffuseColor.rgb,bare,skinMask)*(1.-.17*chin);
       ` : ''}`)
      // Whatever is dyed in the fifth slot is metal, and skin at work shines a little.
      .replace('#include <roughnessmap_fragment>', armour ? 'float metal=step(4.5,vDye.a),roughnessFactor=mix(mix(roughness,.56,step(3.5,vDye.a)),.3,metal);' :
        fittings ? 'float metal=1.-step(-.5,vDye.a),roughnessFactor=mix(roughness,.41,metal);' : '#include <roughnessmap_fragment>')
      .replace('#include <metalnessmap_fragment>', armour ? 'float metalnessFactor=metal*.88;' :
        fittings ? 'float metalnessFactor=metal*.33;' : '#include <metalnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', cloth ? `#include <normal_fragment_maps>
       if(vDye.a>.5&&vDye.a<2.44){
        // Folds hang from the shoulder and the belt; near the eye the weave shows.
        float near=1.-smoothstep(.019,.059,length(fwidth(vRest))),turn=atan(vRest.x,vRest.z);
        float hang=cos(turn*17.+sin(vRest.y*5.)*1.3)*.5+cos(turn*29.+vRest.y*7.)*.3;
        normal=normalize(normal+normalize(cross(normal,vec3(0.,1.,0.))+1e-4)*hang*${street ? .19 : .34}*near);
        diffuseColor.rgb*=1.-.13*near*(.5-.5*hang);
        ${street ? `
        // Some tunics have a narrow shoulder stripe. The cuff, neck and
        // hem are marked in the fractional part of the dye by the tailor.
        float y=vRest.y, dy=max(fwidth(y),.0001), textile=1.-smoothstep(.009,.058,dy);
        float selvedge=smoothstep(.04,.22,fract(vDye.a+.01)), axis=abs(vRest.x)+.0035*sin(46.*y+turn*3.);
        float width=.003+.002*vStyle, aa=clamp(fwidth(axis),.00055,.025);
        float clavus=(1.-smoothstep(width-aa,width+aa,abs(axis-.093)))*step(.5,vStyle)*smoothstep(1.07,1.11,y)*(1.-smoothstep(.138,.18,axis))*(1.-step(1.5,vDye.a));
        float pale=smoothstep(.14,.45,vDye.g);
        vec3 yarn=mix(vDye.rgb*1.7+.012,vec3(.195,.029,.022),pale);
        if(vDye.a>2.36){
          // Diodorus 5.30.1. Two yarns cross in small, unequal bands.
          // Use rest coordinates so that the cloth moves with its wearer.
          vec2 uv=vec2(turn*1.59155, y*(8.+vStyle)+.042*sin(11.*turn));
          vec2 pixel=abs(fwidth(uv));
          vec2 line=abs(fract(uv)-.5);
          vec2 broad=1.-smoothstep(.105-pixel,.105+pixel+.0001,line);
          vec2 fine=1.-smoothstep(.025-pixel,.025+pixel+.0001,abs(line-.20));
          float amount=dot(broad,vec2(.31))+dot(fine,vec2(.17));
          vec3 flax=mix(vec3(.57,.39,.20),vec3(.085,.045,.027),step(1.5,vStyle));
          diffuseColor.rgb=mix(diffuseColor.rgb,flax,amount*(1.-smoothstep(.06,.32,max(pixel.x,pixel.y))));
        }else{
          diffuseColor.rgb=mix(diffuseColor.rgb,yarn,max(selvedge*.62,clavus*.86*pale)*textile);
        }
        float weave=sin(y*920.)*sin(turn*153.)+.42*sin(turn*250.+.4*sin(y*13.));
        float thread=max(dy,.18*fwidth(turn));
        float closeUp=1.-smoothstep(.0014,.006,thread);
        vec2 warp=vec2(turn*.16,y);
        float flax=mottling(warp*vec2(391.,53.))+mottling(warp*vec2(55.,362.));
        float fibres=(.126*weave+.275*flax)*closeUp;
        float dyeBath=mottling(warp*vec2(23.,12.));
        float dust=1.-smoothstep(.1,.45,y+.074*dyeBath);
        diffuseColor.rgb*=.98+fibres+.22*dyeBath*near;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.148,.07),.23*dust);
        normal=relief(normal,fibres,.27);
        ` : `float weave=sin(vRest.y*900.)*sin(turn*420.);diffuseColor.rgb*=1.+.035*weave*(1.-smoothstep(1.5,5.,length(vViewPosition)));`}
       }
       ${street ? `else if(vDye.a<-.5&&vDye.a>-1.5){
         // Alternating rows of iron rings, fading to grey below a pixel.
         float row=vRest.y*117.;
         vec2 link=vec2(atan(vRest.x,vRest.z)*12.7324+.5*mod(floor(row),2.),row);
         vec2 cell=fract(link)-.5;
         float ring=1.-smoothstep(.06,.17,abs(length(cell)-.35));
         float detail=mix(.47,1.13+.84*cell.y,ring);
         float read=1.-smoothstep(.11,.68,fwidth(row));
         diffuseColor.rgb*=mix(.92,detail,read);
         normal=relief(normal,.59*ring*read,.35);
         roughnessFactor=.42-.11*ring*read;
       }else if(vDye.a>2.45&&vDye.a<2.5){
         ${shieldPaint}
       }` : ''}
       else if(vDye.a>2.65&&vDye.a<3.35){
         ${locks}
       }else if(vDye.a>3.5&&vDye.a<4.5){
         ${skinSurface}
       }else if(${armour ? 'vDye.a>4.5' : 'vDye.a < -1.5'}){
         ${hammered}
       }else if(abs(vDye.a)<.01){
         vec2 q=grainAt(vRest);
         float pores=mottling(q*213.)*(1.-smoothstep(.002,.01,length(fwidth(vRest))));
         diffuseColor.rgb*=.96+.19*mottling(q*25.)+.28*pores;
         normal=relief(normal,.33*pores,.24);
       }` : '#include <normal_fragment_maps>\n' + (portrait ? portraitSurface : animal ? hideSurface : hand ? skinSurface : ''));
  };
  // Skins with and without cloth differ only by what this function closes over: tell their programs apart.
  material.customProgramCacheKey = () => `body/${cloth}/${street}/${armour}/${animal}/${hand}`;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = shader => pose(shader, 'posed()');
  return { material, depth };
}
/** Many bodies of one shape. `wear` lists [A, B, C, D] colours, D being the tone of the skin, `rows` the pose of each. */
export function troop(shape, skin, count, { shadow = true } = {}) {
  const g = shape.clone(), mesh = new THREE.InstancedMesh(g, skin.material, count);
  const colours = ['wearA', 'wearB', 'wearC', 'wearD'].map(name => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3); g.setAttribute(name, a); return a; });
  const rows = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  rows.setUsage(THREE.DynamicDrawUsage); g.setAttribute('row', rows);
  mesh.customDepthMaterial = skin.depth; mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.userData = { rows, wardrobe:colours, dress: (i, ...hues) => hues.forEach((hue, k) => { if (Array.isArray(hue)) colour.fromArray(hue); else colour.set(hue); colours[k].setXYZ(i, colour.r, colour.g, colour.b); }) };
  return mesh;
}

/** Send only live rows from the pool. The vertex buffers are shared across frames. */
export function uploadTroop(mesh) {
  mesh.visible = mesh.count > 0;
  if (!mesh.visible) return;
  for (const a of [mesh.instanceMatrix,mesh.userData.rows,...mesh.userData.wardrobe]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0,mesh.count*a.itemSize);
    a.needsUpdate = true;
  }
}

/** A body fixed in one pose and one set of clothes: an ordinary coloured shape for statues, distant crowds and small pictures. */
export function cast(shape, rig, pose, ...wear) {
  const rows = new Float32Array(rig.bones.length * 12), g = new THREE.BufferGeometry(), { position, normal, dye, tie } = shape.attributes, n = position.count, out = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)], hues = wear.map(w => new THREE.Color(w));
  rig.write(pose, rows, 0);
  for (let i = 0; i < n; i++) {
    const a = tie.getX(i) * 12, b = tie.getY(i) * 12, k = tie.getZ(i), slot = Math.round(dye.getW(i)), hue = slot ? hues[slot - 1] : null;
    for (let r = 0; r < 3; r++) {
      const m = c => rows[a + r * 4 + c] * (1 - k) + rows[b + r * 4 + c] * k, [x, y, z] = [m(0), m(1), m(2)];
      out[0][i * 3 + r] = x * position.getX(i) + y * position.getY(i) + z * position.getZ(i) + m(3); out[1][i * 3 + r] = x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i);
    }
    out[2].set([dye.getX(i) * (hue?.r ?? 1), dye.getY(i) * (hue?.g ?? 1), dye.getZ(i) * (hue?.b ?? 1)], i * 3);
  }
  ['position', 'normal', 'color'].forEach((name, i) => g.setAttribute(name, new THREE.BufferAttribute(out[i], 3))); g.setIndex(shape.index); return g;
}
