import { bankAt, defencesOf } from './fortifications.js';
// The country as a landscape seen from a height: measured hills under the drawn plan of roads, streams, holdings and woods;
// farms, hamlets and the town in small, each of the shapes they have in the street; trees by the thousand; the sea with its
// depth. Lengths are those of the plan (hinterland-geo.js), five metres to one; buildings and trees are drawn larger than
// life, as on any illustrated map. Presentation only.
import * as THREE from 'three';
import { SURFACES } from './forge.js';
import { hasDesign, houseShape, houseOf, houseSurface } from './domus.js';
import { waysOf, placeColours, dwelling, premises, life } from './building-ways.js';
import { workShape } from './works.js';
import { treeShapes, leafMaterial, FOLIAGE } from './greenery.js';
import { cast } from './stage/sculpt.js';
import { bodyRig, person, horseRig, sheepShape, oxShape, amble, CLIPS } from './stage/creatures.js';
import { noise, housingStanding, houseLevel, wearStage, greekTemples, visualFor, pavedStreets } from './scene-model.js';
import { fbm } from './cartography.js';
import { MARSHES } from './ancient-coast.js';
import { lookFor, treeFor, localTrees } from './place-look.js';
import { wallPieces } from './town-circuit.js';
import { ruralCulture } from './hinterland-detail.js';
import { estateLane } from './hinterland-model.js';

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wealth = e => Number(String(e.owner).replace(/\D/g, '')) % 4 || 0;
/** Colours of worked land: standing corn, pulse, fallow and new plough, by season. */
const TILTH = [['#8fa653', '#a3b05f', '#7f9a4b', '#b3a876', '#94844f', '#9db062'], ['#dcbd6c', '#cfa956', '#e3cb84', '#b9a35f', '#a98d5a', '#d4b468'], ['#8f7049', '#a58a5c', '#7c6241', '#b39a6b', '#9b8455', '#87764a'], ['#7d8350', '#8d7a50', '#6f7a48', '#94835a', '#83804f', '#788450']];

/** The plan painted as three sheets: the colour of tilled land; road, water and tilth; and the lie of the furrows, wood and trodden earth. */
function sheets(land, { width, season, ground }) {
  const k = width / land.W, height = Math.round(land.H * k);
  const sheet = fill => { const s = document.createElement('canvas'); s.width = width; s.height = height; const c = s.getContext('2d', { willReadFrequently: true }); c.fillStyle = fill; c.fillRect(0, 0, width, height); c.scale(k, k); c.lineCap = c.lineJoin = 'round'; return c; };
  const colour = sheet('#8f9a55'), ways = sheet('#000'), lie = sheet('#000');
  const trace = (c, p, closed = false) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (closed) c.closePath(); };
  const stroke = (c, p, ink, w) => { trace(c, p); c.strokeStyle = ink; c.lineWidth = w; c.stroke(); };
  for (const c of [ways, lie]) c.globalCompositeOperation = 'lighter';
  for (const f of land.fields) {
    const slant = f.slant, tones = TILTH[season], ring = f.polygon;
    for (const c of [colour, ways, lie]) { c.save(); trace(c, ring, true); c.clip(); c.translate(f.x, f.y); c.rotate(slant); }
    const across = 19 + 9 * noise(f.id, 41); let row = 0;
    for (let y = -170; y < 170; row++) {
      const deep = across * (.7 + .7 * noise(f.id, row + 60));
      for (let x = -190, col = 0; x < 190; col++) {
        const long = 60 + 70 * noise(f.id * 31 + row, col + 7), pick = noise(f.id * 17 + row * 5, col + 90), tone = f.orchard ? '#8d9650' : tones[Math.floor(pick * tones.length)];
        colour.fillStyle = tone; colour.fillRect(x, y, long, deep); if (!f.pasture) { ways.fillStyle = f.orchard ? '#000058' : '#0000ff'; ways.fillRect(x + 1.1, y + 1.1, long - 2.2, deep - 2.2); }
        // The angle of the rows, a half turn to the full scale; some strips are worked across the others.
        const turn = ((slant + (pick > .8 ? Math.PI / 2 : 0)) / Math.PI % 1 + 1) % 1; lie.globalCompositeOperation = 'source-over'; lie.fillStyle = `rgb(${Math.round(turn * 255)},0,0)`; lie.fillRect(x, y, long, deep); lie.globalCompositeOperation = 'lighter'; x += long;
      }
      y += deep;
    }
    for (const c of [colour, ways, lie]) c.restore();
  }
  const cut = (p, w) => { for (const c of [ways]) { c.globalCompositeOperation = 'multiply'; stroke(c, p, '#ffff00', w); c.globalCompositeOperation = 'lighter'; } };
  for (const [p, w, tone] of land.ways) { cut(p, w * 1.9); ways.globalCompositeOperation = 'lighten'; stroke(ways, p, '#3c0000', w * 1.7); stroke(ways, p, tone, w); ways.globalCompositeOperation = 'lighter'; }
  for (const ring of land.fens) { trace(ways, ring, true); ways.globalCompositeOperation = 'lighten'; ways.fillStyle = '#006a00'; ways.fill(); }
  for (const [p, w] of land.streams) { cut(p, w * 1.7); ways.globalCompositeOperation = 'lighten'; for (const [grow, ink] of [[1.55, '#003800'], [1.25, '#007800'], [1, '#00d000'], [.6, '#00ff00']]) stroke(ways, p, ink, w * grow); ways.globalCompositeOperation = 'lighter'; }
  for (const [x, y, rx, ry, s = 1] of land.yards) for (const c of [ways, lie]) { const ink = c === ways ? '#ffff00' : `rgba(0,0,255,${s})`; c.globalCompositeOperation = c === ways ? 'multiply' : 'lighten'; const g = c.createRadialGradient(0, 0, .55, 0, 0, 1); c.save(); c.translate(x, y); c.scale(rx, ry); if (c === lie) { g.addColorStop(0, ink); g.addColorStop(1, 'rgba(0,0,255,0)'); c.fillStyle = g; } else c.fillStyle = ink; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); c.globalCompositeOperation = 'lighter'; }
  ground(ways, lie);
  const read = (c, x, y) => { const X = clamp(Math.round(x * k), 0, width - 1), Y = clamp(Math.round(y * k), 0, height - 1); return pixels.get(c).data.subarray((Y * width + X) * 4, (Y * width + X) * 4 + 3); }, pixels = new Map([ways, lie].map(c => [c, c.getImageData(0, 0, width, height)]));
  return { colour, ways, lie, free: (x, y) => { const a = read(ways, x, y), b = read(lie, x, y); return a[0] < 30 && a[1] < 20 && a[2] < 20 && b[2] < 60; }, texture: (c, srgb) => { const t = new THREE.CanvasTexture(c.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t; } };
}

