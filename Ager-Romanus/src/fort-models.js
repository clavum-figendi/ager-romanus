// Metres, along +z with open country to +x. Used by the walking camera,
// the country view and the stage. A box's y is its foot.
import { GATE_HALF, POST_TOP, gateHeight, wallWalk, towerAdvance } from './fortifications.js';

const oak = (b,x,y,z,w,h,d) => b.box(x,y,z,w,h,d,'wood','oak',{grain: w > h || d > h ? 1 : 0, under: true});
const footing = ({masonry,stuff}) => masonry === 'cyclopean' ? 'polygon' : stuff ?? 'stone';

export function curtain(b, style = {}) {
  const {timber, bank, castrum, stuff = 'stone', span = 10, seed = 0, masonry} = style;
  if (timber || bank) {
    // The shoulders recede from the foot. Low reused stone and earth
    // mark an uncertain line without inventing a fresh ashlar circuit.
    b.box(0,-.8,0,3,.8 + (bank ? .64 : 1.04),span,'earth','pale');
    if (bank) {
      const n = Math.max(1,Math.round(span / 1.65));
      for (let i=0;i<n;i++) b.box(.36,.63,span*((i+.5)/n-.5),1.3,.19+.11*((i+seed)%4),span/n*.96,'rubble','deep');
      return;
    }
    b.box(0,1,0,2.25,.63,span,'earth','pale');
    oak(b,.64,1.58,0,.19,1.13,span);
    const n=Math.max(1,Math.ceil(span/(b.fine?.49:.68)));
    for(let i=0;i<n;i++) {
      const z=span*((i+.5)/n-.5), h=1.74+((i*7+seed)%5)*.09;
      b.post(.8,1.45,z,.135,h,'bark','oak');
      if (b.fine && i%3===1) oak(b,1.1,2.31,z,.72,.13,.12);
    }
    if (b.fine) for (const h of [1.94,2.47]) oak(b,.49,h,0,.18,.12,span);
    return;
  }

  const h=wallWalk(style), w=style.massive?4.5:castrum?1.62:2.06;
  const base=masonry==='cyclopean'?1.96:.38;
  b.box(0,-.94,0,w+.24,base+.94,span,footing(style),'deep');
  b.box(0,base,0,w,h-base,span,stuff,'tufa');
  // Narrow breastwork on the outer edge, clear space behind for the watch.
  b.box((w-.45)/2,h,0,.45,.7,span,'hewn','tufa');
  if (!castrum) {
    const n=Math.max(1,Math.round(span/2.32));
    for(let i=0;i<n;i++)b.box((w-.45)/2,h+.7,span*((i+.5)/n-.5),.45,.53,span/n*.56,'hewn','tufa');
  }
  if(b.fine) b.box(-.21,h-.01,0,w-.44,.07,span,'gravel','pale');
}

