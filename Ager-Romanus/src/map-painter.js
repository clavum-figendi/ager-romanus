// The region and the world painted as country seen from very high: measured relief standing up from the sheet, woods crown by
// crown, ploughland round the towns, water by its depth. The coast, rivers and roads come from the same lines the drawn map
// uses, rasterised afresh for each view so that they are sharp at any scale; the graphics card does the rest.
import * as THREE from 'three';
import { unzlibSync } from 'fflate';
import { WORLD_RELIEF } from '../content/geography/world-relief.js';
import { mapStudio } from './map-studio.js';
import { coastDistances } from './relief-kernel.js';

let raw = null;
/** Metres above the sea from the world sheet, whose cells are a twelfth of a degree. */
export function worldHeight(lon, lat) {
  const { bounds: [w, s, e, n], width: W, height: H, top, heights } = WORLD_RELIEF;
  if (!raw) { raw = unzlibSync(Uint8Array.from(atob(heights), c => c.charCodeAt(0))); for (let i = 1; i < raw.length; i++) raw[i] += raw[i - 1]; }
  const x = Math.max(0, Math.min(W - 1.001, (lon - w) / (e - w) * W - .5)), y = Math.max(0, Math.min(H - 1.001, (n - lat) / (n - s) * H - .5)), i = Math.floor(y) * W + Math.floor(x), u = x % 1, v = y % 1, a = raw[i] * (1 - u) + raw[i + 1] * u, b = raw[i + W] * (1 - u) + raw[i + W + 1] * u, r = (a * (1 - v) + b * v) / 255;
  return r * r * top;
}
const picture = url => { const t = new THREE.Texture(), image = new Image(); t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.ready = new Promise(done => { image.onload = () => { t.image = image; t.needsUpdate = true; done(); }; image.onerror = done; }); image.src = url; return t; };

