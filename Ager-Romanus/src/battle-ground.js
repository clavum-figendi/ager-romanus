// Presentation coordinates only. A saved order and the combat engine use
// tenths of a metre and half-parcel cells. The town uses parcels, a fitted
// wall and the height of the ground at the centre of each masonry span.
import { CELL, groundOf, near } from './combat.js';
import { bankAt, defencesOf, gateStatus, gateHeight, towerAdvance, wallWalk } from './fortifications.js';
import { gateAssignments, townWalls, wallPieces } from './town-circuit.js';

// Values in combat.ground.kind. The combat module owns the grid.
const WALL = 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const distance2 = (a, b) => (a.x-b.x)**2 + (a.z-b.z)**2;
const frame = p => ({x:p.x, z:p.y, turn:p.turn, nx:Math.cos(p.turn), nz:-Math.sin(p.turn)});
const along = (p, x, z) => (z-p.z)*p.nx - (x-p.x)*p.nz;
const across = (p, x, z) => (x-p.x)*p.nx + (z-p.z)*p.nz;
const local = (p, u, v) => ({x:p.x + p.nx*u - p.nz*v, z:p.z + p.nz*u + p.nx*v});
const toward = (a,b,t) => a + (b-a)*t;
export const between = (a,b,t) => ({x:toward(a.x,b.x,t), z:toward(a.z,b.z,t), y:toward(a.y,b.y,t)});

function closest(spans, x, z) {
  let span, u, v, d2 = Infinity;
  for (const p of spans) {
    const s = along(p,x,z), t = clamp(s,-p.half,p.half), r = across(p,x,z);
    const d = r*r + (s-t)**2;
    if (d < d2) { span = p; u = r; v = t; d2 = d; }
  }
  return span && {span, u, v, d2};
}

// Correspondence along the two outlines. A nearest point alone can jump
// across a courtyard when the old town occupied only a few of its blocks.
// Give consecutive stretches between doors the same fraction of their
// length. The open side of a waterfront never gains an imaginary wall.
function measure({points,closed}) {
  let length=0;
  const edges=[];
  for(let i=0; i<points.length-(closed?0:1); i++) {
    const [x,z]=points[i], [u,v]=points[(i+1)%points.length];
    const size=Math.hypot(u-x,v-z);
    if(size<1e-6)continue;
    edges.push({x:(x+u)/2,z:(z+v)/2,nx:(v-z)/size,nz:(x-u)/size,half:size/2,start:length});
    length+=size;
  }
  function at(s) {
    const d=closed ? (s%length+length)%length : clamp(s,0,length);
    const p=edges.find(q=>q.start+q.half*2>=d)??edges.at(-1);
    return local(p,0,d-p.start-p.half);
  }
  function distance(x,z) {
    const {span,v}=closest(edges,x,z);
    return span.start+span.half+v;
  }
  // Complete the polygon only for testing which bank of the line a
  // point occupies. The closing chord of a shoreline has no masonry.
  function contains(x,z) {
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i], [c,d]=points[j];
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
    }
    return inside;
  }
  const cx=points.reduce((n,p)=>n+p[0],0)/points.length;
  const cz=points.reduce((n,p)=>n+p[1],0)/points.length;
  function rim(q) {
    const dx=q.x-cx, dz=q.z-cz;
    let best=Infinity;
    // Stretch along the radius, not along the nearest face's normal.
    // Nearest normals change abruptly at the bisector of a corner.
    for(const p of edges) {
      const dot=dx*p.nx+dz*p.nz;
      if(Math.abs(dot)<1e-6)continue;
      const t=-across(p,cx,cz)/dot;
      if(t>0 && Math.abs(t-1)<Math.abs(best-1) &&
        Math.abs(along(p,cx+t*dx,cz+t*dz))<=p.half+1e-6)best=t;
    }
    if(!Number.isFinite(best))return q;
    const t=best+(best-1)*.28;
    return {x:cx+dx*t,z:cz+dz*t};
  }
  return {at,distance,length,closed,contains,rim};
}

