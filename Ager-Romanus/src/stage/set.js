import { defencesOf } from '../fortifications.js';
// The open-air stage of the great scenes: a sky with a sun in it, the light it throws, the country round about, and the
// means to put up buildings and plant trees in it after the manner of the place. Nothing here knows the rules of a race or a speech.
import * as THREE from 'three';
import { SURFACES, forgeSurfaces, paintSurfaces } from '../forge.js';
import { houseSurface, houseOf, madeOf } from '../domus.js';
import { waysOf, dwelling, placeColours, life } from '../building-ways.js';
import { lookFor, localTrees, treeFor, DEFAULT_LOOK } from '../place-look.js';
import { treeShapes, leafMaterial, FOLIAGE } from '../greenery.js';
import { workShape } from '../works.js';
import { cast } from './sculpt.js';
import { bodyRig, person, CLIPS } from './creatures.js';
import { mannersOf } from '../local-life.js';
import { isNarrow, noise as draw } from '../scene-model.js';

export const noise = `
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.125+vn(p*8.3+1.9)*.0625;}
`;
/** The forged surfaces laid on the ground: `ply` reads one of them in metres and gives its tone about the mean, its height and its slope. */
export const plies = `precision highp sampler2DArray;uniform sampler2DArray forge;struct Ply{vec3 tone;float h;vec2 slope;};
Ply ply(int i,float metres,float deep,vec2 p){vec2 at=p/metres,x=dFdx(at),y=dFdy(at);float l=float(i);const float e=1./1024.;vec4 s=textureGrad(forge,vec3(at,l),x,y);
 float u=textureGrad(forge,vec3(at+vec2(e,0.),l),x,y).a,v=textureGrad(forge,vec3(at+vec2(0.,e),l),x,y).a;vec3 m=textureLod(forge,vec3(.5,.5,l),12.).rgb;
 return Ply(s.rgb*s.rgb/(m*m)*mix(.55,1.2,smoothstep(.08,.7,s.a)),s.a,vec2(u-s.a,v-s.a)*deep*1024./metres);}
`;
/** The call that lays surface `name` at `p`. */
export const lay = (name, p) => { const { layer, metres, depth } = SURFACES[name]; return `ply(${layer},${metres.toFixed(3)},${depth.toFixed(4)},${p})`; };
/** Light by the hour: a clear afternoon for the games, the second hour of the morning for a speech. `north` is where that lies on the stage. */
export const LIGHTS = Object.freeze({
  games: { sun: [-.66, .4, .56], colour: '#ffc98a', power: 5.2, sky: '#1f5a9e', low: '#e8c794', ground: '#6e5a3c', haze: '#d8bd92', fill: .62, north: -Math.PI / 2 },
  forum: { sun: [.72, .5, -.5], colour: '#ffd7a4', power: 4.8, sky: '#2966a8', low: '#ecd2a8', ground: '#7d6a50', haze: '#d9c5a0', fill: .72, north: -Math.PI * .94 }
});

/**
 * The picture as an eye would have it: corners and the ground under people darkened where little sky reaches them, light spilling round what is
 * bright, warm lights and cool shade, and the air thickening towards the sun. One pass over the drawn scene and its depths.
 */