const fragment = `
precision highp float;varying vec2 st;
uniform sampler2D relief,features,shade,ground;uniform vec2 view,origin,perDeg,anchor;uniform vec4 window_,sheet;uniform float lift,top,crown,field,season,world,wet,exag,rich;uniform vec3 low,dry,rock,seaTone;
float H1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 H2(vec2 p){return vec2(H1(p+17.3),H1(p.yx+71.9));}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H1(i),H1(i+vec2(1,0)),f.x),mix(H1(i+vec2(0,1)),H1(i+1.),f.x),f.y);}
float F(vec2 p){return (N(p)*.5+N(p*2.03+7.)*.25+N(p*4.1+3.)*.125+N(p*8.3+1.)*.0625)/.9375;}
vec2 place(vec2 s){return vec2(anchor.x+(s.x-origin.x)/perDeg.x,anchor.y-(s.y-origin.y)/perDeg.y);}
vec2 spot(vec2 ll){return vec2((ll.x-window_.x)/(window_.z-window_.x),(window_.w-ll.y)/(window_.w-window_.y));}
vec2 land(vec2 ll){return texture2D(relief,spot(ll)).rg;}
// Heights read through a cubic spline, so that slopes have no facets however close the view.
float smoothLand(vec2 ll){vec2 size=vec2(textureSize(relief,0)),p=spot(ll)*size-.5,i=floor(p),f=p-i,g=1.-f,w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,u=(i-.5+w1/a)/size,v=(i+1.5+w3/b)/size;
 return a.y*(a.x*texture2D(relief,u).r+b.x*texture2D(relief,vec2(v.x,u.y)).r)+b.y*(a.x*texture2D(relief,vec2(u.x,v.y)).r+b.x*texture2D(relief,v).r);}
/** Ridges and gullies too small for the survey, stronger where the land is high and never finer than the picture shows. */
float gullies(vec2 ll,float h){float s=0.,a=.5,q=world>.5?9.:46.;for(int i=0;i<5;i++){float seen=smoothstep(2.2,5.5,perDeg.y/q);if(seen<=0.)break;float n=N(vec2(ll.x*.78,ll.y)*q+float(i)*13.7);s+=a*seen*(abs(n*2.-1.)-.42);a*=.52;q*=2.07;}return s*smoothstep(.02,1.1,h)*(.16+.24*min(h,2.4))*rich;}
float height(vec2 ll){float h=max(0.,smoothLand(ll));return max(0.,h-gullies(ll,h));}
float rise(vec2 ll){float h=max(0.,land(ll).x);return max(0.,h-gullies(ll,h));}
vec4 mark(vec2 s){return texture2D(features,vec2(s.x/view.x,1.-s.y/view.y));}
vec3 sun=normalize(vec3(-.62,.55,.56));
vec3 colourOf(vec2 s,vec2 ll,float h,vec3 n,out float woods){
 float broad=F(ll*(world>.5?1.1:7.)),mid=F(ll*(world>.5?5.:31.)+9.);vec3 c=mix(low,dry,smoothstep(.30,.68,broad*.7+mid*.3+(world>.5?0.:(season-1.)*.04)));float arid=0.;
 vec2 g=vec2((ll.x-sheet.x)/(sheet.z-sheet.x),(sheet.w-ll.y)/(sheet.w-sheet.y));vec3 space=pow(texture2D(ground,g).rgb,vec3(.72))*1.22;float leafy=clamp((space.g-space.r)*9.+.55,0.,1.);
 if(world>.5){arid=smoothstep(.10,.26,space.r-space.b)*smoothstep(.46,.72,space.r);c=mix(c,space,mix(.62,.94,arid));c=mix(c,c*vec3(.82,.98,.74),leafy*.5);}
 float hill=smoothstep(.12,.7,h),high=smoothstep(world>.5?1.1:.75,world>.5?2.3:1.55,h+.35*(mid-.5));c=mix(c,mix(vec3(.47,.49,.29),vec3(.56,.55,.36),mid),hill*.55*(1.-arid));
 float steep=1.-n.z;c=mix(c,rock*(.82+.36*mid),clamp(high*.85+smoothstep(.16,.5,steep)*.5,0.,.95)*(1.-arid*.35));
 float snowline=(world>.5?2.05:1.75)+(43.5-ll.y)*.16-(season>2.5?.55:season<.5?.25:0.);c=mix(c,vec3(.94,.955,.975),smoothstep(snowline,snowline+.35,h+.5*(mid-.5))*(1.-smoothstep(.2,.55,steep)));
 // Where wood stands: rough and hilly ground, thinning to the high pastures and the dry south.
 float wood=F(ll*(world>.5?3.3:9.)+41.)+.26*smoothstep(.03,.45,h)-.7*smoothstep(1.35,1.75,h)-(ll.y<38.5?.10:0.);woods=world>.5?smoothstep(.50,.62,wood*.62+leafy*.42)*(1.-arid)*(1.-smoothstep(1.5,2.1,h)):smoothstep(.565,.60,wood);
 return c;
}
// One tree in a cell of the wood: how high its crown stands here, its lit side and its own tint.
vec3 tree(vec2 ll,float woods){vec2 p=(ll-anchor)*vec2(perDeg.x/perDeg.y,1.)/crown,i=floor(p),f=p-i;vec3 best=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),own=H2(i+g+floor(anchor*7.));if(own.x*.94+.03>woods)continue;vec2 d=g+.5+.62*(H2(i+g+5.7)-.5)-f;float r=.42+.3*own.y,q=dot(d,d)/(r*r);if(q>=1.)continue;float top_=sqrt(1.-q)*(.7+.5*own.y);if(top_>best.x)best=vec3(top_,dot(normalize(vec3(-d/r,sqrt(1.-q)*.8)),sun),H1(i+g+3.3));}return best;}
void main(){
 vec2 s=vec2(st.x,1.-st.y)*view;
 // Look along the slant of the view: the first ground met, from the front, is what stands at this point of the sheet.
 float reach=lift*top,t=0.;if(reach>1.){float step_=max(.9,reach/40.),last=reach;t=0.;for(int i=0;i<48;i++){float d=reach-float(i)*step_;if(d<=0.)break;if(lift*rise(place(s+vec2(0.,d)))>=d){float a=d,b=last;for(int k=0;k<4;k++){float m=.5*(a+b);if(lift*rise(place(s+vec2(0.,m)))>=m)a=m;else b=m;}t=a;break;}last=d;}}
 vec2 q=s+vec2(0.,t),ll=place(q);vec4 m=mark(q);vec2 l=land(ll);float px=1./perDeg.y;
 float isLand=smoothstep(.22,.42,m.r),road=smoothstep(.74,.92,m.r)*isLand,river=smoothstep(.5,.85,m.g),fen=smoothstep(.28,.40,m.g)*(1.-smoothstep(.5,.62,m.g)),tilled=m.b;
 vec2 P=(ll-anchor)*vec2(perDeg.x/perDeg.y,1.)*perDeg.y;float h=height(ll);
 float km=111.32,e=1.1*px;vec2 slope=vec2(height(ll+vec2(e*perDeg.y/perDeg.x,0.))-height(ll-vec2(e*perDeg.y/perDeg.x,0.)),height(ll+vec2(0.,e))-height(ll-vec2(0.,e)))/(2.*e*km)*exag;
 vec3 n=normalize(vec3(-slope,1.));float woods;vec3 c=colourOf(q,ll,h,n,woods);
 if(world>.5){vec2 g=vec2((ll.x-sheet.x)/(sheet.z-sheet.x),(sheet.w-ll.y)/(sheet.w-sheet.y));c*=1.+(texture2D(shade,g).r-.502)*1.5;}
 // Plots of many crops lie on the open low ground about the towns.
 float open=tilled*(1.-smoothstep(.2,.42,h))*(1.-smoothstep(.05,.12,1.-n.z));if(open>.02){vec2 w=ll;float a=6.283*N(ll*(world>.5?3.:23.)+3.);a=floor(a*2.)*.5;vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*((w-anchor)*vec2(perDeg.x/perDeg.y,1.)/field),i=floor(r);r.x+=.5*mod(i.y,2.)+.4*H1(vec2(i.y,3.));i=floor(r);vec2 f=r-i;float own=H1(i+7.);if(own<open*1.25+.05){float fpx=field/px;
  vec3 crop=season<.5?mix(vec3(.50,.60,.28),vec3(.62,.62,.36),own):season<1.5?mix(vec3(.82,.70,.38),vec3(.66,.58,.33),own):season<2.5?mix(vec3(.55,.43,.29),vec3(.66,.57,.37),own):mix(vec3(.48,.50,.30),vec3(.56,.48,.33),own);if(fract(own*7.)>.78)crop=mix(crop,vec3(.42,.50,.25),.8);if(fract(own*13.)>.86)crop=vec3(.53,.42,.29);
  float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*fpx,rows=.5+.5*sin((fract(own*3.)>.5?f.x:f.y)*fpx*2.1);crop*=mix(1.,.86+.2*rows,smoothstep(9.,16.,fpx));crop*=mix(.70,1.,smoothstep(.3,1.3,edge));c=mix(c,crop*(.88+.2*N(P*.21)),.86*smoothstep(0.,.15,open));woods*=1.-open;}}
 c=mix(c,mix(vec3(.36,.42,.25),vec3(.50,.51,.31),N(P*.35)),fen*.9);if(fen>.1){float pool=smoothstep(.52,.60,F(P*.045));c=mix(c,vec3(.20,.36,.36),pool*fen);}
 // Light: the slope itself, the shadow thrown by higher ground towards the sun, and the closeness of valleys.
 float light=max(0.,dot(n,sun)),sunk=0.,shadow=1.;vec2 toward=normalize(sun.xy)*px;float climb=length(sun.xy)>0.?sun.z/length(sun.xy):1.;for(int i=1;i<=9;i++){float d=float(i)*float(i)*1.15;float over=(rise(ll+toward*vec2(perDeg.y/perDeg.x,1.)*d)-h)*exag-climb*d*px*km;shadow=min(shadow,1.-smoothstep(0.,.10*exag*.4,over));}
 float ring=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;ring+=rise(ll+vec2(cos(a),sin(a))*px*13.);}sunk=clamp((ring/6.-h)*exag*.055/(px*km),-.35,.6);
 float lit=mix(.44,1.,shadow)*light/.56;c*=mix(vec3(.60,.66,.80),vec3(1.08,1.03,.93),clamp(lit,0.,1.35)*.84)*(.40+.62*clamp(lit,0.,1.5));c*=1.-.45*max(0.,sunk);
 // The wood stands on the ground and shades what lies beyond it from the sun.
 woods*=(1.-river)*(1.-road)*isLand*(1.-fen);if(woods>.02&&crown/px>2.4){vec3 k=tree(ll,woods),b=tree(ll+vec2(toward.x*perDeg.y/perDeg.x,toward.y)*crown/px*.55,woods);float tall=k.x;c*=1.-.42*step(tall,.02)*smoothstep(0.,.25,b.x);vec3 leaf=mix(vec3(.235,.315,.150),vec3(.395,.445,.205),k.z);leaf=mix(leaf,vec3(.21,.29,.17),step(.8,k.z));if(season>1.5&&season<2.5)leaf=mix(leaf,vec3(.58,.40,.17),step(k.z,.3)*.7);leaf*=(.42+.92*max(0.,k.y))*(.62+.45*clamp(lit,0.,1.2));c=mix(c,leaf,smoothstep(.0,.14,tall));}
 else if(woods>.02)c=mix(c,vec3(.25,.33,.17)*(.5+.6*clamp(lit,0.,1.3)),woods*.8);
 c=mix(c,vec3(.80,.71,.53)*(.62+.42*clamp(lit,0.,1.1))*(.9+.2*N(P*.6)),road*.92);
 float ripple=N(P*vec2(.11,.23))*.55+N(P*vec2(.31,.62)+5.)*.3+N(P*vec2(.9,1.6)+9.)*.15;
 vec3 fresh=mix(vec3(.17,.35,.37),vec3(.10,.26,.31),smoothstep(.7,1.,m.g))*(.86+.3*ripple);c=mix(c*(1.-.35*smoothstep(.12,.5,m.g)*(1.-river)*(1.-fen)),fresh,river);
 // The strand, then the shelf and the deep.
 float offshore=max(0.,l.y),near=1.-smoothstep(0.,1.,isLand);float beach=(1.-smoothstep(.62,.99,isLand))*isLand;c=mix(c,vec3(.86,.79,.62),beach*.8);
 float shelf=world>.5?55.:5.5,d=offshore/shelf;vec3 sea=mix(vec3(.30,.55,.53),vec3(.135,.355,.415),smoothstep(0.,.35,d+.10*(ripple-.5)));sea=mix(sea,vec3(.055,.185,.265),smoothstep(.25,1.6,d+.25*(F(ll*(world>.5?1.6:9.))-.5)));sea=mix(sea,vec3(.035,.125,.205),smoothstep(1.5,5.,d));sea*=seaTone;
 vec2 wave=vec2(ripple-(N((P+vec2(1.6,0.))*vec2(.11,.23))*.55+N((P+vec2(1.6,0.))*vec2(.31,.62)+5.)*.3+N((P+vec2(1.6,0.))*vec2(.9,1.6)+9.)*.15),ripple-(N((P+vec2(0.,1.6))*vec2(.11,.23))*.55+N((P+vec2(0.,1.6))*vec2(.31,.62)+5.)*.3+N((P+vec2(0.,1.6))*vec2(.9,1.6)+9.)*.15));
 float glint=max(0.,dot(normalize(vec3(wave*1.5,1.)),normalize(vec3(-.45,.5,.74))));sea*=.80+.34*glint+.10*(ripple-.5);sea+=vec3(.55,.60,.55)*pow(glint,38.)*.16;
 float coastPx=offshore/km/px;float surf=(1.-smoothstep(.6,3.4,coastPx+1.6*(N(P*.5)-.5)))*.62+smoothstep(.8,1.,sin(coastPx*.75+3.*N(P*.06))*.5+.5)*(1.-smoothstep(5.,17.,coastPx))*.16*smoothstep(.35,.7,N(P*.12));sea=mix(sea,vec3(.86,.91,.88),surf);
 c=mix(sea,c,isLand);
 // Distance lies blue on the far edge; the lens darkens a little at the corners.
 c=mix(c,vec3(.62,.71,.78),.10*smoothstep(.55,1.,st.y));vec2 v=st-.5;c*=1.-.42*dot(v,v);gl_FragColor=vec4(pow(clamp(c*1.05,0.,1.),vec3(.90)),1.);
}`;

