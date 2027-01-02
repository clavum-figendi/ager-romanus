import { localSurvey } from './survey-economy.js';
import {placeForWorld} from './atlas-data.js';

// The city grid abstracts plots of different sizes. Use the doorways of the
// residential models as a visual ruler. All passengers and loads on an actor
// inherit its transform, so hands, reins and wheels stay together.
export const ADULT_HEIGHT=.166;
export const humanScale=ADULT_HEIGHT/.38;
const wildlife={sheep:.33,cattle:.41,hen:.42,boar:.44,deer:.53,fish:.44,bird:.48};
export function actorScale(a){
 if(a.kind==='boat'||a.kind==='raidship')return 1;
 if(Object.hasOwn(wildlife,a.kind))return wildlife[a.kind];
 if(a.human || a.kind==='cart'||a.kind==='cargo')return humanScale;
 // A mule or an ox that stands by itself is drawn beside people: it takes their measure.
 return a.scale??(a.beasts?humanScale:1);
}

// North is -Z. Follow the solar declination through the game's 360-day
// farming year, which starts in March. Hold local solar time at mid-afternoon.
export const latitudeOf=world=>placeForWorld(world)?.lat??localSurvey(world)?.latitude??41.76;
export function solarDirection(world){
 const rad=Math.PI/180;
 const latitude=latitudeOf(world)*rad;
 const declination=23.44*rad*Math.sin(2*Math.PI*((world.day??0)-20)/360);
 const hour=35*rad;
 const meridian=Math.cos(declination)*Math.cos(hour);
 return [
  -Math.cos(declination)*Math.sin(hour),
  Math.sin(latitude)*Math.sin(declination)+Math.cos(latitude)*meridian,
  Math.sin(latitude)*meridian-Math.cos(latitude)*Math.sin(declination)
 ];
}

// Bound the render target by area as well as the device's hardware limit.
// Keep CSS coordinates intact for picking and landmark labels.
export function pixelDensity(width,height,dpr,mode,maxSize=8192){
 const [minimum,maximum,pixels]={
  poor:[.5,1,560000],spare:[.6,1,800000],lean:[.75,1.25,1300000],plain:[1,1.5,2100000],near:[1.25,2,2900000],
  high:[1.6,2.5,8300000],ultra:[2,3,9600000],map:[1.5,3,9000000]
 }[mode];
 return Math.min(Math.max(minimum,dpr||1),maximum,Math.sqrt(pixels/(width*height)),maxSize/Math.max(width,height));
}

// Keep the aspect ratio when taking a photograph. Rendering it once at print resolution
// avoids the cost of more framebuffer storage on every moving view.
export function printSize(width,height,maxSize,compact) {
 const long=compact?2160:4096,area=compact?3200000:9600000;
 const scale=Math.min(Math.min(long,maxSize)/Math.max(width,height),Math.sqrt(area/(width*height)));
 return {w:Math.max(1,Math.round(width*scale)),h:Math.max(1,Math.round(height*scale))};
}
