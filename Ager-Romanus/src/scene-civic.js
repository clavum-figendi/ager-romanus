// Local dimensions are in parcels, with the front facing positive z.
// put applies the same footprint, stature and weathering as the rest of town.
// A colonnade retained in the Greek east, with displaced drums at refounded
// Corinth. The bays, paint and fittings are illustrative, not excavated plans.
function stoa(at, box, rebuilt) {
 for(let i=0;i<3;i++)box('stone',0,.054+i*.022,-.222,.95-i*.03,.024,.5-i*.04);
 box('ochre',0,.266,-.401,.88,.327,.055);
 box('red',0,.143,-.37,.88,.08,.014);
 for(let i=-3;i<=3;i++){
  const u=i*.133;
  at('doric','stone',u,.11,-.06,.024,.302,.024);
  box('marble',u,.419,-.06,.063,.016,.063);
 }
 box('stone',0,.45,-.06,.912,.05,.081);
 box('marble',0,.49,-.06,.932,.042,.088);
 for(let i=-6;i<=6;i++)box('tunicBlue',i*.0665,.49,-.013,.023,.039,.009);
 for(const side of [-1,1]){
  at('box','roof',0,.548,-.228+side*.116,.96,.025,.251,side*.28);
  for(let i=-8;i<=8;i++)at('cylinder','roofDark',i*.055,.561,-.228+side*.116,.006,.248,.006,Math.PI/2+side*.28);
 }
 box('marble',-.26,.085,.25,.35,.09,.17);
 if(rebuilt){
  for(let i=0;i<3;i++)at('column','stone',.17+i*.097,.102,.255+i*.017,.064,.09,.064,0,0,Math.PI/2);
 }else{
  box('stone',.29,.145,.25,.19,.21,.16);
  box('marble',.29,.26,.25,.21,.03,.18);
 }
}

// A work table under sailcloth at a new foundation. At established ports,
// flat-roofed shops stand behind the same awning.
function portCourt(at,box,camp) {
 if(!camp){
  box('plaster',0,.253,-.32,.91,.43,.28);
  box('ochre',0,.48,-.32,.94,.05,.31);
  box('plaster',0,.522,-.44,.92,.05,.038);
  for(const u of [-.29,0,.29]){
   box('door',u,.2,-.17,.15,.32,.024);
   box('wood',u,.373,-.16,.2,.026,.046);
  }
 }
 for(const u of [-.39,.39])for(const v of [-.39,.085])at('solid','timber',u,.266,v,.014,.46,.014);
 for(let i=-4;i<=4;i++)at('awning',i%2?'ochre':'linen',i*.095,.453,-.15,.096,.48,.51);
 box('wood',0,.214,-.095,.58,.029,.188);
 for(const u of [-.22,.22])box('wood',u,.121,-.095,.041,.18,.16);
 box('linen',-.08,.232,-.08,.22,.006,.134);
 for(let i=0;i<4;i++)at('amphora','pot',.081+i*.045,.229,-.1,.67,.72,.67);
 for(let i=0;i<6;i++)box('stone',-.32+i*.129,.064,.361,.116,.057+(i%3)*.021,.097);
}