function finisher(renderer, camera, toSun, light) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(4, 4) }), view = new THREE.Vector3();
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { picture: { value: target.texture }, depths: { value: target.depthTexture }, unproject: { value: camera.projectionMatrixInverse }, project: { value: camera.projectionMatrix }, grain: { value: new THREE.Vector2() }, sun: { value: view }, glow: { value: new THREE.Color(light.colour) }, clock: { value: 0 } },
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 st;uniform sampler2D picture;uniform highp sampler2D depths;uniform mat4 unproject,project;uniform vec2 grain;uniform vec3 sun,glow;uniform float clock;
     vec3 place(vec2 p){vec4 v=unproject*vec4(vec3(p,texture2D(depths,p).x)*2.-1.,1.);return v.xyz/v.w;}
     void main(){
      vec3 c=texture2D(picture,st).rgb,p=place(st);float far=-p.z;
      if(far<240.){
       vec3 n=normalize(cross(dFdx(p),dFdy(p)));float spin=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,reach=min(.85,far*.12),dark=0.;
       float scale=project[1][1]*reach/far*.5;
       for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=spin+float(i)*2.39996;vec2 q=st+vec2(cos(a)*grain.x/grain.y,sin(a))*scale*sqrt(k);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;
        vec3 v=place(q)-p;float l=length(v);dark+=max(0.,dot(n,v)/(l+1e-4)-.14)*(1.-smoothstep(reach*.4,reach*2.2,l));}
       dark=dark/14.;dark-=dFdx(dark)*(mod(floor(gl_FragCoord.x),2.)-.5);dark-=dFdy(dark)*(mod(floor(gl_FragCoord.y),2.)-.5);
       c*=mix(vec3(1.),vec3(.30,.27,.30),clamp(dark*2.6,0.,1.)*(1.-smoothstep(120.,240.,far)));
      }
      vec3 spill=textureLod(picture,st,3.).rgb*.3+textureLod(picture,st,4.5).rgb*.4+textureLod(picture,st,6.).rgb*.3;c+=max(vec3(0.),spill-.85)*.22;
      vec3 way=normalize(p);float toward=max(0.,dot(way,sun));c+=glow*pow(toward,7.)*(1.-exp(-min(far,900.)*.0016))*.13;
      // Shade leans to the sky's blue, light to the sun's gold.
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.09)*mix(vec3(.95,.985,1.07),vec3(1.02,1.,.975),smoothstep(.04,.62,l));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+clock,vec2(12.9898,78.233)))*43758.5453)-.5)*.010;}` });
  const face = new THREE.Scene(), plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); plate.frustumCulled = false; face.add(plate); material.uniforms.sun.value = view;
  return {
    draw(scene, time) {
      renderer.getDrawingBufferSize(material.uniforms.grain.value); const { x, y } = material.uniforms.grain.value; if (target.width !== x || target.height !== y) target.setSize(x, y);
      const g = material.uniforms.grain.value; g.set(y, x); view.copy(toSun).transformDirection(camera.matrixWorldInverse); material.uniforms.clock.value = time % 7;
      renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(face, flat);
    },
    close() { target.depthTexture.dispose(); target.dispose(); material.dispose(); plate.geometry.dispose(); }
  };
}
/** Reassigning either canvas dimension clears even an unchanged picture. Change both and the pixel ratio in a single resize. */
export function sizeStageBuffer(renderer, w, h, ratio) {
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio) renderer.setDrawingBufferSize(w, h, ratio);
}

/** A renderer, a scene under the sky, and the sun. `quality` 0 (phone) to 2; `place` is what `landscapeOf` tells of the town. */
export function openStage(canvas, light, quality, place = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality > 0, powerPreference: 'high-performance' });
  if (isNarrow(renderer.capabilities)) { renderer.dispose(); renderer.forceContextLoss(); throw new Error('This browser allows too little of the chip'); }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), toSun = new THREE.Vector3(...light.sun).normalize();
  scene.fog = new THREE.Fog(light.haze, 110, 1500);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: toSun }, high: { value: new THREE.Color(light.sky) }, low: { value: new THREE.Color(light.low) }, glow: { value: new THREE.Color(light.colour) }, time: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${noise}varying vec3 d;uniform vec3 sun,high,low,glow;uniform float time;
     void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=max(dot(v,sun),0.);
      vec3 mid=mix(high,vec3(.62,.78,.92),.62),c=mix(low,mid,smoothstep(0.,.2,h));c=mix(c,high,smoothstep(.1,.85,h));c=mix(c,glow*1.15,pow(s,5.)*pow(1.-h,3.)*.7);c+=glow*(pow(s,60.)*.35+pow(s,1400.)*7.);
      vec2 q=v.xz/(h+.16)*1.25+vec2(time*.004,0.);float n=fbm(q+fbm(q*1.7)*.6),k=smoothstep(.44,.68,n)*smoothstep(.015,.16,h);
      float lit=(1.-smoothstep(-.25,.3,fbm(q+sun.xz*.22+fbm(q*1.7)*.6)-n));
      c=mix(c,mix(low*.72+high*.1,vec3(1.18,1.1,.98),lit)+glow*pow(s,10.)*.35,k*.86);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }` }));
  sky.renderOrder = -1;
  scene.add(sky);
  // The sky lights what the sun does not reach.
  const skylight = () => {
    const maker = new THREE.PMREMGenerator(renderer), dome = new THREE.Scene(), copy = new THREE.Mesh(sky.geometry, sky.material), floor = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -20, 0), new THREE.MeshBasicMaterial({ color: light.ground })), mapping = renderer.toneMapping;
    dome.add(copy, floor); renderer.toneMapping = THREE.NoToneMapping; const drawn = maker.fromScene(dome, 0, .1, 1000); renderer.toneMapping = mapping;
    scene.environment = drawn.texture; floor.geometry.dispose(); floor.material.dispose(); maker.dispose(); return drawn;
  };
  let ambient = skylight(); scene.environmentIntensity = light.fill;
  const sun = new THREE.DirectionalLight(light.colour, light.power), size = [1024, 2048, 3072][quality], reach = 34;
  sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 190 });
  scene.add(sun, sun.target);
  const camera = new THREE.PerspectiveCamera(50, 1, .12, 1200);
  const forge = forgeSurfaces(renderer, [256, 512, 1024][quality]), ways = waysOf(place.geography, place), look = lookFor(place.geography), leaves = [leafMaterial(), leafMaterial(true)];
  const fabric = houseSurface({ value: forge.texture }, placeColours(place.geography, look)); fabric.side = THREE.DoubleSide;
  let finish = quality ? finisher(renderer, camera, toSun, light) : null;
  // A phone that took the chip away and gave it back has lost what was painted on it.
  canvas.addEventListener('webglcontextrestored', () => { ambient = skylight(); paintSurfaces(renderer, forge); });
  const stage = {
    forge: { value: forge.texture }, ways, look, manner: place.manner ?? mannersOf({ geography: place.geography }),
    /** Puts up copies of a shape made with the builder's tools: [matrix, life]. Metres; `far` ones do with the plain twin. */
    raise(shape, places, { far = false, shadow = true } = {}) {
      const mesh = new THREE.InstancedMesh(quality && !far ? shape : shape.userData.plain, fabric, places.length);
      places.forEach(([m, own = life(i0(m), 1)], i) => { mesh.setMatrixAt(i, m.clone().multiply(METRES)); mesh.setColorAt(i, own); });
      mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.computeBoundingSphere(); scene.add(mesh); return mesh;
    },
    /** Draws something once, in metres, and stands it at a place. */
    make(drawn, x = 0, y = 0, z = 0, turn = 0, style = {}, options = {}) { return stage.raise(madeOf(drawn, { arch: ways.arch, seed: 3, ...style }), [[at(x, y, z, turn), options.life]], options); },
    /** The houses of the place in rows of [x, z, turn, level]: level 1 is poor, 3 landed. A town has so many kinds, and repeats them; the nearest are drawn in full. */
    houses(rows) {
      const lots = new Map(), fine = [0, 40, 62][quality];
      rows.forEach(([x, z, turn, level, y = 0], i) => { const made = dwelling(ways, 40 + i % [9, 16, 26][quality], level); const far = Math.hypot(x, z) > fine, key = made.key + far; if (!lots.has(key)) lots.set(key, { made, far, places: [] }); lots.get(key).places.push([at(x, y, z, turn, .94 + .16 * draw(i, 31)), life(i * 7 + 5, 1 + Math.floor(draw(i, 32) * 3), 100, level / 3)]); });
      for (const { made, far, places } of lots.values()) stage.raise(houseOf(made.kind, made.style, made.seed), places, { far });
    },
    /** Trees as [kind, x, y, z, height]; a kind left out is one that grows in the place. `fine`: how much leaf, or false for a wood far off. */
    plant(spots, fine = [9, 17, 28][quality]) {
      const shapes = treeShapes(fine), lots = new Map(), extra = localTrees(place.geography);
      spots.forEach(([kind, x, y, z, high], i) => { const k = kind ?? treeFor(look, draw(i, 41), extra); if (!lots.has(k)) lots.set(k, []); lots.get(k).push([at(x, y, z, draw(i, 42) * 6.28, high * (.9 + .2 * draw(i, 43)), high, high * (.9 + .2 * draw(i, 44))), colour.set(FOLIAGE[k][1]).multiplyScalar(.82 + .4 * draw(i, 45)).getHex()]); });
      for (const [kind, g] of Object.entries(shapes)) if (lots.has(kind)) scene.add(many(g, leaves[+!!g.attributes.uv], lots.get(kind))); else g.dispose();
    },
    raised: 0, sharp: 1, renderer, scene, camera, sun, sky, toSun,
    /** Keeps the sharp shadows where the eye is, moved by whole texels so that they do not crawl. */
    follow(x, z) {
      const texel = 2 * sun.shadow.camera.right / size; x = Math.round(x / texel / 8) * texel * 8; z = Math.round(z / texel / 8) * texel * 8;
      sun.target.position.set(x, 0, z); sun.position.copy(toSun).multiplyScalar(95).add(sun.target.position);
    },
    /** How far round about the shadows are cast: near and sharp for one on foot, wide for one looking down. */
    cover(metres) { const c = sun.shadow.camera; if (Math.abs(c.right - metres) < 1) return; Object.assign(c, { left: -metres, right: metres, top: metres, bottom: -metres, near: -metres, far: 190 + metres }); c.updateProjectionMatrix(); },
    /** A machine that cannot keep up draws fewer pixels, and at last no shadows. */
    ease() { if (finish && stage.sharp < .7) { finish.close(); finish = null; } else if (stage.sharp > .55) { stage.sharp *= .8; stage.size(); } else if (sun.castShadow) sun.castShadow = false; },
    /** Leaves the lower part of the window to a panel: the picture moves up by this share of its height. */
    lift(share) { stage.raised = share; stage.size(); },
    size() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, ratio = Math.min(devicePixelRatio || 1, [1.25, 1.5, 2][quality]) * stage.sharp;
      sizeStageBuffer(renderer, w, h, ratio); camera.aspect = w / h;
      // A tall phone sees as much of the course to either side as a small window does.
      camera.fov = camera.aspect > 1 ? 50 : Math.min(74, 2 * Math.atan(Math.tan(25 * Math.PI / 180) * Math.min(1.7, 1 / camera.aspect)) * 180 / Math.PI);
      if (stage.raised) camera.setViewOffset(w, h, 0, h * stage.raised, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    },
    draw(time) { sky.material.uniforms.time.value = time; sky.position.set(camera.position.x, 0, camera.position.z); if (finish) finish.draw(scene, time); else renderer.render(scene, camera); },
    close() {
      finish?.close();
      const seen = new Set();
      scene.traverse(o => {
        o.geometry?.dispose(); o.dispose?.();
        for (const m of [o.material, o.customDepthMaterial].flat()) if (m && !seen.has(m)) { seen.add(m); for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      });
      ambient.dispose(); forge.dispose(); renderer.dispose(); renderer.forceContextLoss();
    }
  };
  return stage;
}

