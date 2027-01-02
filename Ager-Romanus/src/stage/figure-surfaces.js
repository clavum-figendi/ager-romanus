// All coordinates are on the unposed body, in metres. Filter each scale
// against the footprint of a pixel so threads cannot swim on a moving limb.
export const grain = /* glsl */`
float mottling(vec2 p) {
  vec2 f=fract(p);
  vec4 h=fract(dot(floor(p),vec2(.75487767,.56984029))+vec4(0.,.75487767,.56984029,1.32471796));
  h*=h+19.19;
  h=fract(h*(h+7.));
  f=f*f*(3.-2.*f);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)-.5;
}
vec2 grainAt(vec3 p) {
  return vec2(p.x+.61*p.y-.73*p.z,p.y-.53*p.x+.64*p.z);
}
// A height field in rest space gives a normal in view space. The two
// tangent vectors follow the surface even when an arm rolls or twists.
vec3 relief(vec3 n, float h, float strength) {
  vec3 a=dFdx(vViewPosition), b=dFdy(vViewPosition);
  vec3 r=cross(b,n), s=cross(n,a);
  float det=dot(a,r);
  vec3 change=(r*dFdx(h)+s*dFdy(h))*sign(det);
  return normalize(n+strength*change/max(length(change),max(length(r),length(s))*.38+1e-12));
}
`;

export const hideSurface = /* glsl */`
  if(vDye.a < -2.5){
    roughnessFactor=.19;
  }else if(vDye.a < -1.5){
    roughnessFactor=.33; metalnessFactor=.44;
  }else if(vDye.a > .5){
    float pixelSize=length(fwidth(vRest));
    vec2 uv=grainAt(vRest);
    float coat=mottling(uv*7.4);
    vec2 clump=vec2(vRest.y+vRest.x*.83,vRest.z-vRest.y*.72);
    float tuft=mottling(clump*43.+coat);
    float type=fract(vDye.a);
    vec2 hair=vec2(vRest.z-.52*vRest.x,vRest.y-.46*vRest.z+.35*vRest.x);
    // Short hair lies towards the rump. On the forehead it points down.
    hair=mix(hair,vec2(-hair.y,hair.x),smoothstep(.74,1.,vRest.z));
    float fibres=mottling(hair*vec2(151.,467.)+tuft*2.4)*(1.-smoothstep(.002,.013,pixelSize));
    float h=tuft*.15+fibres*.27;
    if(type>.15 && type<.25){
      // Interlocking locks of fleece.
      float curls=abs(mottling(uv*42.+vec2(tuft,coat)));
      h+=curls*.67-.12;
    }else if(type>.25){
      // Staggered scallops in the contour feathers.
      vec2 q=vec2(vRest.z-.56*vRest.x,vRest.y+.21*vRest.z)*vec2(12.,16.);
      q.x+=.5*floor(q.y);
      float d=fract(q.y+.36*pow(abs(2.*fract(q.x)-1.),2.));
      h+=.14*d-.23*smoothstep(.83,1.,d);
    }
    h*=1.-smoothstep(.013,.065,pixelSize);
    diffuseColor.rgb*=.98+coat*.25+h;
    normal=relief(normal,h,.21);
    roughnessFactor=clamp(.72+.17*tuft,.5,.88);
  }
`;

export const portraitSurface = /* glsl */`
  vec2 at=grainAt(vRest);
  float fineSkin=1.-smoothstep(.0009,.004,length(fwidth(vRest)));
  float pore=mottling(at*820.)*fineSkin;
  // Keep the highlights on the eyes and lower lip distinct from matte
  // skin. The painting still supplies the colour and location of the iris.
  vec2 socket=(vec2(abs(vRest.x),vRest.y)-vec2(.031,1.651))/vec2(.014,.0056);
  float moist=(1.-smoothstep(.46,1.18,dot(socket,socket)))*smoothstep(.064,.076,vRest.z);
  float lip=(1.-smoothstep(.002,.006,abs(vRest.y-1.576)))*(1.-smoothstep(.012,.022,abs(vRest.x)))*smoothstep(.09,.097,vRest.z);
  roughnessFactor=.61+.09*pore-.2*moist-.12*lip;
  diffuseColor.rgb*=1.+.083*pore+.064*mottling(at*179.)*skinMask;
  normal=relief(normal,pore,.054*(1.-moist));
`;

