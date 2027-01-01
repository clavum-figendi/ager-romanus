// Dust, flat stones and the green that survives trampling. Draw the small
// pieces only for a visitor, as one static mesh per place.
import * as THREE from 'three';
import { Builder, compactGeometry } from './domus.js';
import { trodden } from './country-land.js';
import { noise } from './scene-model.js';
import { HOME_COUNT } from './village-plan.js';

export function yardSoil(tone) {
  const m=trodden(tone);
  m.onBeforeCompile=s=>{
    const vary='varying vec2 vAlong; varying vec2 vYard;\n';
    s.vertexShader='attribute vec2 along;'+vary+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvAlong=along;vYard=position.xz*10.;');
    s.fragmentShader=vary+`
      float grit(vec2 p) {
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float patina(vec2 p) {
        vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(grit(i),grit(i+vec2(1.,0.)),f.x),
                   mix(grit(i+vec2(0.,1.)),grit(i+1.),f.x),f.y);
      }
    `+s.fragmentShader.replace('#include <map_fragment>',`
      bool lane=vAlong.y>=0.;
      float x=abs(vAlong.x);
      float wash=patina(vYard*.73);
      // Cart marks belong to the track alone. A faint broken edge
      // blends the apron back into growing ground outside the fence.
      float edge=x+.19*(wash-.5);
      if(lane) {
        float r=abs(edge-.45);
        diffuseColor.rgb*=1.-.23*(1.-smoothstep(.01,.133,r));
        diffuseColor.a*=1.-smoothstep(.59,1.,edge);
      } else {
        diffuseColor.a*=1.-smoothstep(.67,.99,edge);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.68,.4),smoothstep(.41,.87,edge)*wash);
      }
      float cell=length(fwidth(vYard));
      if(cell<.46) {
        float scuff=patina(vYard*5.);
        float dust=patina(vYard*31.);
        float scale=.64+.3*wash+.29*scuff+.12*dust;
        // Irregular scattered gravel, fading before its edges shimmer.
        vec2 q=vYard*16., i=floor(q);
        float off=grit(i);
        if(off>.79) {
          vec2 v=fract(q)-vec2(.34+grit(i+.13)*.32,.34+grit(i+.33)*.32);
          float pebble=1.-smoothstep(.04,.27,length(v*vec2(1.,1.53)));
          scale+=pebble*(off>.91?.42:-.39)*(1.-smoothstep(.012,.051,cell));
        }
        diffuseColor.rgb*=mix(scale,1.,smoothstep(.021,.46,cell));
      }`);
  };
  m.customProgramCacheKey=()=>'country-yard';
  return m;
}

function plant(b,random,h,dry) {
  const V=THREE.Vector3;
  const blades=7+Math.floor(random()*7);
  const variety=random();
  for(let i=0;i<blades;i++) {
    const a=i*2.39996+variety*5, dx=Math.sin(a), dz=Math.cos(a);
    const height=h*(.32+.66*random()), w=(.011+.033*random())*(dry?.57:1);
    const r=.023+random()*.074, l=.051+random()*h*.54;
    const v=(k,y,t)=>new V((r+k)*dx-dz*t,y,(r+k)*dz+dx*t);
    const foot=v(0,-.068,-w), back=v(0,-.068,w), tip=v(l,height,0);
    const bend=v(l*.24,height*.67,w*.8), fold=v(l*.24,height*.67,-w*.8);
    const color=(dry?['#ab9256','#c39f52','#baae70']:['#7d8b41','#6c842b','#525f27','#8f9943'])[i%(dry?3:4)];
    b.face([foot,back,bend,fold],'plaster',color);
    b.face([fold,bend,tip],'plaster',color);
  }
}

function stone(b,random,r) {
  const V=THREE.Vector3;
  const count=6, points=[], crown=new V(0,r*.48,0);
  for(let i=0;i<count;i++) {
    const a=i*2*Math.PI/count,w=r*(.8+.4*random());
    points.push(new V(w*Math.cos(a),r*(.15+.28*random()),w*Math.sin(a)*.69));
  }
  const tint=random()>.4?'tufa':'cream';
  for(let i=0;i<count;i++){
    const a=points[i],c=points[(i+1)%count];
    const down=v=>new V(v.x,-r*.79,v.z);
    b.face([c,a,crown],'rubble',tint);
    b.face([a,c,down(c),down(a)],'rubble',tint);
  }
}