const colour = new THREE.Color(), METRES = new THREE.Matrix4().makeScale(10, 10, 10), i0 = m => Math.round(m.elements[12] * 13 + m.elements[14] * 7);
/** A box whose sheet keeps its scale on every face. */
export const box = (w, h, d, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), { position: p, normal: n, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, ax > .5 ? p.getZ(i) * .5 : p.getX(i) * .5, ay > .5 ? p.getZ(i) * .5 : p.getY(i) * .5); }
  return g;
};
/** Many copies of one geometry at given places: [matrix, tint]. */
export function many(shape, material, places, { shadow = true, receive = true } = {}) {
  const mesh = new THREE.InstancedMesh(shape, material, places.length);
  places.forEach(([m, tint], i) => { mesh.setMatrixAt(i, m); if (tint) mesh.setColorAt(i, colour.set(tint)); });
  mesh.castShadow = shadow; mesh.receiveShadow = receive; mesh.computeBoundingSphere();
  return mesh;
}
export const at = (x, y, z, turn = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(sx, sy, sz));

/** Each side of the horizon as the place's look names it: where it begins on the compass from north, and which way it runs. */
const SIDES = { n: [-.25, .5], e: [.25, .5], s: [1.25, -.5], w: [1.75, -.5] }, TURN = Math.PI;
/**
 * The country beyond the stage: the slopes and mountains the place has on each side, its fields and woods, farms on the
 * nearer ground, and the sea where nothing else closes the view.
 */
