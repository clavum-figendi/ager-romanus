// The surfaces of the ancient world, made on the graphics card when a view opens: plaster, squared stone, fired tile, planks,
// turf, gravel, basalt and cloth, each a seamless square of ground truth in metres, with the height of its relief in the
// fourth channel. One array texture serves every object, so a wall, a roof and a jar differ by a number and share a draw state.
import * as THREE from 'three';
import { finishGLSL } from './architectural-finish.js';

/** Layer number, the metres one square of it covers and the depth of its relief in metres. */
export const SURFACES = Object.freeze(Object.fromEntries([
  ['plaster', 3.2, .035], ['stone', 4, .05], ['roof', 4.4, .13], ['hewn', 2, .02], ['wood', 1.8, .02], ['earth', 4, .06], ['gravel', 3.6, .06], ['grass', 3, .08],
  ['basalt', 5.6, .08], ['linen', .5, .0022], ['marble', 3, .012], ['rubble', 3.4, .09], ['thatch', 2, .06], ['bark', 1.4, .05], ['tilth', 4, .16], ['clay', 1, .008],
  ['karst', 7, .3],
  // How else people built, and what else the ground is made of.
  ['adobe', 3, .05], ['polygon', 5, .12], ['cobble', 3, .1], ['daub', 2.4, .035], ['shingle', 2, .05], ['signinum', 2, .008], ['tuff', 6, .13], ['schist', 6, .075]
].map(([name, metres, depth], layer) => [name, Object.freeze({ layer, metres, depth })])));

