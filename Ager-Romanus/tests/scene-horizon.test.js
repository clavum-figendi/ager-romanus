import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {seaSides,seaCuts,buildHorizon} from '../src/scene-horizon.js';
import {DEFAULT_LOOK} from '../src/place-look.js';

// A 48-parcel square: sea along the whole north side and the northern third of the east side, land elsewhere.
const map=(()=>{const n=48,tiles=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)tiles.push({id:y*n+x,x,y,terrain:y<6||(x>40&&y<16)?'water':'grass'});return {width:n,height:n,tiles};})();

test('the sea is read along stretches of each side, so a bay is open water only where it is water',()=>{
 const cuts=seaCuts(map);
 assert.deepEqual(seaSides(map),{n:true,s:false,w:false,e:false});
 assert.deepEqual(cuts.n,Array(12).fill(1));assert.deepEqual(cuts.s,Array(12).fill(0));
 assert.deepEqual(cuts.e,[1,1,1,1,0,0,0,0,0,0,0,0]);assert.deepEqual(cuts.w,[0,0,0,0,0,0,0,0,0,0,0,1],'the west side runs south to north');
});
test('the sea beyond the map faces the sky and lies only beyond water; haze is clear over it near the map and closed far out',()=>{
 const horizon=buildHorizon(map,DEFAULT_LOOK,new THREE.MeshBasicMaterial()),apron=horizon.group.getObjectByName('sea beyond the map'),haze=horizon.group.getObjectByName('mist');
 assert.ok(apron&&haze);
 const normal=apron.geometry.getAttribute('normal'),position=apron.geometry.getAttribute('position');
 for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.99,'a face of the apron looks down');
 // Beyond the north side (z < 0) and the northern part of the east side (x > 48); nothing beyond the south or the west.
 let north=0,east=0;for(let i=0;i<position.count;i++){const x=position.getX(i),z=position.getZ(i);if(z<-.5)north++;else if(x>48.5)east++;assert.ok(z<48.5,'no sea beyond the southern land');}
 assert.ok(north>0&&east>0);
 const at=haze.geometry.getAttribute('position'),colour=haze.geometry.getAttribute('color');
 const alpha=(test)=>{const out=[];for(let i=0;i<at.count;i++)if(test(at.getX(i),at.getZ(i)))out.push(colour.getW(i));return out;};
 const nearSea=alpha((x,z)=>z>-7&&z<-5&&x>10&&x<38),farSea=alpha((x,z)=>z<-60),nearLand=alpha((x,z)=>z>48.7&&z<49&&x>10&&x<38);
 assert.ok(nearSea.length&&nearSea.every(a=>a<.2),'open water just beyond a sea side');
 assert.ok(farSea.length&&farSea.every(a=>a>.99),'the sea is lost in haze before it ends');
 assert.ok(nearLand.length&&nearLand.every(a=>a>.99),'land dissolves at once');
 horizon.dispose();
});
