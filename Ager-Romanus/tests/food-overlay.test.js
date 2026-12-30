import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/renderer.js';
import {Renderer as SceneRenderer} from '../src/scene-renderer.js';
function overlayColors(food,fertility=99,cohorts=[{count:250,food},{count:30,food}]) {
 const ctx={colors:[],beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){this.colors.push(this.fillStyle);}};
 const tiles=[{x:0,y:0,terrain:'grass',fertility,building:{type:'housing'}},{x:1,y:0,terrain:'grass',fertility,building:null}];
 Renderer.prototype.drawOverlay.call({overlay:'food',roads:[],world:{map:{tiles},cohorts}},ctx);
 return ctx.colors;
}
test('food overlay responds to actual household food stress, never soil fertility',()=>{
 const starving=overlayColors(0),secure=overlayColors(100);
 assert.notEqual(starving[0],secure[0],'Starvation and full access must not render identically');
 assert.equal(overlayColors(0,10)[0],starving[0],'Fertility cannot stand in for food access');
 assert.equal(starving[1],secure[1],'Vacant land cannot imply a resident food status');
 const rgb=starving[0].match(/[\d.]+/g).map(Number);
 assert.ok(rgb[0]>rgb[1],'Stressed housing is red rather than healthy green');
 assert.equal(overlayColors(0,99,[{count:3,food:0},{count:1,food:100}])[0],overlayColors(25)[0],'Average must be population-weighted');
 const empty=overlayColors(0,99,[]);
 assert.equal(empty[0],empty[1],'An empty settlement has no household food estimate');
});
test('the colours of a lens are hidden on foot, and come back with the map',()=>{
 const lens={visible:true},marker={visible:true},scene=Object.assign(Object.create(SceneRenderer.prototype),{ghost:marker,selection:marker,hoverRing:marker,overlayMesh:lens,photoMode:true,touch(){}});
 scene.walk={};scene.updateMarkers();assert.equal(lens.visible,false);
 scene.walk=null;scene.updateMarkers();assert.equal(lens.visible,true);
});
