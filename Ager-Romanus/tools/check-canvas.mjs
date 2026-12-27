// Compare the actual Canvas path commands and animated actor starting
// positions against a previous checkout, without rasterization or browser IO.
import {Renderer} from '../src/renderer.js';
import {startCampaign} from '../src/new-campaign.js';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const prior=resolve(process.argv[2],'src/renderer.js');
const {Renderer:Old}=await import(pathToFileURL(prior));
class Trace{
 commands=[];
 moveTo(...p){this.commands.push(['move',...p]);}
 lineTo(...p){this.commands.push(['line',...p]);}
 quadraticCurveTo(...p){this.commands.push(['curve',...p]);}
 closePath(){this.commands.push(['close']);}
}
globalThis.Path2D=Trace;
function rebuild(renderer,world){
 const scene={world,definitions:world.content.buildings,scene:{}};
 renderer.prototype.rebuildScene.call(scene);
 return scene;
}
for(const [town,era] of [['cosa-218',1],['tarraco-218',0],['fregellae-209',0]]){
 const w=startCampaign(town,{seed:240,era});
 const a=rebuild(Old,w), b=rebuild(Renderer,w);
 for(const key of ['roads','waterTiles','sites','temples','worksites','stores','forum','gate','waterPath','standing','sceneSize']){
  assert.deepEqual(b[key],a[key],key);
 }
 assert.deepEqual(Array.from(b.gangs),ArrayBuffer.isView(a.gangs)?Array.from(a.gangs):a.gangs.flatMap(g=>[g.x,g.y,+g.along]));
 console.log(town,a.waterPath.commands.length,'shore commands and',b.gangs.length/3,'workers matched');
}
