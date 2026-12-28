import * as THREE from 'three';

// Orthographic views have linear depth. Reproject it directly into the sun's
// view, so atlas, procedural and animated meshes all receive the same light.
const fragmentShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap;
// What was measured of the town that stands still, its depth, and the shadow map of all that moves in it.
uniform sampler2D litMap, stillDepth, moverMap;
uniform float kept, moverBias, mirror;
// Where the kept town lies under this picture: scale and offset of its own coordinates.
uniform vec4 keptAt;
uniform mat4 toSun;
uniform vec2 pixel;
uniform float pitch, altitude, focusDepth;
uniform float rangeZ, span, texel, moverTexel, bias, sunlight;
// The turning day: a grade for the hour, the depth of the night, the warmth of
// a low sun and the shadows of fair-weather cloud crossing the ground.
uniform mat4 toWorld;
uniform vec3 grade;
uniform vec4 rim, veil, fall;
// The still town as it was last shown, light, haze and all.
uniform sampler2D shownMap;uniform float shown;
uniform float night, warmth, cloudiness, time;
uniform sampler2D cloudMap;
/** The shadow of fair-weather cloud over a place: three sizes of drift, painted once on a sheet that repeats (cloudSheet). */
float cloudShadow(vec3 p){return smoothstep(.55,.74,texture2D(cloudMap,(p.xz*.043+vec2(time*.021,time*.008))*.125).r);}

