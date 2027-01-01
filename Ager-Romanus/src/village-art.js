// Country buildings use the same units, layers and pigments as buildings in
// town. Repeated lots share a shape with separate turns and local colouring.
import * as THREE from 'three';
import { Builder, compactGeometry } from './domus.js';
import { SURFACES } from './forge.js';
import { underHour } from './hour-tint.js';
import { noise } from './scene-model.js';
import { HALF } from './village-plan.js';
const TAU = Math.PI * 2;

export function villageMaterial(near) {
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vColor.rgb;');
    if (near) detail(shader);
  };
  m.customProgramCacheKey=()=>near?'village-joinery':'village-distance';
  return m;
}
// Project grain in object space. Worn patches stay fixed under instance
// rotation. Only the nearest village pays for material variation.
function detail(shader) {
  const layer=name=>SURFACES[name].layer.toFixed(1);
  const vary='varying vec2 vCraftUV; varying float vLocalStuff;\n';
  shader.vertexShader='attribute vec2 skin; '+vary+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 faceSide=abs(normal);
    vec2 section=faceSide.y>.78 ? position.xz : vec2(faceSide.x>faceSide.z ? position.z : position.x,position.y);
    vCraftUV=10.*(mod(skin.y,2.)>.5 ? section.yx : section);
    vLocalStuff=skin.x;`);
  shader.fragmentShader=vary+`
    float strawHash(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float strawNoise(vec2 p) {
      vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
      return mix(mix(strawHash(i),strawHash(i+vec2(1.,0.)),f.x),
                 mix(strawHash(i+vec2(0.,1.)),strawHash(i+1.),f.x),f.y);
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vCraftUV;
    float s=vLocalStuff;
    float grit=strawNoise(p*78.), weather=strawNoise(p*2.9);
    float textureScale=.82+.16*grit+.18*weather+.1*strawNoise(p*13.);
    if(s==${layer('wood')} || s==${layer('bark')}) {
      vec2 g=vec2(p.x+.007*sin(p.y*8.)+.021*weather,p.y);
      textureScale*=.70+.45*strawNoise(g*vec2(92.,3.))+.26*strawNoise(g*vec2(27.,.5));
    } else if(s==${layer('shingle')}) {
      vec2 cut=p*vec2(4.3,2.9);
      cut.x+=strawHash(vec2(floor(cut.y),.23));
      vec2 gap=smoothstep(vec2(.91,.87),vec2(1.),fract(cut));
      textureScale*=(.82+.3*strawHash(floor(cut)))*(1.-.44*max(gap.x,gap.y));
    } else if(s==${layer('thatch')} || s==${layer('linen')}) {
      float strands=strawNoise(vec2(p.x*111.+weather*1.6,p.y*3.));
      textureScale*=.57+.66*strands+.27*strawNoise(p*vec2(37.,2.));
    } else if(s==${layer('rubble')} || s==${layer('stone')} || s==${layer('adobe')}) {
      vec2 uv=p*vec2(2.35,4.7)+(grit+.7*weather)*.04;
      uv.x+=strawHash(vec2(floor(uv.y),.37));
      vec2 edge=abs(fract(uv)-.5);
      float joint=smoothstep(.39,.495,max(edge.x,edge.y));
      textureScale*=(.76+.36*strawHash(floor(uv)))*(1.-.32*joint);
    } else if(s==${layer('plaster')} || s==${layer('daub')}) {
      textureScale*=1.-.19*smoothstep(.7,.92,weather*.61+grit*.39);
    }
    diffuseColor.rgb*=textureScale;`);
}

// Soft contact along the ground even on a device without a shadow map.
// Sample on each ring so a shadow cannot bridge across an inclined street.
export function villageShadows(group,seat) {
  const pos=[], alpha=[], indices=[];
  const puddle=(x,z,w,d,turn)=>{
    const c=Math.cos(turn), s=Math.sin(turn), N=16;
    for (const radius of [0,.66,1]) for (let i=0;i<=N;i++) {
      const a=i*TAU/N, u=w*radius*Math.sin(a), v=d*radius*Math.cos(a);
      const X=x+u*c+v*s, Z=z-u*s+v*c, at=pos.length/3;
      pos.push(X,seat.ground(X,Z)+.006,Z);
      alpha.push(radius===1 ? 0 : radius ? .25 : .56);
      if(radius && i) indices.push(at-N-2,at-N-1,at-1,at-N-1,at,at-1);
    }
  };
  for (const o of seat.lots) if (o.need<seat.count) puddle(o.x,o.z,o.w*1.42+.035,o.d*1.42+.035,o.turn);
  for (const o of seat.activity) puddle(o.x,o.z,.068,.051,o.turn);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('shade',new THREE.Float32BufferAttribute(alpha,1));
  g.setIndex(indices);
  // Painted, not lit: without the light of the hour it would glow brown on the dark ground at night.
  const m=underHour(new THREE.MeshBasicMaterial({color:'#4b301b',transparent:true,depthWrite:false,side:THREE.DoubleSide})), hour=m.onBeforeCompile;
  m.onBeforeCompile=s=>{
    hour(s);
    s.vertexShader='attribute float shade;varying float vFloor;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFloor=shade;');
    s.fragmentShader='varying float vFloor;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vFloor;');
  };
  const mesh=new THREE.Mesh(g,m);
  mesh.renderOrder=2;
  mesh.name='country/contact';
  group.add(mesh);
  return {dispose(){group.remove(mesh);g.dispose();m.dispose();}};
}
export function villageShape(kind,variant,near) {
  const b=new Builder(false,{cover:'tile',seed:variant+1});
  b.compact=near;
  b.near=near;
  const [w,d]=HALF[kind].map(v=>v*10);
  draw(b,kind,w,d,variant);
  const raw=b.geometry();
  const skin=raw.attributes.skin;
  const g=compactGeometry(raw);
  if (near) g.setAttribute('skin',skin);
  return g;
}

// Narrow spars between fixed points, used for lashings, rafters and frames.
function spar(b,a,z,r=.043,paint='oak',stuff='wood') {
  const from=new THREE.Vector3(...a), axis=new THREE.Vector3(...z).sub(from);
  const length=axis.length();
  axis.divideScalar(length);
  const other=new THREE.Vector3(0,Math.abs(axis.y)<.96 ? 1 : 0,Math.abs(axis.y)<.96 ? 0 : 1);
  const u=other.cross(axis).normalize(),v=new THREE.Vector3().crossVectors(axis,u);
  const at=(i,t)=>from.clone().addScaledVector(u,r*Math.cos(i*Math.PI/3)).addScaledVector(v,r*Math.sin(i*Math.PI/3)).addScaledVector(axis,t*length);
  for(let i=0;i<6;i++) b.face([at(i,0),at(i+1,0),at(i+1,1),at(i,1)],stuff,paint);
}
const lintel=(b,x,y,z,w,h=.13)=>b.box(x,y,z,w,h,.18,'wood','oak',{grain:1,under:true});

function door(b,x,z,h=2.04,width=1.17) {
  b.box(x,.04,z,width,h,.08,'wood','#44362e');
  if(!b.near)return;
  for(const sign of [-1,1])b.box(x+sign*(width+.15)/2,-.15,z+.04,.15,h+.23,.17,'wood','oak');
  lintel(b,x,h,z+.04,width+.61,.19);
  const boards=Math.ceil(width/.21);
  for(let i=0;i<boards;i++) b.box(x-width/2+(i+.5)*width/boards,.14,z+.052,width/boards-.009,h-.15,.056,'wood',i%2?'deep':'oak');
  for (const at of [.44,h-.37]) {
    b.box(x,at,z+.114,width-.05,.088,.068,'wood','#a5805b',{grain:1});
    for (const sign of [-1,1]) b.box(x+sign*width*.32,at+.02,z+.15,.034,.04,.024,'basalt','soot');
  }
  b.box(x,-1.24,z+.19,width+.38,1.37,.45,'hewn','tufa');
  b.box(x+.27,.99,z+.104,.32,.057,.096,'wood','deep');
}

function slits(b,x,z,h) {
  b.box(x,h,z,.39,.47,.044,'plaster','dark');
  lintel(b,x,h+.47,z,.64,.104);
  b.box(x,h-.066,z,.55,.066,.16,'hewn','white');
  for(const dx of [-.18,0,.18])b.box(x+dx,h,z+.044,.026,.47,.035,'wood','oak');
}

function rectangular(b,kind,w,d,n) {
  const post=kind==='hall'||kind==='timber', stone=kind==='stone', flat=kind==='block'||kind==='pier';
  const tiled=kind==='tile'||kind==='porch';
  const h=(post?2.45:stone?2.28:flat?2.85:3.05)+n*.13;
  const stuff=post?'daub':stone?'rubble':kind==='block'?'adobe':'plaster';
  const base=stone ? 'tufa' : ['white','cream','pale'][n];
  const z=kind==='porch'?-1.12:0;
  const length=d+z, face=z+length, x=n===0?-1.04:n===1?.59:0;
  const foot=stone?.53:.33;
  b.box(0,-4.1,z,2*w+.09,4.1+foot,2*length+.09,'rubble','tufa');
  b.block(0,foot,z,2*w,2*length,h-foot,{},{
    stuff,paint:base,dado:tiled&&n!==2?(n===1?'oxblood':'ochre'):null,foot:.55
  });
  door(b,x,face+.053);
  if(flat) {
    b.deck(0,h,0,2*w,2*d,base,.32+n*.085);
    if(b.near && kind==='pier') {
      for(const side of [-1,1]) for(const k of [-.84,.15,.82]) for(let j=0;j<5;j++) {
        const y=foot+j*(h-foot)/5;
        b.box(side*w,y,k*d,.22,(h-foot)/5-.01,j%2===0?.61:.35,'hewn',j%2?'cream':'tufa');
      }
      for(const side of [-1,1])for(let j=0;j<4;j++)b.box(side*(w-.27),foot+j*(h-foot)/4,face,.46,(h-foot)/4-.01,.18,'hewn',j%2?'cream':'tufa');
    }
    if(b.near) {
      for(let i=0;i<3;i++) pot(b,-w+1+i*.55,h,d-1,.74+i%2*.19,n);
      if(n!==2) shade(b,1.28,h,-1.4);
    }
  } else {
    const rise=(post?2.28:stone?1.71:1.37)+n*.085;
    b.cover=tiled?'tile':kind==='timber'||stone&&n===2?'shingle':'thatch';
    const under=h+(tiled?.075:0);
    const end=b.cover==='thatch'?.48:.35;
    b.within(0,under,z,Math.PI/2,v=>{
      // Use continuous lips for shingle courses. Their individual
      // edges are picked out by the material shader.
      const keep=v.compact;
      if(v.cover==='shingle')v.compact=false;
      v.gabled(0,0,0,length*2,w*2,rise,end);
      v.compact=keep;
    });
    for(const side of [-1,1]) {
      b.within(-side*w,h,z+side*length,side===1?0:Math.PI,v=>v.wall(2*w,.011,{stuff,paint:base,dado:null,gable:rise}));
      if(!b.near)continue;
      const front=z+side*(length+.09);
      lintel(b,0,h-.13,front,w*2+.2,.17);
      for(const k of [-1,1])spar(b,[0,h+rise-.12,front],[k*w,h-.11,front],.079);
      if(post) {
        b.box(0,h,front,.14,rise-.17,.12,'wood','oak');
        for(const k of [-1,1])spar(b,[k*w,h+.03,front],[0,h+rise*.58,front],.05);
      }
    }
    if(kind==='porch') {
      for(const u of [-w+.2,-.99,1.03,w-.2]) {
        b.box(u,-.7,d-.23,.37,.97,.37,'hewn','tufa');
        b.post(u,.27,d-.23,.116,2.04,'wood','pale');
        b.box(u,2.24,d-.23,.31,.11,.31,'wood','oak');
      }
      lintel(b,0,2.35,d-.23,w*2,.16);
      b.lean(0,2.6,(face+d-.23)/2,w*2,d-.23-face,.43,.27,.071);
    }
  }
  if(!b.near)return;
  if(post) {
    for(const side of [-1,1]){
      for(let i=0;i<5;i++)b.box(side*w,foot,-d+i*d/2,.133,h-foot,.164,'wood','oak');
      b.box(side*w,h-.18,0,.162,.19,d*2+.23,'wood','deep');
    }
    for(const u of [-2.25,2.25])b.box(u,foot,face+.024,.138,h-foot,.155,'wood','oak');
  }
  const windowX=x<0?1.6:-1.69;
  slits(b,windowX,face+.018,1.43);
  if(kind!=='pier') {
    const side=n===1?-1:1;
    b.within(side*w,0,z,side*Math.PI/2,v=>slits(v,length*.24,.023,1.52));
  }
  if(n!==1) {
    const side=x<0?1:-1;
    b.box(side*2.19,-2.31,face+.28,1.66,2.44,.57,'rubble','white');
    for(const i of [-1,0,1])pot(b,side*(2.19+i*.46),.13,face+.28,.63+.12*(i+1),n);
  }
}

function shade(b,x,y,z) {
  for(const dx of [-1.09,1.09])for(const dz of [-.81,.81])b.post(x+dx,y,z+dz,.053,1.81);
  for(const dz of [-.81,.81])lintel(b,x,y+1.81,z+dz,2.44,.092);
  for(let i=0;i<15;i++)b.box(x-1.23+i*.175,y+1.9,z,.163,.067,1.94+.05*(i%3),'thatch',i%2?'straw':'pale',{under:true});
}

function round(b,w,n) {
  const h=2.09+n*.13, top=h+2.26;
  const steps=b.near?8:1;
  for(let k=0;k<steps;k++) {
    const y=k*h/steps;
    b.turned(0,y,0,[[w-.026*k,k===0?-4.1:0],[w-.026*k,h/steps+.007]],'rubble',k%3?'cream':'tufa',b.near?26:10);
  }
  b.turned(0,0,0,[[w+.34,h-.21],[w+.43,h+.04],[2.4,h+.84],[.15,top],[.08,top+.22],[0,top+.24]],'thatch','straw',b.near?30:10);
  door(b,0,w+.01,1.83,1.04);
  if (!b.near) return;
  for(let j=0;j<4;j++) {
    const t=(j+.45)/4,r=2.4-2.25*t,y=h+.84+1.42*t;
    b.turned(0,y,0,[[r+.075,0],[r+.04,.042]],'thatch','thatched',30);
  }
  for(let i=0;i<27;i++) {
    const a=i/27*TAU, x=Math.sin(a), z=Math.cos(a);
    spar(b,[x*(w+.22),h-.225,z*(w+.22)],[x*2.34,h+.74,z*2.34],.043,'oak');
  }
}

// Woven huts with the curved sides of an overturned hull. The ridge and
// bundled hoops are conjectural. Sallust's comparison gives no frame plan.
function keel(b,w,d,n) {
  const along=b.near?14:6, arc=b.near?15:6, h=2.8+n*.2;
  const at=(u,v,lift=0)=>{
    const shrink=Math.sqrt(Math.max(0,1-u**4));
    return [w*u,Math.sin(v)*(h+lift)*shrink-.22,Math.cos(v)*(d+lift)*shrink];
  };
  for(let i=0;i<along;i++)for(let k=0;k<arc;k++) {
    const u=2*i/along-1, v=Math.PI*k/arc, t=u+2/along, q=v+Math.PI/arc;
    const points=[at(u,v),at(t,v),at(t,q),at(u,q)];
    if(i===0)points.pop();
    if(i===along-1)points.splice(2,1);
    b.face(points.map(p=>new THREE.Vector3(...p)),'thatch',i%3===n?'pale':'straw');
  }
  door(b,0,d+.077,1.73,1.02);
  b.box(0,-.29,d-.326,1.36,2.16,.73,'thatch','thatched');
  if(!b.near)return;
  for(let i=1;i<along;i+=2) for(let j=0;j<arc;j++) {
    const u=i*2/along-1;
    b.quad(at(u,j*Math.PI/arc,.05),at(u+.015,j*Math.PI/arc,.05),at(u+.015,(j+1)*Math.PI/arc,.05),at(u,(j+1)*Math.PI/arc,.05),'bark','oak');
  }
}
function tent(b,w,d,n,hide) {
  const h=hide?2.28:2.54+n*.09, stuff=hide?'thatch':'linen', hue=hide?'straw':['cream','white','pale'][n];
  for(const side of [-1,1]) {
    b.quad([w*side,-.27,d*side],[w*side,-.27,-d*side],[0,h,-d*side],[0,h,d*side],stuff,hue);
    b.face([[w*side,-.27,d],[.55*side,-.27,d+.08],[0,h,d]].map(p=>new THREE.Vector3(...p)),stuff,hue);
    if(b.near)for(let j=0;j<=5;j++) {
      const z=(j/5*2-1)*d;
      spar(b,[0,h+.02,z],[w*side,-.23,z],.025,'oak');
    }
  }
  b.face([[-w,-.27,-d],[w,-.27,-d],[0,h,-d]].map(p=>new THREE.Vector3(...p)),stuff,hue);
  // Depth behind the entrance, with a break at the feet of the ridge post.
  b.face([[-.59,-.16,d-.05],[.59,-.16,d-.05],[0,h,d-.05]].map(p=>new THREE.Vector3(...p)),'wood','soot');
  if(!b.near)return;
  for(const sign of [-1,1])b.post(0,-.31,d*sign,.067,h+.49);
  spar(b,[0,h,-d-.19],[0,h,d+.19],.07);
  for(const sign of [-1,1])for(const end of [-1,1])b.post(w*sign,-.46,d*end,.07,.72);
}

function pot(b,x,y,z,h,n) {
  if(!b.near) return;
  const style=n%3, tint=['#f8ba94','#efd2ad','#d6b6a4'][style];
  const profile=[[.12,0],[.22,.045],[.24,.14],[.31,.43],[.305,.61],[.27,.7],[.136,.82],[.129,.94],[.16,.957],[.157,1],[.118,1],[.112,.81]];
  b.turned(x,y,z,profile.map(([r,t])=>[r*h,t*h]),'clay',tint,12);
  b.turned(x,y,z,[[.111*h,.811*h],[0,.811*h]],'clay','soot',12);
  // Slip at the shoulder, narrow painted bands and small strap handles.
  if (style!==2)for (const k of [.43,.482])b.turned(x,y,z,[[.312*h,k*h],[.312*h,(k+.024)*h]],'clay',style?'soot':'oxblood',12);
  for(const sign of [-1,1]) {
    const p=(i,t)=>[x+sign*i*h,y+t*h,z];
    for(const [a,c] of [[p(.123,.9),p(.274,.87)],[p(.274,.87),p(.314,.75)],[p(.314,.75),p(.28,.642)]])spar(b,a,c,h*.027,tint,'clay');
  }
}

function fence(b,w,d,n,stone) {
  if(!b.near) return b.box(0,-1.5,0,w*2,stone?2.72:3.13,d*2,stone?'rubble':'wood',stone?'cream':'oak');
  if(stone) {
    b.box(0,-1.5,0,w*2,2.52,d,'rubble','tufa');
    for(let row=0;row<4;row++){
      const count=7+(row+n)%3;
      for(let i=0;i<count;i++) {
        const k=noise(i+row*17,351+n), x=w*((i+.5)/count*2-1), y=row*.31;
        b.box(x,y,0,2*w/count-.018,row===3?.21+.17*k:.318,d*(1.91+.13*k-.18*row),'rubble',k>.57?'cream':'tufa',{slope:k*.044});
      }
    }
    return;
  }
  // Slender horizontal withies weave alternately around posts.
  const bays=10, pitch=2*w/bays;
  for(let i=0;i<bays;i++) {
    const x=-w+i*pitch;
    b.box(x,-1.45,0,.165,3.08+.24*noise(i,n+98),.154,'wood',i%2?'oak':'deep');
    for(let row=0;row<8;row++) {
      const side=(row+i)%2?1:-1;
      b.within(x+pitch/2,.012+.185*row,0,side*.214,v=>v.box(0,0,0,pitch+.025,.128,.059,'bark',row%2?'pale':'oak',{grain:1}));
    }
  }
}

function bench(b,stone=false) {
  for(const dx of [-.8,.8])for(const dz of [-.33,.33])b.box(dx,-.49,dz,.12,1.16,.12,stone?'rubble':'wood','oak');
  b.box(0,.67,0,2.12,.096,.95,stone?'hewn':'wood',stone?'tufa':'deep',{under:true,grain:1});
}

function goods(b,n) {
  bench(b);
  if(!b.near)return;
  for(let i=0;i<5;i++)pot(b,(i-2)*.398,.766,(i%2-.5)*.325,.39+.127*(i%3),n+i);
  b.box(0,.07,-.33,1.49,.073,.24,'wood','oak',{grain:1});
  for(let i=0;i<4;i++)b.turned(-.48+i*.31,.143,-.31,[[.091,0],[.144,.087],[.122,.101],[.063,.033],[0,.022]],'clay',i%2?'rose':'pale',10);
  pot(b,-1.176,-.014,.32,.746,2);
  b.sack(1.071,-.021,-.32,'cream');
  if(n===0) {
    for(const dx of [-1.135,1.135])for(const dz of [-.54,.54])b.post(dx,-.2,dz,.045,dz<0?2.55:2.28);
    for(const dz of [-.54,.54])lintel(b,0,dz<0?2.28:2.01,dz,2.52,.09);
    for(let i=0;i<11;i++) {
      const x=(i-5)*.241;
      b.box(x,1.99,0,.241,.4,1.22,'linen',i===1||i===9?'oxblood':i%2?'cream':'white',{under:true,slope:.3});
    }
  }
}

// Warp-weighted loom. Thread bundles continue to the individual clay
// weights. The dyed crossbars are woven into the upper part of the cloth.
function loom(b) {
  for(const sign of [-1,1]) {
    b.box(sign*.87,-.27,0,.094,2.42,.101,'wood','oak');
    if(b.near) spar(b,[sign*.87,-.18,-.51],[sign*.87,1.74,0],.046,'deep');
  }
  lintel(b,0,1.97,0,2.09,.119);
  b.box(0,1.02,.037,1.5,.96,.036,'linen','cream',{under:true});
  if(!b.near)return;
  for(const [i,y] of [1.083,1.22,1.33,1.46,1.82,1.91].entries()) {
    b.box(0,y,.06,1.49,i%2?.031:.055,.016,'linen',i%3?'oxblood':'soot');
  }
  for(let i=0;i<18;i++) {
    const x=(i-8.5)*.0823,y=.22+.041*(i%3);
    for(const delta of [-.026,.026])b.box(x+delta,y,.05,.013,1.02-y,.013,'linen','white');
    b.turned(x,y-.09,.05,[[.037,0],[.044,.051],[.019,.108],[.006,.118]],'clay',i%2?'cream':'rose',6);
  }
  lintel(b,0,.67,.081,1.88,.042);
  for(const side of [-1,1])b.box(side*.709,1.02,.063,.032,.958,.022,'linen','red');
  b.turned(-.958,-.01,.283,[[.153,0],[.18,.298],[.166,.352],[.139,.27]],'thatch','pale',10);
  for(let j=0;j<3;j++)b.turned(-1.032+j*.074,.27,.29,[[.056,0],[.068,.06],[.047,.132],[0,.146]],'linen',j===2?'oxblood':'white',7);
}

function hearth(b) {
  b.turned(0,-.41,0,[[.818,0],[.861,.653],[.791,.86],[.666,1.09],[.363,1.26],[0,1.317]],'daub','cream',b.near?17:8);
  if(!b.near)return;
  b.box(0,.056,.807,.54,.335,.094,'basalt','dark');
  b.turned(0,.391,.83,[[.258,0],[.212,.12],[0,.198]],'basalt','dark',9);
  b.box(0,-.152,.942,.771,.218,.371,'hewn','tufa');
  for(let i=0;i<5;i++) {
    const x=.133*(i-2);
    b.box(x,.077,.896,.098,.041,.148,'clay',i===2?'#ff8f30':'oxblood');
  }
}

function grain(b,w,d) {
  b.cover='thatch';
  for(const x of [-1.43,1.43])for(const z of [-1.2,1.2]) {
    b.post(x,-.9,z,.17,1.81);
    b.box(x,.78,z,.58,.2,.58,'rubble','tufa',{under:true});
  }
  b.box(0,.98,0,2*w,.18,2*d,'wood','oak',{grain:1,under:true});
  b.box(0,1.16,0,w*1.8,1.33,d*1.82,'wood','deep');
  b.gabled(0,2.49,0,w*1.82,d*1.82,1.51,.23);
  for(const side of [-1,1])b.within(side*w*.9,2.49,side*d*.91,side*Math.PI/2,v=>v.wall(d*1.82,.01,{gable:1.51,stuff:'wood',paint:'pale',dado:null}));
  if(b.near){
    b.box(0,1.2,d*.91,.86,1.16,.122,'wood','oak');
    for(const y of [1.44,2.16])lintel(b,0,y,d*.91+.072,1.04,.077);
    for(const x of [-1.79,-.82,.82,1.79])b.box(x,1.13,d*.91,.106,1.39,.116,'bark','oak');
  }
}
function rack(b,camp) {
  for(const side of [-1,1]) {
    b.box(side*.95,-.5,0,.111,1.71,.101,'wood','oak');
    b.box(side*.95,-.24,0,.13,.34,.68,'wood','deep');
  }
  lintel(b,0,1.08,0,2.18,.11);
  if(!b.near)return;
  if(camp) {
    for(let i=0;i<5;i++){
      const x=i*.285-.6,h=1.66+.127*(i%3);
      spar(b,[x,-.09,.32],[x,h,-.18],.026);
      b.turned(x,h,-.18,[[.021,0],[.053,.074],[0,.266]],'basalt','pale',6);
    }
    b.sack(-.91,.011,-.29,'cream');
  }else{
    for(let k=0;k<6;k++){
      const x=(k-2.5)*.28;
      b.box(x,.53,0,.263,.68,.27,'linen',k>=3?'pale':'cream',{under:true});
      for(let i=0;i<4;i++)b.turned(x+(i-1.5)*.059,.42,.13,[[.014,0],[.034,.12]],'linen','cream',5);
    }
    pot(b,.65,-.02,.384,.588,1);
    b.sack(-.844,-.06,.357,'white');
  }
}

function draw(b,kind,w,d,n) {
  switch(kind) {
    case 'round': return round(b,w,n);
    case 'keel': return keel(b,w,d,n);
    case 'shelter': case 'tent': return tent(b,w,d,n,kind==='shelter');
    case 'tile': case 'porch': case 'timber': case 'hall':
    case 'block': case 'pier': case 'stone': return rectangular(b,kind,w,d,n);
    case 'stakes': case 'stones': return fence(b,w,d,n,kind==='stones');
    case 'pots': return goods(b,n);
    case 'loom': return loom(b);
    case 'kiln': return hearth(b);
    case 'grain': return grain(b,w,d);
    case 'canopy':
      shade(b,0,-.078,0);
      if(b.near) {
        b.sack(-.43,-.047,.51,'pale');
        pot(b,-.66,-.061,-.18,.871,0);
        pot(b,.719,-.019,.39,.632,2);
        bench(b);
      }
      return;
    case 'stonebench': return bench(b,true);
    case 'camp': case 'flock': return rack(b,kind==='camp');
    default: throw Error('Unknown village model '+kind);
  }
}