function correspondence(map,place,posts,byId) {
  if(posts.length<2||posts.some((_,i)=>!byId[i]))return null;
  const raw=townWalls(map,place,false), fitted=townWalls(map,place,true);
  if(raw.length!==1||fitted.length!==1)return null;
  const old=measure(raw[0]), current=measure(fitted[0]);
  if(!old.length||!current.length)return null;
  const cuts=posts.map((p,i)=>({s:old.distance(p.x,p.z),q:current.distance(byId[i].x,byId[i].z)}));
  if (!old.closed) {
    cuts.unshift({s:0,q:current.closed?cuts[0].q-cuts[0].s:0});
    cuts.push({s:old.length,q:current.closed?cuts.at(-1).q+old.length-cuts.at(-1).s:current.length});
  } else {
    cuts.unshift({...cuts.at(-1),s:cuts.at(-1).s-old.length});
    cuts.push({...cuts[1],s:cuts[1].s+old.length});
  }
  function follow(x,z){
    const s=old.distance(x,z);
    let k=1;
    while(k+1<cuts.length&&cuts[k].s<s)k++;
    const a=cuts[k-1],b=cuts[k],t=(s-a.s)/Math.max(1e-6,b.s-a.s);
    const advance=b.q-a.q;
    // Two old posts may meet at a single new door. Keep their guards
    // distributed along both flanks instead of piling them on the lintel.
    if(Math.abs(advance)<1e-6)return current.at(a.q+Math.min(1.5,(b.s-a.s)/4)*Math.sin(2*Math.PI*t));
    if(advance<0&&!current.closed)return t<.5?current.at(a.q+t*2*(current.length-a.q)):current.at((t-.5)*2*b.q);
    return current.at(a.q+t*(advance<0?advance+current.length:advance));
  }
  // Where a wider drawn circuit overtakes an old approach, keep the
  // approaching troops outside the curtain until they enter a gate cell.
  function keepSide(x,z,q) {
    const inside=old.contains(x,z);
    if(inside===current.contains(q.x,q.z))return q;
    return current.rim(q);
  }
  return {follow,keepSide};
}

// Each old wall and door cell constrains the displacement at its centre.
// Relax the displacement across the intervening free ground just once,
// so a whole approaching file follows the same lane across cell boundaries.
// Keep the simulation's typed arrays read-only.
function approaches(g, deck, passage, posts) {
  const {W,H,kind,gateAt}=g, n=W*H;
  const dx=new Float32Array(n), dz=new Float32Array(n), pinned=new Uint8Array(n);
  const step=CELL/100;
  let left=W,right=0,top=H,bottom=0;
  for (let i=0;i<n;i++) {
    if (kind[i]!==WALL&&gateAt[i]<0)continue;
    const a=i%W, b=(i-a)/W, x=(a+.5)*step, z=(b+.5)*step;
    const p=gateAt[i]>=0 ? passage(gateAt[i],x,z) : deck(x,z);
    if (!p)continue;
    dx[i]=p.x-x; dz[i]=p.z-z; pinned[i]=1;
    left=Math.min(left,a);right=Math.max(right,a);
    top=Math.min(top,b);bottom=Math.max(bottom,b);
  }
  // In the rules the last free cell before a hack can be diagonal to a
  // post. Fit a full approach around the threshold, including the cells
  // sampled by interpolation between the last stride and the first blow.
  for(let b=Math.max(1,top-2);b<=Math.min(H-2,bottom+2);b++)for(let a=Math.max(1,left-2);a<=Math.min(W-2,right+2);a++){
    const i=b*W+a;
    if (gateAt[i]>=0) continue;
    const x=(a+.5)*step,z=(b+.5)*step;
    let fit, id=-1, closest=Infinity;
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++) {
      if(a+u<0||a+u>=W||b+v<0||b+v>=H)continue;
      const at=gateAt[i+v*W+u], dist=u*u+v*v;
      if(at>=0&&dist<closest){closest=dist;id=at;}
    }
    if(id>=0){
      const p=passage(id,x,z);
      if(p.gate) {
        const normal=across(posts[id],x,z);
        const u=(normal<0?-1:1)*clamp(Math.abs(normal)*.44,.15,.72);
        fit=local(p.gate,u,along(p.gate,p.x,p.z));
      }
    }else if(!kind[i]){
      const wall=[i-W,i-1,i+1,i+W].find(k=>kind[k]===WALL);
      if(wall!==undefined){
        const p=deck((wall%W+.5)*step,(Math.floor(wall/W)+.5)*step);
        if(p)fit=local(p.span,(g.inside[i]?-1:1)*(p.span.width+.19),p.v);
      }
    }
    if(fit){dx[i]=fit.x-x;dz[i]=fit.z-z;pinned[i]=1;}
  }
  left=Math.max(1,left-22);right=Math.min(W-2,right+22);
  top=Math.max(1,top-22);bottom=Math.min(H-2,bottom+22);
  for(let pass=0;pass<112;pass++) {
    for(let b=top;b<=bottom;b++) for(let i=b*W+left,last=b*W+right;i<=last;i++) {
      if (pinned[i]) continue;
      // Average the four neighbours. Damp the displacement faster on
      // the inside, keeping the forum and civilian targets in place.
      const weight=g.inside[i] ? .239 : .249;
      dx[i]=weight*(dx[i-1]+dx[i+1]+dx[i-W]+dx[i+W]);
      dz[i]=weight*(dz[i-1]+dz[i+1]+dz[i-W]+dz[i+W]);
    }
  }
  return (x,z)=>{
    const ix=x/step-.5, iz=z/step-.5, a=Math.floor(ix), b=Math.floor(iz);
    if(a<0||a>=W-1||b<0||b>=H-1)return {x,z};
    const i=b*W+a;
    const sample=m=>toward(toward(m[i],m[i+1],ix-a),toward(m[i+W],m[i+W+1],ix-a),iz-b);
    return {x:x+sample(dx),z:z+sample(dz)};
  };
}