const bake = /* glsl */`
varying vec2 st; uniform float layer;
float H(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 H2(vec2 p){return vec2(H(p+17.3),H(p.yx+71.9));}
// Value noise that repeats after n cells.
float N(vec2 p,float n){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(H(a),H(vec2(b.x,a.y)),f.x),mix(H(vec2(a.x,b.y)),H(b),f.x),f.y);}
float F(vec2 p,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N(p*n,n);n*=2.;p+=.137;a*=.5;}return s/.96875;}
float F(vec2 p,float n,float o){float s=0.,a=.5,t=0.;for(float i=0.;i<o;i++){s+=a*N(p*n,n);t+=a;n*=2.;p+=.137;a*=.55;}return s/t;}
// Cells: distance to the border, the cell's own number, distance to its centre.
vec3 V(vec2 p,float n,float loose){p*=n;vec2 g=floor(p),f=p-g,near,own;float d=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+.5+loose*(H2(mod(g+o,n))-.5)-f;float q=dot(r,r);if(q<d){d=q;near=r;own=o;}}
 float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=own+vec2(x,y),r=o+.5+loose*(H2(mod(g+o,n))-.5)-f;if(dot(near-r,near-r)>1e-5)e=min(e,dot(.5*(near+r),normalize(r-near)));}
 return vec3(e,H(mod(g+own,n)+3.1),sqrt(d));}
vec3 mixed(vec3 a,vec3 b,float k){return mix(a,b,clamp(k,0.,1.));}
// Squared blocks in courses: x distance to the joint in metres-ish, y the block's number, zw the place within it.
vec4 courses(vec2 p,float rows,float across,float spread){float r=floor(p.y*rows),k=H(vec2(r,5.)),u=p.x*across+k;float c=floor(u),f=u-c;
 float cut=spread*(H(vec2(mod(c,across),r+9.))-.5),cut2=spread*(H(vec2(mod(c+1.,across),r+9.))-.5);
 if(f<cut){c-=1.;f+=1.;cut2=cut;cut=spread*(H(vec2(mod(c,across),r+9.))-.5);}else if(f>1.+cut2){c+=1.;f-=1.;cut=cut2;cut2=spread*(H(vec2(mod(c+1.,across),r+9.))-.5);}
 float v=fract(p.y*rows),wide=1.+cut2-cut;f=(f-cut)/wide;
 return vec4(min(min(f,1.-f)*wide/across,min(v,1.-v)/rows),H(vec2(mod(c,across),r+31.)),f,v);}
void main(){
 vec2 p=st;vec3 c;float h=.5;
 float fine=F(p+.31,64.,3.),mid=F(p,16.),broad=F(p+.7,4.),grain=N(p*512.,512.);
 if(layer<.5){ // Lime plaster, floated by hand: long trowel swells, hair cracks, chips to the sandy coat beneath
  float swell=F(p*vec2(1.,1.)+.05*vec2(broad),6.,3.);h=.62+.16*(swell-.5)+.1*(fine-.5)+.05*(grain-.5);
  c=vec3(.945,.912,.838)*(.92+.10*broad+.06*mid+.05*(grain-.5));
  c=mixed(c,c*vec3(.90,.86,.78),smoothstep(.52,.8,F(p+.4,3.,4.))*.6);
  vec3 v=V(p+.03*vec2(mid,fine),5.,.95);float crack=(1.-smoothstep(.0,.0035+.004*fine,v.x/5.))*smoothstep(.55,.72,F(p+.9,5.));h-=.16*crack;c*=1.-.26*crack;
  float chip=smoothstep(.70,.72,F(p+.21,7.)*.75+fine*.25);h-=.3*chip*(.8+.4*fine);c=mixed(c,vec3(.78,.695,.57)*(.8+.4*grain),chip*.8);
  float pits=smoothstep(.80,.9,N(p*150.,150.));h-=.1*pits;c*=1.-.12*pits;
 }else if(layer<1.5){ // Tufa and limestone in squared courses
  vec4 b=courses(p,8.,5.,.34);float joint=smoothstep(.0006,.0042+.0015*mid,b.x),worn=smoothstep(.0,.017,b.x+.006*(mid-.5));
  float pit=smoothstep(.62,.8,F(p+b.y,48.,3.)),tool=N(vec2(p.x*160.+30.*b.y,p.y*26.),160.);
  h=(.2+.5*worn+.09*(b.y-.5)+.1*(fine-.5)-.16*pit+.05*tool)*joint;
  c=mix(vec3(.85,.80,.71),vec3(.745,.69,.595),smoothstep(.25,.95,b.y))*(.86+.16*mid+.14*(fine-.5)+.06*tool);c=mixed(c,vec3(.62,.60,.53),smoothstep(.55,.8,F(p+b.y*3.,7.))*.42);
  c*=(1.-.2*pit)*(.94+.1*worn);c=mixed(vec3(.50,.455,.38),c,joint);
 }else if(layer<2.5){ // Tegulae with raised flanges and round imbrices over the joints, course lapping course
  vec2 q=p*vec2(8.,8.);float row=floor(q.y),col=floor(q.x),v=fract(q.y),u=fract(q.x);float own=H(vec2(col,row)),cover=H(vec2(floor(q.x+.5),row+50.));
  float x=abs(u-.5)*2.,ridge=smoothstep(.56,.62,x),round=sqrt(max(0.,1.-pow((1.-x)/.44,2.)));float lap=1.-v;
  float top=mix(.16+.08*lap,.34+.52*round+.1*lap,ridge);top+=.07*(1.-ridge)*smoothstep(.46,.55,x)*(1.-smoothstep(.55,.57,x));
  float who=mix(own,cover,ridge);h=top+.05*(fine-.5)+.03*(who-.5);
  vec3 fired=mix(vec3(.70,.37,.255),vec3(.80,.50,.355),who);fired=mixed(fired,vec3(.55,.275,.20),smoothstep(.78,.96,fract(who*7.3)));fired=mixed(fired,vec3(.80,.62,.46),smoothstep(.86,.98,fract(who*3.7))*.7);
  c=fired*(.82+.22*mid+.18*(fine-.5)+.08*(grain-.5));float edge=smoothstep(.0,.07,lap)*smoothstep(0.,.05,v+.02);
  c*=mix(.52,1.,edge)*mix(mix(.62,1.,(1.-smoothstep(.30,.62,x))),1.,ridge);h*=mix(.6,1.,smoothstep(.0,.05,lap));
  float lichen=smoothstep(.60,.74,F(p+.17,10.))*smoothstep(.4,.6,fine);c=mixed(c,vec3(.64,.62,.47),lichen*.55);c=mixed(c,c*.62,smoothstep(.55,.85,broad)*.35);
 }else if(layer<3.5){ // One dressed face, without joints: claw-chisel lines and shell pits
  float tool=N(vec2(p.x*220.,p.y*40.+6.*mid),220.);float pit=smoothstep(.66,.84,F(p+.2,40.,3.));
  h=.6+.14*(fine-.5)+.1*(tool-.5)-.3*pit+.1*(mid-.5);c=vec3(.804,.757,.643)*(.88+.14*mid+.12*(fine-.5)+.07*(tool-.5))*(1.-.26*pit);c=mixed(c,vec3(.70,.67,.58),smoothstep(.5,.8,broad)*.4);
 }else if(layer<4.5){ // Sawn planks: rings, knots, split ends of grain, iron-dark joints
  float n=8.,q=floor(p.x*n),u=fract(p.x*n),own=H(vec2(q,3.)),gap=min(u,1.-u)/n;vec2 g=vec2(p.x*n+own*9.,p.y+own);
  vec2 k=vec2(q+.5+.3*(H(vec2(q,8.))-.5),H(vec2(q,6.)))/vec2(n,1.);vec2 d=(p-k);d.y=d.y-floor(d.y+.5);float knot=exp(-dot(d*vec2(26.,11.),d*vec2(26.,11.)))*step(.45,H(vec2(q,12.)));
  float ring=sin((u*7.+own*20.+1.6*N(vec2(p.x*24.,p.y*6.),24.)+knot*6.)*6.2832*.8),fibre=N(vec2(p.x*400.,p.y*18.),400.),split=smoothstep(.77,.86,N(vec2(p.x*110.+own*7.,p.y*5.),110.));
  h=.62+.07*ring+.16*(fibre-.5)-.34*split+.12*(own-.5)-.1*knot;h*=smoothstep(.0,.0045,gap);
  c=mix(vec3(.70,.585,.455),vec3(.60,.51,.41),own)*(.86+.10*ring+.26*(fibre-.5)+.10*(mid-.5));c=mixed(c,vec3(.36,.26,.18),knot*.8+split*.55);c=mixed(c,vec3(.56,.53,.47),smoothstep(.45,.8,F(p*vec2(1.,1.)+own,5.))*.35);c*=mix(.32,1.,smoothstep(.0,.0045,gap));
 }else if(layer<5.5){ // Trodden earth
  vec3 v=V(p+.02*vec2(mid),34.,.95);float stone=step(.72,v.y)*smoothstep(.02,.16,v.x),clod=F(p+.4,22.);h=.36+.3*(clod-.5)+.12*(fine-.5)+.42*stone*(1.-v.z*.8);
  c=vec3(.714,.635,.478)*(.80+.24*mid+.2*(clod-.5)+.14*(fine-.5)+.08*(grain-.5));c=mixed(c,mix(vec3(.80,.75,.64),vec3(.57,.52,.44),fract(v.y*13.)),stone*.85);c=mixed(c,vec3(.55,.455,.32),smoothstep(.52,.75,broad)*.4);
 }else if(layer<6.5){ // Glarea: rammed gravel, round stones of many sizes in grit
  h=.22+.2*(fine-.5);c=vec3(.66,.585,.45)*(.78+.24*mid+.26*(grain-.5));
  for(float i=0.;i<3.;i++){vec3 v=V(p+i*.37,floor(13.*pow(1.9,i)+.5),.9);float keep=step(.35-.05*i,v.y),dome=1.-v.z*v.z*1.9,m=keep*smoothstep(.05,.13,v.x)*step(0.,dome);
   float tone=fract(v.y*29.);vec3 s=mix(vec3(.80,.755,.66),mix(vec3(.55,.51,.45),vec3(.70,.57,.43),step(.5,fract(v.y*7.))),tone)*(.84+.24*(fine-.5)+.1*dome);
   float top=.3+(.5-.13*i)*max(dome,0.);m*=step(h,top);c=mixed(c,s,m);h=mix(h,top,m);}
 }else if(layer<7.5){ // Turf: blades in crossing layers over thatch, clover and bare soil
  h=.12;c=vec3(.40,.355,.205)*(.7+.5*mid);
  for(float i=0.;i<9.;i++){float a=i*2.39+.8*(F(p+.1*i,5.,3.)-.5),n=30.+7.*mod(i,4.);vec2 d=vec2(sin(a),cos(a));vec2 cell=floor(p*n+i*3.7),f=fract(p*n+i*3.7)-.5;float own=H(mod(cell,n)+i*19.);f+=.5*(H2(mod(cell,n)+i)-.5);
   float turn=6.283*own;vec2 e=vec2(cos(turn),sin(turn));float along=dot(f,e),side=abs(dot(f,vec2(-e.y,e.x))+.35*along*along);float blade=(1.-smoothstep(.02,.055,side*(1.+.9*max(along,0.))))*(1.-smoothstep(.4,.5,abs(along)));
   float top=.2+.075*i+.12*own+.12*along;blade*=step(h,top);vec3 g=mix(vec3(.47,.53,.26),vec3(.63,.655,.37),own);g=mixed(g,vec3(.74,.69,.45),step(.84,fract(own*9.)));c=mixed(c,g*(.62+.075*i+.35*along+.2*(1.-smoothstep(.0,.05,side))),blade);h=mix(h,top,blade);}
  c*=.86+.26*mid;
 }else if(layer<8.5){ // Silex: great polygons of basalt, closely fitted and worn round
  vec3 v=V(p+.012*vec2(mid,fine),7.,.82);float joint=smoothstep(.02,.055,v.x),dome=smoothstep(.0,.28,v.x);
  h=(.24+.52*pow(dome,.6)+.12*(v.y-.5)+.07*(fine-.5)-.10*smoothstep(.7,.85,F(p+v.y,50.,3.)))*joint;c=mix(vec3(.43,.42,.405),vec3(.545,.525,.49),v.y)*(.82+.18*mid+.16*(fine-.5)+.12*dome);c=mixed(vec3(.40,.35,.27)*(.7+.5*grain),c,joint);
 }else if(layer<9.5){ // A plain weave of uneven thread
  vec2 q=p*96.;vec2 i=floor(q),f=fract(q)-.5;float over=mod(i.x+i.y,2.);float t=over>.5?f.x:f.y,l=over>.5?f.y:f.x,own=H(vec2(over>.5?i.x:i.y,over));
  float warp=t/(.42+.1*own);float thread=sqrt(max(0.,1.-warp*warp))*(1.-.5*l*l*4.*.5);h=.2+.7*thread;c=vec3(.875,.82,.69)*(.72+.27*thread+.12*(own-.5)+.1*(broad-.5));
 }else if(layer<10.5){ // White limestone and marble, faintly veined
  float warp=F(p+.1,5.),vein=abs(F(p+.35*vec2(warp,mid),6.)-.5);h=.6+.07*(fine-.5)-.10*smoothstep(.70,.86,F(p+.6,44.,3.));c=vec3(.93,.905,.845)*(.93+.08*mid+.05*(fine-.5));c=mixed(c,vec3(.72,.70,.66),(1.-smoothstep(.0,.045,vein))*.5);c=mixed(c,vec3(.82,.76,.64),smoothstep(.55,.8,broad)*.35);
 }else if(layer<11.5){ // Fieldstones in mortar
  vec3 v=V(p+.02*vec2(mid),11.,.9);float joint=smoothstep(.02,.12,v.x);h=(.25+.5*smoothstep(0.,.35,v.x)+.2*(v.y-.5)+.16*(fine-.5))*mix(.35,1.,joint);c=mix(vec3(.66,.62,.545),vec3(.80,.77,.69),v.y)*(.80+.2*mid+.22*(fine-.5));c=mixed(vec3(.72,.68,.59)*(.72+.4*grain),c,joint);
 }else if(layer<12.5){ // Reed thatch in lapped bundles
  float r=p.y*6.,row=floor(r),v=fract(r);float jag=.12*(N(vec2(p.x*60.,row),60.)-.5);v=fract(r+jag);float straw=N(vec2(p.x*260.,p.y*7.+H(vec2(row,2.))),260.),coarse=N(vec2(p.x*70.,p.y*4.),70.);h=.2+.45*(1.-v)+.32*(straw-.3)+.1*coarse;c=mix(vec3(.50,.41,.25),vec3(.80,.70,.46),straw*.65+.35*coarse)*(.62+.42*(1.-v))*(.86+.2*broad);
 }else if(layer<13.5){ // Bark, furrowed lengthwise
  float w=.35*(F(p,6.)-.5),r=abs(N(vec2(p.x*22.+w*18.,p.y*5.),22.)-.5)*2.,s=abs(N(vec2(p.x*44.+w*30.,p.y*11.),44.)-.5)*2.;h=.2+.5*smoothstep(.05,.6,r)+.22*s+.1*(fine-.5);c=mix(vec3(.25,.19,.14),vec3(.54,.45,.34),smoothstep(.1,.8,r)*.7+.3*s)*(.8+.35*(fine-.5)+.18*mid);
 }else if(layer<14.5){ // Ploughland: ridges along v with clods
  float w=.05*(F(p,5.)-.5),r=.5+.5*cos((p.x+w)*6.2832*9.),clod=F(p+.2,26.),v=V(p,40.,.9).x;h=.15+.5*r+.3*(clod-.5)+.12*smoothstep(0.,.2,v);c=vec3(.52,.40,.275)*(.62+.42*r+.5*(clod-.5)+.12*grain);
 }else if(layer<15.5){ // Thrown clay: turning lines and flecks
  float turn=N(vec2(3.,p.y*90.),90.);h=.6+.14*(turn-.5)+.08*(fine-.5);c=vec3(.86)*(.90+.10*mid+.10*(turn-.5)+.1*(fine-.5));c*=1.-.14*smoothstep(.7,.95,F(p+.3,60.,2.));
 }else if(layer<16.5){ // Limestone breaking through a hillside: weathered ribs along the bedding, sharp fragments, thin soil between
  vec2 w=p+.05*(vec2(F(p+.2,4.),F(p+.6,4.))-.5);float rib=1.-abs(2.*F(w*vec2(1.,2.),4.)-1.),cut=abs(F(w*vec2(2.,1.)+.3,8.,4.)-.5);
  float solid=smoothstep(.66,.86,rib)*smoothstep(.0,.05,cut),pock=smoothstep(.6,.8,F(p+.4,40.,3.));vec3 lime=vec3(.80,.77,.69)*(.74+.26*mid+.3*(fine-.5));lime=mixed(lime,vec3(.55,.55,.50),smoothstep(.48,.72,F(p+.8,9.))*.6);
  h=.2+.16*(fine-.5)+.1*(mid-.5);c=vec3(.60,.53,.39)*(.72+.34*mid+.22*(grain-.5));
  float top=.36+.5*solid+.18*(mid-.5)+.12*(fine-.5)-.16*pock,m=smoothstep(.12,.45,solid);c=mixed(c,lime*(1.-.24*pock),m);h=mix(h,top,m);
  for(float i=0.;i<4.;i++){vec3 v=V(p+i*.29+.012*vec2(mid,fine),floor(11.*pow(1.7,i)+.5),.95);float keep=step(.62-.08*i,v.y),slab=smoothstep(.03,.16,v.x),t=.3+(.34-.06*i)*slab*(.7+.5*fract(v.y*41.))+.06*(fine-.5),k=keep*smoothstep(.02,.07,v.x)*step(h,t);
   c=mixed(c,mix(lime,vec3(.66,.60,.50),fract(v.y*17.))*(.80+.3*fract(v.y*29.)),k);h=mix(h,t,k);}
 }else if(layer<17.5){ // Sun-dried brick in mud mortar, its edges washed soft by the rain
  vec4 b=courses(p+.004*vec2(mid,fine),26.,7.,.22);float edge=smoothstep(.0012,.011+.005*mid,b.x),straw=smoothstep(.78,.9,N(vec2(p.x*90.,p.y*260.),90.)),hole=smoothstep(.76,.9,F(p+b.y,40.,3.));
  h=.2+(.46+.12*(b.y-.5))*edge+.16*(fine-.5)-.18*hole;c=mix(vec3(.70,.57,.42),vec3(.81,.69,.53),b.y)*(.84+.2*mid+.2*(fine-.5));c=mixed(vec3(.66,.56,.43)*(.8+.3*fine),c,edge);c=mixed(c,vec3(.80,.70,.48),straw*.5);c*=1.-.3*hole;
 }else if(layer<18.5){ // Limestone polygons fitted dry, faces hammered rough
  vec3 v=V(p+.014*vec2(mid,fine),6.,.9);float seam=smoothstep(.004,.03,v.x),dome=smoothstep(.0,.22,v.x),peck=F(p+v.y,60.,3.);h=(.3+.34*pow(dome,.5)+.14*(v.y-.5)+.22*(peck-.5)+.08*(mid-.5))*seam;
  c=mix(vec3(.72,.69,.61),vec3(.82,.79,.71),v.y)*(.82+.2*mid+.2*(peck-.5));c=mixed(c,vec3(.56,.56,.50),smoothstep(.5,.76,F(p+v.y*2.,8.))*.6);c=mixed(vec3(.40,.37,.30),c,seam);
 }else if(layer<19.5){ // River stones set on edge in mortar or gravel, leaning now one way and now the other
  float row=floor(p.y*18.);vec2 q=vec2(p.x+(mod(row,2.)-.5)*.5*(fract(p.y*18.)-.5)/9.,p.y);vec3 v=V(q+.004*vec2(mid,fine),20.,.72);float dome=clamp(1.-v.z*v.z*1.9,0.,1.),m=smoothstep(.04,.12,v.x);h=.16+.14*(fine-.5)+.6*sqrt(dome)*m;
  float t=fract(v.y*7.);c=(t<.4?vec3(.62,.61,.58):t<.7?vec3(.74,.71,.64):t<.88?vec3(.52,.46,.42):vec3(.62,.49,.40))*(.82+.2*(fine-.5)+.2*dome);c=mixed(vec3(.63,.57,.46)*(.76+.4*grain),c,m);
 }else if(layer<20.5){ // Daub: clay and chopped straw, smeared by hand over rods and cracked in drying
  float hand=N(vec2(p.x*7.+2.*mid,p.y*34.),7.),lump=F(p+.3,9.,4.);vec3 v=V(p+.03*vec2(mid,fine),6.,.9),w=V(p+.02*vec2(fine,mid)+.4,15.,.9);float crack=(1.-smoothstep(.0,.02+.02*fine,v.x))*smoothstep(.35,.6,F(p+.5,5.))+.5*(1.-smoothstep(.0,.03,w.x))*smoothstep(.5,.66,F(p+.8,6.));
  float a=6.283*H(floor(p*60.)),straw=(1.-smoothstep(.03,.10,abs(dot(fract(p*60.)-.5,vec2(cos(a),sin(a))))))*step(.55,H(floor(p*60.)+4.));h=.55+.2*(lump-.5)+.14*(hand-.5)+.12*(fine-.5)-.34*min(crack,1.)+.05*straw;
  c=vec3(.74,.62,.45)*(.80+.22*lump+.16*hand+.1*(fine-.5));c=mixed(c,vec3(.87,.77,.53),straw*.55);c*=1.-.45*min(crack,1.);
 }else if(layer<21.5){ // Split oak or fir shingles, three deep, silvered by the weather
  vec2 q=p*vec2(15.,7.);float r=floor(q.y);q.x+=.5*mod(r,2.);float col=floor(q.x),own=H(vec2(mod(col,15.),r)),jag=.10*(own-.5),v=fract(q.y+jag),u=fract(q.x);r=floor(q.y+jag);float gap=smoothstep(.0,.05,min(u,1.-u)),fibre=N(vec2(p.x*330.,p.y*14.+own),330.),split=smoothstep(.8,.9,N(vec2(p.x*80.+own*9.,p.y*4.),80.));
  h=(.24+.46*(1.-v)+.16*(fibre-.5)+.1*(own-.5)-.24*split)*mix(.4,1.,gap);c=mix(vec3(.47,.42,.36),vec3(.68,.64,.57),own)*(.72+.34*fibre+.2*(1.-v));c=mixed(c,vec3(.62,.46,.30),smoothstep(.86,.95,own)*.7);c*=mix(.4,1.,gap)*mix(.5,1.,(1.-smoothstep(.86,.98,v)))*(1.-.4*split);
 }else if(layer<22.5){ // Mortar of crushed tile, polished, with rows of white stones set in it
  float bits=F(p+.1,90.,2.);vec3 v=V(p,44.,.95);c=vec3(.60,.35,.265)*(.84+.18*mid+.12*(fine-.5));c=mixed(c,mix(vec3(.72,.48,.36),vec3(.46,.24,.19),fract(v.y*9.)),step(.55,v.y)*smoothstep(.02,.1,v.x)*.65);h=.62+.05*(bits-.5)+.04*(fine-.5);
  vec2 g=fract(p*18.)-.5;float set=(1.-smoothstep(.095,.115,max(abs(g.x),abs(g.y))));c=mixed(c,vec3(.92,.89,.82)*(.86+.2*H(floor(p*18.))),set);h+=.05*set-.08*smoothstep(.7,.86,F(p+.6,30.,3.));
 }else if(layer<23.5){ // Tuff: soft brown rock, pocked where harder stones have dropped out, scored by water
  float swell=F(p+.05*vec2(broad),3.),bed=F(p*vec2(1.,3.),4.),score=abs(F(p+.05*vec2(mid),5.,4.)-.5);vec3 v=V(p+.01*vec2(fine),18.,.95);float pock=step(.68,v.y)*(1.-smoothstep(.1,.34,v.z)),lump=step(v.y,.22)*(1.-smoothstep(.12,.3,v.z)),bare=smoothstep(.42,.58,swell);
  h=.24+.36*bare+.26*(bed-.5)+.14*(fine-.5)-.2*pock+.12*lump-.2*(1.-smoothstep(.0,.04,score));c=mix(vec3(.60,.49,.34),vec3(.74,.62,.44),bed)*(.8+.24*mid+.14*(fine-.5));c=mixed(vec3(.58,.49,.35)*(.8+.3*grain),c,bare);c=mixed(c,vec3(.36,.32,.28),lump*.7);c*=1.-.35*pock;
 }else{ // Slaty rock standing on edge: thin leaves, broken steps and splinters in the soil
  vec2 q=vec2(p.x+.04*(F(p+.4,4.)-.5),p.y+.10*(F(p+.7,3.)-.5));float leaf=N(vec2(q.x*5.,q.y*70.),5.),plate=N(vec2(q.x*3.,q.y*18.),3.),brk=abs(F(p*vec2(3.,1.)+.2,6.,3.)-.5),bare=smoothstep(.46,.62,F(p+.15,4.)*.7+.3*plate);
  h=.18+.12*(fine-.5)+bare*(.26+.3*plate+.18*(leaf-.5))*smoothstep(.0,.03,brk);c=mixed(vec3(.50,.45,.36)*(.76+.34*mid+.2*(grain-.5)),mix(vec3(.44,.45,.45),vec3(.64,.64,.61),leaf*.6+.4*plate)*(.84+.24*(fine-.5)),bare);c=mixed(c,vec3(.60,.46,.34),bare*smoothstep(.62,.8,F(p+.9,7.))*.6);
  for(float i=0.;i<3.;i++){vec2 d=(p+i*.31)*vec2(9.,24.)*(1.+.5*i);vec3 v=V(p*vec2(1.,1.)+i*.31,13.+8.*i,.95);float k=step(.8,v.y)*smoothstep(.04,.12,v.x),t=.34+.16*fract(v.y*31.);k*=step(h,t)*(.6+.4*step(.0,d.x));c=mixed(c,vec3(.56,.56,.54)*(.75+.4*fract(v.y*19.)),k);h=mix(h,t,k);}
 }
 gl_FragColor=vec4(clamp(c,0.,1.),clamp(h,0.,1.));
}`;