export const skinSurface = /* glsl */`
  vec2 st=grainAt(vRest);
  float scale=length(fwidth(vRest));
  float freckle=mottling(st*123.)*(1.-smoothstep(.004,.018,scale));
  float pore=mottling(st*730.)*(1.-smoothstep(.001,.004,scale));
  float neck=smoothstep(1.458,1.555,vRest.y)*(1.-smoothstep(1.565,1.63,vRest.y));
  // Knuckles, elbows and knees are warmer, the skin below the jaw
  // falls in shade even in the diffuse light of a courtyard.
  float joint=1.-smoothstep(.012,.076,min(abs(vRest.y-.505),abs(vRest.y-1.21)));
  joint=max(joint,smoothstep(.47,.55,abs(vRest.x)));
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.89,.81),joint);
  diffuseColor.rgb*=.97-.33*neck+.13*freckle+.095*pore+.11*mottling(st*21.);
  normal=relief(normal,pore+freckle,.093);
  roughnessFactor=.61+.15*freckle;
`;

export const hammered = /* glsl */`
  vec2 metalAt=grainAt(vRest);
  float scale=length(fwidth(vRest));
  float hammer=mottling(metalAt*76.)*(1.-smoothstep(.006,.021,scale));
  float pits=mottling(metalAt*423.)*(1.-smoothstep(.001,.005,scale));
  float tarnish=mottling(metalAt*19.+hammer*.34);
  float scuff=mottling(metalAt*vec2(25.,470.))*(1.-smoothstep(.001,.005,scale));
  diffuseColor.rgb*=1.+.28*tarnish+.28*hammer+.37*pits+.29*scuff;
  normal=relief(normal,.23*hammer+.18*pits+.19*scuff,.33);
  roughnessFactor=clamp(.36+.24*tarnish+.18*scuff,.21,.55);
`;

// Conjectural earth-pigment devices. The coordinates on the front are
// the ellipse of the blank before bending, independent of the bearer.
export const shieldPaint = /* glsl */`
  vec2 q=vRest.xy;
  float radius=length(q), aa=max(fwidth(radius),.003);
  float theta=atan(q.y,q.x);
  float rays=cos(theta*(vStyle<1.5?8.:12.));
  float petal=abs(radius-(.48+.145*rays));
  float band=1.-smoothstep(.016-aa,.016+aa,petal);
  float ray=1.-smoothstep(.025-aa,.025+aa,abs(sin(theta*6.))*radius);
  float border=1.-smoothstep(.011-aa,.011+aa,abs(radius-.785));
  float leaves=1.-smoothstep(.006-aa,.006+aa,abs(radius-.71-.031*sin(theta*24.)));
  float line=vStyle<.5?0.:vStyle<1.5?ray:vStyle<2.5?band:max(band,leaves);
  float device=max(border,line*smoothstep(.265,.3,radius)*(1.-smoothstep(.735,.77,radius)));
  vec3 ochre=mix(vec3(.68,.435,.147),vec3(.235,.043,.019),smoothstep(.16,.32,vDye.g));
  vec2 surface=vec2(q.x,q.y*.86);
  float abrasions=mottling(surface*88.), stain=mottling(surface*10.+abrasions*.37);
  float closeUp=1.-smoothstep(.008,.04,aa);
  float painted=smoothstep(-.43,-.16,stain+.48*abrasions);
  float edge=smoothstep(.82,1.,radius);
  vec3 tone=mix(diffuseColor.rgb,ochre,.93*device*mix(.82,painted,closeUp));
  tone=mix(tone,vec3(.36,.202,.095),edge*(.33-.62*abrasions)*closeUp);
  diffuseColor.rgb=tone*(.96+.29*stain+.24*abrasions*closeUp)*(1.-.3*edge);
  normal=relief(normal,.26*abrasions*closeUp,.25);
`;

export const locks = /* glsl */`
  vec2 uv=vec2(atan(vRest.x,vRest.z+.008),vRest.y);
  float wisp=mottling(uv*vec2(4.,21.));
  float strand=uv.x*75.+22.*uv.y+sin(uv.y*145.)*.55+wisp*6.;
  float filterHair=1.-smoothstep(.55,3.,fwidth(strand));
  float curl=sin(strand)*.16+sin(strand*2.7)*.095;
  float fine=mottling(uv*vec2(181.,59.)+wisp*4.);
  float h=(.51*fine+curl)*filterHair;
  diffuseColor.rgb*=.74+.42*wisp+h;
  normal=relief(normal,h,.23);
  roughnessFactor=.56+.13*wisp;
`;