export function country(stage, { relief = .4, sea = false, plain = false }, light, quality, inner = 170) {
  const { look, scene } = stage, rings = [18, 26, 34][quality], sides = [120, 180, 256][quality], pos = [], idx = [], col = [], span = 620, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ranges = (plain ? [] : look.ranges).map((r, n) => { const [from, run] = SIDES[r.side], a = light.north + (from + run * r.from) * TURN, b = light.north + (from + run * r.to) * TURN; return { ...r, n, mid: (a + b) / 2, half: Math.abs(b - a) / 2, high: 400 * r.height / (30 + r.dist), tone: new THREE.Color(...r.tone.map(v => v * v)), at: r.dist > 30 ? .86 : .68 }; });
  // The sea lies where the ranges leave the horizon open.
  const open = sea ? Array.from({ length: 24 }, (_, i) => i / 24 * TURN * 2).sort((p, q) => shut(p) - shut(q))[0] : 0;
  function shut(a) { return ranges.reduce((n, r) => n + r.high * Math.max(0, 1.4 - Math.abs(wrap(a - r.mid)) / (r.half + .3)), 0) + Math.abs(wrap(a - light.north - TURN / 2)) * .01 + (Math.abs(wrap(a - Math.atan2(-96, 30))) < 1.1 ? 400 : 0); }
  const field = new THREE.Color(...look.land.map((v, i) => v * [.135, .17, .055][i])), crop = new THREE.Color(...look.land.map((v, i) => v * [.42, .29, .085][i])), fallow = new THREE.Color(...look.earth.map(v => v * v * .8)), stone = new THREE.Color(...look.rock.map(v => v * v * .75)), white = new THREE.Color('#eef2f6');
  const low = (4 + 30 * relief) * (.4 + look.relief.roll * 1.6), wood = (a, r) => .5 + .3 * Math.sin(a * 11 + r * 9) + .28 * Math.sin(a * 23 - r * 21 + 1) + look.relief.wood * .14;
  const rise = (a, r) => {
    const beach = sea ? THREE.MathUtils.smoothstep(Math.abs(wrap(a - open)), .5, 1.05) : 1, ground = low * r * (1 + .6 * Math.sin(a * 5 + r * 4) + .4 * Math.sin(a * 13 - r * 7) + .2 * Math.sin(a * 31 + r * 23));
    let y = Math.max(0, ground) * beach - (1 - beach) * 8 * r, tone = null, peak = 0;
    for (const g of ranges) {
      const u = wrap(a - g.mid) / g.half, end = 1 - THREE.MathUtils.smoothstep(Math.abs(u), .72, 1.25), ridge = g.kind === 'range' ? .62 + .25 * Math.abs(Math.sin(u * (g.peaks ?? 3) * 1.6 + g.n)) + .13 * Math.sin(u * 17 + g.n) + .06 * Math.sin(u * 53) : g.kind === 'cone' ? Math.max(0, 1 - Math.abs(u) * 1.15) ** 1.15 : Math.min(1, Math.max(0, 1.18 - Math.abs(u) ** 2.4) + .05 * Math.sin(u * 29));
      const up = r < g.at ? THREE.MathUtils.smoothstep(r, g.at - .42, g.at) ** (g.kind === 'rock' ? .8 : 1.4) : 1 - (r - g.at) * .5, h = g.high * end * ridge * up * (1 + .07 * Math.sin(a * 61 + r * 34) + .05 * Math.sin(a * 113 - r * 51)); if (h > peak) { peak = h; tone = g; } }
    return { y: y + peak, tone, share: peak / (peak + 14), snow: tone?.snow ? peak > tone.high * tone.snow / tone.height * (.9 + .12 * Math.sin(a * 47)) : false };
  };
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const r = j / rings, a = i / sides * TURN * 2, R = inner + r * span, { y, tone, share, snow } = rise(a, r); pos.push(Math.cos(a) * R, y - .15, Math.sin(a) * R);
    const plot = draw(Math.floor(a * (14 + r * 30)), Math.floor(r * 15) + 77); colour.copy(plot < .34 ? crop : plot < .5 ? fallow : field).lerp(field, .25); if (tone) colour.lerp(tone.tone, share * .85); if (tone?.kind === 'rock') colour.lerp(stone, share * .6); if (snow) colour.lerp(white, .85);
    col.push(colour.r, colour.g, colour.b); if (i && j) { const k = j * (sides + 1) + i; idx.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, onBeforeCompile: s => {
    s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec3 far;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfar=position;');
    // Woods in the folds, hedges between the fields, and bare rock where it is steep.
    s.fragmentShader = noise + plies + 'varying vec3 far;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grove=smoothstep(.5,.6,fbm(far.xz*.021+far.y*.02)+${(look.relief.wood * .05 - .02).toFixed(3)});Ply rough=${lay('grass', 'far.xz*.11+far.y*.05')},crag=${lay(stage.ways.rock, 'vec2(far.x+far.z,far.y*1.6)*.13')};float steep=(1.-smoothstep(.74,.93,abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y)));
      diffuseColor.rgb*=mix(rough.tone,crag.tone,steep)*(.8+.4*fbm(far.xz*.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.075,.028)*(.6+.9*vn(far.xz*.45)),grove*.8*(1.-steep)*step(-.1,far.y));`);
  } })));
  if (sea) scene.add(new THREE.Mesh(new THREE.RingGeometry(inner + 26, 890, 96, 1).rotateX(-Math.PI / 2).translate(0, -.9, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color('#2f6f8c').multiply(new THREE.Color(...look.sea)), roughness: .24, metalness: .1, onBeforeCompile: s => {
    s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec2 off;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noff=position.xz;');
    s.fragmentShader = noise + 'varying vec2 off;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(vn(off*.35)-.5,0.,vn(off*.35+9.)-.5,0.)).xyz*.16);diffuseColor.rgb*=.75+.5*fbm(off*.02);');
  } })));
  // Trees thicken into woods; farms stand among their fields.
  const spots = [], farms = [];
  for (let i = 0, n = [260, 800, 1700][quality]; i < n; i++) { const a = draw(i, 51) * TURN * 2, r = .01 + .5 * draw(i, 52) ** 1.6, { y } = rise(a, r); if (y > -.05 && wood(a, r) + draw(i, 53) * .5 > .72) spots.push([null, Math.cos(a) * (inner + r * span), y - .4, Math.sin(a) * (inner + r * span), 6 + 7 * draw(i, 54)]); }
  const [near, far] = [false, true].map(beyond => spots.filter(([, x, , z]) => Math.hypot(x, z) > 130 === beyond)); if (near.length) stage.plant(near, [5, 9, 14][quality]); if (far.length) stage.plant(far, false);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TURN * 2 + draw(i, 55) * .3, r = .03 + .16 * draw(i, 56), { y } = rise(a, r); if (y > 0) farms.push([at(Math.cos(a) * (inner + r * span), y - .5, Math.sin(a) * (inner + r * span), draw(i, 57) * 6.28), life(i + 400, 2)]); }
  if (farms.length) { const made = [dwelling(stage.ways, 71, 1), dwelling(stage.ways, 83, 2)]; made.forEach((m, k) => { const mine = farms.filter((_, i) => i % 2 === k); if (mine.length) stage.raise(houseOf(m.kind, m.style, m.seed), mine, { far: true, shadow: false }); }); }
}
/** The same local wall and gateway when a scene is staged outside town. */
export function townside(stage, x, z, turn, length) {
  const fort = defencesOf({geography:{placeId:stage.manner.place},startYearBCE:stage.manner.year});
  if (!fort.visible) return;
  const here = at(x, 0, z, turn), side = -Math.PI / 2, runs = [], towers = [];
  for (const e of [-1, 1]) for (let i = 0; 9.8 + i * 10 < length / 2; i++) {
    runs.push([here.clone().multiply(at(e * (9.8 + i * 10), 0, 0, side))]);
    if (fort.towers && i % fort.spacing === Math.floor(fort.spacing/2))
      towers.push([here.clone().multiply(at(e * (14.8 + i * 10), 0, 1, side))]);
  }
  stage.raise(workShape('curtain', fort.style), runs);
  if(towers.length)stage.raise(workShape('bastion', fort.style), towers);
  stage.raise(workShape('gatehouse', fort.style), [[here.clone().multiply(at(0, 0, 0, side))]]);
}
/** Figures of bronze as one shape: [body, gesture, x, y, size, z, turn]. */
export function statue(figures, quality) {
  const rig = bodyRig(), metal = new THREE.MeshStandardMaterial({ color: '#a5762f', roughness: .42, metalness: .72 }), group = new THREE.Group();
  for (const [kind, clip, x, y, size, z = 0, turn = 0] of figures) { const g = cast(person(kind, [.07, .045, .032][quality]), rig, CLIPS[clip](.35)); g.deleteAttribute('color'); const m = new THREE.Mesh(g, metal); m.position.set(x, y, z); m.rotation.y = turn; m.scale.setScalar(size); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
/** How the ground of a place differs from the Italian mean: its soil and its turf, as factors on a colour. */
export const soils = look => ({ soil: look.earth.map((v, i) => (v / DEFAULT_LOOK.earth[i]) ** 1.4), turf: [...look.land] });
export const vec = v => `vec3(${v.map(n => n.toFixed(4)).join(',')})`;
/** A square laid with slabs, worn along the ways across it, in the earth of the place: `half` by `deep` metres either side of (x, z). Round about it is trodden earth, or grass where it is `grown`. */
export function paved({ forge, ways, look }, x, z, half, deep, grown = false) {
  const { soil, turf } = soils(look);
  // Squared slabs where there is stone to cut; where the rivers bring the only stone, cobbles.
  const paving = new THREE.MeshStandardMaterial({ roughness: .86 }), cobbled = ways.rock === 'cobble', cut = look.tints.stone.map((v, i) => v * ({ schist: [.74, .8, .88], karst: [1.12, 1.14, 1.16], tuff: [1.04, .99, .9] }[ways.rock]?.[i] ?? 1));
  paving.onBeforeCompile = s => {
    s.uniforms.forge = forge;
    s.vertexShader = 'varying vec3 g;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ng=position;');
    s.fragmentShader = noise + plies + `varying vec3 g;
     vec3 slab(vec2 p,out vec2 lean){float row=floor(p.y/.92);vec2 q=vec2(p.x+h21(vec2(row,3.))*2.3,p.y);float w=1.15+.5*h21(vec2(row,9.));vec2 id=vec2(floor(q.x/w),row),f=vec2(fract(q.x/w)*w,fract(p.y/.92)*.92);
      float e=min(min(f.x,w-f.x),min(f.y,.92-f.y))+(vn(p*7.)-.5)*.03;lean=(vec2(h21(id),h21(id+7.))-.5)*.09;return vec3(smoothstep(.004,.034,e),h21(id+1.),e);}\n` +
      s.fragmentShader.replace('#include <map_fragment>', `
      vec2 lean;vec3 k=slab(g.xz,lean);float far=smoothstep(12.,60.,length(vViewPosition)),in_=(1.-smoothstep(-1.5,1.5,max(abs(g.x-(${x.toFixed(1)}))-${half.toFixed(1)},abs(g.z-(${z.toFixed(1)}))-${deep.toFixed(1)})+(vn(g.xz*.8)-.5)*2.));
      vec3 stone=mix(vec3(.40,.33,.235),vec3(.52,.45,.345),k.y)*(.75+.42*fbm(g.xz*2.3))*(.9+.2*vn(g.xz*31.));Ply dressed=${lay('hewn', 'g.xz+k.y*7.')},pebbles=${lay('cobble', 'g.xz')},trod=${lay('earth', 'g.xz*.9')};
      stone=stone*${vec(cut)}*dressed.tone;stone=mix(vec3(.17,.135,.085)*${vec(soil)}*trod.tone,stone,mix(k.x,.88,far));vec2 lie=mix(trod.slope,dressed.slope*.8,k.x);${cobbled ? 'stone=vec3(.36,.33,.28)*pebbles.tone;lie=pebbles.slope;k=vec3(1.);lean=vec2(0.);' : ''}
      vec3 earth=mix(vec3(.33,.235,.13),vec3(.5,.38,.23),fbm(g.xz*.6)*1.1)*(.8+.4*vn(g.xz*9.))*${vec(soil)}*trod.tone;lie=mix(trod.slope,lie,in_);${grown ? `Ply sod=${lay('grass', 'g.xz')};float bare=smoothstep(.55,.75,fbm(g.xz*.09)+.25*exp(-abs(g.z)*.12));earth=mix(mix(vec3(.17,.2,.06),vec3(.36,.31,.12),smoothstep(.25,.7,fbm(g.xz*.13)+.2*vn(g.xz*3.)))*${vec(turf)}*sod.tone,earth,bare);lie=mix(mix(sod.slope,trod.slope,bare),lie,in_);` : ''}
      diffuseColor.rgb=mix(earth,stone,in_);`)
      .replace('#include <normal_fragment_maps>', 'vec3 tip=vec3(lean.x+(vn(g.xz*13.)-.5)*.16,0.,lean.y+(vn(g.xz*13.+5.)-.5)*.16)*(1.-far);tip+=vec3(dFdx(k.x),0.,dFdy(k.x))*(1.-far)*.5*in_-vec3(lie.x,0.,lie.y)*.8;normal=normalize(normal+(viewMatrix*vec4(tip,0.)).xyz);');
  };
  return paving;
}
/** Dust: soft puffs that rise, drift and thin out. */
export class Dust {
  constructor(count, tint, spread = 1.9) {
    this.count = count; this.spread = spread; this.next = 0; this.life = new Float32Array(count); this.speed = new Float32Array(count * 3);
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    this.place = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); this.look = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('place', this.place); g.setAttribute('look', this.look); g.instanceCount = count;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(tint) } },
      vertexShader: `attribute vec4 place;attribute vec2 look;varying vec2 q;varying vec2 l;
       void main(){q=position.xy*2.;l=look;float c=cos(look.y),s=sin(look.y);vec4 v=modelViewMatrix*vec4(place.xyz,1.);v.xy+=mat2(c,s,-s,c)*position.xy*place.w;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `${noise}varying vec2 q;varying vec2 l;uniform vec3 tint;
       void main(){float r=length(q),a=(1.-smoothstep(.15,1.,r))*(.35+.9*fbm(q*1.6+l.y*7.))*l.x;if(a<.004)discard;gl_FragColor=vec4(tint*(.86+.3*q.y*.4),a);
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
      p[i * 4 + 3] += dt * this.spread;
      this.look.setX(i, Math.max(0, this.life[i]) * Math.min(1, (1 - this.life[i]) * 7) * .52);
    }
    this.place.needsUpdate = this.look.needsUpdate = true;
  }
}