/** An array texture on this renderer with every layer painted once; `size` is the side of each square in pixels. */
export function forgeSurfaces(renderer, size) {
  const layers = Object.keys(SURFACES).length;
  const target = new THREE.WebGLArrayRenderTarget(size, size, layers, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  paintSurfaces(renderer, target); return target;
}
/** Paints the layers of `target`. They exist on the chip alone: one that was taken away and given back has to paint them anew. */
export function paintSurfaces(renderer, target) {
  const layers = target.depth;
  const material = new THREE.ShaderMaterial({ uniforms: { layer: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: bake });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), view = new THREE.Camera(), scene = new THREE.Scene(), before = renderer.getRenderTarget();
  quad.frustumCulled = false; scene.add(quad);
  for (let i = 0; i < layers; i++) {
    material.uniforms.layer.value = i;
    // The smaller copies of the squares are made once, after the last of them.
    target.texture.mipmapsAutoUpdate = i === layers - 1;
    renderer.setRenderTarget(target, i); renderer.render(scene, view);
  }
  renderer.setRenderTarget(before); quad.geometry.dispose(); material.dispose();
}

// Each piece is mapped in its own measure: the surface runs over it in metres however its shape was stretched, stays with
// it when it moves, and turns with the slope of a roof or the length of a beam. The edges of blocks are worn round.
const vertexHead = `
attribute vec3 boxy;uniform float forgeLayer,forgeUnit;varying vec3 fgPlace,fgFace;flat varying vec3 fgHalf,fgOffset;flat varying mat3 fgFrame;flat varying float fgTurn,fgLayer;
`;
const vertexBody = `
#ifdef USE_INSTANCING
 vec3 fgSize=max(vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),1e-6);
 mat3 fgSpin=mat3(instanceMatrix[0].xyz/fgSize.x,instanceMatrix[1].xyz/fgSize.y,instanceMatrix[2].xyz/fgSize.z);
#else
 vec3 fgSize=vec3(1.);mat3 fgSpin=mat3(1.);
#endif
 fgPlace=position*fgSize;fgFace=normalize(normal/fgSize);fgHalf=boxy*fgSize*.5;fgFrame=normalMatrix*fgSpin;
 fgOffset=fract(vec3(dot(fgSize,vec3(71.3,13.9,37.7)),dot(fgSize,vec3(17.1,91.7,5.3)),dot(fgSize,vec3(43.7,29.3,61.1))));
#ifndef USE_INSTANCING
 // Things that stand by themselves are cut from different parts of the stuff.
 fgOffset=fract(modelMatrix[3].xyz*vec3(.37,.61,.43)+fgOffset);
#endif
 fgLayer=forgeLayer;
 #ifdef FORGE_BLOCKS
  // A step, a base or a drum is one dressed stone, not a wall in small.
  vec3 fgBlock=2.*fgHalf*forgeUnit;if(boxy.x<=0.||fgBlock.y<.075||max(fgBlock.x,fgBlock.z)<.09)fgLayer=3.;
 #endif
 #ifdef FORGE_GRAIN
  fgTurn=0.;
 #else
  fgTurn=abs(fgSpin[0].y)>abs(fgSpin[2].y)+1e-3?1.:0.;
 #endif
`;
const fragmentHead = `
precision highp sampler2DArray;uniform sampler2DArray forge;uniform float forgeScale,forgeRelief,forgeUnit;
varying vec3 fgPlace,fgFace;flat varying vec3 fgHalf,fgOffset;flat varying mat3 fgFrame;flat varying float fgTurn,fgLayer;vec3 fgNormal;
`;
const fragmentBody = `
{
 vec3 a=abs(fgFace),U,W;vec2 at;
 if(a.y>a.x&&a.y>a.z){U=vec3(1.,0.,0.);W=vec3(0.,0.,-1.);if(fgTurn>.5){U=vec3(0.,0.,1.);W=vec3(1.,0.,0.);}}
 else if(a.x>a.z){U=vec3(0.,0.,1.);W=vec3(0.,1.,0.);}else{U=vec3(1.,0.,0.);W=vec3(0.,1.,0.);}
 #ifdef FORGE_GRAIN
  // Grain runs with the length of the timber.
  vec3 ext=fgHalf.x>0.?fgHalf:vec3(0.,1.,0.);if(dot(ext,abs(U))>dot(ext,abs(W))){vec3 swap=U;U=W;W=swap;}
 #endif
 at=vec2(dot(fgPlace,U)+dot(fgOffset,abs(U)),dot(fgPlace,W)+dot(fgOffset,abs(W)))*forgeScale;
 vec4 skin=texture(forge,vec3(at,fgLayer));const float e=1./1024.;
 float hu=texture(forge,vec3(at+vec2(e,0.),fgLayer)).a,hv=texture(forge,vec3(at+vec2(0.,e),fgLayer)).a;
 vec3 n=fgFace-forgeRelief*((hu-skin.a)*U+(hv-skin.a)*W);
#ifdef FORGE_PAINTED
 // Over a painted sheet the surface gives only its light and shade.
 #include <map_fragment>
 vec3 whole=textureLod(forge,vec3(.5,.5,fgLayer),12.).rgb;diffuseColor.rgb*=mix(vec3(1.),skin.rgb/whole,.55)*mix(.72,1.08,smoothstep(.1,.75,skin.a));
#else
 diffuseColor.rgb*=skin.rgb*skin.rgb*mix(.62,1.12,smoothstep(.1,.75,skin.a));
#endif
 if(fgHalf.x>0.){
  float r=min(.0042/forgeUnit,.22*min(min(fgHalf.x,fgHalf.y),fgHalf.z));vec3 d=(fgHalf-abs(fgPlace))/r+.7*(skin.a-.5);d+=9.*step(.5,a);
  vec3 bend=clamp(1.-d,0.,1.)*sign(fgPlace);n+=bend*.8;float edge=max(max(abs(bend.x),abs(bend.y)),abs(bend.z));diffuseColor.rgb*=1.+.2*edge*(1.-smoothstep(.0,r*1.4,length(fwidth(fgPlace))));
 }
 fgNormal=normalize(fgFrame*n);
}
`;
const BEDROCK = SURFACES.karst;
/** The rock of the place, shared by its boulders and by the ground: limestone, tuff, slaty rock or river gravel. */
const bedrock = { forgeLayer: { value: BEDROCK.layer }, forgeScale: { value: 10 / BEDROCK.metres }, forgeRelief: { value: BEDROCK.depth * 1024 / BEDROCK.metres } };
export function setBedrock(name) {
  const { layer, metres, depth } = SURFACES[name], { groundScale, groundDepth, groundLayer } = forgeGround.uniforms;
  bedrock.forgeLayer.value = groundLayer.value[3] = layer; bedrock.forgeScale.value = groundScale.value[3] = 10 / metres; bedrock.forgeRelief.value = groundDepth.value[3] = depth * 1024 / metres;
}
/** Gives a standard material the forged surface `name`. `relief` deepens it; grain follows the timber. */
export function wearSurface(material, name, forge, { relief = 1, unit = 10, onShader = null, painted = false } = {}) {
  const { layer, metres, depth } = SURFACES[name], rock = name === 'karst';
  if (!painted) material.map = null;
  material.bumpMap = null;
  // What only differs in measure is told by numbers: every surface with a program of its own would have to be built when a town opens.
  material.defines = { ...material.defines, ...(painted ? { FORGE_PAINTED: '' } : {}), ...(name === 'wood' || name === 'bark' ? { FORGE_GRAIN: '' } : name === 'stone' ? { FORGE_BLOCKS: '' } : {}) };
  // A step of 1/1024 of the square, turned into the tangent of the slope.
  const uniforms = { forge, forgeUnit: { value: unit / 10 }, ...(rock ? bedrock : { forgeLayer: { value: layer }, forgeScale: { value: unit / metres }, forgeRelief: { value: relief * depth * 1024 / metres } }) };
  material.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vertexHead + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertexBody}`);
    shader.fragmentShader = fragmentHead + shader.fragmentShader.replace('#include <map_fragment>', fragmentBody).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=gl_FrontFacing?fgNormal:-fgNormal;');
    onShader?.(shader, renderer);
  };
  material.customProgramCacheKey = () => `forge/${onShader ? onShader.key ?? name : ''}${painted ? '/painted' : ''}`;
  return material;
}
/** Marks a box of the given size, whose edges the surface shader rounds. */
export const squared = (geometry, w = 1, h = 1, d = 1) => geometry.setAttribute('boxy', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).map((_, i) => [w, h, d][i % 3]), 3));

const spread = (list, n) => Array.from({ length: n }, (_, i) => new THREE.Vector3(...list[i % list.length]));
/** What the houses of a place are coloured with, shared by every surface that wears it; `building-ways.js` fills it in. */
export const houseColours = () => ({ wallTint: { value: new THREE.Vector3(1, 1, 1) }, roofTint: { value: new THREE.Vector3(1, 1, 1) }, houseCore: { value: SURFACES.rubble.layer }, houseDamp: { value: .3 }, houseSoil: { value: new THREE.Vector3(.57, .49, .375) }, housePainted: { value: 0 }, wallPaints: { value: spread([[1, 1, 1]], 8) }, dadoPaints: { value: spread([[1, 1, 1]], 8) } });
/**
 * The same surfaces for a shape whose vertices carry their own: attribute `skin` holds the layer, and whether it lies
 * across (1) and is the field (2) or the dado (4) of a painted wall. An instance's colour is not a colour but its life:
 * how worn it is, which paints it has, and a number of its own. Worn plaster falls and shows what the wall is made of.
 */
export function edificeSurface(material, forge, colours = houseColours(), finish = null) {
  const table = Object.values(SURFACES), uniforms = { forge, ...colours, forgeScales: { value: table.map(s => 10 / s.metres) }, forgeReliefs: { value: table.map(s => s.depth * 1024 / s.metres) } };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, finish);
    shader.vertexShader = `attribute vec2 skin;flat varying vec2 fgSkin;flat varying vec3 fgLife;varying vec3 fgPlace,fgFace;flat varying mat3 fgFrame;\n${shader.vertexShader.replace('#include <color_vertex>', `vColor=vec4(color.rgb*color.rgb,1.);fgLife=vec3(.3,.1,.5);
 #ifdef USE_INSTANCING_COLOR
  fgLife=instanceColor;
 #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
 mat3 fgSpin=mat3(1.);vec3 fgSize=vec3(1.);
 #ifdef USE_INSTANCING
  fgSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));fgSpin=mat3(instanceMatrix[0].xyz/fgSize.x,instanceMatrix[1].xyz/fgSize.y,instanceMatrix[2].xyz/fgSize.z);
 #endif
 fgPlace=position*(fgSize.y>2.?vec3(1.):fgSize);fgFace=normalize(normal/fgSize);fgSkin=skin;fgFrame=normalMatrix*fgSpin;`)}`;
    shader.fragmentShader = (finish ? finishGLSL : '') + `precision highp sampler2DArray;uniform sampler2DArray forge;uniform float forgeScales[${table.length}],forgeReliefs[${table.length}],houseCore,houseDamp,housePainted;uniform vec3 wallTint,roofTint,houseSoil,wallPaints[8],dadoPaints[8];float fgRough;
flat varying vec2 fgSkin;flat varying vec3 fgLife;varying vec3 fgPlace,fgFace;flat varying mat3 fgFrame;vec3 fgNormal;\n${shader.fragmentShader.replace('#include <map_fragment>', `{
 int layer=int(fgSkin.x+.5);bool across=mod(fgSkin.y,2.)>.5;float role=floor(fgSkin.y*.5+.01);vec3 a=abs(fgFace),U,W;
 if(a.y>a.x&&a.y>a.z||a.y>.3&&(layer==2||layer==21)){if(across){U=vec3(0.,0.,1.);W=vec3(1.,0.,0.);}else{U=vec3(1.,0.,0.);W=vec3(0.,0.,-1.);}}
 else{U=a.x>a.z?vec3(0.,0.,1.):vec3(1.,0.,0.);W=vec3(0.,1.,0.);if(across){vec3 swap=U;U=W;W=swap;}}
 vec2 flatly=vec2(dot(fgPlace,U),dot(fgPlace,W)),at=flatly*forgeScales[layer]+fgFace.xz*.37+fgLife.z*vec2(3.7,5.3);const float e=1./1024.;
 vec4 s=texture(forge,vec3(at,fgSkin.x));float hu=texture(forge,vec3(at+vec2(e,0.),fgSkin.x)).a,hv=texture(forge,vec3(at+vec2(0.,e),fgSkin.x)).a;
 vec3 bend=forgeReliefs[layer]*((hu-s.a)*U+(hv-s.a)*W);bool clay=layer==2||layer==15,built=layer==0||layer==1||layer==3||layer==11||layer>=17&&layer<=20;
 // Broad blots, three sizes of them, for whatever does not weather evenly.
 vec2 far=flatly*.55+fgLife.z*17.;float blot=texture(forge,vec3(far*.8,13.)).a*.34+texture(forge,vec3(far*.31+.3,5.)).a*.33+texture(forge,vec3(far*2.3,6.)).a*.33;
 float worn=clamp(fgLife.x,0.,1.),high=fgPlace.y;vec3 tone=vColor.rgb;
 if(housePainted>.5&&role>.5){vec3 wall=wallPaints[int(fgLife.y*7.99)],dado=dadoPaints[int(fract(fgLife.y*7.31+fgLife.z)*7.99)];tone=role>1.5&&dado.x>=0.?dado:wall;}
 vec3 stuff=s.rgb*s.rgb*mix(.62,1.12,smoothstep(.1,.75,s.a));vec3 c=tone*stuff*(clay?roofTint:built?wallTint:vec3(1.));
 if(layer==0&&role>.5){
  // Paint bleaches and streaks; the coat comes away first at the foot, where the damp is, and round the edges of old falls.
  float streak=texture(forge,vec3(flatly.x*4.1+fgLife.z,flatly.y*.23,4.)).a,grey=dot(c,vec3(.35,.5,.15));c=mix(c,vec3(grey)*vec3(1.04,1.,.92),worn*.34);c*=1.-worn*.34*smoothstep(.45,.8,streak);
  float loose=worn*(.24+.42*worn)+.26*worn*(1.-smoothstep(.02,.16,high))+.10*(blot-.5)*worn,gone=smoothstep(-.012,.012,loose-blot*.86-.06*(s.a-.5));
  if(gone>.0){vec2 k=flatly*forgeScales[int(houseCore)]+fgLife.z*3.;vec4 q=texture(forge,vec3(k,houseCore));float qu=texture(forge,vec3(k+vec2(e,0.),houseCore)).a,qv=texture(forge,vec3(k+vec2(0.,e),houseCore)).a;
   float lip=smoothstep(.0,.05,loose-blot*.86);c=mix(c,q.rgb*q.rgb*mix(.6,1.1,q.a)*wallTint*mix(.55,.96,lip),gone);bend=mix(bend,forgeReliefs[int(houseCore)]*((qu-q.a)*U+(qv-q.a)*W),gone);}
 }
 // Lichen and moss on old tiles where the air is damp, dust where it is dry; here and there a new tile.
 if((clay||layer==12||layer==21)&&high>.18){float up=smoothstep(.2,.75,fgFace.y),moss=(1.-smoothstep(.30,.62,blot+.25*(1.-s.a)-.25*worn))*worn*up;c=mix(c,vec3(.17,.19,.075)*(.6+.8*s.a),moss*houseDamp);c=mix(c,vec3(.52,.47,.36),worn*.34*(1.-houseDamp)*up*smoothstep(.4,.7,blot));
  // A distant roof gets new tiles on its real joints. Near the house each
  // baked cover already has its own clay, and only broad deposits remain.
  if(layer==2){float own=fract(sin(dot(floor(at*8.),vec2(12.7,78.2))+fgLife.z*91.)*4375.5);c*=mix(1.,.72+.5*own,.35+.5*worn);c=mix(c,vec3(.62,.27,.15)*stuff*1.5,step(1.-.09*worn,own));}
  else if(!clay)c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(.98,.96,.9),worn*.75);}
 if(layer==4||layer==13)c=mix(c,vec3(dot(c,vec3(.4,.45,.15)))*1.12,.2+.5*worn);
 // Damp rises from the ground, and rain throws the soil of the street against the wall.
 float foot=(1.-smoothstep(.0,.09,high+.03*(s.a-.5))),splash=(1.-smoothstep(.0,.052,high+.05*(blot-.5)));if(built){c*=mix(vec3(1.),vec3(.74,.70,.60),foot*(.5+.6*worn));c=mix(c,houseSoil*houseSoil*(.7+.5*s.a),splash*(.35+.4*worn));}
 ${finish ? 'c*=finishColour(flatly+fgLife.z*vec2(.37,.67),layer,.44+.33*worn);' : ''}
 // Polish catches the sun on marble, pots and timber. A height gradient
 // should bend a sloping roof along its tangent, never through its back.
 fgRough=clamp((layer==10?.46:clay?.68:layer==4?.75:.87)+.14*worn-.24*(s.a-.45),.35,1.);
 vec3 axis=normalize(fgFace);
 diffuseColor.rgb*=c;fgNormal=normalize(fgFrame*(axis-bend+axis*dot(axis,bend)));
}`).replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fgRough;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=gl_FrontFacing?fgNormal:-fgNormal;')}`;
  };
  material.customProgramCacheKey = () => finish ? 'forge/edifice-finish' : 'forge/edifice';
  return material;
}