export function forumCourt(put,x,y,z,early=false,place='',camp=false){
 const at=(g,m,u,v,w,...scale)=>put(g,m,x+u,y+v,z+w,...scale);
 const box=(m,...args)=>at('box',m,...args);
 box('forum-court',0,.033,.09,.93,.018,.75);
 if(['corinth','agyrium','sinope','paestum'].includes(place))return stoa(at,box,place==='corinth');
 if(place==='carthage'||place==='carteia')return portCourt(at,box,camp);
 // Shops behind a continuous shaded portico.
 box('plaster',0,.252,-.331,.852,.45,.24);
 box('red',0,.103,-.328,.858,.115,.248);
 for(const u of [-.29,0,.29]){
  box('door',u,.214,-.202,.154,.325,.022);
  box('wood',u,.378,-.194,.19,.024,.04);
  box('stone',u,.053,-.178,.19,.03,.08);
  for(const side of [-1,1])box('bronze',u+side*.019,.226,-.188,.009,.03,.008);
 }
 for(const u of [-.41,-.25,-.083,.083,.25,.41]){
  at('tuscanColumn',early?'timber':'marble',u,.055,-.07,.74,.55,.74);
  box('stone',u,.05,-.07,.091,.033,.09);
  box('marble',u,.455,-.07,.083,.019,.08);
 }
 box('timber',0,.48,-.253,.914,.046,.395);
 box('painted-palmettes',0,.513,-.253,.923,.036,.405);
 for(const sign of [-1,1]){
  at('box','roof',0,.575,-.255+sign*.111,.97,.028,.25,sign*.374);
  for(let i=0;i<16;i++)at('cylinder','roofDark',-.454+i*.0605,.591,-.255+sign*.111,.009,.249,.009,Math.PI/2+sign*.374);
 }
 at('cylinder','roofDark',0,.637,-.255,.019,.975,.019,0,0,Math.PI/2);
 // A notice board with limewashed writing surface and narrow lines of text.
 box('wood',.286,.223,-.034,.137,.105,.012);
 box('linen',.286,.223,-.026,.123,.091,.005);
 for(let i=0;i<6;i++)box(i?'timber':'red',.285,.257-i*.013,-.022,.102-(i%3)*.013,.003,.003);
 // The long timber fascia is protected by painted terracotta panels.
 for(let i=0;i<13;i++)box('ochre',-.413+i*.069,.483,-.045,.022,.03,.029);
 box('stone',-.205,.089,.225,.33,.11,.20);
 box('marble',-.205,.15,.225,.355,.019,.22);
 for(const u of [-.32,-.205,-.09])at('sphere','bronze',u,.099,.327,.023,.024,.012);
 for(let i=0;i<3;i++)box('stone',-.205,.057+i*.021,.408-i*.032,.23,.029+i*.042,.034);
 if(early){
  for(const dz of [-.034,0,.034])box('wood',.202,.105,.219+dz,.25,.032,.031);
  box('timber',.202,.073,.219,.19,.02,.021);
  for(const s of [-1,1])box('stone',.202+s*.091,.07,.219,.032,.079,.08);
 }else{
 box('stone',.202,.135,.219,.137,.20,.126);
 box('marble',.202,.239,.219,.154,.019,.144);
 at('robe','bronze',.202,.367,.219,.049,.171,.041);
 at('effigy','bronze',.202,.451,.219,.305,.305,.305,0,-.25);
 at('round','bronze',.202,.505,.208,.028,.015,.03);
 at('solid','bronze',.202,.452,.219,.014,.037,.014);
 for(const s of [-1,1]){
  at('solid','bronze',.202+s*.018,.279,.219,.013,.068,.013);
  at('solid','bronze',.202+s*.059,.421+s*.034,.219,.011,.114,.011,0,0,-.68);
 }
 }
 for(let i=0;i<3;i++){
  const x=.282+i*.069,h=.33+i*.034;
  at('forumPot','pot',x,.041,.372,.32,h,.32);
  at('cylinder','red',x,.041+h*.144,.372,.029,h*.014,.029);
  for(const side of [-1,1])at('handle','pot',x,.041,.372,1.18,h*2.08,1.18,0,side>0?0:Math.PI);
 }
}