const landShader = `
uniform sampler2D colourMap,waysMap,lieMap,bed;uniform vec2 sheet;uniform vec3 meadow,meadowB,earth,rock;uniform float season,time,snow;varying vec3 land;varying float slope;vec3 bent;float shine;
precision highp sampler2DArray;uniform sampler2DArray forge;
float H(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
float B(vec2 p){return N(p)*.5+N(p*2.03+7.)*.25+N(p*4.1+3.)*.125+N(p*8.3+1.)*.0625;}
vec4 skin(float layer,vec2 p,float wide,inout vec2 lean,float deep){vec2 at=p/wide;const float e=1./512.;vec4 s=texture(forge,vec3(at,layer));lean+=deep*vec2(texture(forge,vec3(at+vec2(e,0.),layer)).a-s.a,texture(forge,vec3(at+vec2(0.,e),layer)).a-s.a);return s;}
vec3 countryside(){
 vec2 p=land.xz,uv=p/sheet;float wander=B(p*.05);vec2 q=p+3.4*(vec2(N(p*.16),N(p*.16+40.))-.5);
 vec3 ways=texture2D(waysMap,q/sheet).rgb,lie=texture2D(lieMap,uv).rgb;vec2 lean=vec2(0.);shine=0.;
 float grain=length(fwidth(p));
 vec4 sod=skin(${SURFACES.grass.layer}.,p,17.,lean,2.6);
 float macro=smoothstep(.22,.72,B(p*.011+3.)),patchy=smoothstep(.35,.68,B(p*.037+11.));
 vec3 c=mix(meadow,meadowB,macro*.62+patchy*.38);c*=(.70+.36*wander)*vec3(.97,1.,.9);c=mix(c,earth*1.05,smoothstep(.60,.80,B(p*.024+21.))*.42);
 c*=mix(vec3(1.),sod.rgb/vec3(.42,.42,.24)*.86,.62);
 // Copses and scrub darken the hollows between open pasture.
 c*=1.-.24*smoothstep(.5,.72,B(p*.02+77.));
 // Bare rock and scree where the ground is steep.
 float cliff=smoothstep(.10,.30,slope+.09*(wander-.45));vec2 none=vec2(0.);vec4 crag=skin(${SURFACES.rubble.layer}.,p,26.,none,0.);c=mix(c,rock*(.62+.55*crag.a)*(.8+.4*wander),cliff*.85);
 // Tilled strips, their furrows turned with the plough.
 float tilled=smoothstep(.3,.62,ways.b+.16*(N(p*.9)-.5));if(tilled>.01){
  vec3 crop=texture2D(colourMap,uv).rgb;float a=lie.r*3.14159,row=dot(p,vec2(-sin(a),cos(a)))/2.3;float line=.5+.5*cos(row*6.28318),near=1.-smoothstep(.12,.55,fwidth(row));
  crop*=.80+.36*B(p*.09)+.18*(N(p*.55)-.5);crop*=mix(.93,.70+.40*line,near);crop*=mix(vec3(1.),sod.rgb/vec3(.42,.42,.24)*.9,.38);c=mix(c,crop,tilled);lean+=tilled*near*.55*sin(row*6.28318)*vec2(-sin(a),cos(a));}
 float balk=smoothstep(.12,.3,ways.b)*(1.-smoothstep(.42,.7,ways.b));c=mix(c,c*vec3(.74,.84,.62),balk*.7);
 // Trodden yards and streets.
 vec4 soil=skin(${SURFACES.earth.layer}.,p,15.,none,0.);float yard=smoothstep(.12,.55,lie.b+.2*(wander-.45));c=mix(c,earth*(.72+.5*soil.rgb.r)*(.9+.2*N(p*.3)),yard);
 float road=smoothstep(.16,.62,ways.r+.12*(N(p*.8)-.5)),verge=smoothstep(.05,.2,ways.r)*(1.-road);c=mix(c,earth*.72,verge*.55);
 vec2 press=vec2(0.);vec4 stones=skin(ways.r>.93?${SURFACES.basalt.layer}.:${SURFACES.gravel.layer}.,p,11.,press,3.);c=mix(c,(ways.r>.93?vec3(.60,.58,.54):earth*1.32)*(.62+.55*stones.a),road);lean=mix(lean,press,road);
 // The stream: reeds and mud at the edge, then water taking the light of the sky.
 float damp=smoothstep(.08,.30,ways.g),fen=smoothstep(.36,.40,ways.g)*(1.-smoothstep(.43,.46,ways.g)),wet=smoothstep(.40,.58,ways.g+.10*(N(p*.7)-.5)+fen*.62*(B(p*.045+9.)-.42));c=mix(c,mix(vec3(.33,.39,.19),vec3(.45,.45,.25),B(p*.06+5.))*(.72+.5*N(p*1.3)),damp*(1.-wet)*.9);
 if(wet>.01){vec2 flow=p*.23+vec2(time*.5,time*.2);float w=N(flow*vec2(1.,3.))*.6+N(flow*3.1)*.4;vec3 deep=mix(vec3(.14,.27,.25),vec3(.055,.17,.20),smoothstep(.6,1.,ways.g));c=mix(c,deep*(.8+.5*w)+vec3(.05,.08,.09)*smoothstep(.55,.8,w),wet);lean=mix(lean,vec2(w-.5,N(flow*2.+9.)-.5)*.5,wet);shine=wet;}
 // The strand, and what lies under the shallows.
 float inland=-texture2D(bed,uv).g,strand=(1.-smoothstep(4.,15.,inland+9.*(wander-.45)))*step(land.y,14.);c=mix(c,vec3(.80,.72,.54)*(.84+.24*soil.a),strand*(1.-wet)*(1.-road));
 c=mix(c,vec3(.93,.94,.97)*(.9+.12*wander),snow*(1.-cliff*.6)*(1.-wet)*smoothstep(.2,.5,macro+wander*.5));
 bent=vec3(-lean.x,0.,-lean.y);return c*c*mix(1.,.98,season);
}
`;

