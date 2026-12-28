// Bodies modelled as clay is: round masses pressed into one another, then given a skin. A list of masses becomes one
// closed mesh (naive surface nets), each vertex tied to the two bones nearest it, coloured by the mass it came from and
// shaded where masses meet. A few straight-edged parts (straps, wheels, poles) are added as they are.
import * as THREE from 'three';

/** A limb: from a to b, thick ra to rb. `dye` is [colour, slot]; slots 1 to 3 take the colours of the person wearing them. */
export const limb = (a, b, ra, rb, bone, dye, more) => ({ a, b: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, bone, dye, k: .05, ...more });
/** A mass: an egg of half-axes r about c. */
export const mass = (c, r, bone, dye, more) => ({ c, r, bone, dye, k: .05, ...more });

/**
 * A mass as the grid asks for it, some hundred thousand times for each body: every number in a field of its own, the same
 * fields for an egg and a limb, and nothing worked out twice.
 */
const measured = m => {
  const egg = !!m.r, [ax, ay, az] = egg ? m.c : m.a, [bx, by, bz] = egg ? m.r.map(v => 1 / v) : [m.b[0] / (m.flat ?? 1), m.b[1], m.b[2]];
  return { egg, ax, ay, az, bx, by, bz, flat: egg ? 1 : 1 / (m.flat ?? 1), long: egg ? 0 : 1 / (bx * bx + by * by + bz * bz), ra: egg ? 0 : m.ra, taper: egg ? 0 : m.rb - m.ra, core: egg ? -Math.min(...m.r) : 0, fold: m.fold ?? null, hem: m.hem ?? -1e9, k: m.k, bone: m.bone, dye: m.dye };
};
function distance(m, x, y, z) {
  const px = x - m.ax, py = y - m.ay, pz = z - m.az; let d;
  if (m.egg) {
    const nx = px * m.bx, ny = py * m.by, nz = pz * m.bz, gx = nx * m.bx, gy = ny * m.by, gz = nz * m.bz, n = Math.sqrt(nx * nx + ny * ny + nz * nz), g = Math.sqrt(gx * gx + gy * gy + gz * gz);
    d = g < 1e-9 ? m.core : n * (n - 1) / g;
  } else {
    const qx = px * m.flat; let t = (qx * m.bx + py * m.by + pz * m.bz) * m.long; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = qx - m.bx * t, dy = py - m.by * t, dz = pz - m.bz * t; d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (m.ra + m.taper * t);
  }
  if (m.fold !== null) d += m.fold(x, y, z);
  // A hem is cut straight.
  const cut = m.hem - y; return d > cut ? d : cut;
}
/** Two masses run into each other over a width k. */
function field(masses, x, y, z) {
  let d = 1e3;
  for (let i = 0; i < masses.length; i++) {
    const m = masses[i], e = distance(m, x, y, z), k = m.k, h = k - Math.abs(d - e);
    if (e < d) d = e;
    if (h > 0) d -= h * h / k * .25;
  }
  return d;
}

