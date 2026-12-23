// The open-air stage of the great scenes: a sky with a sun in it, the light it throws, the country round about, and the
// timber, stone and trees both scenes are built from. Nothing here knows the rules of a race or a speech.
import * as THREE from 'three';
import { limb, mass, sculpt } from './sculpt.js';
import { sampleMap } from '../portrait-mesh.js';

export const noise = `
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.125+vn(p*8.3+1.9)*.0625;}
`;
/** Light by the hour: a clear afternoon for the games, the second hour of the morning for a speech. */
export const LIGHTS = Object.freeze({
  games: { sun: [-.66, .4, .56], colour: '#ffc98a', power: 5.2, sky: '#1f5a9e', low: '#e8c794', ground: '#6e5a3c', haze: '#d8bd92', fill: .62 },
  forum: { sun: [.72, .5, -.5], colour: '#ffd7a4', power: 4.8, sky: '#2966a8', low: '#ecd2a8', ground: '#7d6a50', haze: '#d9c5a0', fill: .72 }
});

/** A renderer, a scene under the sky, and the sun. `quality` 0 (phone) to 2. */
export function openStage(canvas, light, quality) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality > 0, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), toSun = new THREE.Vector3(...light.sun).normalize();
  scene.fog = new THREE.Fog(light.haze, 90, 620);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: toSun }, high: { value: new THREE.Color(light.sky) }, low: { value: new THREE.Color(light.low) }, glow: { value: new THREE.Color(light.colour) }, time: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${noise}varying vec3 d;uniform vec3 sun,high,low,glow;uniform float time;
     void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=max(dot(v,sun),0.);
      vec3 mid=mix(high,vec3(.62,.78,.92),.62),c=mix(low,mid,smoothstep(0.,.2,h));c=mix(c,high,smoothstep(.1,.85,h));c=mix(c,glow*1.15,pow(s,5.)*pow(1.-h,3.)*.7);c+=glow*(pow(s,60.)*.35+pow(s,1400.)*7.);
      vec2 q=v.xz/(h+.16)*1.25+vec2(time*.004,0.);float n=fbm(q+fbm(q*1.7)*.6),k=smoothstep(.44,.68,n)*smoothstep(.015,.16,h);
      float lit=smoothstep(.3,-.25,fbm(q+sun.xz*.22+fbm(q*1.7)*.6)-n);
      c=mix(c,mix(low*.72+high*.1,vec3(1.18,1.1,.98),lit)+glow*pow(s,10.)*.35,k*.86);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }` }));
  sky.renderOrder = -1;
  scene.add(sky);
  // The sky lights what the sun does not reach.
  const maker = new THREE.PMREMGenerator(renderer), dome = new THREE.Scene(), copy = new THREE.Mesh(sky.geometry, sky.material), floor = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -20, 0), new THREE.MeshBasicMaterial({ color: light.ground }));
  dome.add(copy, floor);
  const mapping = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const ambient = maker.fromScene(dome, 0, .1, 1000);
  renderer.toneMapping = mapping;
  scene.environment = ambient.texture; scene.environmentIntensity = light.fill;
  floor.geometry.dispose(); floor.material.dispose(); maker.dispose();
  const sun = new THREE.DirectionalLight(light.colour, light.power), size = [1024, 2048, 3072][quality], reach = 34;
  sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 190 });
  scene.add(sun, sun.target);
  const camera = new THREE.PerspectiveCamera(50, 1, .12, 1200), texel = 2 * reach / size;
  const stage = {
    raised: 0, sharp: 1, renderer, scene, camera, sun, sky, toSun,
    /** Keeps the sharp shadows where the eye is, moved by whole texels so that they do not crawl. */
    follow(x, z) {
      x = Math.round(x / texel / 8) * texel * 8; z = Math.round(z / texel / 8) * texel * 8;
      sun.target.position.set(x, 0, z); sun.position.copy(toSun).multiplyScalar(95).add(sun.target.position);
    },
    /** A machine that cannot keep up draws fewer pixels, and at last no shadows. */
    ease() { if (stage.sharp > .55) { stage.sharp *= .8; stage.size(); } else if (sun.castShadow) sun.castShadow = false; },
    /** Leaves the lower part of the window to a panel: the picture moves up by this share of its height. */
    lift(share) { stage.raised = share; stage.size(); },
    size() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, ratio = Math.min(devicePixelRatio || 1, [1.25, 1.5, 2][quality]) * stage.sharp;
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false); camera.aspect = w / h;
      // A tall phone sees as much of the course to either side as a small window does.
      camera.fov = camera.aspect > 1 ? 50 : Math.min(74, 2 * Math.atan(Math.tan(25 * Math.PI / 180) * Math.min(1.7, 1 / camera.aspect)) * 180 / Math.PI);
      if (stage.raised) camera.setViewOffset(w, h, 0, h * stage.raised, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    },
    draw(time) { sky.material.uniforms.time.value = time; sky.position.set(camera.position.x, 0, camera.position.z); renderer.render(scene, camera); },
    close() {
      const seen = new Set();
      scene.traverse(o => {
        o.geometry?.dispose(); o.dispose?.();
        for (const m of [o.material, o.customDepthMaterial].flat()) if (m && !seen.has(m)) { seen.add(m); for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      });
      ambient.dispose(); renderer.dispose(); renderer.forceContextLoss();
    }
  };
  return stage;
}

const colour = new THREE.Color();
/** Sheets of plaster, planks and stone shared with the interiors, repeated and tinted. */
export function surfaces() {
  const sheet = (cell, tint, repeat = 1, roughness = .9) => { const map = sampleMap(cell, repeat); map.repeat.set(repeat, repeat); return new THREE.MeshStandardMaterial({ map, color: tint, roughness }); };
  // Timber that has stood in the weather loses its red.
  const weathered = (tint, keep, cell = 4, repeat = 1) => Object.assign(sheet(cell, tint, repeat), { onBeforeCompile: s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.4,.5,.1))),diffuseColor.rgb,${keep});`); }, customProgramCacheKey: () => 'weathered' + keep });
  return { plaster: weathered('#fffaf0', '.4', 3, 1.5), timber: weathered('#fff0da', '.8'), dark: weathered('#a8937c', '.9'), stone: sheet(5, '#efe0c4', 1), cloth: sheet(0, '#ffffff', 2),
    tile: new THREE.MeshStandardMaterial({ color: '#b5633f', roughness: .85, onBeforeCompile: tiled, customProgramCacheKey: () => 'tiled' }) };
}
/** Pan and cover tiles run down the slope: ribs across, courses along. */
function tiled(shader) {
  shader.vertexShader = 'varying vec2 roofAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroofAt=uv;');
  shader.fragmentShader = noise + 'varying vec2 roofAt;\n' + shader.fragmentShader
    .replace('#include <map_fragment>', `float rib=sin(roofAt.x*19.),far=smoothstep(.05,.5,fwidth(roofAt.x*19.));float course=fract(roofAt.y*2.6);
      diffuseColor.rgb*=mix(.72+.34*rib*.5+.2*smoothstep(0.,.18,course),.86,far)*(.8+.42*vn(floor(roofAt*vec2(3.02,2.6))));`)
    .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+normalize(cross(normal,vec3(0.,1.,.1)))*cos(roofAt.x*19.)*.55*(1.-far));');
}
export const box = (w, h, d, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), { position: p, normal: n, uv } = g.attributes;
  // Textures keep their scale on every face.
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, ax > .5 ? p.getZ(i) * .5 : p.getX(i) * .5, ay > .5 ? p.getZ(i) * .5 : p.getY(i) * .5); }
  return g;
};
export function gable(w, h, d, eaves = .35) {
  const x = w / 2 + eaves, z = d / 2 + eaves, y = h * (1 + eaves / (d / 2)), drop = -h * eaves / (d / 2), t = .1;
  const slope = s => [[-x, drop, s * z], [x, drop, s * z], [x, h, 0], [-x, h, 0]], length = Math.hypot(z, y), g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  const quad = (q, u, v) => { const at = pos.length / 3; for (const p of q) pos.push(...p); uv.push(0, 0, u, 0, u, v, 0, v); idx.push(at, at + 1, at + 2, at, at + 2, at + 3); };
  quad(slope(1), 2 * x, length); quad([...slope(-1)].reverse().map((p, i, a) => a[(i + 2) % 4]), 2 * x, length);
  const lift = q => q.map(([a, b, c]) => [a, b - t, c]);
  quad(lift(slope(1)).reverse(), 2 * x, length); quad(lift(slope(-1)), 2 * x, length);
  for (const s of [1, -1]) { const e = slope(s); quad(s > 0 ? [lift(e)[0], lift(e)[1], e[1], e[0]] : [lift(e)[1], lift(e)[0], e[0], e[1]], 2 * x, t); }
  for (const s of [1, -1]) { const p = [[s * w / 2, 0, d / 2], [s * w / 2, 0, -d / 2], [s * w / 2, h - t, 0], [s * w / 2, h - t, 0]]; quad(s > 0 ? p : [p[1], p[0], p[2], p[3]], d, h); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Many copies of one geometry at given places: [matrix, tint]. */
export function many(shape, material, places, { shadow = true, receive = true } = {}) {
  const mesh = new THREE.InstancedMesh(shape, material, places.length);
  places.forEach(([m, tint], i) => { mesh.setMatrixAt(i, m); if (tint) mesh.setColorAt(i, colour.set(tint)); });
  mesh.castShadow = shadow; mesh.receiveShadow = receive; mesh.computeBoundingSphere();
  return mesh;
}
export const at = (x, y, z, turn = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(sx, sy, sz));

/** Trees grown from masses like everything alive: stone pine, cypress, olive. */
export function trees(coarse = 1) {
  const leaf = (amp, f) => (x, y, z) => amp * (Math.sin(x * f) * Math.sin(y * f * 1.1 + 1) * Math.sin(z * f + 2) + .5 * Math.sin(x * f * 2.3 + y * f) * Math.sin(z * f * 2.1));
  const grown = (masses, cell) => {
    const g = sculpt(masses, cell * coarse), n = g.attributes.dye.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = g.attributes.dye.array[i * 4 + k];
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('dye'); g.deleteAttribute('tie');
    return g;
  };
  const bark = ['#5c4636', 0], pine = ['#3f5a2c', 0], dark = ['#26381f', 0], grey = ['#6f7c55', 0];
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  material.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 leafAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nleafAt=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = noise + 'varying vec3 leafAt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float leaves=vn(leafAt.xy*5.+leafAt.z*3.)*.6+vn(leafAt.zy*11.+leafAt.x*7.)*.4;if(diffuseColor.g>diffuseColor.r)diffuseColor.rgb*=.45+1.15*leaves;`)
      .replace('#include <normal_fragment_maps>', 'if(diffuseColor.g>diffuseColor.r)normal=normalize(normal+(vec3(vn(leafAt.xy*9.),vn(leafAt.yz*9.),vn(leafAt.zx*9.))-.5)*1.3);');
  };
  return {
    material,
    pine: grown([limb([0, -.2, 0], [.35, 6.4, .1], .4, .24, 0, bark, { k: .1 }), limb([.3, 4.7, .1], [2, 7.2, .5], .2, .12, 0, bark), limb([.28, 4.4, .1], [-1.7, 7.2, -.4], .2, .12, 0, bark),
      mass([.4, 7.8, .1], [3.4, 1.25, 3.1], 0, pine, { k: .6, fold: leaf(.2, 2.6) }), mass([2.1, 7.5, .7], [2, 1, 1.9], 0, pine, { k: .5, fold: leaf(.18, 2.9) }), mass([-1.6, 7.5, -.6], [2.1, 1, 2], 0, pine, { k: .5, fold: leaf(.18, 2.7) })], .3),
    cypress: grown([limb([0, 0, 0], [0, 1.2, 0], .16, .14, 0, bark), limb([0, 1.2, 0], [0, 8.6, 0], .78, .12, 0, dark, { k: .2, fold: leaf(.13, 4.2) })], .24),
    olive: grown([limb([0, 0, 0], [.12, 1.5, .1], .3, .2, 0, bark, { k: .1, fold: leaf(.04, 9) }), limb([.1, 1.3, .1], [.9, 2.5, .3], .13, .07, 0, bark), limb([.1, 1.3, .1], [-.7, 2.5, -.3], .13, .07, 0, bark),
      mass([.8, 3.0, .3], [1.25, .95, 1.15], 0, grey, { k: .3, fold: leaf(.16, 3.8) }), mass([-.7, 2.9, -.35], [1.2, .9, 1.1], 0, grey, { k: .3, fold: leaf(.16, 4.1) }), mass([.1, 3.5, 0], [1.1, .8, 1.1], 0, grey, { k: .3, fold: leaf(.15, 3.6) })], .24)
  };
}
/** Hills on the horizon, and the sea where the town has one. */
export function country({ relief = .4, sea = false }, light, inner = 170) {
  const group = new THREE.Group(), rings = 22, sides = 144, pos = [], idx = [], col = [];
  const low = new THREE.Color('#5d6a35'), crop = new THREE.Color('#a58a45'), high = new THREE.Color('#46583f');
  const rise = (a, r) => {
    const ridge = .5 + .3 * Math.sin(a * 3 + 1.3) + .2 * Math.sin(a * 7 + .4) + .11 * Math.sin(a * 17 + 2) + .05 * Math.sin(a * 41);
    const open = sea ? THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(a + 1.9), Math.cos(a + 1.9))), .5, 1.15) : 1;
    return Math.max(0, ridge) * (12 + 120 * relief) * Math.pow(r, 1.7) * open - (sea ? (1 - open) * 7 * r : 0);
  };
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const r = j / rings, a = i / sides * Math.PI * 2, R = inner + r * 560, y = rise(a, r) + .7 * Math.sin(a * 60 + j * 2.4) * r;
    pos.push(Math.cos(a) * R, y - .15, Math.sin(a) * R);
    const field = Math.sin(a * 46 + Math.floor(r * 13) * 2.1) * Math.sin(r * 60) > .1;
    colour.copy(field ? crop : low).lerp(high, Math.min(1, r * .8 + y / 90)); col.push(colour.r, colour.g, colour.b);
    if (i && j) { const k = j * (sides + 1) + i; idx.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, onBeforeCompile: s => {
    s.vertexShader = 'varying vec3 far;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfar=position;');
    // Woods in the folds, hedges between the fields.
    s.fragmentShader = noise + 'varying vec3 far;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float wood=smoothstep(.5,.62,fbm(far.xz*.021+far.y*.02));diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*fbm(far.xz*.11)),vec3(.05,.085,.03)*(.6+.9*vn(far.xz*.45)),wood*.85);`);
  } }));
  group.add(land);
  if (sea) group.add(new THREE.Mesh(new THREE.RingGeometry(inner + 30, 880, 64).rotateX(-Math.PI / 2).translate(0, -.9, 0), new THREE.MeshStandardMaterial({ color: '#2f6f8c', roughness: .28, metalness: .1 })));
  return group;
}
/** Pieces of one material as one mesh: [geometry, matrix, tint]. Textures keep the scale they were cut to. */
export function built(material, pieces, shadow = true) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (const [g, m, tint] of pieces) {
    if (m) g.applyMatrix4(m);
    const base = pos.length / 3, n = g.attributes.position.count;
    colour.set(tint ?? '#ffffff');
    for (let i = 0; i < n * 3; i++) { pos.push(g.attributes.position.array[i]); nor.push(g.attributes.normal.array[i]); }
    for (let i = 0; i < n * 2; i++) uv.push(g.attributes.uv.array[i]);
    for (let i = 0; i < n; i++) col.push(colour.r, colour.g, colour.b);
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  g.setIndex(idx);
  const own = material.clone();
  own.onBeforeCompile = material.onBeforeCompile; own.customProgramCacheKey = material.customProgramCacheKey; own.vertexColors = true;
  const mesh = new THREE.Mesh(g, own);
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  return mesh;
}
/** Houses with plastered walls under tiles, each a little different: rows of [x, z, turn, w, d, h]. */
export function houses(rows, stuff) {
  const walls = ['#e9dcc2', '#dfcba6', '#f0e6d2', '#d6b894', '#e4d2b4'], roofs = ['#ffffff', '#e8d6c8', '#fff0e2', '#d8c2b4'], plaster = [], tile = [], timber = [], group = new THREE.Group();
  rows.forEach(([x, z, turn, w, d, h], i) => {
    const here = at(x, 0, z, turn);
    plaster.push([box(w, h, d, 0, h / 2, 0), here, walls[i % 5]]);
    if (i % 3) plaster.push([box(w + .06, .95, d + .06, 0, .475, 0), here, '#9b4a37']);
    tile.push([gable(w, d * .2, d).translate(0, h, 0), here, roofs[i % 4]]);
    for (const s of [1, -1]) {
      timber.push([box(1.15, 2.1, .16, w * (i % 2 ? .2 : -.18), 1.05, s * d / 2), here]);
      for (const k of [-.36, .06, .36]) timber.push([box(.55, .6, .12, w * k, h * .7, s * d / 2), here]);
    }
  });
  group.add(built(stuff.plaster, plaster), built(stuff.tile, tile), built(stuff.dark, timber, false));
  return group;
}
/** A temple front of Etruscan proportions: high base, steps, deep porch, wide eaves (Vitruvius 4.7). */
export function temple(stuff, columns = 4) {
  const g = new THREE.Group(), w = 10, d = 13, base = 2, high = 5.4, put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  put(box(w, base, d, 0, base / 2, 0), stuff.stone); put(box(w + .5, .22, d + .5, 0, base - .1, 0), stuff.stone);
  for (let i = 0; i < 8; i++) put(box(4.6, base * (1 - i / 8), .36, 0, base * (1 - i / 8) / 2, d / 2 + .18 + i * .36), stuff.stone);
  put(box(w - 1.2, high, d * .52, 0, base + high / 2, -d * .22), stuff.plaster);
  put(box(2, 3.6, .2, 0, base + 1.8, d * .045), stuff.dark);
  const column = new THREE.LatheGeometry([[0, 0], [.5, 0], [.5, .2], [.38, .3], [.37, 2], [.3, high - .5], [.44, high - .3], [.5, high - .28], [.5, high - .1], [0, high - .1]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const spots = [];
  for (let i = 0; i < columns; i++) for (const z of [d / 2 - .8, d / 2 - 4]) spots.push([at((i / (columns - 1) - .5) * (w - 1.4), base, z)]);
  g.add(many(column, stuff.plaster, spots.map(([m]) => [m, '#dfccaa'])));
  put(box(w, .55, d, 0, base + high + .2, 0), stuff.dark);
  put(gable(d, 2.3, w, .9).rotateY(Math.PI / 2).translate(0, base + high + .47, 0), stuff.tile);
  put(new THREE.SphereGeometry(.4, 12, 9).translate(0, base + high + 2.95, d / 2 + .8), new THREE.MeshStandardMaterial({ color: '#b5533a', roughness: .8 }));
  return g;
}
/** The town wall seen from the field: courses of squared stone, merlons, a gate between towers. */
export function wall(stuff, length = 170) {
  const g = new THREE.Group(), put = geo => { const m = new THREE.Mesh(geo, stuff.stone); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (const s of [1, -1]) { put(box(length / 2 - 3, 6, 2.4, s * (length / 4 + 1.5), 3, 0)); put(box(5, 9, 5, s * 5.6, 4.5, 0)); }
  put(box(6.4, 2.6, 2.4, 0, 5.7, 0));
  const merlons = [];
  for (let x = -length / 2 + 1; x < length / 2; x += 2.1) if (Math.abs(x) > 8.6 || Math.abs(x) < 2.6) merlons.push([at(x, Math.abs(x) < 2.6 ? 7.5 : 6.5, .9)]);
  for (const s of [1, -1]) for (const [dx, dz] of [[-2, 2], [0, 2], [2, 2], [-2, -2], [2, -2]]) merlons.push([at(s * 5.6 + dx, 9.5, dz)]);
  g.add(many(box(1.15, 1, .6), stuff.stone, merlons));
  return g;
}
/** Dust: soft puffs that rise, drift and thin out. */
export class Dust {
  constructor(count, tint) {
    this.count = count; this.next = 0; this.life = new Float32Array(count); this.speed = new Float32Array(count * 3);
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    this.place = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); this.look = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('place', this.place); g.setAttribute('look', this.look); g.instanceCount = count;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(tint) } },
      vertexShader: `attribute vec4 place;attribute vec2 look;varying vec2 q;varying vec2 l;
       void main(){q=position.xy*2.;l=look;float c=cos(look.y),s=sin(look.y);vec4 v=modelViewMatrix*vec4(place.xyz,1.);v.xy+=mat2(c,s,-s,c)*position.xy*place.w;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `${noise}varying vec2 q;varying vec2 l;uniform vec3 tint;
       void main(){float r=length(q),a=smoothstep(1.,.15,r)*(.35+.9*fbm(q*1.6+l.y*7.))*l.x;if(a<.004)discard;gl_FragColor=vec4(tint*(.86+.3*q.y*.4),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  puff(x, y, z, vx, vy, vz, size) {
    const i = this.next; this.next = (i + 1) % this.count;
    this.life[i] = 1; this.speed.set([vx, vy, vz], i * 3); this.place.setXYZW(i, x, y, z, size); this.look.setY(i, (i * 2.399) % 6.283);
  }
  update(dt) {
    const { array: p } = this.place;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt * .52;
      for (let k = 0; k < 3; k++) { p[i * 4 + k] += this.speed[i * 3 + k] * dt; this.speed[i * 3 + k] *= 1 - 1.5 * dt; }
      p[i * 4 + 3] += dt * 1.9;
      this.look.setX(i, Math.max(0, this.life[i]) * Math.min(1, (1 - this.life[i]) * 7) * .52);
    }
    this.place.needsUpdate = this.look.needsUpdate = true;
  }
}
