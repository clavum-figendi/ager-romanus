// Canvas renderer art: the painted grove atlas and civic sprites rendered from the 3D models.
// No three.js here: the canvas fallback stays light.
import {PLATES} from './plates.js';
import {CITY_MEDIA} from './city-media.js';
/** Tree species in the four-column grove atlas. */
export const TREE=Object.freeze({pine:0,cypress:1,olive:2,oak:3,palm:4,fir:5,beech:6});
export const TREE_ATLAS_COLUMNS=4;
let canvasArt=null;const grove={image:null,sprites:[]},civicSprites={};
const CIVIC_SPRITES=Object.freeze(['forum','temple','well','market']);
/** Decodes the grove atlas and civic sprites once; calls `repaint` when they are ready. */
let artIn=false;
/** Whether the pictures are in already, and what has just been drawn needs no second drawing. */
export const canvasArtReady=()=>artIn;
export function loadCanvasArt(repaint){
 if(typeof Image==='undefined')return;
 if(!canvasArt){const read=key=>{const image=new Image();image.src=CITY_MEDIA[key];return image;};grove.image=read('grove');for(const type of CIVIC_SPRITES)civicSprites[type]=read('civic-'+type);
  canvasArt=Promise.allSettled([grove.image,...Object.values(civicSprites)].map(image=>image.decode()));canvasArt.then(()=>{artIn=true;});}
 canvasArt.then(repaint);
}
/** A painted card picture for a work, where one exists (works tray and inspector only). */
export const cardArtURL=type=>type==='ludus'?PLATES.ludus:CITY_MEDIA['card-'+type]??null;
/** A wide painted scene for an occasion or a Compendium page, where one exists. */
// Some scenes are of a later age: the levy has the banded armour and standards of the Principate, the armoury its
// curved rectangular shields, the surveyor of the annex a sighting tube on a tripod, the orchard oranges, the rent roll
// a clipboard and a striped ranging pole, the atlas a sea chart with compass lines. Their occasions
// borrow a scene that fits the Republic, or (null) fall back to the square plate of the same subject, which does.
const SCENE_INSTEAD={
 levy:'barracks','rent-tablet':'lesson-4',orchard:'olivegrove',armoury:null,annex:null,
 'lesson-6':'curia', 'market-day':'market', 'ostia-harbor':'ostia-colony',
 amphitheatre:null,baths:null,forum:null,emporium:null,atlas:'generated-colony'
};
export const sceneArtURL=key=>{const k=Object.hasOwn(SCENE_INSTEAD,key)?SCENE_INSTEAD[key]:key;return k?CITY_MEDIA['scene-'+k]??null:null;};
/** Role and household illustrations. These represent characters in play. */
export function personPortrait(key) {
 const src=CITY_MEDIA['portrait-'+key];
 return src?`<img class="person-portrait" src="${src}" alt="" width="44" height="44" loading="lazy">`:'';
}
export const civicSpriteURL=visual=>CIVIC_SPRITES.includes(visual)?CITY_MEDIA['civic-'+visual]:null;
/** Draws a civic sprite at `base` (screen point of the parcel centre); false while not available. */
export function drawCivicSprite(ctx,visual,base,wear){
 const image=civicSprites[visual];if(!image?.naturalWidth)return false;
 // The sprite camera covers two parcels, with its ground origin at 77.5% of its height.
 const side=2*36*Math.SQRT2;ctx.save();if(wear>=3)ctx.filter='saturate(.76) brightness(.9)';ctx.drawImage(image,base.x-side/2,base.y-side*.775,side,side);ctx.restore();return true;
}
export function drawIllustratedTree(ctx,point,species,height){
 const image=grove.image;if(!image?.naturalWidth)return false;
 if(!grove.sprites[species]){const size=image.width/TREE_ATLAS_COLUMNS,sprite=document.createElement('canvas');sprite.width=sprite.height=144;const s=sprite.getContext('2d');s.imageSmoothingQuality='high';s.drawImage(image,(species%TREE_ATLAS_COLUMNS)*size,Math.floor(species/TREE_ATLAS_COLUMNS)*size,size,size,0,0,144,144);grove.sprites[species]=sprite;}
 // The tree stands in its own shade: a wide soft pool under the crown and a darker one at the foot, then grass grown up round the trunk.
 const spread=height*(species===TREE.cypress?.12:.25);
 ctx.save();ctx.fillStyle='rgba(40,50,28,.13)';ctx.beginPath();ctx.ellipse(point.x+height*.1,point.y+1,spread*1.25,height*.095,.24,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='rgba(36,44,24,.2)';ctx.beginPath();ctx.ellipse(point.x+height*.04,point.y+.5,spread*.6,height*.05,.24,0,Math.PI*2);ctx.fill();
 ctx.drawImage(grove.sprites[species],point.x-height/2,point.y-height*.985,height,height);
 ctx.strokeStyle='rgba(112,136,74,.8)';ctx.lineWidth=Math.max(.6,height*.018);ctx.beginPath();
 for(let k=-2;k<=2;k++){const x=point.x+k*height*.035;ctx.moveTo(x,point.y+1);ctx.lineTo(x+k*.5,point.y-height*(.04+.012*(k&1)));}
 ctx.stroke();ctx.restore();return true;
}