function doorstep(b,o) {
  o.steps.forEach(({across,t,h,width},i)=>{
    const rise=2.42*o.size;
    b.box(across,h-rise,t,width,rise,.332*o.size,'rubble',i%2?'tufa':'cream');
  });
}

export function yardLife(group,seat,look) {
  const b=new Builder(false), origin=seat.ground(seat.x,seat.y);
  let id=0;
  const draw=()=>noise(seat.activity[0].seed+139,id++);
  const patches=(x,z,large=false)=>{
    const at=(u,v,make)=>b.within((u-seat.x)*10,(seat.ground(u,v)-origin)*10,(v-seat.y)*10,draw()*6.28,make);
    const dry=draw() < .27+.38*(look.arid??0);
    const count=large?6:3;
    for(let j=0;j<count;j++) {
      const u=x+(draw()-.5)*.13,v=z+(draw()-.5)*.13;
      if(j===0 || draw()>.85)at(u,v,g=>stone(g,draw,.061+draw()*(large?.34:.17)));
      else at(u,v,g=>plant(g,draw,(large?.28:.16)+draw()*(large?.43:.21),dry));
    }
  };
  for(let i=0;i<seat.lots.length;i++) {
    const o=seat.lots[i];
    if(o.need>=seat.count)continue;
    if(o.steps) b.within((o.x-seat.x)*10,(o.y-origin)*10,(o.z-seat.y)*10,o.turn,g=>doorstep(g,o));
    const patch=(u,v,size)=>patches(o.x+o.c*u+o.s*v,o.z-o.s*u+o.c*v,size);
    if(o.kind==='stones'||o.kind==='stakes')patch((draw()-.5)*.75,-o.d-.051,true);
    else if(i<HOME_COUNT) {
      for(const side of [-1,1]) {
        patch(side*o.w*.98,o.d+.046,draw()>.34);
        patch(side*(o.w+.04),(draw()-.5)*o.d*2,true);
        patch(side*o.w*.69,-o.d-.064,true);
      }
    } else if(o.kind!=='pots')patch(-o.w,-o.d,.5>draw());
  }
  // Pebbles and broken straw only on the lane margins. Work in scene
  // coordinates so the cut ends lie on the same triangles as our feet.
  for(let i=0;i<139;i++) {
    const sign=draw()>.5?1:-1;
    const u=sign*(.154+.46*draw()),v=-2.27+6.15*draw();
    const c=Math.cos(seat.home),s=Math.sin(seat.home);
    const x=seat.x+u*c+v*s,z=seat.y+v*c-u*s;
    const height=(a,d)=>seat.ground(a,d)-origin;
    const y=height(x,z);
    b.within(10*(x-seat.x),10*y,10*(z-seat.y),0,g=>{
      if(draw()>.7) stone(g,draw,.053+.061*draw());
      else for(let j=0;j<4;j++) {
        const a=draw()*6.28,dx=.18*Math.sin(a),dz=.18*Math.cos(a);
        const r=.45*(draw()-.5),q=.45*(draw()-.5);
        const A=10*(height(x+.1*r,z+.1*q)-y)+.027;
        const B=10*(height(x+.1*(r+dx),z+.1*(q+dz))-y)+.027;
        g.quad([r,A,q],[r+.064*dz,A,q-.064*dx],[r+dx+.064*dz,B,q+dz-.064*dx],[r+dx,B,q+dz],'thatch',j%2?'cream':'thatched');
      }
    });
  }
  const geometry=compactGeometry(b.geometry());
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vColor.rgb;');};
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(seat.x,origin,seat.y);
  mesh.name='country/yard';
  mesh.receiveShadow=true;
  group.add(mesh);
  return {dispose(){group.remove(mesh);geometry.dispose();material.dispose();}};
}
