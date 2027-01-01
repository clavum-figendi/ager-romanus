// Convert the shared metre drawings into ordinary street instances, including
// on the low setting. No imported house or forge shader is required.
import { Color } from 'three';
import { curtain, bastion, gatehouse } from './fort-models.js';
import { bankAt, defencesOf, towerAdvance, wallWalk, gateHeight } from './fortifications.js';
import { wallPieces, townWalls } from './town-circuit.js';

export function fortifications(world, {b, put, ground, cityArt, look, economy, marks, noise}) {
  const policy=defencesOf(world), {style,place}=policy;
  const masonry=cityArt?'ashlar':'stone', polygon=cityArt?'polygonal':'stone';
  const skin=(stone,paint)=>paint==='dark'?'door':paint==='soot'?'dark':
    ({stone:masonry,polygon,rubble:'rock',bark:'trunk',gravel:'earth'})[stone]??stone;
  if(cityArt){
    const colour={tarracina:'#c2bbb0',cosa:'#b9b19d','alba-fucens':'#b3b2ab',buthrotum:'#bdb9aa',tarraco:'#b9a785'};
    for(const [key,tint] of [['polygonal',colour[place]??'#c4bda5'],['ashlar',place==='ostia'?'#aa9572':place==='paestum'?'#d1b181':'#cbb996']]){
      const m=b.materials[key];
      (m.uniforms?.stoneTint?.value??m.color).set(tint).multiply(new Color(...look.tints.stone));
    }
  }

  const at=(x,y,z)=>({
    fine:!economy,
    box(u,h,v,w,d,l,stone,paint){
      put('box',skin(stone,paint),x+u*.1,y+(h+d/2)*.1,z+v*.1,w*.1,d*.1,l*.1);
    },
    post(u,h,v,r,d,stone,paint){
      const width=r*(economy?.18:.1);
      put(economy?'box':'cylinder',skin(stone,paint),x+u*.1,y+(h+d/2)*.1,z+v*.1,width,d*.1,width);
    },
    // Round projections have a wider footing and an inset fighting platform.
    turned(u,h,v,profile,stone,paint){
      const raise=(r,a,c)=>put('drum',skin(stone,paint),x+u*.1,y+(h+(a+c)/2)*.1,z+v*.1,r*.1,(c-a)*.1,r*.1);
      raise(profile[0][0],0,profile[1][1]);
      raise(profile[2][0],profile[1][1],profile[5][1]);
      const n=economy?10:16;
      for(let i=0;i<n;i++){
        const theta=i*2*Math.PI/n;
        put('box','hewn',x+u*.1+Math.cos(theta)*.185,y+.66,z+v*.1-Math.sin(theta)*.185,.042,.08,1.2/n,0,theta);
      }
    }
  });
  function* circuit(){
    const {map}=world;
    if(place==='carthage')for(const {points} of townWalls(map))for(const [i,[px,pz]] of points.entries()){
      const lean=(noise(i,91)-.5)*.5;
      put('box','stone',px,ground(px,pz)+.13,pz,.13,.3,.09,noise(i,17)*3,lean,lean*.6);
    }
    let towers=0;
    for(const p of wallPieces(map,policy)){
      yield;
      const {x,y:z,turn}=p,y=ground(x,z),art=at(x,y,z);
      b.framed(x,z,turn,0,0,()=>{
        if(p.kind==='gate'){
          const bank=bankAt(style,turn);
          gatehouse(art,{...style,bank,moving:!!world.battles});
          if(marks.barred&&!bank){
            // The player's extra gate watch. Keep the two signal cloths
            // on the piers instead of planting poles in the roadway.
            for(const s of [-1,1]){
              const h=style.massive?wallWalk(style)*.1:gateHeight(style)*.1+(style.timber?.036:.059);
              put('box','wood',x,y+h+.082,z+s*.364,.014,.24,.014);
              put('box','wood',x,y+h+.183,z+s*.364,.015,.012,.129);
              put('box','red',x+.009,y+h+.131,z+s*.364,.007,.095,.103);
            }
          }
        }else if(p.kind==='tower'){
          bastion(art,{...style,round:place==='paestum'&&towers%5===3});
          if(!towers&&style.masonry==='cyclopean'){
            // Shallow relief on the exterior of one stone tower at Tarraco.
            // The surviving carving is damaged. Leave its face unmodelled.
            const face=x+towerAdvance(style)*.1;
            put('box','hewn',face+.227,y+.38,z,.009,.195,.147);
            put('box','stone',face+.234,y+.374,z-.013,.009,.099,.038,0,0,.024);
            put('drum','hewn',face+.24,y+.397,z+.019,.04,.014,.04,0,0,Math.PI/2);
            put('box','stone',face+.235,y+.395,z-.05,.008,.127,.006,.04);
          }
          towers++;
        }else{
          const span=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])+.009;
          curtain(art,{...style,bank:bankAt(style,turn),
            span:span*10,seed:Math.round((x*74+z*33)%47)});
        }
      });
    }
  }
  // Keep painted and close-grown trees out of the same wall footprints.
  // Test only the trees rooted in the neighbouring nine parcels.
  function clearTrees(trees){
    if(!trees.length||!world.options?.scenario||!policy.visible)return;
    const cells=new Map(), cut=new Set(), key=(x,z)=>Math.floor(x)+4096*Math.floor(z);
    for(const tree of trees){
      const k=key(tree.x,tree.z);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(tree);
    }
    for(const p of wallPieces(world.map,policy)){
      const c=Math.cos(p.turn),s=Math.sin(p.turn),tower=p.kind==='tower';
      const half=p.kind==='wall'?Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])/2:tower?.215:.48;
      const depth=tower?.218:style.massive?.237:.15, shift=tower?.025+towerAdvance(style)*.1:0;
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const t of cells.get(key(p.x+u,p.y+v))??[]){
        const x=t.x-p.x,z=t.z-p.y,r=Math.min(.21,t.height*.17);
        if(Math.abs(c*x-s*z-shift)<depth+r&&Math.abs(s*x+c*z)<half+r)cut.add(t);
      }
    }
    let keep=0;
    for(const t of trees)if(!cut.has(t))trees[keep++]=t;
    trees.length=keep;
  }
  return {
    circuit,clearTrees,
    watch:(x,y,z)=>bastion(at(x,y,z),{...style,watch:true,timber:style.timber||style.bank}),
    gate:(x,y,z)=>b.framed(x,z,-Math.PI/2,0,0,()=>gatehouse(at(x,y,z),{...style,bank:false}))
  };
}
