// Local dimensions are in parcels, with the front facing positive z.
// put applies the same footprint, stature and weathering as the rest of town.
export function forumCourt(put,x,y,z,early=false){
 const at=(g,m,u,v,w,...scale)=>put(g,m,x+u,y+v,z+w,...scale);
 const box=(m,...args)=>at('box',m,...args);
 box('forum-court',0,.033,.09,.93,.018,.75);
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
  box('wood',.202,.105,.219,.24,.035,.095);
  for(const s of [-1,1])box('stone',.202+s*.091,.07,.219,.032,.079,.08);
 }else{
 box('stone',.202,.135,.219,.137,.20,.126);
 box('marble',.202,.239,.219,.154,.019,.144);
 at('tunic','bronze',.202,.367,.219,.049,.171,.041);
 at('sphere','bronze',.202,.478,.219,.028,.035,.03);
 for(const s of [-1,1]){
  at('cylinder','bronze',.202+s*.018,.279,.219,.013,.068,.013);
  at('cylinder','bronze',.202+s*.059,.421+s*.034,.219,.011,.114,.011,0,0,-.68);
 }
 }
 for(let i=0;i<3;i++)at('pot','pot',.282+i*.069,.041,.372,.32,.33+i*.034,.32);
}

export function tower(put,x,y,z){
 const box=(m,u,v,w,...scale)=>put('box',m,x+u,y+v,z+w,...scale);
 box('stone',0,.292,0,.304,.754,.304);
 box('stone',0,.092,0,.348,.193,.348);
 box('marble',0,.202,0,.326,.028,.326);
 box('timber',0,.626,0,.332,.041,.332);
 box('stone',0,.677,0,.371,.069,.371);
 for(const side of [-1,1]){
  box('door',side*.153,.498,0,.008,.13,.029);
  box('door',0,.498,side*.153,.029,.13,.008);
  for(const u of [-.14,0,.14]){
   box('stone',u,.762,side*.14,.085,.104,.085);
   box('marble',u,.819,side*.14,.096,.014,.096);
  }
  box('stone',side*.14,.762,0,.085,.104,.085);
 }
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