export class MapPainter {
  constructor(changed) {
    Object.assign(this, mapStudio()); this.sheets = new Map(); this.marks = document.createElement('canvas');
    this.shade = picture(WORLD_RELIEF.shade); this.ground = picture(WORLD_RELIEF.ground); Promise.all([this.shade.ready, this.ground.ready]).then(changed);
    this.features = new THREE.CanvasTexture(this.marks); this.features.generateMipmaps = false; this.features.minFilter = THREE.LinearFilter;
    const u = v => ({ value: v }), [w, s, e, n] = WORLD_RELIEF.bounds; this.uniforms = { relief: u(null), features: u(this.features), shade: u(this.shade), ground: u(this.ground), view: u(new THREE.Vector2()), origin: u(new THREE.Vector2()), perDeg: u(new THREE.Vector2()), anchor: u(new THREE.Vector2()), window_: u(new THREE.Vector4()), sheet: u(new THREE.Vector4(w, s, e, n)), lift: u(0), top: u(1), crown: u(.01), field: u(.01), season: u(0), world: u(0), wet: u(0), exag: u(2), rich: u(1), low: u(new THREE.Vector3()), dry: u(new THREE.Vector3()), rock: u(new THREE.Vector3()), seaTone: u(new THREE.Vector3(1, 1, 1)) };
    this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.uniforms, fragmentShader: fragment, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false, toneMapped: false })); this.quad.frustumCulled = false; this.scene.add(this.quad); this.eye = new THREE.Camera();
  }
  /** Heights and distances to the coast for a window, sampled once: `elevation(lon, lat, coastKm)` in metres, or null for the world sheet's own. */
  sheet(key, { bounds, trace, water, elevation }) {
    if (this.sheets.has(key)) return this.sheets.get(key);
    const [w, s, e, n] = bounds, cos = Math.cos((s + n) * Math.PI / 360), W = 1024, H = Math.round(W * (n - s) / ((e - w) * cos)), lonPx = (e - w) / W, latPx = (n - s) / H, km = latPx * 111.32, mask = document.createElement('canvas'); mask.width = W; mask.height = H;
    const m = mask.getContext('2d', { willReadFrequently: true }); m.beginPath(); trace(m, (lon, lat) => ({ x: (lon - w) / lonPx, y: (n - lat) / latPx })); m.fill('evenodd'); const alpha = m.getImageData(0, 0, W, H).data, inland = new Float32Array(W * H), offshore = new Float32Array(W * H);
    for (let i = 0; i < inland.length; i++) { const dry = alpha[i * 4 + 3] > 127 && !(water && water(w + (i % W + .5) * lonPx, n - (Math.floor(i / W) + .5) * latPx)); inland[i] = dry ? 1e9 : 0; offshore[i] = dry ? 0 : 1e9; }
    coastDistances(inland, W, H); coastDistances(offshore, W, H);
    const grid = new Float32Array(W * H), packed = new Uint16Array(W * H * 2); let top = 0;
    for (let y = 0, i = 0; y < H; y++) { const lat = n - (y + .5) * latPx; for (let x = 0; x < W; x++, i++) { const lon = w + (x + .5) * lonPx, h = inland[i] ? Math.max(0, elevation(lon, lat, inland[i] * km) ?? worldHeight(lon, lat)) / 1000 : 0; grid[i] = h; top = Math.max(top, h); packed[i * 2] = THREE.DataUtils.toHalfFloat(h); packed[i * 2 + 1] = THREE.DataUtils.toHalfFloat(Math.min(6e4, (offshore[i] - inland[i]) * km)); } }
    const texture = new THREE.DataTexture(packed, W, H, THREE.RGFormat, THREE.HalfFloatType); texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.needsUpdate = true;
    const at = (lon, lat) => { const x = Math.max(0, Math.min(W - 1, Math.floor((lon - w) / lonPx))), y = Math.max(0, Math.min(H - 1, Math.floor((n - lat) / latPx))); return grid[y * W + x]; }, sheet = { bounds, texture, top, at };
    // The world and the last two regions are kept.
    if (this.sheets.size > 2) for (const [old, held] of this.sheets) if (old !== 'world' && this.sheets.size > 2) { held.texture.dispose(); this.sheets.delete(old); }
    this.sheets.set(key, sheet); return sheet;
  }
  /** Paints a view into `c`. `draw(ctx)` lays out its coast (red), waters (green) and tilth (blue) in CSS pixels. */
  paint(c, { width, height, dpr, sheet, origin, anchor, perDeg, lift, world, season, look, draw }) {
    // A very dense screen is painted somewhat coarser than its own dots.
    const k = Math.min(dpr, Math.sqrt((this.fine ? 4.2e6 : 2.2e6) / (width * height))), W = Math.round(width * k), H = Math.round(height * k), u = this.uniforms, { marks, renderer } = this;
    if (marks.width !== W || marks.height !== H) { marks.width = W; marks.height = H; this.features.dispose(); } const m = marks.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.fillStyle = '#000'; m.fillRect(0, 0, W, H); m.setTransform(k, 0, 0, k, 0, 0); draw(m); this.features.needsUpdate = true;
    const snap = (px, base) => base * 2 ** Math.round(Math.log2(px / perDeg.y / base));
    u.relief.value = sheet.texture; u.view.value.set(width, height); u.origin.value.set(origin.x, origin.y); u.anchor.value.set(...anchor); u.perDeg.value.set(perDeg.x, perDeg.y); u.window_.value.set(...sheet.bounds); u.lift.value = lift; u.top.value = sheet.top; u.crown.value = snap(world ? 4.4 : 7.5, .004); u.field.value = snap(world ? 7 : 13, .011); u.season.value = season; u.world.value = Number(world); u.exag.value = world ? 7 : 2.4; u.rich.value = world ? 1 : .62;
    u.low.value.set(...look.low); u.dry.value.set(...look.dry); u.rock.value.set(...look.rock); u.seaTone.value.set(...look.sea);
    renderer.setSize(W, H, false); renderer.render(this.scene, this.eye); c.imageSmoothingQuality = 'high'; c.drawImage(renderer.domElement, 0, 0, width, height);
  }
  dispose() { for (const s of this.sheets.values()) s.texture.dispose(); this.sheets.clear(); for (const t of [this.features, this.shade, this.ground]) t.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); }
}
