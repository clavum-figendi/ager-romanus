import * as THREE from 'three';

// Orthographic views have linear depth. Reproject it directly into the sun's
// view, so atlas, procedural and animated meshes all receive the same light.
const fragmentShader = `
varying vec2 st;
uniform sampler2D imageMap, depthMap, sunMap;
uniform mat4 toSun;
uniform vec2 pixel;
uniform float rangeZ, span, texel, bias, sunlight;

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
void main(){
 float d=texture2D(depthMap,st).r;
 vec3 c=texture2D(imageMap,st).rgb;
 float occlusion=0.;
 for(int i=0;i<6;i++){
  float a=float(i)*2.4;
  float r=max(span*pixel.y*1.4,.014)*pow(1.48,float(i));
  vec2 delta=vec2(cos(a),sin(a))*pixel*r/(span*pixel.y);
  occlusion+=max(0.,horizon(delta,d,r)+horizon(-delta,d,r)-.12);
 }
 float shade=shadow(vec3(st,d))*sunlight;
 c*=mix(vec3(1.08,1.03,.94),vec3(.34,.44,.61),shade);
 c*=exp(-.135*occlusion);
 // Cool skylight and a gentle falloff towards the edge of the lens.
 c+=vec3(.006,.009,.015)*(1.+shade);
 c*=1.-.43*dot(st-.5,st-.5);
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
  rangeZ:{value:0},span:{value:0},texel:{value:1/size},bias:{value:0},sunlight:{value:1}
 };
 const material=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;
 const dimensions=new THREE.Vector2();
 return {
  draw({scene,camera,span,pitch,target:focus,sun:light}){
   renderer.getDrawingBufferSize(dimensions);
   const {x:w,y:h}=dimensions;
   frame.setSize(w,h);
   uniforms.pixel.value.set(1/w,1/h);
   uniforms.rangeZ.value=camera.far-camera.near;
   uniforms.span.value=span;
   uniforms.sunlight.value=Math.min(1,light.intensity/3.2);
   const radius=Math.hypot(camera.right,camera.top/Math.sin(pitch))+2;
   sunView.position.subVectors(light.position,light.target.position).setLength(180).add(focus);
   sunView.lookAt(focus);
   sunView.left=sunView.bottom=-radius;
   sunView.right=sunView.top=radius;
   sunView.updateProjectionMatrix();
   sunView.updateMatrixWorld();
   uniforms.bias.value=radius*3.2/(size*sunView.far);
   uniforms.toSun.value.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse)
    .multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
   const hidden=[];
   scene.traverseVisible(o=>{
    if(o.material && (!o.castShadow || o.material.transparent)){
     o.visible=false;
     hidden.push(o);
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
    for(const o of hidden)o.visible=true;
    renderer.setRenderTarget(null);
   }
   renderer.setRenderTarget(frame);
   renderer.render(scene,camera);
   const stats={...renderer.info.render};
   renderer.setRenderTarget(null);
   renderer.render(quad,camera);
   return stats;
  },
  dispose(){frame.dispose();sun.dispose();depth.dispose();material.dispose();quad.geometry.dispose();}
 };
}