const colour = new THREE.Color();
/** The skin of the masses, on a grid of the given cell. */
export function sculpt(clay, cell) {
  const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9], pad = cell * 2.5;
  for (const m of clay) for (let i = 0; i < 3; i++) {
    const ends = m.r ? [m.c[i] - m.r[i], m.c[i] + m.r[i]] : [Math.min(m.a[i] - m.ra, m.a[i] + m.b[i] - m.rb), Math.max(m.a[i] + m.ra, m.a[i] + m.b[i] + m.rb)];
    low[i] = Math.min(low[i], ends[0] - pad); high[i] = Math.max(high[i], ends[1] + pad);
  }
  const masses = clay.map(measured), [nx, ny, nz] = low.map((l, i) => Math.ceil((high[i] - l) / cell) + 1), layer = nx * ny, values = new Float32Array(layer * nz);
  // Far from every mass the distance itself says how many samples may be skipped.
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx;) {
    const d = field(masses, low[0] + x * cell, low[1] + y * cell, low[2] + z * cell), run = Math.min(nx - x, Math.max(1, Math.floor((Math.abs(d) - .06) / cell * .6)));
    values.fill(d, i, i + run); i += run; x += run;
  }
  const slots = new Int32Array(values.length).fill(-1), points = [], faces = [];
  const step = [1, nx, layer], corners = [0, 1, nx, nx + 1, layer, layer + 1, layer + nx, layer + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + y * nx + z * layer;
    let inside = 0;
    for (let c = 0; c < 8; c++) if (values[i + corners[c]] < 0) inside++;
    if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      const va = values[i + corners[a]], vb = values[i + corners[b]];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    slots[i] = points.length / 3;
    points.push(low[0] + (x + sx / n) * cell, low[1] + (y + sy / n) * cell, low[2] + (z + sz / n) * cell);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = x + y * nx + z * layer, here = values[i] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if (here === values[i + step[axis]] < 0) continue;
      const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3], a = slots[i], b = slots[i - u], c = slots[i - u - v], d = slots[i - v];
      here ? faces.push(a, b, c, a, c, d) : faces.push(a, c, b, a, d, c);
    }
  }
  const count = points.length / 3, normals = new Float32Array(points.length), dye = new Float32Array(count * 4), tie = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]], e = cell * .6;
    let gx = field(masses, x + e, y, z) - field(masses, x - e, y, z), gy = field(masses, x, y + e, z) - field(masses, x, y - e, z), gz = field(masses, x, y, z + e) - field(masses, x, y, z - e);
    const g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    normals[i * 3] = gx /= g; normals[i * 3 + 1] = gy /= g; normals[i * 3 + 2] = gz /= g;
    const hollow = Math.max(.35, Math.min(1, .35 + .65 * field(masses, x + gx * .09, y + gy * .09, z + gz * .09) / .09));
    let near = 1e9, of = null;
    const pull = new Map();
    for (const m of masses) {
      const d = distance(m, x, y, z);
      if (d < near) { near = d; of = m; }
      pull.set(m.bone, Math.min(pull.get(m.bone) ?? 1e9, d));
    }
    const [first, second = [first[0], 1e9]] = [...pull].sort((a, b) => a[1] - b[1]);
    tie.set([first[0], second[0], .5 * Math.exp(-(second[1] - first[1]) * 22)], i * 3);
    colour.set(of.dye[0]);
    dye.set([colour.r * hollow, colour.g * hollow, colour.b * hollow, of.dye[1] ?? 0], i * 4);
  }
  return geometry(new Float32Array(points), normals, dye, tie, faces);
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
  const n = shape.attributes.position.count, c = colour.set(dye[0]);
  return geometry(shape.attributes.position.array, shape.attributes.normal.array, new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b, dye[1] ?? 0]).flat()),
    new Float32Array(Array.from({ length: n }, () => [bone, bone, 0]).flat()), shape.index ? [...shape.index.array] : Array.from({ length: n }, (_, i) => i));
}
export function weld(...pieces) {
  const join = (name, size) => {
    const out = new Float32Array(pieces.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of pieces) { out.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    return [out, size];
  };
  const index = [];
  let base = 0;
  for (const g of pieces) { for (const i of g.index.array) index.push(i + base); base += g.attributes.position.count; }
  const g = geometry(join('position')[0], join('normal')[0], join('dye')[0], join('tie')[0], index);
  for (const p of pieces) p.dispose();
  return g;
}
export const placed = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** Bones: [parent, pivot, spread]. Arms are modelled held away from the body by `spread` and let down again here. A pose is { move: [x, y, z], bone: [rx, ry, rz] ... } by bone number. */
export class Rig {
  constructor(bones) { this.bones = bones; this.at = bones.map(() => new THREE.Matrix4()); this.turn = new THREE.Matrix4(); this.euler = new THREE.Euler(); this.back = new THREE.Matrix4(); }
  /** Writes a pose as three rows a bone into `out` from `offset`. */
  write(pose, out, offset) {
    this.bones.forEach(([parent, [x, y, z], spread = 0], i) => {
      const m = this.at[i], r = pose[i] ?? [0, 0, 0], held = i ? this.bones[parent][2] ?? 0 : 0;
      m.makeRotationFromEuler(this.euler.set(...r));
      if (spread) m.multiply(this.turn.makeRotationZ(-spread));
      if (held) m.premultiply(this.turn.makeRotationZ(held));
      m.setPosition(x + (i ? 0 : pose.move?.[0] ?? 0), y + (i ? 0 : pose.move?.[1] ?? 0), z + (i ? 0 : pose.move?.[2] ?? 0));
      m.multiply(this.back.makeTranslation(-x, -y, -z));
      if (i) m.premultiply(this.at[parent]);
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
export function bodyMaterial(poses, { map = null, roughness = .82, cloth = true, street = false } = {}) {
  const uniforms = { poses: { value: poses.texture } };
  const portrait=street&&!!map;
  const extra=portrait ? 'varying vec3 vThroat, vScalp;\n' : street && cloth ? 'varying float vStyle;\n' : '';
  // Pick a stable motif from the wearer's palette once per vertex.
  const detail=portrait ? 'vThroat=wearA;vScalp=wearB;' : street && cloth ?
    'vStyle=floor(4.*fract(dot(wearA,vec3(3.,7.,13.))+dot(wearB,vec3(11.,5.,17.))));' : '';
  const pose = (shader, limbs) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = extra + skinning + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'mat4 limbs=posed();vec3 objectNormal=mat3(limbs)*normal;')
      .replace('#include <begin_vertex>', `vec3 transformed=(${limbs}*vec4(position,1.)).xyz;
       vRest=position;${detail}vec3 wear=dye.a<.5?vec3(1.):dye.a<1.5?wearA:dye.a<2.5?wearB:dye.a<3.5?wearC:wearD;vDye=vec4(dye.rgb*wear,dye.a);`);
  };
  const material = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0 });
  material.onBeforeCompile = shader => {
    pose(shader, 'limbs');
    shader.fragmentShader = extra + 'varying vec4 vDye; varying vec3 vRest;\n' + shader.fragmentShader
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
      .replace('#include <normal_fragment_maps>', cloth ? `#include <normal_fragment_maps>
       if(vDye.a>.5&&vDye.a<2.5){
        // Folds hang from the shoulder and the belt; near the eye the weave shows.
        float near=1.-smoothstep(9.,30.,length(vViewPosition)),turn=atan(vRest.x,vRest.z);
        float hang=cos(turn*17.+sin(vRest.y*5.)*1.3)*.5+cos(turn*29.+vRest.y*7.)*.3;
        normal=normalize(normal+normalize(cross(normal,vec3(0.,1.,0.))+1e-4)*hang*${street ? .19 : .34}*near);
        diffuseColor.rgb*=1.-.13*near*(.5-.5*hang);
        ${street ? `
        // Softly dyed wool with yarn laid in warp and weft. The fractional
        // dye component marks real selvedges on cuffs, collar and hem.
        float y=vRest.y, dy=max(fwidth(y),.0001), x=abs(vRest.x);
        float textile=1.-smoothstep(.009,.058,dy);

        float selvedge=smoothstep(.04,.22,fract(vDye.a+.01));
        float body=1.-smoothstep(.138,.18,x);
        float axis=x+.0035*sin(46.*y+turn*3.);
        float width=.004+.004*vStyle;
        float edge=abs(axis-.093);
        float aa=clamp(fwidth(axis),.00055,.025);
        float braid=1.-smoothstep(width-aa,width+aa,edge);
        float piping=1.-smoothstep(.0012,.0018+aa,abs(edge-width-.005));
        float repeatAt=y*24.+.15*sin(8.*turn);
        float medallion=abs(fract(repeatAt)-.5)*2.+edge/width;
        float clavus=smoothstep(1.07,1.11,y)*body*(1.-step(1.5,vDye.a));
        vec3 dye=mix(vec3(.65,.374,.108),vec3(.195,.029,.022),smoothstep(.14,.45,vDye.g));
        vec3 thread=mix(vec3(.7,.47,.23),vec3(.955,.788,.49),smoothstep(.15,.55,vDye.r));
        float ribbon=1.-smoothstep(.52,.63+dy*22.,medallion);
        float key=step(1.5,vStyle)*(1.-step(2.5,vStyle));
        float meander=abs((axis-.093)/width-.48*clamp(3.*sin(6.283*repeatAt),-1.,1.));
        ribbon=mix(ribbon,1.-smoothstep(.12,.2+aa/width,meander),key);
        ribbon*=step(.5,vStyle)*(1.-smoothstep(.005,.021,dy));
        dye=mix(dye,vec3(.049,.119,.122),.69*key);
        vec3 stitches=mix(dye,thread,ribbon);
        float horizontal=turn*(7.63944+vStyle*1.27324);
        float bars=abs(fract(horizontal)-.5);
        float dash=mix(.14,smoothstep(.23,.36,bars),step(.5,vStyle));
        dash=mix(dash,1.-smoothstep(.045,.15,abs(.31-bars)),key);
        vec3 border=mix(dye,thread,dash*.82*(1.-smoothstep(.026,.34,fwidth(horizontal))));
        vec3 pattern=mix(stitches,border,selvedge);
        float ink=max(selvedge,clavus*max(braid,piping*step(.5,vStyle)));
        diffuseColor.rgb=mix(diffuseColor.rgb,pattern,ink*.86*textile);
        float weave=sin(y*920.)*sin(turn*153.)+.42*sin(turn*250.+.4*sin(y*13.));
        diffuseColor.rgb*=1.+.072*weave*(1.-smoothstep(.0014,.006,dy));
        ` : `float weave=sin(vRest.y*900.)*sin(turn*420.);diffuseColor.rgb*=1.+.035*weave*(1.-smoothstep(1.5,5.,length(vViewPosition)));`}
       }
       ${street ? `else if(vDye.a<-.5){
         // Alternating rows of iron rings, fading to grey below a pixel.
         float row=vRest.y*117.;
         vec2 link=vec2(atan(vRest.x,vRest.z)*12.7324+.5*mod(floor(row),2.),row);
         vec2 cell=fract(link)-.5;
         float ring=1.-smoothstep(.06,.17,abs(length(cell)-.35));
         float detail=mix(.47,1.13+.84*cell.y,ring);
         diffuseColor.rgb*=mix(detail,1.,smoothstep(.1,.75,fwidth(row)));
       }else if(vDye.a>2.65&&vDye.a<3.35){
         float strand=atan(vRest.x,vRest.z+.008)*75.+22.*vRest.y+sin(vRest.y*145.)*.55;
         float curl=sin(strand)*.16+sin(strand*2.7)*.095;
         diffuseColor.rgb*=.79+curl*(1.-smoothstep(.25,2.,fwidth(strand)));
       }` : ''}` : '#include <normal_fragment_maps>');
  };
  // Skins with and without cloth differ only by what this function closes over: tell their programs apart.
  material.customProgramCacheKey = () => `body/${cloth}/${street}`;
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