// A wall tower of the middle Republic: a square of the same masonry as the curtain, a storey higher than the wall
// walk, with a fighting platform behind small merlons (pinnae) and slit windows. It stands square to its wall.
export function tower(put,x,y,z){
 const box=(m,u,v,w,...scale)=>put('box',m,x+u,y+v,z+w,...scale);
 box('stone',0,.25,0,.36,.72,.36);
 box('stone',0,.07,0,.4,.16,.4);
 box('stone',0,.625,0,.4,.04,.4);
 for(const side of [-1,1]){
  box('door',side*.181,.46,0,.008,.1,.024);
  box('door',0,.46,side*.181,.024,.1,.008);
  for(const u of [-.165,-.055,.055,.165]){
   box('stone',u,.675,side*.172,.062,.07,.05);
   if(Math.abs(u)<.1)box('stone',side*.172,.675,u,.05,.07,.062);
  }
 }
}
// A town gate: the street passes under a round arch of cut stone between two piers, with the wall walk carried
// across above it. Arched gates were built in Italy from the third century BCE (Falerii Novi, after 241).
// Drawn with the wall running along z and the street along x.
export function gate(put,x,y,z){
 const box=(m,u,v,w,...scale)=>put('box',m,x+u,y+v,z+w,...scale);
 for(const side of [-1,1]){
  box('stone',0,.2,side*.36,.3,.62,.2);
  box('stone',0,.04,side*.37,.36,.1,.26);
  box('marble',0,.4,side*.265,.31,.03,.04);
 }
 // The arch: a lintel course with the crown cut away by two haunches.
 box('stone',0,.585,0,.3,.17,.92);
 for(const side of [-1,1])put('box','stone',x,y+.455,z+side*.2,.3,.07,.17,side*.6,0,0);
 box('marble',0,.495,0,.31,.03,.1);
 box('stone',0,.685,0,.34,.035,.96);
 for(const w of [-.4,-.24,-.08,.08,.24,.4])box('stone',.14,.735,w,.05,.07,.07);
}

// Surviving Greek sanctuaries retain their peristyles when the colony
// changes hands. The parcel fixes the footprint, so depth is compressed.
export function doricTemple(put,x,y,z,columns,rows){
 // Fit the long stylobate into its plot. Scale the entire gabled
 // cross-section together, preserving round shafts and ridge length.
 const breadth=columns===9?.65:rows===13?.74:.68;
 function at(g,m,u,v,w,sx,sy,sz,rx=0,ry=0,rz=0){
  const shaft=g==='doric';
  put(g,m,x+u*breadth,y+v*breadth,z+w,sx*(shaft?1:breadth),
   sy*(rx?1:breadth),sz*(g==='cylinder'?breadth:1),rx,ry,rz);
 }
 const box=(m,...args)=>at('box',m,...args);
 for(let i=0;i<3;i++)box('stone',0,.022+i*.034,0,.816-i*.032,.034,.988-i*.031);
 box('ochre',0,.278,-.03,.416,.338,.574);
 box('door',0,.253,.263,.147,.29,.017);
 box('timber',0,.401,.267,.176,.018,.021);
 const radius=Math.min(.036,.265/(rows-1));
 function column(u,v){
  at('doric','stone',u,.107,v,radius,.332,radius);
  box('marble',u,.445,v,radius*2.52/breadth,.019,radius*2.52);
 }
 for(const side of [-1,1]){
  for(let i=0;i<columns;i++)column(-.325+i*.65/(columns-1),side*.407);
  for(let j=1;j<rows-1;j++)column(side*.325,-.407+j*.814/(rows-1));
 }
 box('stone',0,.47,0,.741,.04,.909);
 box('marble',0,.507,0,.747,.039,.917);
 for(const side of [-1,1]){
  for(let i=0;i<=2*(columns-1);i++)
   box('tunicBlue',-.325+i*.325/(columns-1),.507,side*.46,.022,.04,.009);
  for(let j=0;j<2*rows-1;j++)
   box('tunicBlue',side*.375,.507,-.407+j*.407/(rows-1),.009,.04,.022);
  at('pediment','ochre',0,.539,side*.452,.79,.13,.052);
  at('pediment','red',0,.547,side*.481,.652,.099,.009);
  at('box','roof',side*.2,.611,0,.433,.022,.978,0,0,-side*.315);
  for(let i=0;i<36;i++)
   at('cylinder','roofDark',side*.2,.622,-.469+i*.0268,.004,.429,.004,0,0,side*(Math.PI/2-.315));
  for(const end of [-1,1])at('box','marble',side*.199,.61,end*.485,.427,.019,.019,0,0,-side*.315);
 }
 box('marble',0,.533,0,.8,.017,.968);
 at('cylinder','roofDark',0,.685,0,.014,.98,.014,Math.PI/2);
}