/** Water that shows its bed near the shore, breaks there in lines of foam and catches the sun further out. */
function seaMaterial(land, heights, tone) {
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { bed: { value: heights }, sheet: { value: new THREE.Vector2(land.W, land.H) }, time: { value: 0 }, tone: { value: new THREE.Vector3(...tone) }, sun: { value: new THREE.Vector3(-.55, .68, .2).normalize() } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform sampler2D bed;uniform vec2 sheet;uniform float time;uniform vec3 tone,sun;
float H(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
float W(vec2 q){float t=time;return N(q*.055+vec2(t*.05,t*.03))*.5+N(q*vec2(.10,.19)+vec2(-t*.09,t*.07))*.28+N(q*vec2(.31,.55)+vec2(t*.2,-t*.13))*.14+N(q*vec2(.9,1.5)+vec2(-t*.4,t*.3))*.08;}
void main(){vec2 uv=p/sheet;vec4 b=texture2D(bed,uv);float depth=2.2-b.r,out_=max(0.,b.g);
 float w=W(p),e=.9;vec3 n=normalize(vec3((w-W(p+vec2(e,0.)))*3.2,1.,(w-W(p+vec2(0.,e)))*3.2));
 vec3 shallow=vec3(.20,.50,.46),mid=vec3(.06,.245,.285),deep=vec3(.020,.105,.165);float d=smoothstep(0.,9.,out_+depth*.35+1.4*(w-.5));
 vec3 c=mix(shallow,mid,smoothstep(0.,.55,d));c=mix(c,deep,smoothstep(.35,1.,smoothstep(4.,60.,out_)));c*=tone*(.74+.5*w);
 vec3 view=normalize(vec3(0.,.72,.69)),h=normalize(sun+view);float spark=pow(max(0.,dot(n,h)),190.);c+=vec3(1.,.93,.78)*spark*.55;c+=vec3(.10,.16,.20)*pow(1.-max(0.,dot(n,view)),3.);
 float line=out_*.62-time*.35+2.2*N(p*.05),swell=smoothstep(.80,.97,sin(line*1.6)*.5+.5)*(1.-smoothstep(1.5,9.,out_))*smoothstep(.35,.7,N(p*.35+time*.05));
 float lace=(1.-smoothstep(.1,1.35,out_+1.1*(N(p*.42+time*.12)-.5)))*smoothstep(.30,.66,N(p*1.4-time*.1));c=mix(c,vec3(.80,.86,.84),clamp(swell*.55+lace*.85,0.,.9));
 float a=smoothstep(-.35,1.5,depth+.5*(w-.5));gl_FragColor=vec4(c,clamp(a*mix(.74,1.,d)+lace*.5*step(0.,depth+.6),0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}

/** What the countryside of this campaign is made of, whether its land was surveyed or drawn for it. */
export function landOf(model, world, surface) {
  const geo = model.geo, W = geo ? 1800 : model.extent.width, H = geo ? 1360 : model.extent.height, town = model.city, unproject = geo?.unproject ?? ((x, y) => [x / 5000, -y / 5000]);
  const wet = (x, y) => geo ? !geo.onLand(...unproject(x, y)) : false, lanes = model.estates.map(e => [estateLane(model, e).slice(0, 4), e.connected ? 6 : 3.4, e.connected ? '#c00000' : '#780000']);
  const joins = model.hamlets.map(h => geo ? [[h.x, h.y], [(h.x + town.x) / 2 + (h.y - town.y) * .08, (h.y + town.y) / 2 - (h.x - town.x) * .08], [town.x, town.y]] : [[h.y < 400 ? 560 : 550, h.y], [h.x + (h.x < 500 ? 70 : -70), h.y - 8], [h.x, h.y]]);
  const paved = pavedStreets(world) ? '#f80000' : '#dc0000';
  return {
    W, H, town, unproject, wet, at: surface.at, cell: geo?.cell ?? 120,
    fields: model.estates.map(e => ({ id: e.id, x: e.x, y: e.y, polygon: e.polygon, orchard: /olive|fruit|vine|grape/.test(e.crop), pasture: e.grazing.length > 0, slant: geo && !geo.irregular ? (e.id % 2 ? 0 : Math.PI / 2) + (noise(e.id, 77) - .5) * .1 : (noise(e.id, 77) - .5) * 1.6 })),
    ways: [...lanes, ...joins.map(p => [p, 9, '#d00000']), ...(geo ? geo.tracks.map(p => [p, 7, '#b00000']) : [[[[town.x, town.y], [550, 130], [570, 350], [540, 550], [565, 760]], 12, '#e00000']]), ...(geo?.roads ?? []).map(p => [p, 12, paved])],
    streams: [...(geo?.rivers ?? []).map(p => [p, 17]), ...(model.waterway ? [[model.waterway.route, 46]] : [])],
    fens: geo ? MARSHES.map(m => m.ring.map(([lon, lat]) => geo.project(lon, lat))).filter(r => r.some(([x, y]) => x > -200 && x < W + 200 && y > -200 && y < H + 200)) : [],
    yards: [...model.estates.map(e => [e.x, e.y + 8, 42, 30, .8]), ...model.hamlets.map(h => [h.x, h.y + 4, 52, 36, .9])]
  };
}

export function buildCountry(model, world, surface, { forge, fine = true, definitions = null }) {
  const scene = new THREE.Scene(), land = landOf(model, world, surface), { W, H, at, town, unproject } = land, geo = model.geo, season = SEASONS.indexOf(model.region.season), culture = ruralCulture(world), look = lookFor(world.geography), extra = localTrees(world.geography);
  const owned = [], own = x => (owned.push(x), x), manner = waysOf(world.geography, world), house = own(houseSurface(forge, placeColours(world.geography, look)));
  // Everything built goes into one list a shape, and each list becomes one instanced mesh.
  const lots = new Map(), dummy = new THREE.Object3D(), shapes = new Map();
  const fort = defencesOf(world);
  const shape = name => {
    if (!shapes.has(name)) {
      const design = name === 'greekTemple' ? ['temple',{columns:6,wall:'white'}] :
        name === 'watchPost' ? ['bastion',{...fort.style,watch:true,timber:fort.style.timber||fort.style.bank}] :
        name === 'roundTower' ? ['bastion',{...fort.style,round:true}] :
        name === 'bankGate' ? ['gatehouse',{...fort.style,bank:true}] :
        name === 'bank' ? ['curtain',{...fort.style,bank:true}] :
        ['curtain','bastion','gatehouse'].includes(name) ? [name,fort.style] : [name];
      const full=own(built.has(name)?houseOf(...built.get(name)):hasDesign(name)?houseShape(name):workShape(...design));
      own(full.userData.plain);
      shapes.set(name,full);
    }
    return shapes.get(name);
  };
  const built = new Map(), lodge = made => { built.set(made.key, [made.kind, made.style, made.seed]); return made.key; };
  const put = (name, x, z, size, turn = 0, { tall = 1, y = at(x, z), long = 1, squash = 1, tone = life(Math.round(x * 7 + z), 2) } = {}) => { if (!lots.has(name)) lots.set(name, []); dummy.position.set(x, y, z); dummy.rotation.set(0, turn, 0); dummy.scale.set(size, size * tall, size * long); dummy.updateMatrix(); const m = dummy.matrix.clone(); if (squash !== 1) m.premultiply(new THREE.Matrix4().makeTranslation(0, 0, z).multiply(new THREE.Matrix4().makeScale(1, 1, squash)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -z))); lots.get(name).push([m, tone.clone()]); };
  const groves = new Map(), plant = (kind, x, z, size, tone = 0) => { const y = at(x, z); if (y < 2.4) return; if (!groves.has(kind)) groves.set(kind, []); groves.get(kind).push([x, y, z, size, tone]); };
  const home = (x, z, id, size, turn, kind = 'housing') => put(lodge(kind === 'housing' ? dwelling(manner, id, 1 + id % 2) : premises(manner, kind, id)), x, z, size * (.92 + .16 * noise(id, 77)), turn + (noise(id, 78) - .5) * .2, { tone: life(id, 1 + Math.floor(noise(id, 79) * 3.4), 100, .3) });

  // The town, parcel by parcel, as it stands on the town map.
  let cell = 0;
  const ground = (ways, lie) => {
    if (!geo) return;
    const { core, X, Z } = surface.town; cell = surface.town.cell;
    for (const c of [ways, lie]) c.globalCompositeOperation = 'source-over';
    for (const t of core) { const x = X(t.x), z = Z(t.y); ways.fillStyle = t.road ? '#d60000' : '#000'; ways.fillRect(x - .4, z - .4, cell + .8, cell * .86 + .8); lie.fillStyle = 'rgb(0,0,235)'; lie.fillRect(x - .4, z - .4, cell + .8, cell * .86 + .8); }
  };
  const plan = sheets(land, { width: fine ? 2700 : 1500, season, ground });
  if (geo) {
    const { core, X, Z } = surface.town, map = world.map, greek = greekTemples(world), db = definitions, C = cell / .92, standing = housingStanding(map, db);
    for (const t of core) {
      const b = t.building, x = X(t.x + .5), z = Z(t.y + .5); if (!b || b.type === 'annex' || b.condition === 0) { if (!b && !t.road && noise(t.id, 61) > .72) plant(['cypress', 'pine', 'oak'][t.id % 3], x, z, cell * (.7 + .4 * noise(t.id, 62)), t.id); continue; }
      const v = visualFor(b.type, db), big = db?.[b.type]?.footprint === 2, size = C * (big ? 1.9 : 1), cx = big ? X(t.x + 1) : x, cz = big ? Z(t.y + 1) : z, k = t.id;
      if (b.progress < 100) { put('drystone', cx, cz, C * .8, 0, { squash: .86 }); continue; }
      const name = v === 'temple' ? greek.has(t.id) ? 'greekTemple' : 'temple' : ['forum', 'market', 'basilica', 'curia', 'macellum', 'porticus', 'emporium', 'barracks'].includes(v) ? 'hall' : ['well', 'fountain'].includes(v) ? 'well' : v === 'tower' || v === 'watch' ? 'watchPost' : lodge(v === 'housing' ? dwelling(manner, k, houseLevel(t, standing.get(k)), standing.get(k)) : premises(manner, v, k));
      if (['road', 'wall', 'pasture'].includes(v)) continue;
      put(name, cx, cz, size, v === 'housing' ? Math.floor(noise(k, 33) * 4) * Math.PI / 2 : 0, { squash: .9, tone: life(k, wearStage(world, t, v), b.condition) });
    }
    let towers = 0;
    for (const p of wallPieces(map,fort)) {
      const x = X(p.x), z = Z(p.y), y = Math.max(at(x, z), 2.6);
      if (p.kind === 'gate') put(bankAt(fort.style,p.turn) ? 'bankGate' : 'gatehouse', x, z, cell * 1.02, p.turn, { y, tall: 1.12 });
      else if (p.kind === 'tower') put(fort.place === 'paestum' && towers++ % 5 === 3 ? 'roundTower' : 'bastion', x, z, cell * 1.05, p.turn, { y, tall: 1.12 });
      else { const dx = X(p.b[0]) - X(p.a[0]), dz = Z(p.b[1]) - Z(p.a[1]), long = Math.hypot(dx, dz); put(bankAt(fort.style,p.turn) ? 'bank' : 'curtain', x, z, cell, Math.atan2(dx, dz), { y, long: (long + 1.2) / cell, tall: 1.05 }); }
    }
  }
  // Holdings: the richer the owner, the larger the house and the more that stands about it.
  const vineRow = (e, inside) => { const a = land.fields[e.id].slant, c = Math.cos(a), s = Math.sin(a), grape = /grape|vine/.test(e.crop) || e.grove === 'grapes', along = grape ? 5.6 : 13, across = grape ? 9 : 15, reach = 74, from = inside ? -reach : -reach, to = inside ? reach : -reach + across * 3; for (let v = from; v <= to; v += across) for (let u = -reach; u <= reach; u += along) { const x = e.x + u * c - v * s, z = e.y + u * s + v * c; if (Math.abs(x - e.x) < 34 && Math.abs(z - e.y - 4) < 27 || !within(x, z, e.polygon)) continue; plant(grape ? 'vine' : /fruit/.test(e.crop) ? 'beech' : 'olive', x + noise(u, v) * 1.4, z + noise(v, u) * 1.4, grape ? 5.2 : 10 + 3 * noise(Math.round(x), Math.round(z)), e.id); } };
  for (const e of model.estates) {
    const rank = wealth(e), { x, y: z, id } = e, orchard = /olive|fruit|vine|grape/.test(e.crop), side = id % 2 ? 1 : -1;
    home(x, z - 2, id, 25 + rank * 1.5, 0, rank > 2 ? 'housing' : 'farm'); if (rank > 0) home(x + side * 25, z + 3, id + 5, 17, side > 0 ? -Math.PI / 2 : Math.PI / 2, rank > 1 ? 'granary' : 'workshop'); if (rank > 1) home(x - side * 24, z + 7, id + 9, 16, side > 0 ? Math.PI / 2 : -Math.PI / 2); if (rank > 2) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) plant('cypress', x + s * 6, z + 18 + i * 7, 15 + 3 * noise(id, i), i);
    put('well', x - 4 + side * 9, z + 17, 13); if (!orchard && !e.grazing.length) for (let i = 0; i < 1 + rank; i++) put('stack', x + 24 - i * 11 * side, z - 21 + 5 * noise(id, i + 3), 15 + 4 * noise(id, i));
    if (orchard) vineRow(e, true); else if (e.grove) vineRow(e, false);
    for (let i = 0; i < 5; i++) plant(['oak', 'pine', 'poplar', 'olive', 'oak'][(i + id) % 5], x + (noise(id, i + 20) - .5) * 88, z - 20 - noise(id, i + 25) * 12, 15 + 7 * noise(id, i + 30), id + i);
    // Hedges on the larger holdings, dry walls on the rest, broken where the lane comes in.
    for (let i = 0, ring = e.polygon; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, by - ay), turn = Math.atan2(bx - ax, by - ay);
      if (rank >= 2) for (let t = 3; t < len; t += 4.6) { const n = noise(id * 97 + i, Math.round(t)); if (n < .09) continue; const px = ax + (bx - ax) * t / len + (n - .5) * 2, pz = ay + (by - ay) * t / len + (noise(Math.round(t), id) - .5) * 2; if (plan.free(px, pz) || n > .25) plant(n > .93 ? 'oak' : 'bush', px, pz, n > .93 ? 15 : 6.4 + 3 * n, id + i); }
      else for (let t = 6; t < len; t += 11.4) { if (noise(id * 91 + i, Math.round(t)) < .12) continue; const px = ax + (bx - ax) * t / len, pz = ay + (by - ay) * t / len; if (at(px, pz) > 2.4) put('drystone', px, pz, 11.6, turn, { tall: 1.5 }); }
    }
  }
  for (const h of model.hamlets) { const n = 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + noise(Math.round(h.x), 5), r = 27 + 9 * noise(i, Math.round(h.y)); home(h.x + Math.cos(a) * r * 1.25, h.y + Math.sin(a) * r * .82, i * 7 + Math.round(h.x), 18 + 3 * noise(i, 9), Math.round((Math.PI / 2 - a + Math.PI) / (Math.PI / 2)) * Math.PI / 2, i === 3 ? 'workshop' : 'housing'); } put('well', h.x, h.y + 3, 15); for (let i = 0; i < 6; i++) plant(['oak', 'cypress', 'olive', 'pine'][i % 4], h.x + (noise(i, Math.round(h.x)) - .5) * 120, h.y - 38 - 12 * noise(Math.round(h.y), i), 16 + 6 * noise(i, 4), i); }
  const shrine = model.sanctuary ?? { x: 575, y: 480 }; put(culture === 'hellenic' ? 'greekTemple' : 'temple', shrine.x, shrine.y, 25); for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; plant('cypress', shrine.x + Math.cos(a) * 24, shrine.y + Math.sin(a) * 17, 19 + 4 * noise(i, 8), i); }
  // A bridge wherever a road crosses a stream.
  const spans = [];
  for (const [p, w] of land.ways) if (w > 6) for (let i = 1; i < p.length; i++) for (const [q] of land.streams) for (let j = 1; j < q.length; j++) { const c = crossing(p[i - 1], p[i], q[j - 1], q[j]); if (c && !spans.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 70)) spans.push(c) && put('bridge', c[0], c[1], 21, -Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), { y: Math.max(2.2, at(...c) - 1.2), tall: .8 }); }
  // Woods where the ground is rough or high, thickest at their hearts; single trees and thickets elsewhere.
  const step = fine ? 8.5 : 14, spots = [];
  for (let z = 6; z < H; z += step) for (let x = 6; x < W; x += step) {
    const a = Math.round(x), b = Math.round(z), jx = x + (noise(a, b) - .5) * step * 1.3, jz = z + (noise(b, a) - .5) * step * 1.3; if (jx < 0 || jz < 0 || jx > W || jz > H) continue; const h = at(jx, jz); if (h < 2.7 || !plan.free(jx, jz)) continue;
    if (geo && Math.hypot(jx - town.x, (jz - town.y) * 1.1) < land.cell * 1.12) continue;
    const [lon, lat] = unproject(jx, jz), rough = Math.abs(at(Math.min(W, jx + 9), jz) - h) + Math.abs(at(jx, Math.min(H, jz + 9)) - h), wooded = fbm(lon * 160, lat * 160, 23, 4) + Math.min(.22, h / 380) + Math.min(.16, rough * .03) - (h > 330 ? .5 : 0) - look.arid * .24, draw = noise(a + 7, b + 3);
    if (wooded > .585 + .07 * draw) spots.push([jx, jz, draw, 1]); else if (wooded > .5 && draw > .86 || draw > .975) spots.push([jx, jz, noise(b, a + 5), 0]);
  }
  // A country all forest is drawn with fewer, not with none.
  const most = fine ? 7600 : 2600, thin = Math.min(1, most / spots.length);
  for (const [x, z, draw, dense] of spots) { if (thin < 1 && noise(Math.round(x * 5), Math.round(z * 7)) > thin) continue; const kind = treeFor(look, noise(Math.round(x), Math.round(z) + 1), extra), size = (dense ? 14 : 12) + 7 * draw; plant(!dense && draw < .55 ? 'bush' : kind === 'pine' && draw > .5 && !extra?.palm ? 'pine' : Object.hasOwn(FOLIAGE, kind) ? kind : 'oak', x, z, !dense && draw < .55 ? 6 + 5 * draw : size, Math.round(x * 3 + z)); }
  // Reeds and alders over the fens.
  for (const ring of land.fens) { const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.max(4, Math.min(...xs)), x1 = Math.min(W - 4, Math.max(...xs)), y1 = Math.min(H - 4, Math.max(...ys)); for (let y = Math.max(4, Math.min(...ys)); y < y1; y += 9) for (let x = x0; x < x1; x += 9) { const a = Math.round(x), b = Math.round(y), jx = x + 9 * noise(a, b), jy = y + 9 * noise(b, a); if (noise(a + 3, b) > .42 || !within(jx, jy, ring)) continue; plant(noise(b + 5, a) > .93 ? 'oak' : 'reed', jx, jy, noise(b + 5, a) > .93 ? 12 : 5 + 4 * noise(a, b + 9), a); } }
  for (const [q] of land.streams) for (let j = 1; j < q.length; j++) { const [ax, ay] = q[j - 1], [bx, by] = q[j], len = Math.hypot(bx - ax, by - ay); for (let t = 0; t < len; t += 13) { const s = noise(j, Math.round(t)) > .5 ? 1 : -1, off = 15 + 8 * noise(Math.round(t), j), x = ax + (bx - ax) * t / len - (by - ay) / len * off * s, z = ay + (by - ay) * t / len + (bx - ax) / len * off * s; if (noise(j + 40, Math.round(t)) > .34 && plan.free(x, z)) plant(noise(j, Math.round(t) + 9) > .6 ? 'poplar' : 'bush', x, z, noise(j, Math.round(t) + 9) > .6 ? 19 : 8, j); } }

  for (const [name, places] of lots) {
    const full = shape(name), near = ['drystone', 'stack', 'well', 'bridge', 'bank', 'bankGate', 'roundTower', 'watchPost', 'curtain', 'bastion', 'gatehouse'].includes(name) ? full.userData.plain : fine && full.attributes.position.count * places.length < 9e5 ? full : full.userData.plain, mesh = new THREE.InstancedMesh(near, house, places.length);
    places.forEach(([m, tone], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, tone); }); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  }
  const leaves = own(leafMaterial()), trees = treeShapes(fine), tone = new THREE.Color();
  for (const [kind, g] of Object.entries(trees)) {
    own(g); const places = groves.get(kind); if (!places) continue; const mesh = new THREE.InstancedMesh(g, leaves, places.length), hue = FOLIAGE[kind][season];
    places.forEach(([x, y, z, size, t], i) => { dummy.position.set(x, y - .2, z); dummy.rotation.set(0, noise(i, 3) * 6.28, 0); dummy.scale.set(size * (.9 + .25 * noise(i, 5)), size, size * (.9 + .25 * noise(i, 6))); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); tone.set(hue); tone.offsetHSL((noise(i, 7) - .5) * .05, (noise(i, 8) - .5) * .12, (noise(t, i + 9) - .5) * .11); mesh.setColorAt(i, tone); });
    mesh.name = kind; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  }
  // Flocks and herds at pasture, and hands in the fields.
  const flesh = own(new THREE.MeshLambertMaterial({ vertexColors: true })), rig = horseRig(), beasts = { sheep: own(cast(sheepShape(.11), rig, { ...amble(.2, .3), 1: [.75, 0, 0] }, '#ddd2b8', '#4a3d33')), cattle: own(cast(oxShape(.1), rig, { ...amble(.4, .3), 1: [.7, 0, 0] }, '#b08c68', '#8b6d50')) }, hands = own(cast(person('tunica', .09), bodyRig(), CLIPS.hoe(.3), '#d8c7a0', '#8c463a', '#2a1c14')), flocks = { sheep: [], cattle: [], hands: [] };
  for (const e of model.estates) { for (const g of e.grazing) for (let i = 0; i < Math.min(16, g.count ?? 0); i++) flocks[g.species === 'cattle' ? 'cattle' : 'sheep'].push([e.x + (noise(e.id, i + 50) - .5) * 104, e.y - 22 - 34 * noise(i, e.id + 51), g.species === 'cattle' ? 3.6 : 2.6, noise(i, e.id) * 6.28]); if (!e.grazing.length) for (let i = 0; i < Math.min(5, Math.ceil((e.labor ?? 0) / 2)); i++) flocks.hands.push([e.x + (noise(e.id, i + 70) - .5) * 100, e.y + 34 + 16 * noise(i, e.id + 71), 4.2, noise(i, e.id + 3) * 6.28]); }
  for (const [kind, places] of Object.entries(flocks)) { if (!places.length) continue; const mesh = new THREE.InstancedMesh(kind === 'hands' ? hands : beasts[kind], flesh, places.length); places.forEach(([x, z, size, turn], i) => { dummy.position.set(x, at(x, z), z); dummy.rotation.set(0, turn, 0); dummy.scale.setScalar(size); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }); mesh.castShadow = true; scene.add(mesh); }

  // The ground: finer than the survey, with small folds of its own on the slopes.
  const nx = fine ? 520 : 260, nz = Math.round(nx * H / W), plane = new THREE.PlaneGeometry(W, H, nx, nz).rotateX(-Math.PI / 2).translate(W / 2, 0, H / 2), pos = plane.attributes.position, beds = new Uint16Array((nx + 1) * (nz + 1) * 2);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = at(x, z), lift = clamp((h - 6) / 40, 0, 1); pos.setY(i, h + lift * (fbm(x * .035, z * .035, 91, 4) - .5) * Math.min(14, 2 + h * .06)); }
  plane.computeVertexNormals();
  // How far each point lies out to sea, or (below nought) inland: two passes over the grid.
  const sx = nx + 1, unit = W / nx, reachFrom = here => {
    const far = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) far[i] = here(pos.getY(i)) ? 0 : 1e4;
    for (let i = 0; i < far.length; i++) { if (i % sx) far[i] = Math.min(far[i], far[i - 1] + unit); if (i >= sx) far[i] = Math.min(far[i], far[i - sx] + unit, far[i - sx + 1] + unit * 1.41); }
    for (let i = far.length - 1; i >= 0; i--) { if (i % sx < sx - 1) far[i] = Math.min(far[i], far[i + 1] + unit); if (i + sx < far.length) far[i] = Math.min(far[i], far[i + sx] + unit, far[i + sx - 1] + unit * 1.41); }
    return far;
  }, out = reachFrom(y => y > 2), inland = reachFrom(y => y <= 2);
  // Half the length: many a phone cannot blend whole floats, reads them as nought, and would have foam for sea and sand for land.
  for (let i = 0; i < pos.count; i++) { beds[i * 2] = THREE.DataUtils.toHalfFloat(pos.getY(i)); beds[i * 2 + 1] = THREE.DataUtils.toHalfFloat(out[i] - inland[i]); }
  const bed = own(new THREE.DataTexture(beds, sx, nz + 1, THREE.RGFormat, THREE.HalfFloatType)); bed.magFilter = bed.minFilter = THREE.LinearFilter; bed.needsUpdate = true;
  const pal = model.region.palette, meadow = new THREE.Color(pal.land), sun = new THREE.DirectionalLight('#ffe6bd', 3.5), time = { value: 0 }, soil = new THREE.Color(...look.earth), crag = new THREE.Color(...look.rock);
  const tints = [['#8fa552', '#a7b066'], ['#b3aa62', '#c4b473'], ['#a59a5c', '#a88f58'], ['#8b9458', '#97935f']][season], v3 = c => new THREE.Vector3(c.r, c.g, c.b), encoded = hex => { const c = new THREE.Color(hex).lerp(meadow, .22).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
  const map = own(plan.texture(plan.colour)), ways = own(plan.texture(plan.ways)), lie = own(plan.texture(plan.lie)), surfaceMaterial = own(new THREE.MeshLambertMaterial());
  // The angle of a furrow is a number, not a tint: it is read as it was written.
  lie.minFilter = lie.magFilter = THREE.NearestFilter; lie.generateMipmaps = false;
  surfaceMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { colourMap: { value: map }, waysMap: { value: ways }, lieMap: { value: lie }, bed: { value: bed }, sheet: { value: new THREE.Vector2(W, H) }, meadow: { value: encoded(tints[0]) }, meadowB: { value: encoded(tints[1]) }, earth: { value: v3(soil).multiplyScalar(1.12) }, rock: { value: v3(crag) }, season: { value: season }, snow: { value: season === 3 && look.snow ? .6 : 0 }, time, forge });
    shader.vertexShader = `varying vec3 land;varying float slope;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nland=position;slope=1.-normal.y;')}`;
    shader.fragmentShader = `${landShader}${shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=countryside();').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(bent,0.)).xyz);').replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.9,.95,1.)*shine*pow(max(0.,normal.y),28.)*.035;\n#include <opaque_fragment>')}`;
  };
  const terrain = new THREE.Mesh(own(plane), surfaceMaterial); terrain.receiveShadow = terrain.castShadow = true; scene.add(terrain);
  if (geo || model.waterway?.mode === 'sea') { const sea = new THREE.Mesh(own(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2).translate(W / 2, 2.2, H / 2)), own(seaMaterial(land, bed, look.sea.map(v => .7 + .3 * v)))); sea.material.uniforms.time = time; sea.renderOrder = 1; scene.add(sea); }
  sun.position.set(W / 2 - 1500, 1750, H / 2 + 620); sun.target.position.set(W / 2, 0, H / 2); sun.castShadow = true; const reach = W * .6, size = fine ? 4096 : 2048; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach * .82, bottom: -reach * .82, near: 100, far: 5200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .9; sun.shadow.radius = 2;
  scene.add(sun, sun.target, new THREE.HemisphereLight('#cfe0f2', '#7d7048', 1.75)); scene.background = new THREE.Color('#174552');
  return { scene, time, counts: { trees: [...groves.values()].reduce((n, l) => n + l.length, 0), works: [...lots.values()].reduce((n, l) => n + l.length, 0) }, dispose() { scene.traverse(o => o.isInstancedMesh && o.dispose()); sun.shadow.dispose(); for (const x of owned) x.dispose(); } };
}
const within = (x, y, p) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
function crossing([ax, ay], [bx, by], [cx, cy], [dx, dy]) { const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!d) return null; const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return t >= 0 && t < 1 && u >= 0 && u < 1 ? [ax + (bx - ax) * t, ay + (by - ay) * t] : null; }