const pick = (...names) => names.map(name => SURFACES[name]);
/**
 * The ground underfoot: turf, ploughland, trodden earth and the strand, bedrock and street, each with its own relief, parted where the
 * stones of one stand up through the other. `tMix` holds how much street, trodden earth, rock and field there is; the
 * colours the country already has are kept, and the surface gives them their grain.
 */
export const forgeGround = {
  uniforms: { groundScale: { value: pick('grass', 'tilth', 'earth', 'karst', 'gravel', 'basalt').map(s => 10 / s.metres) }, groundDepth: { value: pick('grass', 'tilth', 'earth', 'karst', 'gravel', 'basalt').map(s => s.depth * 1024 / s.metres) }, groundLayer: { value: pick('grass', 'tilth', 'earth', 'karst', 'gravel', 'basalt').map(s => s.layer) } },
  head: `precision highp sampler2DArray;uniform sampler2DArray forge;uniform float groundScale[6],groundDepth[6],groundLayer[6];vec2 tSlope=vec2(0.);
struct Sod{vec3 tone;float h;vec2 slope;};
Sod sod(int i,vec2 p,vec2 dx,vec2 dy){float k=groundScale[i],l=groundLayer[i];vec2 at=p*k,x=dx*k,y=dy*k;const float e=1./1024.;
 vec4 s=textureGrad(forge,vec3(at,l),x,y);float u=textureGrad(forge,vec3(at+vec2(e,0.),l),x,y).a,v=textureGrad(forge,vec3(at+vec2(0.,e),l),x,y).a;vec3 m=textureLod(forge,vec3(.5,.5,l),12.).rgb;
 return Sod(s.rgb*s.rgb/(m*m)*mix(.55,1.2,smoothstep(.08,.7,s.a)),s.a,vec2(u-s.a,v-s.a)*groundDepth[i]);}
void lay(inout Sod under,Sod over,float amount){float k=smoothstep(.36,.64,amount+(over.h-under.h)*.42*(1.-abs(2.*amount-1.)));under.tone=mix(under.tone,over.tone,k);under.h=mix(under.h,over.h,k);under.slope=mix(under.slope,over.slope,k);}
`,
  color: `{
 vec2 p=terrainWorld.xz,dx=dFdx(p),dy=dFdy(p);float trod=max(smoothstep(.12,.72,tMix.y),1.-smoothstep(.02,.06,terrainWorld.y));
 Sod g=sod(tMix.w>.5?1:0,p,dx,dy);
 if(trod>.02)lay(g,sod(2,p,dx,dy),trod);if(tMix.z>.02)lay(g,sod(3,p,dx,dy),tMix.z*.86);if(tMix.x>.02)lay(g,sod(4,p,dx,dy),tMix.x);
 // The worn paving has its own pattern of joints. A second set of blocks would cross those grooves.
 g.tone=mix(g.tone,vec3(1.),tMix.x*tPaving);
 g.slope*=1.-tMix.x*tPaving;
 float dry=smoothstep(.0,.03,terrainWorld.y);diffuseColor.rgb*=mix(vec3(1.),g.tone,mix(.4,.92,dry));// Invert the screen derivatives to recover the world gradient of the new surface height.
 float determinantXZ=dx.x*dy.y-dx.y*dy.x;
 vec2 bump=vec2(dFdx(tRelief),dFdy(tRelief));
 vec2 gradient=(vec2(dy.y,-dy.x)*bump.x+vec2(-dx.y,dx.x)*bump.y)/(abs(determinantXZ)+1.e-11)*sign(determinantXZ);
 tSlope=g.slope+clamp(gradient,vec2(-.56),vec2(.56));
}`,
  normal: 'normal=normalize(normal-(viewMatrix*vec4(tSlope.x,0.,tSlope.y,0.)).xyz);'
};