/** Rain or snow over the picture: fall is how much, how far the wind carries it, whether it is snow, and the shape of the window. */
vec3 weather(vec3 c){
 if(fall.x<=0.)return c;
 for(int i=0;i<3;i++){
  float near=1.-float(i)*.27,columns=mix(64.,34.,fall.z)/near;
  vec2 p=vec2(st.x*fall.w+(st.y-1.)*fall.y*mix(1.,.6,fall.z),st.y);
  if(fall.z>.5)p.x+=.006*sin(time*1.3+st.y*9.+float(i)*2.);
  float column=floor(p.x*columns),h=fract(sin(column*91.7+float(i)*37.3)*4375.85),rows=mix(1.6,7.,fall.z);
  float y=p.y*rows+time*mix(1.9,.42,fall.z)*near*(.8+.4*h)+h*31.,row=floor(y),k=fract(sin(row*57.3+h*919.)*7631.7);
  if(k>fall.x)continue;
  vec2 q=vec2((fract(p.x*columns)-.2-.6*k)/columns,(fract(y)-.5)/rows);
  float mark=fall.z>.5?1.-smoothstep(.0011,.0032,length(q)/near):(1.-smoothstep(.0004,.0013,abs(q.x)))*(1.-smoothstep(.012,.034,abs(q.y)/near));
  c=mix(c,mix(vec3(.87,.95,.98),vec3(.985,.985,.96),fall.z),mark*near*mix(.32,.72,fall.z));
 }
 return c;
}
float shadow(vec3 p) {
 vec3 q=(toSun*vec4(p*2.-1.,1.)).xyz*.5+.5;
 if(any(lessThan(q,vec3(0.))) || any(greaterThan(q,vec3(1.))))return 0.;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float d=texture2D(sunMap,q.xy+vec2(float(i),float(j))*texel).r;
  s+=smoothstep(bias,bias*2.,q.z-d);
 }
 return s/9.;
}
// Opposing taps cancel on a plane, even on steep hills. Limit the reach in
// parcel units so a tall roof cannot darken a distant street behind it.
float horizon(vec2 offset,float d,float r) {
 float z=(d-texture2D(depthMap,st+offset).r)*rangeZ;
 return z*inversesqrt(z*z+r*r)*(1.-smoothstep(.12,.55,abs(z)));
}
// Trace the reflected view ray in an orthographic camera. The vertical
// displacement on screen is sin(2*pitch) times the distance along the ray.
// The water pass encodes its ripple displacement in the unused alpha channel.
vec3 reflection(vec3 water,float d,float wave){
 vec2 ray=vec2(sin(2.*pitch)/span,cos(2.*pitch)/rangeZ);
 for(int i=1;i<=12;i++){
  float r=float(i)*(.026+.009*float(i));
  vec2 uv=st+vec2(wave*(.006+.038*r)/span,r*ray.x);
  if(uv.y>=1.||uv.x<0.||uv.x>1.)break;
  float z=texture2D(depthMap,uv).r;
  float separation=(d+r*ray.y-z)*rangeZ;
  if(separation>0.&&separation<.08+.24*r){
   vec4 hit=texture2D(imageMap,uv);
   if(hit.a>.95){
    float amount=.39*(1.-smoothstep(.87,1.,uv.y))*(1.-smoothstep(.65,1.6,r));
    return mix(water,hit.rgb*vec3(.44,.63,.74),amount);
   }
  }
 }
 return water;
}
/** Where moving figures stand between a point and the sun: four looks into their own, coarser map. */
float moving(vec3 p){
 vec3 q=(toSun*vec4(p*2.-1.,1.)).xyz*.5+.5;
 if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
 float s=0.;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++)
  s+=smoothstep(moverBias,moverBias*2.,q.z-texture2D(moverMap,q.xy+(vec2(float(i),float(j))-.5)*moverTexel).r);
 return s*.25;
}
/** The two dear measurements: what is left of the sky's light in a corner, and how much of the sun is hidden. */
vec2 measure(float d){
 float occlusion=0.;
 for(int i=0;i<6;i++){
  float a=float(i)*2.4;
  float r=max(span*pixel.y*1.4,.014)*pow(1.48,float(i));
  vec2 delta=vec2(cos(a),sin(a))*pixel*r/(span*pixel.y);
  occlusion+=max(0.,horizon(delta,d,r)+horizon(-delta,d,r)-.12);
 }
 return vec2(exp(-.16*occlusion),shadow(vec3(st,d)));
}
void main(){
 float d=texture2D(depthMap,st).r;
#ifdef MEASURE
 gl_FragColor=vec4(measure(d),0.,1.);
#else
 vec4 sampleColor=texture2D(imageMap,st);
 vec3 c=sampleColor.rgb;
 vec2 lit,there=st*keptAt.xy+keptAt.zw;
 // The kept town is marked with an alpha that nothing drawn over it leaves as it was, smoke and flames included.
 bool untouched=abs(sampleColor.a-UNTOUCHED)<.002;
 if(shown>0.&&untouched&&(moverBias<=0.||moving(vec3(st,d))<=0.)){gl_FragColor=vec4(weather(texture2D(shownMap,st).rgb),1.);return;}
 if(sampleColor.a>.15&&sampleColor.a<.46&&span<mirror)
  c=reflection(c,d,(sampleColor.a-.3)*7.);
 // Where nothing has come in front of the kept town, its own measurements hold.
 // Beyond its edge the coarse picture goes on, which has no corners worth measuring.
 bool beyond=any(lessThan(there,vec2(0.)))||any(greaterThan(there,vec2(1.)));
 if(kept>0.&&!beyond&&(untouched||abs(texture2D(stillDepth,there).r-d)<2e-6))lit=texture2D(litMap,there).rg;
 else if(kept>0.&&beyond)lit=vec2(.94,shadow(vec3(st,d)));
 else if(kept>0.&&sampleColor.a>.15&&sampleColor.a<.46)lit=vec2(1.,shadow(vec3(st,d)));
 else lit=measure(d);
 if(moverBias>0.)lit.y=max(lit.y,moving(vec3(st,d)));
 float shade=lit.y*sunlight;
 float amber=(1.-smoothstep(.12,.77,altitude))*sunlight*warmth;
 vec3 surface=cloudiness>0.||amber>0.?(toWorld*vec4(vec3(st,d)*2.-1.,1.)).xyz:vec3(0.);
 if(cloudiness>0.)shade=1.-(1.-shade)*(1.-cloudShadow(surface)*cloudiness);
 c*=mix(vec3(1.12,1.046,.935)+amber*vec3(.16,.005,-.134),vec3(.325,.424,.575),shade);
 // At low sun, dust in the lanes takes on the colour of the sky.
 // Fade it off the roofs and keep the nearby edges of buildings crisp.
 if(amber>0.){
  float dust=amber*exp(-max(0.,surface.y)*1.6)*smoothstep(2.,11.,span);
  c+=vec3(.056,.026,.008)*dust*(1.-.7*shade);
 }
 c*=lit.x;
 // Cool skylight and a gentle falloff towards the edge of the lens.
 c+=vec3(.006,.009,.015)*(1.+shade);
 // Use view depth for aerial perspective. Preserve sharp nearby detail.
 float distanceBehind=max(0.,d*rangeZ-focusDepth);
 float haze=(1.-exp(-distanceBehind*.024))*.54;
 c=mix(c,vec3(.56,.67,.775)+amber*vec3(.22,.05,-.075),haze);
 if(night>0.)c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),night*.32);
 c*=grade;
 c*=1.-.38*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // The darker rim of the picture, in the colour of the season. A sheet of the page for it would be blended over every picture.
 gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,veil.rgb,veil.a),rim.rgb,rim.a*clamp((length((st-vec2(.5,.48))/vec2(.75,.7))-.55)*2.2,0.,1.));
 if(shown>=0.)gl_FragColor.rgb=weather(gl_FragColor.rgb);
