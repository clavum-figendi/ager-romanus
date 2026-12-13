import * as THREE from 'three';

// World-space joints stay the same size across short and long wall segments.
// A perturbed Voronoi diagram gives fitted polygonal courses on the limestone
// circuits. Squared stone is laid with staggered joints and variable lengths.
export function wallSurface(polygonal){
 return new THREE.ShaderMaterial({
  defines:{POLYGONAL:Number(polygonal)},
  uniforms:{stoneTint:{value:new THREE.Color('#c8b99b')},sunDirection:{value:new THREE.Vector3(-.6,.8,.4).normalize()}},
  vertexShader:`
   varying vec3 site;
   void main(){
    vec4 v=vec4(position,1.);
    #ifdef USE_INSTANCING
     v=instanceMatrix*v;
    #endif
    site=(modelMatrix*v).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
   }`,
  fragmentShader:`
   uniform vec3 sunDirection,stoneTint;
   varying vec3 site;
   float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
    v+=dot(v,v.yzx+19.19);
    return fract((v.x+v.y)*v.z);
   }
   float grit(vec2 p){
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec3 n=normalize(cross(dFdx(site),dFdy(site)));
    vec2 face=abs(n.y)>.65?site.xz:vec2(dot(site.xz,vec2(n.z,-n.x)),site.y);
    float grain=grit(face*106.);
    float chips=grit(face*39.)-.5;
    vec2 p=face*vec2(6.8,14.)+.036*chips;
    float joint,variation,bevel;
    #if POLYGONAL == 1
     p*=vec2(.86,.64);
     float nearest=8.,second=8.;
     variation=0.;
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 id=floor(p)+vec2(float(i),float(j));
      vec2 center=id+.13+.74*vec2(hash(id),hash(id+27.));
      float dist=distance(p,center);
      if(dist<nearest){second=nearest;nearest=dist;variation=hash(id+12.);}
      else second=min(second,dist);
     }
     joint=(second-nearest)*.65;
     bevel=joint;
    #else
     float row=floor(p.y);
     p.x+=.5*mod(row,2.)+.23*hash(vec2(row,7.));
     vec2 f=fract(p);
     variation=hash(floor(p));
     bevel=1.-f.y;
     joint=min(min(f.y,bevel),1.85*min(f.x,1.-f.x));
    #endif
    float aa=max(.008,length(fwidth(p))*.32);
    float visibility=1.-smoothstep(.13,.75,aa);
    float seam=1.-smoothstep(.014-aa,.023+aa,joint);
    float edge=smoothstep(.025,.055,bevel)*(1.-smoothstep(.055,.13,bevel));
    float light=.52+.75*max(0.,dot(n,sunDirection))+.1*n.y;
    float stone=.8+.32*variation+.18*chips+.11*grain;
    stone*=1.+visibility*(.19*edge-.58*seam);
    gl_FragColor=vec4(stoneTint*stone*light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}

// Doric shafts narrow towards the echinus. Twenty concave flutes, with a
// slight swelling below mid-height. The shaft rises from the stylobate.
export function doricShaft(){
 const rows=[[0,1],[.31,.974],[.89,.80],[.91,.83],[.935,1.02],[.972,1.15],[1,1.16]];
 const g=new THREE.CylinderGeometry(1,1,1,60,rows.length-1,true);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
  const [h,r]=rows[rows.length-1-Math.floor(i/61)];
  const flute=h<.91&&(i%61)%3!==0?.938:1;
  pos.setXYZ(i,pos.getX(i)*r*flute,h,pos.getZ(i)*r*flute);
 }
 g.computeVertexNormals();
 return g;
}
