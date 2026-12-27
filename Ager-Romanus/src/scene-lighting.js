import * as THREE from 'three';

// Orthographic views have linear depth. Reproject it directly into the sun's
// view, so atlas, procedural and animated meshes all receive the same light.
const fragmentShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap;
uniform mat4 toSun;
uniform vec2 pixel;
uniform float pitch, altitude, focusDepth;
uniform float rangeZ, span, texel, bias, sunlight;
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
void main(){
 float d=texture2D(depthMap,st).r;
 vec4 sampleColor=texture2D(imageMap,st);
 vec3 c=sampleColor.rgb;
 if(sampleColor.a>.15&&sampleColor.a<.46&&span<17.)
  c=reflection(c,d,(sampleColor.a-.3)*7.);
 float occlusion=0.;
 for(int i=0;i<6;i++){
  float a=float(i)*2.4;
  float r=max(span*pixel.y*1.4,.014)*pow(1.48,float(i));
  vec2 delta=vec2(cos(a),sin(a))*pixel*r/(span*pixel.y);
  occlusion+=max(0.,horizon(delta,d,r)+horizon(-delta,d,r)-.12);
 }
 float shade=shadow(vec3(st,d))*sunlight;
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
 c*=exp(-.16*occlusion);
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
}`;

function target(size, options={}) {
 return new THREE.WebGLRenderTarget(size,size,{
  ...options,depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType)
 });
}

export function createLighting(renderer,economy) {
 const size=economy?1536:3072;
 const sunView=new THREE.OrthographicCamera(-1,1,1,-1,.1,400);
 const sun=target(size),frame=target(1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?THREE.HalfFloatType:THREE.UnsignedByteType,
  samples:economy?0:Math.min(4,renderer.capabilities.maxSamples)
 });
 const depth=new THREE.MeshDepthMaterial({colorWrite:false,side:THREE.DoubleSide});
 const uniforms={
  imageMap:{value:frame.texture},depthMap:{value:frame.depthTexture},sunMap:{value:sun.depthTexture},
  toSun:{value:new THREE.Matrix4()},pixel:{value:new THREE.Vector2()},
  pitch:{value:0},altitude:{value:0},focusDepth:{value:0},rangeZ:{value:0},span:{value:0},texel:{value:1/size},bias:{value:0},sunlight:{value:1},
  toWorld:{value:new THREE.Matrix4()},grade:{value:new THREE.Vector3(1,1,1)},night:{value:0},warmth:{value:1},cloudiness:{value:0},time:{value:0}
 };
 const material=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 const dimensions=new THREE.Vector2();
 /** Draws the depth of everything that casts a shadow, as the light sees it, over `radius` parcels round `focus`. */
 function castShadows(scene,light,focus,radius){
  sunView.position.subVectors(light.position,light.target.position).setLength(180).add(focus);
  sunView.lookAt(focus);
  sunView.left=sunView.bottom=-radius;
  sunView.right=sunView.top=radius;
  sunView.updateProjectionMatrix();
  sunView.updateMatrixWorld();
  const hidden=[],posed=[];
  scene.traverseVisible(o=>{
   if(o.material && (!o.castShadow || o.material.transparent)){
    o.visible=false;
    hidden.push(o);
   }else if(o.customDepthMaterial && o.material?.allowOverride===false){
    // Posed figures need their bone matrices but no colour or lighting in this pass.
    posed.push([o,o.material]);
    o.material=o.customDepthMaterial;
    o.material.allowOverride=false;
    o.material.colorWrite=false;
   }
  });
  const background=scene.background;
  try{
   scene.background=null;
   scene.overrideMaterial=depth;
   renderer.setRenderTarget(sun);
   renderer.render(scene,sunView);
  }finally{
   scene.overrideMaterial=null;
   scene.background=background;
   for(const [o,skin] of posed)o.material=skin;
   for(const o of hidden)o.visible=true;
   renderer.setRenderTarget(null);
  }
 }
 return {
  // The street-level view (scene-walk.js) shares the shadow map and the frame, and composes them for a perspective camera.
  size,sunView,sunMap:sun.depthTexture,frame,castShadows,
  draw({scene,camera,span,pitch,target:focus,sun:light,hourLight=null,lamps=null,animationTime=0}){
   renderer.getDrawingBufferSize(dimensions);
   const {x:w,y:h}=dimensions;
   frame.setSize(w,h);
   uniforms.pixel.value.set(1/w,1/h);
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
   if(uniforms.cloudiness.value>0)uniforms.toWorld.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
   const radius=Math.hypot(camera.right,camera.top/Math.sin(pitch))+2;
   castShadows(scene,light,focus,radius);
   uniforms.altitude.value=(sunView.position.y-focus.y)/180;
   uniforms.bias.value=radius*3.2/(size*sunView.far);
   uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse)
    .multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
   renderer.setRenderTarget(frame);
   renderer.render(scene,camera);
   const stats={...renderer.info.render};
   renderer.setRenderTarget(null);
   renderer.render(quad,camera);
   if(lamps&&hourLight?.lamps>.01&&lamps.count){
    lamps.uniforms.strength.value=hourLight.lamps;lamps.uniforms.time.value=animationTime;
    lamps.uniforms.depthMap.value=frame.depthTexture;lamps.uniforms.pixel.value.set(1/w,1/h);
    lamps.uniforms.bias.value=.05/(camera.far-camera.near);
    const clear=renderer.autoClear;renderer.autoClear=false;
    try{renderer.render(lamps.scene,camera);}finally{renderer.autoClear=clear;}
   }
   return stats;
  },
  dispose(){frame.dispose();sun.dispose();depth.dispose();material.dispose();quad.geometry.dispose();}
 };
}