export function bastion(b, style = {}) {
  const {stuff='stone', round=false, watch=false, timber=false} = style;
  const advance=watch?0:towerAdvance(style), deck = watch ? POST_TOP * 10 : wallWalk(style)+1.96;
  const box=(x,...args)=>b.box(x+advance,...args);
  // Occasional round projection among the rectangular towers of Paestum.
  if (round) {
    b.turned(.29,-.83,0,[[2.25,0],[2.25,1.5],[2.07,1.53],[2.07,7.8],[1.65,7.8],[1.65,7.05],[0,7.05]],stuff,'tufa',b.fine?24:12);
    return;
  }
  const toe=style.masonry==='cyclopean'?2.02:.56;
  box(.25,-.83,0,4.31,toe+.83,4.28,footing(style),'deep');
  if(timber){
    for(const u of [-1.55,1.95])for(const v of [-1.78,1.78])oak(b,u,toe,v,.3,deck-toe,.3);
    for(const side of [-1,1])for(const h of [3.5,deck-.46]){
      oak(b,.2,h,side*1.78,3.87,.33,.26);
      oak(b,.2+side*1.75,h,0,.26,.33,3.87);
    }
    for(const v of [-.38,.38])oak(b,-1.79,0,v,.12,deck,.12);
    for(let i=0;i<20;i++)oak(b,-1.85,.2+i*.4,0,.09,.08,.85);
  }else{
    box(.25,toe,0,3.99,deck-.21-toe,4.01,stuff,'tufa');
    // Door from the wall walk, two broad observation openings above it.
    oak(b,advance-1.77,watch?.04:wallWalk(style)-.04,0,.08,1.78,1.04);
    for(const v of [-1.08,1.08]){
      box(2.259,deck-1.35,v,.042,.81,.53,'plaster','dark');
      if(b.fine)oak(b,advance+2.271,deck-.54,v,.1,.15,.86);
    }
  }
  box(.25,deck-.24,0,4.21,.24,4.19,timber?'wood':'hewn',timber?'oak':'tufa',{under:true});
  for(const s of [-1,1]){
    const material=timber?'wood':'hewn',paint=timber?'oak':'tufa';
    box(.25+s*1.88,deck,0,.38,.84,4.08,material,paint);
    box(.25,deck,s*1.84,3.38,.84,.4,material,paint);
    if(!watch){
      for(const v of [-1.46,0,1.46])box(.25+s*1.88,deck+.84,v,.38,.54,.97,material,paint);
      box(.25,deck+.84,s*1.84,1,.54,.4,material,paint);
    }
  }
}

export function gatehouse(b, style = {}) {
  const {stuff='stone', timber, bank, castrum, gate='lintel'}=style;
  const reach=10*GATE_HALF, h=gateHeight(style), width=style.massive?4.5:2.72;
  for(const s of [-1,1]){
    if (bank) {
      b.box(0,-.52,s*3.64,2.88,1.44,2.32,'rubble','deep');
      b.box(0,.92,s*3.94,2.36,.32,1.61,'hewn','tufa');
      oak(b,0,-.44,s*2.65,.43,h+.52,.35);
    }else if(timber){
      b.box(0,-.8,s*3.82,2.88,2.3,1.96,'earth','pale');
      for(const x of [-1,1])oak(b,x,-.38,s*2.85,.36,h+.38,.41);
      oak(b,0,h-.3,s*2.85,2.55,.32,.4);
      for(const z of [3.13,3.74,4.35])oak(b,.78,1.4,s*z,.29,1.95,.53);
    }else{
      b.box(0,-.84,s*3.64,width+.24,1.34,2.32,footing(style),'deep');
      b.box(0,.5,s*3.64,width,h-.5,2.32,stuff,'tufa');
      if(gate==='corbel')for(let k=0;k<3;k++)b.box(0,h-.93+k*.31,s*(2.42-.17*k),2.78,.31,.54,'hewn','tufa');
    }
    if(style.moving)continue;
    // Leaves are hinged back against the jambs, clear of the passage.
    oak(b,0,-.12,s*2.42,2.42,h-.37,.14);
    for(const y of [.45,h-.82])oak(b,0,y,s*2.3,2.47,.19,.12);
    if(b.fine)for(let k=-3;k<=3;k++)b.box(k*.32,.02,s*2.34,.025,h-.57,.03,'plaster','soot');
  }
  if(bank)return;
  for(const x of (style.massive?[-1.92,-.96,0,.96,1.92]:[-1,0,1]))oak(b,x,h,0,.45,.36,2*reach);
  if (timber) return;
  b.box(0,h+.36,0,width-.04,.23,2*reach,'wood','oak',{under:true});
  const deck = style.massive ? wallWalk(style) : h+.59, edge=width/2-.32;
  if(deck>h+.6)b.box(0,h+.59,0,width,deck-h-.59,2*reach,stuff,'tufa');
  b.box(edge,deck,0,.45,.72,2*reach,'hewn','tufa');
  if (!castrum)for(const z of [-3.6,-1.2,1.2,3.6])b.box(edge,deck+.72,z,.45,.48,1.21,'hewn','tufa');
}