#endif
}`;

// Lays the kept town under a view that has been moved or scaled since: its dots with their depth, so that people still walk
// behind its houses. Where the kept picture ends, the coarser one of the whole town goes on.
const layShader=`
varying vec2 st;
uniform sampler2D keptImage, keptDepth, wideImage, wideDepth;
uniform vec4 keptAt, wideAt;
uniform float wideShift;
uniform vec2 wideSize;
/** Depth between the dots of the coarse picture: a sloping sheet, where steps would shade each other. */
float slope(vec2 p){vec2 q=p*wideSize-.5,f=fract(q),a=(floor(q)+.5)/wideSize,b=a+1./wideSize;return mix(mix(texture2D(wideDepth,a).r,texture2D(wideDepth,vec2(b.x,a.y)).r,f.x),mix(texture2D(wideDepth,vec2(a.x,b.y)).r,texture2D(wideDepth,b).r,f.x),f.y);}
bool within(vec2 p){return all(greaterThanEqual(p,vec2(0.)))&&all(lessThanEqual(p,vec2(1.)));}
void main(){
 vec2 near=st*keptAt.xy+keptAt.zw,far=st*wideAt.xy+wideAt.zw;
 if(within(near)){gl_FragColor=texture2D(keptImage,near);gl_FragDepth=texture2D(keptDepth,near).r;}
 else if(wideAt.x>0.&&within(far)){gl_FragColor=texture2D(wideImage,far);float d=slope(far);gl_FragDepth=d>=1.?1.:clamp(d+wideShift,0.,1.);}
 else{gl_FragColor=vec4(.35,.37,.25,1.);gl_FragDepth=.36;}
}`;

/** Everything of the town that stands still is on this layer of the scene; what moves, water and marks are on the first. */
export const STILL=1;
/** The layers from here on hold one share each of the still town, so that it can be drawn a share at a time. */
const SHARES=2,MOST_SHARES=27,NOTHING=31;
/** What of the landscape is drawn anew into every picture: the water, which has its own motion. */
const MOVING=/^terrain\/(water|sea)$/;
/** Milliseconds: how long a view must rest before the town is drawn anew for it, how long its shadow map may serve while it is moved,
 * and how long its last picture is good for: in that time the clouds drift by a dot or two. */
const SETTLE=140,SERVES=2500,FRESH=350;
/** Side of the shadow map of what moves where a level has none for the map: on foot everybody casts a shadow. */
const MOVERS=1024;
/** The rim of the picture through the seasons, spring first, and none on a photograph: colour as it is shown, and strength. */
const RIM=[[.102,.071,.043,.33],[.102,.071,.043,.33],[.165,.086,.035,.33],[.114,.165,.2,.33],[0,0,0,0]];
/** How far the kept picture reaches beyond the view on every side, as a share of the view; and the longer side of the picture of the whole town. */
const MARGIN=.12,WIDE=1536;
/** The alpha of the kept town: more than any paint has, and changed by all that is drawn over it. */
const UNTOUCHED=2;

/** Cloud for `cloudShadow`: eight by eight of its units, each drift made of values between points that repeat at the edge. */
function cloudSheet(side=256){
 const data=new Uint8Array(side*side),hash=(x,y,n,k)=>{const v=Math.sin(((x%n+n)%n)*127.1+((y%n+n)%n)*311.7+k*74.7)*43758.5453;return v-Math.floor(v);};
 const value=(x,y,n,k)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(i,j,n,k)*(1-a)+hash(i+1,j,n,k)*a)*(1-b)+(hash(i,j+1,n,k)*(1-a)+hash(i+1,j+1,n,k)*a)*b;};
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){const u=x/side*8,v=y/side*8;data[y*side+x]=255*(value(u,v,8,1)*.56+value(u*2,v*2,16,2)*.29+value(u*5,v*5,40,3)*.15);}
 const sheet=new THREE.DataTexture(data,side,side,THREE.RedFormat);sheet.wrapS=sheet.wrapT=THREE.RepeatWrapping;sheet.minFilter=sheet.magFilter=THREE.LinearFilter;sheet.unpackAlignment=1;sheet.needsUpdate=true;return sheet;
}
function target(size, options={}) {
 return new THREE.WebGLRenderTarget(size,size,{
  ...options,depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType)
 });
}
const flat=()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
/** A camera that can stand where another stood. */
const stand=()=>{const c=new THREE.OrthographicCamera(-1,1,1,-1,.1,400);c.matrixAutoUpdate=true;return c;};
const across=new THREE.Vector3(),axis=new THREE.Vector3();
/** Where `camera` stands as `from` sees it: right, up and towards the viewer. */
const seenFrom=(from,camera)=>{across.subVectors(camera.position,from.position);const e=from.matrixWorld.elements;return[0,4,8].map(i=>across.dot(axis.set(e[i],e[i+1],e[i+2])));};
const sameWay=(a,b)=>Math.abs(a.quaternion.dot(b.quaternion))>1-1e-10;

export function createLighting(renderer) {
 const sunView=new THREE.OrthographicCamera(-1,1,1,-1,.1,400);
 const type=renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType;
 // `frame` is where a whole scene, or the still town share by share, is drawn; `still` the last such town complete, `lit` its
 // measurements and `wide` all of the town in little; `live` one picture with everything that moves; `coarse` a turning view.
 const sun=target(1),movers=target(1),frame=target(1,{type}),still=target(1,{type}),wide=target(1,{type,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),live=target(1,{type}),coarse=target(1,{type});
 let lit=flat(),nextLit=flat(),shownMap=new THREE.FramebufferTexture(1,1);
 /**
  * Gives a target its size and its storage at once. A depth texture that a shader reads before its target exists gets storage
  * of its own, of the old size, and the target is then never complete: the town is missing from the picture.
  */
 const sized=(t,w,h)=>{if(t.width!==w||t.height!==h)t.setSize(w,h);renderer.initRenderTarget(t);};
 for(const t of [frame,still,wide,live,coarse,sun,movers])sized(t,1,1);
 const depth=new THREE.MeshDepthMaterial({colorWrite:false,side:THREE.DoubleSide});
 const uniforms={
  imageMap:{value:frame.texture},depthMap:{value:frame.depthTexture},sunMap:{value:sun.depthTexture},
  litMap:{value:lit.texture},stillDepth:{value:still.depthTexture},moverMap:{value:movers.depthTexture},kept:{value:0},keptAt:{value:new THREE.Vector4(1,1,0,0)},moverBias:{value:0},moverTexel:{value:0},mirror:{value:17},
  toSun:{value:new THREE.Matrix4()},pixel:{value:new THREE.Vector2()},
  pitch:{value:0},altitude:{value:0},focusDepth:{value:0},rangeZ:{value:0},span:{value:0},texel:{value:0},bias:{value:0},sunlight:{value:1},
  toWorld:{value:new THREE.Matrix4()},grade:{value:new THREE.Vector3(1,1,1)},rim:{value:new THREE.Vector4()},veil:{value:new THREE.Vector4()},fall:{value:new THREE.Vector4()},shownMap:{value:null},shown:{value:0},night:{value:0},warmth:{value:1},cloudiness:{value:0},cloudMap:{value:cloudSheet()},time:{value:0}
 };
 const vertexShader='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const pass=defines=>new THREE.ShaderMaterial({uniforms,defines:{...defines,UNTOUCHED:UNTOUCHED.toFixed(1)},depthTest:false,depthWrite:false,vertexShader,fragmentShader});
 const material=pass({}),measuring=pass({MEASURE:1});
 const laying=new THREE.ShaderMaterial({uniforms:{keptImage:{value:still.texture},keptDepth:{value:still.depthTexture},wideImage:{value:wide.texture},wideDepth:{value:wide.depthTexture},keptAt:uniforms.keptAt,wideAt:{value:new THREE.Vector4()},wideShift:{value:0},wideSize:{value:new THREE.Vector2(1,1)}},vertexShader,fragmentShader:layShader,depthFunc:THREE.AlwaysDepth});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 const dimensions=new THREE.Vector2(),direction=new THREE.Vector3(),seen=new THREE.Matrix4(),view=new THREE.Matrix4(),region=new THREE.Box2(),corner=new THREE.Vector2();
 let level=null,movedAt=-Infinity,turnedAt=-Infinity,keptAt=0,valid=false,drawn=false,towns=0,stats=null,job=null,wideReady=false,wideAt=-Infinity,turn=false,shownAt=-Infinity;
 // The view of the kept town, of the one being drawn, of the whole town in little, and of this picture from where the kept one was taken.
 const lastWay=new THREE.Quaternion(),keptView=stand(),jobView=stand(),wideView=stand(),here=stand();
 /** The shadow map as it is: how it was cast, and when. */
 const cast={focus:new THREE.Vector3(),direction:new THREE.Vector3(),radius:0,at:-Infinity};
 /** The depth of everything on `layer` that casts a shadow, as the light sees it, into `into`. */
 function shadows(scene,into,layer){
  const hidden=[],background=scene.background;
  scene.traverseVisible(o=>{
   if(o.material && (!o.castShadow || o.material.transparent)){
    o.visible=false;
    hidden.push(o);
   }
  });
  if(layer===undefined)sunView.layers.enableAll();else sunView.layers.set(layer);
  try{
   scene.background=null;
   scene.overrideMaterial=depth;
   renderer.setRenderTarget(into);
   renderer.render(scene,sunView);
  }finally{
   scene.overrideMaterial=null;
   scene.background=background;
   for(const o of hidden)o.visible=true;
   renderer.setRenderTarget(null);
  }
 }
 /**
  * Draws the shadow map over `radius` parcels round `focus`. One not older than `lag` ms is left as it is while it still
  * covers the place under the same sun; `spare` widens it, so that a view may be moved some way over it.
  */
 function castShadows(scene,light,focus,radius,{lag=0,spare=1,layer}={}){
  const now=performance.now();direction.subVectors(light.position,light.target.position).normalize();
  if(now-cast.at<lag&&cast.layer===layer&&cast.radius>=radius+cast.focus.distanceTo(focus)&&cast.radius<radius*spare*1.8&&cast.direction.dot(direction)>.9995)return false;
  cast.at=now;cast.layer=layer;cast.focus.copy(focus);cast.direction.copy(direction);cast.radius=radius*spare;
  sunView.position.copy(direction).setLength(180).add(focus);
  sunView.lookAt(focus);
  sunView.left=sunView.bottom=-cast.radius;
  sunView.right=sunView.top=cast.radius;
  sunView.updateProjectionMatrix();
  sunView.updateMatrixWorld();
  shadows(scene,sun,layer);
  return true;
 }
 /** The shadows of all that moves, under the sun of the last `castShadows`; answers with the depth by which a thing must stand clear of its own shadow. */
 function castMovers(scene){shadows(scene,movers,0);return cast.radius*3.2/(movers.width*sunView.far);}
 /**
  * Draws one layer of the scene into `into`. `first` clears it and brings the sky; until the `last` of several the smoothed
  * target is not resolved, which would cost as much as a share; `band` is a strip [from, to) of its height.
  */
 function layer({scene,camera,materialSet},into,which,{first=false,last=true,band=null}={}){
  const mask=camera.layers.mask,background=scene.background,clear=renderer.autoClear,time=materialSet.time.value,samples=into.samples;
  camera.layers.set(which);renderer.autoClear=first;
  // The wind is still in a kept picture: leaves that jumped with each new one would show where it ends.
  if(which!==0)materialSet.time.value=0;
  if(!first)scene.background=null;
  into.scissorTest=!!band;if(band)into.scissor.set(0,band[0],into.width,band[1]-band[0]);
  try{renderer.setRenderTarget(into);if(!last)into.samples=0;renderer.render(scene,camera);}
  finally{into.samples=samples;into.scissorTest=false;camera.layers.mask=mask;scene.background=background;renderer.autoClear=clear;materialSet.time.value=time;renderer.setRenderTarget(null);}
  return {...renderer.info.render};
 }
 function fullScreen(shader,camera,into=null,band=null){
  quad.material=shader;if(into){into.scissorTest=!!band;if(band)into.scissor.set(...(band.length>2?band:[0,band[0],into.width,band[1]-band[0]]));}
  const clear=renderer.autoClear;renderer.autoClear=!band&&shader!==laying;
  renderer.setRenderTarget(into);renderer.render(quad,camera);renderer.setRenderTarget(null);renderer.autoClear=clear;if(into)into.scissorTest=false;
 }
 /** Marks every dot of the kept town as untouched. */
 function mark(into){
  const gl=renderer.getContext();renderer.setRenderTarget(into);renderer.state.buffers.color.setClear(0,0,0,UNTOUCHED);
  gl.colorMask(false,false,false,true);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,true);renderer.setRenderTarget(null);
 }
 const sum=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,(a?.[k]??0)+b[k]]));
 /** Puts the still town on its layer and shares it out over `count` more: the ground last, for most of it is hidden by then. */
 function tag(landscape,count=1){
  const meshes=[],ground=[];
  for(const child of landscape?.group.children??[])child.traverse(o=>{if(MOVING.test(o.name)){o.layers.set(0);return;}o.layers.set(STILL);if(o.isMesh||o.isLine)(o.name.startsWith('terrain/')||o.material.transparent?ground:meshes).push(o);});
  const weight=o=>2500+(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1),shares=Array.from({length:Math.min(MOST_SHARES,Math.max(1,count))},()=>0);
  for(const [w,o] of meshes.map(o=>[weight(o),o]).sort((a,b)=>b[0]-a[0])){let k=0;for(let i=1;i<shares.length;i++)if(shares[i]<shares[k])k=i;shares[k]+=w;o.layers.enable(SHARES+k);}
  for(const o of ground)o.layers.enable(SHARES+shares.length);
  return shares.length;
 }
 const bands=(height,n)=>Array.from({length:n},(_,i)=>[Math.floor(height*i/n),Math.floor(height*(i+1)/n)]);
 /** Copies the way a camera looks and the window it looks through, `spare` wider on every side. */
 function pose(to,from,spare=0){
  to.position.copy(from.position);to.quaternion.copy(from.quaternion);const x=(from.right-from.left)*spare,y=(from.top-from.bottom)*spare;
  Object.assign(to,{left:from.left-x,right:from.right+x,top:from.top+y,bottom:from.bottom-y,near:from.near,far:from.far});to.updateProjectionMatrix();to.updateMatrixWorld();return to;
 }
 /** The places of a view's shadow, measured by the sun's own camera. */
 const sunPlace=camera=>uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
 /** The still town for the view of `host`, as a list of shares to be drawn one after another into `frame`, and then taken over. */
 function begin(host,w,h,change,slices){
  pose(jobView,host.camera,MARGIN);const W=Math.ceil(w*(1+2*MARGIN)),H=Math.ceil(h*(1+2*MARGIN));
  // One dot of the kept picture is one of the screen, or a moved view would be blurred.
  const unit=(host.camera.top-host.camera.bottom)/h,middleX=(jobView.left+jobView.right)/2,middleY=(jobView.top+jobView.bottom)/2;
  Object.assign(jobView,{left:middleX-W*unit/2,right:middleX+W*unit/2,top:middleY+H*unit/2,bottom:middleY-H*unit/2});jobView.updateProjectionMatrix();
  sized(frame,W,H);sized(nextLit,W,H);host.prepareView(jobView);
  const groups=tag(host.landscape,Math.max(1,Math.round(slices*.5))),strips=Math.max(1,Math.round(slices*.32)),measures=Math.max(1,Math.round(slices*.18)),part={scene:host.scene,camera:jobView,materialSet:host.materialSet},steps=[];
  const radius=Math.hypot(jobView.right,jobView.top/Math.sin(host.pitch))+2,focus=host.target.clone();
  let cost=null;const add=c=>{cost=sum(cost,c);};
  steps.push(()=>castShadows(host.scene,host.sun,focus,radius,{lag:change===0?SERVES:0,spare:1.15,layer:STILL}));
  for(let g=0;g<groups;g++)steps.push(()=>add(layer(part,frame,SHARES+g,{first:!g,last:false})));
  bands(H,strips).forEach((band,i)=>steps.push(()=>{
   const ground=layer(part,frame,SHARES+groups,{last:strips<2,band:strips>1?band:null});if(!i)add(ground);
   // A strip limits the smoothing of the whole as well: the last is followed by an empty share without one.
   if(strips>1&&i===strips-1)layer(part,frame,NOTHING);
  }));
  bands(H,measures).forEach(band=>steps.push(()=>{
   const held=[uniforms.depthMap.value,uniforms.pixel.value.x,uniforms.pixel.value.y,uniforms.span.value,uniforms.bias.value,uniforms.toSun.value.clone()];
   uniforms.depthMap.value=frame.depthTexture;uniforms.pixel.value.set(1/W,1/H);uniforms.span.value=H*unit;uniforms.bias.value=cast.radius*3.2/(sun.width*sunView.far);sunPlace(jobView);
   fullScreen(measuring,jobView,nextLit,measures>1?band:null);
   uniforms.depthMap.value=held[0];uniforms.pixel.value.set(held[1],held[2]);uniforms.span.value=held[3];uniforms.bias.value=held[4];uniforms.toSun.value.copy(held[5]);
  }));
  return {steps,at:0,all:slices<2,finish(){
   sized(still,W,H);renderer.copyTextureToTexture(frame.texture,still.texture);renderer.copyTextureToTexture(frame.depthTexture,still.depthTexture);mark(still);
   [lit,nextLit]=[nextLit,lit];uniforms.litMap.value=lit.texture;pose(keptView,jobView);
   keptAt=performance.now();valid=true;towns++;stats=cost;
  }};
 }
 /** All of the town in little, for the edges of a view that is moved faster than the town can be drawn. */
 function beginWide(host,slices){
  const m=host.world.map,W=WIDE,reach=(m.width+m.height)*.38+3,aspect=1.6,H=Math.round(W/aspect);pose(wideView,host.camera);
  // It looks at the middle of the map from where the present view would.
  wideView.position.addScaledVector(axis.set(m.width/2-host.target.x,0,m.height/2-host.target.z),1);Object.assign(wideView,{left:-reach*aspect*.75,right:reach*aspect*.75,top:reach*.75,bottom:-reach*.75});wideView.updateProjectionMatrix();wideView.updateMatrixWorld();
  sized(wide,W,H);laying.uniforms.wideSize.value.set(W,H);wideReady=false;const groups=tag(host.landscape,Math.max(1,Math.round(slices*.6))),part={scene:host.scene,camera:wideView,materialSet:host.materialSet},whole=run=>{host.landscape?.overview?.(true);try{run();}finally{host.landscape?.overview?.(false);}};
  return {wide:true,at:0,steps:[...Array.from({length:groups},(_,g)=>()=>whole(()=>layer(part,wide,SHARES+g,{first:!g,last:false}))),()=>whole(()=>layer(part,wide,SHARES+groups))],finish(){wideReady=true;wideAt=performance.now();}};
 }
 return {
  get size(){return sun.width;},sunView,sunMap:sun.depthTexture,moverMap:movers.depthTexture,get moverTexel(){return uniforms.moverTexel.value;},frame,castShadows,castMovers,tag,
  /** How often the whole town has been drawn, and whether it is being drawn now. */
  get towns(){return towns;},get busy(){return !!job;},
  /** Sets the lighting to a level of pace.js; `smooth` is its number of samples for the view in hand. */
  tune(to,smooth){
   if(frame.samples!==smooth){frame.dispose();frame.samples=smooth;renderer.initRenderTarget(frame);job=null;}
   if(level===to)return;const both=!!level?.kept&&to.kept;valid&&=both;wideReady&&=both;level=to;job=null;cast.at=-Infinity;// the kept town is shown until the new one is there
   sized(sun,to.sun,to.sun);sized(movers,to.movers||MOVERS,to.movers||MOVERS);uniforms.texel.value=1/to.sun;uniforms.moverTexel.value=1/movers.width;uniforms.mirror.value=to.mirror;
   if(!to.kept)for(const t of [still,wide,live,coarse,lit,nextLit])sized(t,1,1);
  },
  /**
   * One picture of the map. `change`: 2 when the town is no longer as it was drawn, 1 when only its light or season has
   * moved on, 0 when nothing but the figures did. `whole` draws everything there is, for a picture to keep; `paced` lets the
   * town be drawn share by share, over several pictures. Answers with `stats`, its cost; its `kind`: a 'picture' of what moves,
   * with a 'share' of the town (`slice` of them, `done` if the last), a 'whole' town, or an 'other' that says nothing of the chip;
   * `shown`, whether there is a new picture; `taken`, whether the change is being seen to; `owed`, whether another must follow.
   */
  draw(host,change=2,whole=false,paced=false){
   const {scene,camera,span,pitch,target:focus,sun:light,hourLight=null,lamps=null,animationTime=0,materialSet,pace,lively=false}=host;
   renderer.getDrawingBufferSize(dimensions);
   const {x:w,y:h}=dimensions,now=performance.now(),kept=level.kept&&!whole;
   uniforms.rangeZ.value=camera.far-camera.near;
   uniforms.span.value=span;
   uniforms.pitch.value=pitch;
   uniforms.sunlight.value=Math.min(1,light.intensity/3.2);
   // The classic afternoon leaves these at their neutral values, so its picture is unchanged.
   uniforms.grade.value.set(...(hourLight?.grade??[1,1,1]));
   uniforms.night.value=hourLight?.night??0;
   uniforms.warmth.value=hourLight?1-hourLight.night:1;
   uniforms.cloudiness.value=hourLight?.cloudiness??0;
   uniforms.time.value=animationTime;
   uniforms.rim.value.set(...RIM[host.photoMode?4:Math.floor((((Number(host.world?.day)||0)%360)+360)%360/90)]);
   const sky=host.weatherSeen,plain=host.photoMode||!sky;
   if(plain){uniforms.veil.value.set(0,0,0,0);uniforms.fall.value.set(0,0,0,0);}else{uniforms.veil.value.set(...sky.veil);uniforms.fall.value.set(...sky.fall,w/h);}
   /** What the last pass needs to know of the camera this picture is drawn with. */
   const lookFrom=eye=>{
    uniforms.toWorld.value.multiplyMatrices(eye.matrixWorld,eye.projectionMatrixInverse);
    uniforms.focusDepth.value=-seenFrom(eye,{position:focus})[2]-eye.near;
    uniforms.altitude.value=cast.direction.y;uniforms.bias.value=cast.radius*3.2/(sun.width*sunView.far);sunPlace(eye);
   };
   if(!kept){
    host.prepareView(camera);tag(host.landscape);sized(frame,w,h);job=null;
    castShadows(scene,light,focus,Math.hypot(camera.right,camera.top/Math.sin(pitch))+2);lookFrom(camera);
    uniforms.kept.value=uniforms.shown.value=0;uniforms.moverBias.value=0;uniforms.pixel.value.set(1/w,1/h);uniforms.imageMap.value=frame.texture;uniforms.depthMap.value=frame.depthTexture;
    renderer.setRenderTarget(frame);renderer.render(scene,camera);stats={...renderer.info.render};
    if(whole)cast.at=-Infinity;
    fullScreen(material,camera);this.lamp(lamps,hourLight,animationTime,camera,frame,w,h);towns++;
    return {stats,kind:whole?'other':'whole',shown:true,taken:true,owed:false};
   }
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   const moved=!view.equals(seen);seen.copy(view);if(moved&&drawn)movedAt=now;if(drawn&&Math.abs(lastWay.dot(camera.quaternion))<=1-1e-10)turnedAt=now;lastWay.copy(camera.quaternion);drawn=true;
   const resting=now-movedAt>=SETTLE,turned=valid&&!sameWay(keptView,camera);if(turned)valid=false;
   if(wideReady&&!sameWay(wideView,camera))wideReady=false;
   sized(live,w,h);
   const unit=(camera.top-camera.bottom)/h;
   /** This view, seen from where the kept town was taken: the same window of the same plane, and so the same depths. */
   const placed=()=>{
    const [x,y]=seenFrom(keptView,camera),grain=(keptView.top-keptView.bottom)/still.height,same=Math.abs(grain/unit-1)<1e-4;
    // A view of the same size is laid on whole dots, for a town shifted by half a dot is a blurred one.
    const left=same?keptView.left+Math.round((x+camera.left-keptView.left)/unit)*unit:x+camera.left,bottom=same?keptView.bottom+Math.round((y+camera.bottom-keptView.bottom)/unit)*unit:y+camera.bottom;
    here.position.copy(keptView.position);here.quaternion.copy(keptView.quaternion);Object.assign(here,{left,right:left+w*unit,bottom,top:bottom+h*unit,near:camera.near,far:camera.far});here.updateProjectionMatrix();here.updateMatrixWorld();
    const kw=keptView.right-keptView.left,kh=keptView.top-keptView.bottom,at=[w*unit/kw,h*unit/kh,(left-keptView.left)/kw,(bottom-keptView.bottom)/kh];
    const inside=(o,s)=>Math.max(0,Math.min(1,o+s)-Math.max(0,o))/s,covered=inside(at[2],at[0])*inside(at[3],at[1]);
    return {same,at,covered,scale:grain/unit};
   };
   let place=valid?placed():null;
   // Whether the town must be drawn again: it has changed, or this view of it is a poor one and at rest, or a very poor one.
   const poor=place&&(!place.same||place.covered<.9999),stale=change===2||!valid||(poor&&(resting||place.covered<.8||place.scale>1.7||place.scale<.45))||(change===1&&now-keptAt>pace.lag);
   if(job&&!job.wide&&(change===2||(turned&&!sameWay(jobView,camera))))job=null;
   if(job?.wide&&stale)job=null;
   const taken=stale&&!job;if(taken)job=begin(host,w,h,change===2||!valid?2:change,paced?pace.slices:1);
   else if(!job&&paced&&!wideReady&&resting&&valid&&host.world?.map&&now-Math.max(keptAt,wideAt)>400)job=beginWide(host,Math.max(2,Math.ceil(pace.slices*.6)));
   let slice=0,done=false;
   // A turning view cannot be kept: it is drawn at once, coarsely, until it comes to rest.
   const turning=!valid&&now-turnedAt<SETTLE&&paced;
   if(turning)job=null;
   if(job){
    // Nothing to show yet, or nothing else to do: the shares follow each other more quickly.
    turn=!turn;let turns=!paced?job.steps.length:!resting&&valid&&turn?0:!valid?Math.max(1,Math.ceil(job.steps.length/6)):1;
    const from=job.at,town=!job.wide;while(turns-->0&&job.at<job.steps.length)job.steps[job.at++]();
    slice=job.at===from?0:town?job.at-from:-1;if(job.at>=job.steps.length){job.finish();done=town;job=null;if(done)place=placed();}
   }
   const kind=!paced||turning||slice<0?'other':slice?'share':'picture';
   if(!turning&&(!valid||job&&!moved&&!lively))return {stats,kind,slice,done,shown:false,owed:true,taken};
   const into=turning?coarse:live,eye=turning?camera:here;let ground=null;
   if(turning){
    host.prepareView(camera);tag(host.landscape);sized(coarse,Math.ceil(w*level.glide),Math.ceil(h*level.glide));
    castShadows(scene,light,focus,Math.hypot(camera.right,camera.top/Math.sin(pitch))+2,{lag:SERVES,spare:1.3,layer:STILL});
    ground=layer(host,coarse,STILL,{first:true});
   }else{
    uniforms.keptAt.value.set(...place.at);
    let bare=[[0,0,w,h]];
    if(place.same){
     // What the kept picture covers is copied, dot for dot; only the strips it leaves bare are laid.
     const ox=Math.round(place.at[2]*still.width),oy=Math.round(place.at[3]*still.height),x0=Math.max(0,-ox),y0=Math.max(0,-oy),x1=Math.min(w,still.width-ox),y1=Math.min(h,still.height-oy);
     uniforms.keptAt.value.set(w/still.width,h/still.height,ox/still.width,oy/still.height);
     if(x1>x0&&y1>y0){
      region.min.set(ox+x0,oy+y0);region.max.set(ox+x1,oy+y1);corner.set(x0,y0);
      renderer.copyTextureToTexture(still.texture,live.texture,region,corner);renderer.copyTextureToTexture(still.depthTexture,live.depthTexture,region,corner);
      bare=[[0,0,x0,h],[x1,0,w-x1,h],[x0,0,x1-x0,y0],[x0,y1,x1-x0,h-y1]].filter(b=>b[2]>0&&b[3]>0);
     }
    }
    if(bare.length){
     const u=laying.uniforms;
     if(wideReady){const [x,y,z]=seenFrom(wideView,eye),ww=wideView.right-wideView.left,wh=wideView.top-wideView.bottom;u.wideAt.value.set(w*unit/ww,h*unit/wh,(x+eye.left-wideView.left)/ww,(y+eye.bottom-wideView.bottom)/wh);u.wideShift.value=z/(camera.far-camera.near);}else u.wideAt.value.set(0,0,0,0);
     for(const strip of bare)fullScreen(laying,camera,live,strip);
    }
   }
   lookFrom(eye);
   uniforms.kept.value=turning?0:1;
   uniforms.pixel.value.set(1/into.width,1/into.height);uniforms.imageMap.value=into.texture;uniforms.depthMap.value=into.depthTexture;uniforms.shown.value=0;
   const calm=type===THREE.HalfFloatType&&paced&&!turning&&resting&&!moved&&place.same&&place.covered>.9999;
   if(!calm||done)shownAt=-Infinity;
   if(calm&&lively){
    if(now-shownAt>FRESH){
     // The town alone goes through the last pass onto the canvas and is copied from there, with the colours the eye would see.
     if(shownMap.image.width!==w||shownMap.image.height!==h){shownMap.dispose();shownMap=new THREE.FramebufferTexture(w,h);uniforms.shownMap.value=shownMap;}
     uniforms.moverBias.value=0;uniforms.shown.value=-1;fullScreen(material,eye);renderer.copyFramebufferToTexture(shownMap);shownAt=now;
    }
    uniforms.shown.value=1;
   }
   const figures=level.movers>0&&uniforms.sunlight.value>.2;
   uniforms.moverBias.value=figures?castMovers(scene):0;
   const moving=layer({scene,camera:eye,materialSet},into,0);if(ground)stats=ground;
   uniforms.imageMap.value=into.texture;uniforms.depthMap.value=into.depthTexture;uniforms.pixel.value.set(1/into.width,1/into.height);
   fullScreen(material,eye);
   this.lamp(lamps,hourLight,animationTime,eye,into,w,h);
   return {stats:sum(stats,moving),kind,slice,done,shown:true,taken,owed:!!job||turning||!resting||!wideReady&&paced};
  },
  lamp(lamps,hourLight,time,camera,from,w,h){
   if(!lamps||!(hourLight?.lamps>.01)||!lamps.count)return;
   lamps.uniforms.strength.value=hourLight.lamps;lamps.uniforms.time.value=time;
   lamps.uniforms.depthMap.value=from.depthTexture;lamps.uniforms.pixel.value.set(1/w,1/h);
   lamps.uniforms.bias.value=.05/(camera.far-camera.near);
   const clear=renderer.autoClear;renderer.autoClear=false;
   try{renderer.render(lamps.scene,camera);}finally{renderer.autoClear=clear;}
  },
  dispose(){for(const t of [frame,still,wide,live,coarse,lit,nextLit,sun,movers])t.dispose();depth.dispose();material.dispose();measuring.dispose();laying.dispose();uniforms.cloudMap.value.dispose();shownMap.dispose();quad.geometry.dispose();}
 };
}
