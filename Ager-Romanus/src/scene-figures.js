import * as THREE from 'three';
import {sunDirection} from './hour-tint.js';

// One coloured instance stream per form. Fabric uses the lathe coordinates
// for a woven border, so the trim follows every pleat and length of dress.
export function figureMaterial(){
 return new THREE.ShaderMaterial({
  uniforms:{sunDirection},
  vertexShader:`uniform vec3 sunDirection;
   varying vec3 pigment;
   varying vec2 fabric;
   void main(){
    mat3 basis=mat3(instanceMatrix);
    vec3 n=normalize(basis*(normal/max(vec3(.000001),vec3(
     dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])))));
    float key=max(0.,dot(n,sunDirection));
    float rim=pow(1.-abs((mat3(viewMatrix)*n).z),3.);
    pigment=instanceColor*(vec3(.46,.51,.60)+key*vec3(1.,.87,.67)+.13*n.y)+rim*.044;
    fabric=uv;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D weave;
   varying vec3 pigment;
   varying vec2 fabric;
   void main(){
    vec3 c=pigment;
    #ifdef CLOTH
     vec3 textile=texture2D(weave,vec2(fabric.x*2.,fabric.y)).rgb;
     c*=mix(vec3(1.),.45+textile*.91,1.-smoothstep(.02,.15,fwidth(fabric.y)));
     float selvage=abs(fabric.y-.143);
     float fade=1.-smoothstep(.035,.16,fwidth(fabric.y));
     float trim=1.-smoothstep(.021,.044,selvage);
     c=mix(c,c*.27+vec3(.3,.125,.036),trim*fade);
     float pleat=sin(fabric.x*50.265+.49*sin(fabric.y*6.283));
     float fringe=1.-smoothstep(.004,.013,abs(selvage-.047));
     c*=1.+fade*(.116*pleat-.23*fringe);
     c=mix(c,c*vec3(.83,.76,.69),1.-smoothstep(.0,.11,fabric.y));
    #endif
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}

export function dressFigure(a,part,k,woman,soldier,hair){
 const detail=(shape,m,x,y,z,w,h,d,angle=0)=>part(a,shape,m,x*k,y*k,z*k,w*k,h*k,d*k,0,0,angle);
 for(const side of [-1,1]){
  detail('sphere','hair',side*.011,.348,.026,.003,.003,.003);
  detail('sphere','skin',side*.026,.344,0,.005,.007,.004);
  if(!soldier)detail('sphere',hair,side*.022,.356,-.006,.009,.015,.021);
  if(woman)detail('sphere','gold',side*.028,.336,0,.003,.005,.003);
  if(!woman){
   const band=detail('cylinder','leather',side*.021,.029,0,.013,.009,.013);
   band.limb=-side;
   band.joint=.145*k;
  }
 }
 detail('sphere','bronze',0,.212,.035,.007,.006,.003);
 if(!soldier&&!woman&&a.seed%3===1)detail('sphere',hair,0,.328,.013,.023,.017,.016);
}

// Expressive profiles, separated cloven feet and a pivot at the withers.
// The same proportions apply to a grazing animal and a paired draught team.
export function quadruped(a,kind,part,ox,oz){
 const cow=kind==='cattle'||kind==='ox',mule=kind==='mule'||kind==='ass',pig=kind==='pig';
 const hide=cow?'cattle':mule||pig?'leather':'wool',face=cow||mule||pig?hide:'dark';
 const scale=cow?1.36:mule?1.06:pig?.82:1;
 const add=(m,x,y,z,w,h,d,rx=0,rz=0,shape='sphere')=>
  part(a,shape,m,ox+x*scale,y*scale,oz+z*scale,w*scale,h*scale,d*scale,rx,0,rz);
 const height=mule?.19:.167;
 add(hide,0,height,0,mule?.069:.089,.087,.164);
 for(const end of [-1,1]){
  add(hide,0,height,end*.091,.078,.084,.084);
  for(const side of [-1,1]){
   const x=side*.047,z=end*.105;
   const leg=(m,y,r,h,shape)=>{
    const p=add(m,x,y,z,r,h,r,0,0,shape);
    p.joint=(height-y)*scale;
    p.limb=side*end;
   };
   leg(hide,height-.034,.023,.052,'sphere');
   leg(face,(height-.04)/2,.012,height-.04,'capsule');
   leg('hair',.014,.015,.015,'sphere');
  }
 }
 if(pig){
  add('hairBrown',.009,.183,-.185,.014,.025,.018,.47);
 }else if(!cow&&!mule){
  for(let i=0;i<10;i++){
   const angle=i*2.4;
   add('wool',.059*Math.cos(angle),.196+.022*Math.sin(angle),.023*i-.103,.045,.054,.056);
  }
 }else{
  add(mule?'hair':'hairBrown',0,height-.046,-.165,.012,.079,.012,.16);
  add('hair',0,height-.11,-.177,.017,.029,.014);
  if(cow&&a.seed%2)for(const side of [-1,1])add('linen',side*.062,.177,-.045,.034,.065,.072);
 }
 const y=mule?.31:cow?.245:.213;
 const from=a.parts.length;
 add(hide,0,(height+y)/2,.136,.055,mule?.102:.075,.064,.59);
 add(face,0,y,.196,.05,.056,.067,.38);
 add(mule?'hairBrown':cow||pig?'skin':'hair',0,y-.032,.246,.038,.03,.038,.4);
 for(const side of [-1,1]){
  add(face,side*.05,y+.035,.176,.016,mule?.055:.033,.013,0,-side*(mule?.33:1.22));
  add('hair',side*.042,y+.008,.222,.007,.007,.006);
  add('dark',side*.017,y-.029,.278,.005,.004,.005);
  if(cow)add('linen',side*.05,y+.058,.186,.013,.075,.013,0,-side*.74,'cone');
 }
 if(a.kind==='sheep'||a.kind==='cattle'||pig)for(const p of a.parts.slice(from)){
  p.graze={y:height*scale,z:oz+.091*scale};
 }
}
