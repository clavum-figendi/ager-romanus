import {COMITIUM_FORUM} from './settlement-catalog.js';
// Local dimensions are in parcels, with the front facing positive z.
// put applies the same footprint, stature and weathering as the rest of town.
// A colonnade retained in the Greek east, with displaced drums at refounded
// Corinth. The bays, paint and fittings are illustrative, not excavated plans.
function stoa(at, box, rebuilt) {
 for(let i=0;i<3;i++)box('hewn',0,.054+i*.022,-.222,.95-i*.03,.024,.5-i*.04);
 box('ochre',0,.266,-.401,.88,.327,.055);
 box('red',0,.143,-.37,.88,.08,.014);
 for(let i=-3;i<=3;i++){
  const u=i*.133;
  at('doric','hewn',u,.11,-.06,.024,.302,.024);
  box('marble',u,.419,-.06,.063,.016,.063);
 }
 box('hewn',0,.45,-.06,.912,.05,.081);
 box('marble',0,.49,-.06,.932,.042,.088);
 for(let i=-6;i<=6;i++)box('tunicBlue',i*.0665,.49,-.013,.023,.039,.009);
 for(const side of [-1,1]){
  at('box','roof',0,.548,-.228+side*.116,.96,.025,.251,side*.28);
  for(let i=-8;i<=8;i++)at('cylinder','roofDark',i*.055,.561,-.228+side*.116,.006,.248,.006,Math.PI/2+side*.28);
 }
 box('marble',-.26,.085,.25,.35,.09,.17);
 if(rebuilt){
  for(let i=0;i<3;i++)at('column','hewn',.17+i*.097,.102,.255+i*.017,.064,.09,.064,0,0,Math.PI/2);
 }else{
  box('hewn',.29,.145,.25,.19,.21,.16);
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
 for(let i=0;i<6;i++)box('hewn',-.32+i*.129,.064,.361,.116,.057+(i%3)*.021,.097);
}

/**
 * Which kind of square a town meets in. Five are drawn: a Greek square with a colonnade, a round assembly place before the
 * council house (excavated at Cosa, Alba Fucens and Fregellae), a camp's square, a market by the water, and a port court.
 * Where a government is recorded, the camp's square lasts as long as the founding or the command; otherwise ten years (inferred).
 */
const UNSETTLED=new Set(['founding','headless','scipios','leaderless','commanders','post','gap','station']);
export function forumPlan(place,{camp=false,years=0,phase=null}={}){
 if(['corinth','agyrium','sinope','paestum','buthrotum'].includes(place))return 'stoa';
 if(place==='carthage'||place==='carteia')return 'port';
 if(camp||(phase?UNSETTLED.has(phase):['placentia','palma','lugdunum','narbo','luna','turris','aleria','equestris'].includes(place)&&years<10))return 'camp';
 if(COMITIUM_FORUM.includes(place))return 'comitium';
 return ['aquileia','puteoli','ostia','tarraco','brundisium'].includes(place)?'landing':'shops';
}
/** The assembly place: a ring of steps sunk before the council house, which has one door and a porch. */
function comitium(at,box){
 box('hewn',0,.1,-.325,.52,.14,.3);box('plaster',0,.36,-.335,.46,.4,.26);box('red',0,.2,-.332,.465,.07,.264);
 // A painted timber porch. The two leaves meet under a projecting lintel.
 box('dark',0,.3,-.2,.122,.263,.02);
 for(const side of [-1,1]){
  const u=side*.028;
  box('door',u,.3,-.188,.054,.255,.01);
  for(const y of [.229,.353])box('wood',u,y,-.182,.041,.092,.005);
  for(const y of [.194,.29,.399])box('bronze',u,y,-.177,.049,.006,.003);
  at('ring','bronze',side*.014,.282,-.171,.025,.02,.025,Math.PI/2);
  box('hewn',side*.072,.301,-.192,.026,.267,.036);
  box('hewn',side*.147,.115,-.114,.061,.16,.064);
  at('tuscanColumn','marble',side*.147,.187,-.114,.56,.4,.56);
  box('red',side*.147,.477,-.114,.057,.014,.058);
  box('wood',side*.147,.506,-.154,.039,.037,.163);
  for(const height of [.307,.322,.337])box('timber',side*.174,height,-.202,.04,.011,.013);
  box('hewn',side*.174,.294,-.198,.054,.011,.025);
 }
 box('hewn',0,.445,-.19,.18,.024,.045);
 box('timber',0,.497,-.115,.376,.029,.068);
 box('painted-palmettes',0,.522,-.115,.394,.021,.073);
 at('box','roof',0,.549,-.138,.418,.015,.157,.21);
 box('painted-palmettes',0,.551,-.199,.487,.024,.031);
 for(let i=-6;i<=6;i++)at('cylinder','roofDark',i*.032,.558,-.137,.005,.16,.005,Math.PI/2+.21);
 for(let i=-4;i<=4;i++)box('timber',i*.043,.485,-.095,.015,.016,.045);
 for(let i=0;i<4;i++)box('hewn',0,.045+i*.03,-.09-i*.026,.2,.03,.03);
 for(const sign of [-1,1])at('box','roof',0,.6,-.335+sign*.075,.52,.026,.18,sign*.42);
 at('cylinder','roofDark',0,.643,-.335,.018,.53,.018,0,0,Math.PI/2);
 for(const [r,h] of [[.305,.1],[.255,.07],[.205,.04]])for(let i=0;i<28;i++){const a=i*Math.PI*2/28;if(Math.abs(Math.sin(a)+1)<.05||Math.abs(Math.cos(a))<.16&&Math.sin(a)>0)continue;at('box','hewn',Math.cos(a)*r,.035+h/2,.165+Math.sin(a)*r*.82,.062,h,.05,0,Math.PI/2-a,0);}
 // The speakers' step, a water-clock and the board of decrees.
 box('hewn',0,.07,-.02,.15,.07,.05);box('wood',-.4,.2,-.12,.14,.12,.014);box('linen',-.4,.2,-.112,.12,.1,.005);
 for(let i=0;i<6;i++)box(i?'timber':'red',-.4,.238-i*.015,-.108,.1-(i%3)*.013,.003,.003);
 at('forumPot','slipware',.1,.041,-.03,.3,.3,.3);
}
/** Where an army measures out a town: the commander's tent, the altar, the standards, and ditched lines for streets. */
function campCourt(at,box){
 for(const sign of [-1,1])at('box','linen',0,.27,-.3+sign*.1,.42,.012,.3,sign*.72);
 for(const u of [-.2,.2])box('timber',u,.2,-.3,.016,.36,.016);box('timber',0,.375,-.3,.44,.014,.014);
 box('red',0,.2,-.163,.12,.24,.008);
 for(const u of [-.36,-.31,.31,.36]){box('timber',u,.27,-.1,.012,.46,.012);box('bronze',u,.51,-.1,.035,.03,.014);box('red',u,.42,-.1,.05,.07,.006);}
 box('hewn',0,.08,.1,.14,.09,.11);box('timber',0,.135,.1,.09,.02,.07);
 for(const u of [-.44,.44])box('earth',u,.045,.1,.02,.03,.62);box('earth',0,.045,.44,.86,.03,.02);
 for(let i=0;i<5;i++)box('timber',.24+(i%2)*.012,.052+i*.014,.3,.26,.013,.018);
 for(let i=0;i<4;i++)at('amphora','pot',-.34+i*.05,.052,.3,.6,.66,.6);
}
/** A square beside the water: open sheds, scales, bales and jars, and the shipmasters' altar. */
function landingCourt(at,box){
 for(const side of [-1,1]){
  for(const v of [-.34,-.12,.1,.32])for(const d of [0,.17])box('timber',side*(.42-d),.17,v,.02,.29,.02);
  box('timber',side*.335,.322,-.01,.21,.018,.72);at('box','roof',side*.335,.345,-.01,.25,.022,.76,0,0,-side*.2);
 }
 for(let i=0;i<7;i++)at('amphora','pot',-.38+(i%2)*.06,.05,-.3+i*.09,.66,.72,.66);
 for(let i=0;i<5;i++)box(i%2?'linen':'wood',.36,.075,-.28+i*.13,.11,.09+(i%3)*.02,.09);
 // The public scales on their beam.
 box('timber',0,.2,-.2,.022,.34,.022);box('timber',0,.365,-.2,.24,.014,.014);for(const s of [-1,1]){box('bronze',s*.11,.29,-.2,.004,.14,.004);at('cylinder','bronze',s*.11,.22,-.2,.035,.008,.035);}
 box('hewn',0,.085,.12,.12,.1,.1);box('marble',0,.142,.12,.14,.016,.12);
 box('wood',.1,.055,.32,.3,.02,.12);for(let i=0;i<3;i++)box('hewn',.02+i*.08,.085,.32,.045,.04,.045);
}
export function forumCourt(put,x,y,z,early=false,place='',camp=false,plan='shops'){
 const at=(g,m,u,v,w,...scale)=>put(g,m,x+u,y+v,z+w,...scale);
 const box=(m,...args)=>at('box',m,...args);
 box('forum-court',0,.033,.09,.93,.018,.75);
 if(['corinth','agyrium','sinope','paestum'].includes(place))return stoa(at,box,place==='corinth');
 if(place==='carthage'||place==='carteia')return portCourt(at,box,camp);
 if(plan==='comitium')return comitium(at,box);
 if(plan==='camp')return campCourt(at,box);
 if(plan==='landing')return landingCourt(at,box);
 // Shops behind a continuous shaded portico.
 box('plaster',0,.252,-.331,.852,.45,.24);
 box('red',0,.103,-.328,.858,.115,.248);
 for(const u of [-.29,0,.29]){
  box('door',u,.214,-.202,.154,.325,.022);
  box('wood',u,.378,-.194,.19,.024,.04);
  box('hewn',u,.053,-.178,.19,.03,.08);
  for(const side of [-1,1])box('bronze',u+side*.019,.226,-.188,.009,.03,.008);
 }
 for(const u of [-.41,-.25,-.083,.083,.25,.41]){
  at('tuscanColumn',early?'timber':'marble',u,.055,-.07,.74,.55,.74);
  box('hewn',u,.05,-.07,.091,.033,.09);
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
 box('hewn',-.205,.089,.225,.33,.11,.20);
 box('marble',-.205,.15,.225,.355,.019,.22);
 for(const u of [-.32,-.205,-.09])at('sphere','bronze',u,.099,.327,.023,.024,.012);
 for(let i=0;i<3;i++)box('hewn',-.205,.057+i*.021,.408-i*.032,.23,.029+i*.042,.034);
 if(early){
  for(const dz of [-.034,0,.034])box('wood',.202,.105,.219+dz,.25,.032,.031);
  box('timber',.202,.073,.219,.19,.02,.021);
  for(const s of [-1,1])box('hewn',.202+s*.091,.07,.219,.032,.079,.08);
 }else{
 box('hewn',.202,.135,.219,.137,.20,.126);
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
  at('forumPot','slipware',x,.041,.372,.32,h,.32);
  for(const side of [-1,1])at('handle','pot',x,.041,.372,1.18,h*2.08,1.18,0,side>0?0:Math.PI);
 }
}

// A wall tower of the middle Republic: a square of the same masonry as the curtain, a storey higher than the wall
// walk, with a fighting platform behind small merlons (pinnae) and slit windows. It stands square to its wall.
export function tower(put,x,y,z){
 const box=(m,u,v,w,...scale)=>put('box',m,x+u,y+v,z+w,...scale);
 box('hewn',0,.25,0,.36,.72,.36);
 box('hewn',0,.07,0,.4,.16,.4);
 box('hewn',0,.625,0,.4,.04,.4);
 for(const side of [-1,1]){
  box('door',side*.181,.46,0,.008,.1,.024);
  box('door',0,.46,side*.181,.024,.1,.008);
  for(const u of [-.165,-.055,.055,.165]){
   box('hewn',u,.675,side*.172,.062,.07,.05);
   if(Math.abs(u)<.1)box('hewn',side*.172,.675,u,.05,.07,.062);
  }
 }
}
// A town gate: the street passes under a round arch of cut stone between two piers, with the wall walk carried
// across above it. Arched gates were built in Italy from the third century BCE (Falerii Novi, after 241).
// Drawn with the wall running along z and the street along x.
export function gate(put,x,y,z){
 const box=(m,u,v,w,...scale)=>put('box',m,x+u,y+v,z+w,...scale);
 for(const side of [-1,1]){
  box('hewn',0,.2,side*.36,.3,.62,.2);
  box('hewn',0,.04,side*.37,.36,.1,.26);
  box('marble',0,.4,side*.265,.31,.03,.04);
 }
 // The arch: a lintel course with the crown cut away by two haunches.
 box('hewn',0,.585,0,.3,.17,.92);
 for(const side of [-1,1])put('box','hewn',x,y+.455,z+side*.2,.3,.07,.17,side*.6,0,0);
 box('marble',0,.495,0,.31,.03,.1);
 box('hewn',0,.685,0,.34,.035,.96);
 for(const w of [-.4,-.24,-.08,.08,.24,.4])box('hewn',.14,.735,w,.05,.07,.07);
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
 for(let i=0;i<3;i++)box('hewn',0,.022+i*.034,0,.816-i*.032,.034,.988-i*.031);
 box('ochre',0,.278,-.03,.416,.338,.574);
 box('door',0,.253,.263,.147,.29,.017);
 box('timber',0,.401,.267,.176,.018,.021);
 const radius=Math.min(.036,.265/(rows-1));
 function column(u,v){
  at('doric','hewn',u,.107,v,radius,.332,radius);
  box('marble',u,.445,v,radius*2.52/breadth,.019,radius*2.52);
 }
 for(const side of [-1,1]){
  for(let i=0;i<columns;i++)column(-.325+i*.65/(columns-1),side*.407);
  for(let j=1;j<rows-1;j++)column(side*.325,-.407+j*.814/(rows-1));
 }
 box('hewn',0,.47,0,.741,.04,.909);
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
