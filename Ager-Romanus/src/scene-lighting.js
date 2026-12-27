import * as THREE from 'three';

// Orthographic views have linear depth. Reproject it directly into the sun's
// view, so atlas, procedural and animated meshes all receive the same light.
const fragmentShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap;
// What was measured of the town that stands still, its depth, and the shadow map of all that moves in it.
uniform sampler2D litMap, stillDepth, moverMap;
uniform float kept, moverBias, mirror;
uniform mat4 toSun;
uniform vec2 pixel;
uniform float pitch, altitude, focusDepth;
uniform float rangeZ, span, texel, moverTexel, bias, sunlight;
// The turning day: a grade for the hour, the depth of the night, the warmth of
// a low sun and the shadows of fair-weather cloud crossing the ground.
uniform mat4 toWorld;
uniform vec3 grade;
uniform float night, warmth, cloudiness, time;
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
float cloudShadow(vec3 p){
 vec2 q=p.xz*.043+vec2(time*.021,time*.008);
 float n=valueNoise(q)*.56+valueNoise(q*2.13+7.3)*.29+valueNoise(q*4.7+2.1)*.15;
 return smoothstep(.55,.74,n);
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
 if(sampleColor.a>.15&&sampleColor.a<.46&&span<mirror)
  c=reflection(c,d,(sampleColor.a-.3)*7.);
 // Where nothing has come in front of the kept town, its own measurements hold.
 vec2 lit=kept<=0.?measure(d):texture2D(stillDepth,st).r==d?texture2D(litMap,st).rg:
  sampleColor.a>.15&&sampleColor.a<.46?vec2(1.,shadow(vec3(st,d))):measure(d);
 if(moverBias>0.)lit.y=max(lit.y,moving(vec3(st,d)));
 float shade=lit.y*sunlight;
 if(cloudiness>0.){
  vec3 world=(toWorld*vec4(vec3(st,d)*2.-1.,1.)).xyz;
  shade=1.-(1.-shade)*(1.-cloudShadow(world)*cloudiness);
 }
 float amber=(1.-smoothstep(.12,.77,altitude))*sunlight*warmth;
 c*=mix(vec3(1.12,1.046,.935)+amber*vec3(.16,.005,-.134),vec3(.325,.424,.575),shade);
 // At low sun, dust in the lanes takes on the colour of the sky.
 // Fade it off the roofs and keep the nearby edges of buildings crisp.
 vec3 surface=(toWorld*vec4(vec3(st,d)*2.-1.,1.)).xyz;
 float dust=amber*exp(-max(0.,surface.y)*1.6)*smoothstep(2.,11.,span);
 c+=vec3(.056,.026,.008)*dust*(1.-.7*shade);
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
#endif
}`;

/** Everything of the town that stands still is on this layer of the scene; what moves, water and marks are on the first. */
export const STILL=1;
/** Milliseconds: how long the view must rest before the town is drawn finely again, and how long its shadow map may serve while it is moved. */
const SETTLE=140,SERVES=2500;
/** Side of the shadow map of what moves where a level has none for the map: on foot everybody casts a shadow. */
const MOVERS=1024;

function target(size, options={}) {
 return new THREE.WebGLRenderTarget(size,size,{
  ...options,depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType)
 });
}

export function createLighting(renderer) {
 const sunView=new THREE.OrthographicCamera(-1,1,1,-1,.1,400);
 const type=renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType;
 // `frame` holds the whole scene, or the still town alone; `live` that town again with everything that moves,
 // and `coarse` both while the view is on the move; `lit` are the measurements of the still town.
 const sun=target(1),movers=target(1),frame=target(1,{type}),live=target(1,{type}),coarse=target(1,{type}),lit=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 /**
  * Gives a target its size and its storage at once. A depth texture that a shader reads before its target exists gets storage
  * of its own, of the old size, and the target is then never complete: the town is missing from the picture.
  */
 const sized=(t,w,h)=>{if(t.width!==w||t.height!==h)t.setSize(w,h);renderer.initRenderTarget(t);};
 for(const t of [frame,live,coarse,sun,movers])sized(t,1,1);
 const depth=new THREE.MeshDepthMaterial({colorWrite:false,side:THREE.DoubleSide});
 const uniforms={
  imageMap:{value:frame.texture},depthMap:{value:frame.depthTexture},sunMap:{value:sun.depthTexture},
  litMap:{value:lit.texture},stillDepth:{value:frame.depthTexture},moverMap:{value:movers.depthTexture},kept:{value:0},moverBias:{value:0},moverTexel:{value:0},mirror:{value:17},
  toSun:{value:new THREE.Matrix4()},pixel:{value:new THREE.Vector2()},
  pitch:{value:0},altitude:{value:0},focusDepth:{value:0},rangeZ:{value:0},span:{value:0},texel:{value:0},bias:{value:0},sunlight:{value:1},
  toWorld:{value:new THREE.Matrix4()},grade:{value:new THREE.Vector3(1,1,1)},night:{value:0},warmth:{value:1},cloudiness:{value:0},time:{value:0}
 };
 const pass=defines=>new THREE.ShaderMaterial({uniforms,defines,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader});
 const material=pass({}),measuring=pass({MEASURE:1});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 const dimensions=new THREE.Vector2(),direction=new THREE.Vector3(),seen=new THREE.Matrix4(),view=new THREE.Matrix4();
 let level=null,movedAt=-Infinity,keptAt=0,valid=false,drawn=false,towns=0,stats=null;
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
 /** Draws one layer of the scene into `into`; the town, which comes first, clears it and brings the sky. */
 function layer({scene,camera,materialSet},into,which){
  const mask=camera.layers.mask,background=scene.background,clear=renderer.autoClear,time=materialSet.time.value;
  camera.layers.set(which);renderer.autoClear=which===STILL;
  // The wind is still in a kept picture: leaves that jumped with each new one would show where it ends.
  if(which===STILL)materialSet.time.value=0;else scene.background=null;
  try{renderer.setRenderTarget(into);renderer.render(scene,camera);}
  finally{camera.layers.mask=mask;scene.background=background;renderer.autoClear=clear;materialSet.time.value=time;renderer.setRenderTarget(null);}
  return {...renderer.info.render};
 }
 function fullScreen(shader,camera,into=null){quad.material=shader;renderer.setRenderTarget(into);renderer.render(quad,camera);renderer.setRenderTarget(null);}
 const sum=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,(a?.[k]??0)+b[k]]));
 return {
  get size(){return sun.width;},sunView,sunMap:sun.depthTexture,moverMap:movers.depthTexture,get moverTexel(){return uniforms.moverTexel.value;},frame,castShadows,castMovers,
  // The town is drawn into a linear offscreen target. Compiling it for the
  // display instead would make Three link a second set of programs at draw time.
  // There are also passes which never appear in the visible scene graph.
  prime(scene,camera){
   const previous=renderer.getRenderTarget(),jobs=[];
   try{
    renderer.setRenderTarget(null);
    jobs.push(renderer.compileAsync(quad,camera));
    if(level.kept){
     renderer.setRenderTarget(lit);
     jobs.push(renderer.compileAsync(new THREE.Mesh(quad.geometry,measuring),camera));
    }
    renderer.setRenderTarget(sun);
    const plain=new THREE.Mesh(quad.geometry,depth);
    plain.add(new THREE.InstancedMesh(quad.geometry,depth,1));
    jobs.push(renderer.compileAsync(plain,sunView,scene));
   }finally{renderer.setRenderTarget(previous);}
   return Promise.all(jobs);
  },
  compile(objects,scene,camera){
   const previous=renderer.getRenderTarget();
   try{renderer.setRenderTarget(frame);return renderer.compileAsync(objects,camera,scene);}
   finally{renderer.setRenderTarget(previous);}
  },
  /** Whether the next picture of the map will need the town drawn again for the view. */
  stale(camera){return !valid||!view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).equals(seen);},
  /** How often the whole town has been drawn. */
  get towns(){return towns;},
  /** Sets the lighting to a level of pace.js; `smooth` is its number of samples for the view in hand. */
  tune(to,smooth){
   if(frame.samples!==smooth){frame.dispose();frame.samples=smooth;renderer.initRenderTarget(frame);valid=false;}
   if(level===to)return;level=to;valid=false;cast.at=-Infinity;
   sized(sun,to.sun,to.sun);sized(movers,to.movers||MOVERS,to.movers||MOVERS);uniforms.texel.value=1/to.sun;uniforms.moverTexel.value=1/movers.width;uniforms.mirror.value=to.mirror;
   if(!to.kept){for(const t of [live,coarse,lit])sized(t,1,1);}
  },
  /**
   * One picture of the map. `change`: 2 when the town is no longer as it was drawn, 1 when only its light or season has
   * moved on, 0 when nothing but the figures did. Answers with its cost, whether the whole town was drawn, and whether
   * another picture is owed, since the view was on the move and this one is a coarse one.
   */
  draw({scene,camera,span,pitch,target:focus,sun:light,hourLight=null,lamps=null,animationTime=0,materialSet,pace},change=2,whole=false){
   renderer.getDrawingBufferSize(dimensions);
   const {x:w,y:h}=dimensions,now=performance.now(),kept=level.kept&&!whole;
   let resized=frame.width!==w||frame.height!==h;
   sized(frame,w,h);
   if(kept&&(live.width!==w||live.height!==h)){resized=true;sized(live,w,h);sized(lit,w,h);}
   uniforms.rangeZ.value=camera.far-camera.near;
   uniforms.span.value=span;
   uniforms.pitch.value=pitch;
   uniforms.focusDepth.value=camera.position.distanceTo(focus)-camera.near;
   uniforms.sunlight.value=Math.min(1,light.intensity/3.2);
   // The classic afternoon leaves these at their neutral values, so its picture is unchanged.
   uniforms.grade.value.set(...(hourLight?.grade??[1,1,1]));
   uniforms.night.value=hourLight?.night??0;
   uniforms.warmth.value=hourLight?1-hourLight.night:1;
   uniforms.cloudiness.value=hourLight?.cloudiness??0;
   uniforms.time.value=animationTime;
   uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   const moved=!view.equals(seen);seen.copy(view);
   if(moved&&drawn)movedAt=now;
   drawn=true;
   const gliding=kept&&now-movedAt<SETTLE;
   const town=!kept||gliding||resized||moved||change===2||!valid||(change===1&&now-keptAt>pace.lag);
   if(town){
    towns++;
    const radius=Math.hypot(camera.right,camera.top/Math.sin(pitch))+2;
    castShadows(scene,light,focus,radius,kept?{lag:change===2&&!moved?0:SERVES,spare:1.3,layer:STILL}:{});
   }
   uniforms.altitude.value=cast.direction.y;
   uniforms.bias.value=cast.radius*3.2/(sun.width*sunView.far);
   uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse)
    .multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
   uniforms.kept.value=kept&&!gliding?1:0;uniforms.pixel.value.set(1/w,1/h);
   if(kept){
    const host={scene,camera,materialSet};let ground;
    const into=gliding?coarse:live;
    if(gliding){sized(coarse,Math.ceil(w*level.glide),Math.ceil(h*level.glide));ground=layer(host,coarse,STILL);valid=false;}
    else{
     if(town){
      ground=layer(host,frame,STILL);keptAt=now;valid=true;
      uniforms.depthMap.value=frame.depthTexture;fullScreen(measuring,camera,lit);
     }
     renderer.copyTextureToTexture(frame.texture,live.texture);renderer.copyTextureToTexture(frame.depthTexture,live.depthTexture);
    }
    const figures=level.movers>0&&uniforms.sunlight.value>.2;
    uniforms.moverBias.value=figures?castMovers(scene):0;
    const moving=layer(host,into,0);if(ground)stats=ground;
    uniforms.imageMap.value=into.texture;uniforms.depthMap.value=into.depthTexture;uniforms.pixel.value.set(1/into.width,1/into.height);
    fullScreen(material,camera);
    this.lamp(lamps,hourLight,animationTime,camera,into,w,h);
    return {stats:sum(stats,moving),town,owed:gliding};
   }
   uniforms.moverBias.value=0;uniforms.imageMap.value=frame.texture;uniforms.depthMap.value=frame.depthTexture;
   renderer.setRenderTarget(frame);
   renderer.render(scene,camera);
   stats={...renderer.info.render};
   if(whole){valid=false;cast.at=-Infinity;}
   fullScreen(material,camera);
   this.lamp(lamps,hourLight,animationTime,camera,frame,w,h);
   return {stats,town:true,owed:false};
  },
  lamp(lamps,hourLight,time,camera,from,w,h){
   if(!lamps||!(hourLight?.lamps>.01)||!lamps.count)return;
   lamps.uniforms.strength.value=hourLight.lamps;lamps.uniforms.time.value=time;
   lamps.uniforms.depthMap.value=from.depthTexture;lamps.uniforms.pixel.value.set(1/w,1/h);
   lamps.uniforms.bias.value=.05/(camera.far-camera.near);
   const clear=renderer.autoClear;renderer.autoClear=false;
   try{renderer.render(lamps.scene,camera);}finally{renderer.autoClear=clear;}
  },
  dispose(){for(const t of [frame,live,coarse,lit,sun,movers])t.dispose();depth.dispose();material.dispose();measuring.dispose();quad.geometry.dispose();}
 };
}