export function battleGround(world, ground) {
  const {map} = world, policy = defencesOf(world), {style} = policy;
  const pieces = wallPieces(map,policy);
  const before = pieces.length ? wallPieces(map,{place:policy.place,towers:false}) : [];
  const posts = before.filter(p=>p.kind==='gate').map(frame);
  const gates = [], byId = [];
  for (const [piece,ids] of gateAssignments(map,policy)) {
    const p = frame(piece), bank = bankAt(style,p.turn);
    const gate = {...p,ids,height:gateHeight({...style,bank})*.1-.014};
    gates.push(gate);
    for (const id of ids) byId[id]=gate;
  }
  const towers=pieces.filter(p=>p.kind==='tower').map(piece=>{
    const p=frame(piece);
    return {...p,...local(p,.025+towerAdvance(style)*.1,0),base:p};
  });
  const spans=pieces.filter(p=>p.kind==='wall').map(piece=>{
    const p=frame(piece), bank=bankAt(style,p.turn), half=Math.hypot(piece.b[0]-piece.a[0],piece.b[1]-piece.a[1])/2;
    // A low bank has rubble on the outer lip. Stand on the clear earthen
    // shoulder. Stone and timber have a walk behind the breastwork.
    const deck=bank?.064:wallWalk(style)*.1;
    const crest=bank?.116:style.timber?.355:deck+(style.castrum?.07:.123);
    const width=bank||style.timber?.15:style.massive?.237:style.castrum?.093:.115;
    const face=bank?.101:style.timber?.093:width-.012;
    return {...p,half,width,deck,crest,face,bank,setback:bank?.072:.025};
  });
  // Never set a ladder through a projecting tower. Leave the final few
  // centimetres of a span clear so that a climber cannot miss its deck.
  const landings=spans.filter(p=>towers.every(t=>distance2(p,t)>(p.half+.36)**2))
    .map(p=>({...p,half:Math.max(0,p.half-.035)}));
  const walls=landings.length?landings:spans;
  const route=correspondence(map,policy.place,posts,byId);
  let shift, fallback;
  const open = (x,z) => ({x,z,y:ground(x,z)});
  const cell = (g,x,z) => Math.floor(z/CELL)*g.W+Math.floor(x/CELL);
  const cellPoint = (g,i) => ({x:(i%g.W+.5)*CELL, y:(Math.floor(i/g.W)+.5)*CELL});
  function deck(x,z) {
    const q=route?.follow(x,z)??{x,z}, t=closest(walls,q.x,q.z);
    if(!t)return null;
    const p=t.span, spot=local(p,-p.setback,t.v);
    return {...spot, y:ground(p.x,p.z)+p.deck,span:p,v:t.v};
  }

  function passage(id,x,z,hack=false,shut=false) {
    const old=posts[id], gate=byId[id];
    if (!gate) return open(x,z);
    const side=along(old,x,z), u=across(old,x,z);
    // The half-parcel grid may allow three cells side by side. Compress
    // all three into the opening, with room for a shield by either leaf.
    const lane=.155*Math.tanh(side*2.2);
    const normal=hack?.088:shut?(u<0?-.085:.085):clamp(u*.48,-.25,.25);
    const spot=local(gate,normal,lane);
    return {...open(spot.x,spot.z),gate,...(hack?{turn:Math.atan2(-gate.nx,-gate.nz)}:{})};
  }

  // At acute corners there may be two overlapping end blocks. Work in
  // their own frames and keep a shoulder's clearance on either side.
  const obstacles=[...spans,...towers.map(p=>({...p,width:.22,half:.22}))];
  for (const gate of gates) for (const side of [-1,1]) {
    obstacles.push({...gate,...local(gate,0,side*.364),width:style.massive?.237:.15,half:.116});
  }
  function fieldXZ(x,z,g) {
    if(!spans.length)return {x,z};
    if(!shift && g)shift=approaches(g,deck,passage,posts);
    const pos=shift?shift(x,z):{x,z};
    const q=route?route.keepSide(x,z,pos):pos;
    for(let pass=0;pass<3;pass++){
      let moved=false;
      for (const p of obstacles) {
        if(Math.abs(q.x-p.x)>.8||Math.abs(q.z-p.z)>.8)continue;
        const u=across(p,q.x,q.z),v=along(p,q.x,q.z);
        const pad=p.width+.047;
        if(Math.abs(v)<p.half+.035&&Math.abs(u)<pad-.0001){
          Object.assign(q,local(p,u<0?-pad:pad,v)); moved=true;
        }
      }
      if(!moved)break;
    }
    return q;
  }
  function fieldPoint(x,z,g) {
    const q=fieldXZ(x,z,g);
    return open(q.x,q.z);
  }

  const ladders = new WeakMap();
  function ladder(l) {
    let cached=ladders.get(l);
    if (!cached) {
      const spot=deck(l.x/100,l.y/100);
      if(!spot)return null;
      const {span:p,v}=spot, run=Math.max(.15,p.crest*.43);
      const base=local(p,p.width+run,v), foot=open(base.x,base.z);
      // Lean against the upper face, not the projecting foundation. Aim
      // for the coping between merlons and extend the rails past contact.
      const span=p.half*2+.009, blocks=Math.max(1,Math.round(span*10/2.32));
      const gap=Math.abs(((v/span+.5)*blocks)%1-.5)>.28;
      const crest=!p.bank&&!style.timber&&gap ? p.deck+.07 : p.crest;
      const contact={...local(p,p.face+.004,v),y:ground(p.x,p.z)+crest};
      const top=between(foot,contact,1+.025/Math.max(.08,contact.y-foot.y));
      const length=Math.hypot(top.x-foot.x,top.y-foot.y,top.z-foot.z);
      const out=local(p,p.width+run+length,v);
      cached={foot,top,contact,spot,flat:open(out.x,out.z),turn:Math.atan2(-p.nx,-p.nz)};
      ladders.set(l,cached);
    }
    const a=cached.foot, b=l.up?cached.top:cached.flat;
    return {...cached,a,b};
  }

  function actor(a,f) {
    const x=a.x/100,z=a.y/100;
    if (!spans.length) return open(x,z);
    // A saved aftermath contains positions and sides only. Rebuild the
    // same coarse membership so bodies lie on the walk or in the breach.
    const g=f?.ground??(a.state==='dead' ? fallback??=groundOf(map,policy.place,t=>t.building.type,world.battles?.gates?.map(p=>p.gate)??[]) : null);
    const index=g?cell(g,a.x,a.y):-1, id=g?.gateAt[index]??-1;
    if (a.state==='hack') {
      const door=passage(a.goal,x,z,true);
      if(!door.gate)return door;
      // Four across in the throat. Only the first rank strikes the leaves.
      let rank=0;
      for(const m of f?.men??[])if(m.id<a.id && m.state==='hack' && byId[m.goal]===door.gate)rank++;
      const q=local(door.gate,.088+.083*Math.floor(rank/4),[.043,-.043,.129,-.129][rank%4]);
      return {...door,...open(q.x,q.z),waiting:rank>=4};
    }
    if (a.state==='ladder') {
      const l=f?.ladders?.find(r=>r.cell===a.goal);
      const r=l && ladder(l);
      if (r) {
        const climbing=l.up && l.man===a.id && a.wait>0;
        if (climbing) return {...between(r.foot,r.top,Math.min(1,a.wait/16)),turn:r.turn,climbing};
        let rank=0;
        for(const m of f?.men??[])if(m.id<a.id && m.state==='ladder' && m.goal===a.goal && m.id!==l.man)rank++;
        const {span,v}=r.spot;
        const q=local(span,across(span,r.foot.x,r.foot.z)+.09*(1+Math.floor(rank/5)),v+(rank%5-2)*.082);
        return {...open(q.x,q.z),turn:r.turn,waiting:true};
      }
    }
    if(a.up || a.up===undefined && g?.kind[index]===WALL) return deck(x,z)??open(x,z);
    if(id>=0) return passage(id,x,z,false,!g.gates[id]?.open);
    return fieldPoint(x,z,g);
  }

  // A single parabolic flight in world space. Use the launcher's hand and
  // the receiver's supporting surface, including a raised wall walk. Lift
  // the arc over intervening parapets. When there is no plausible clear
  // shot (e.g. an adjacent tower), let the shaft strike the obstruction.
  function projectile(from,to,size=1,fight) {
    const start={x:from.x,z:from.z,y:from.y+.15*size};
    const end={x:to.x,z:to.z,y:to.y+.018};
    const length=Math.hypot(end.x-start.x,end.z-start.z), turn=Math.atan2(end.x-start.x,end.z-start.z);
    const steps=Math.min(100,Math.max(10,Math.ceil(length/.04)));
    let arc=.11+.09*length;
    for(let i=1;i<steps;i++){
      const t=i/steps, p=between(start,end,t), peak=4*t*(1-t);
      let h=ground(p.x,p.z);
      const hit=closest(spans,p.x,p.z);
      if(hit && hit.d2<=hit.span.width**2) {
        const w=hit.span;
        h=Math.max(h,ground(w.x,w.z)+(hit.u>w.width-.06?w.crest:w.deck));
      }
      for (const tower of towers) if (Math.abs(along(tower,p.x,p.z))<.22 && Math.abs(across(tower,p.x,p.z))<.22)
        h=Math.max(h,ground(tower.base.x,tower.base.z)+wallWalk(style)*.1+.334);
      for (const g of gates) if (Math.abs(along(g,p.x,p.z))<.48 && Math.abs(across(g,p.x,p.z))<(style.massive?.237:.15)) {
        const base=ground(g.x,g.z);
        if(Math.abs(across(g,p.x,p.z))<.025 && gateStatus(world,fight,g.ids)==='shut')
          h=Math.max(h,base+g.height);
        if(Math.abs(along(g,p.x,p.z))>.215 || p.y+arc*peak>base+g.height)
          h=Math.max(h,base+g.height+.19);
      }
      const need=(h+.012-p.y)/peak;
      if(need>.4+.36*length) {
        p.y+=arc*peak;
        return {start,end:p,arc:arc*t*t,length:length*t,turn,size};
      }
      arc=Math.max(arc,need);
    }
    return {start,end,arc,length,turn,size};
  }

  function focus(f, index) {
    const g=f.ground, p=cellPoint(g,index), id=g.gateAt[index];
    return id>=0 && byId[id] ? byId[id] : actor({...p,up:g.kind[index]===WALL},f);
  }
  // Invert the approach for a new “Stand here” order. The engine snaps
  // the order to a free half-cell. Choose that cell by its drawn position
  // so the visible target and the recorded destination agree. Replays
  // already hold engine coordinates and never pass through this step.
  function stand(f,x,y) {
    if(!spans.length)return [x,y];
    const g=f.ground, aim={x:x/100,z:y/100};
    const [a,b]=near(g,x,y);
    let score=distance2(fieldXZ(a/100,b/100,g),aim), best=[x,y];
    if(score<1e-6)return best;
    for(let i=0;i<g.kind.length;i++){
      if(g.kind[i]!==0)continue;
      const p=cellPoint(g,i);
      // Far outside the curtain the displacement is identically zero.
      // Skip distant, unmoved ground without visiting each span.
      const q=shift(p.x/100,p.y/100);
      if(distance2(q,aim)>=score && q.x===p.x/100 && q.z===p.y/100)continue;
      const d=distance2(fieldXZ(p.x/100,p.y/100,g),aim);
      if(d<score-1e-6){score=d;best=[p.x,p.y];}
    }
    return best;
  }

  return {gates, byId, actor, ladder, focus, fieldPoint, deck, projectile, stand};
}
