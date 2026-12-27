import test from 'node:test';
import assert from 'node:assert/strict';
import { project, unproject, pickTile, tileScreen, Renderer } from '../src/renderer.js';

test('isometric projection round-trips fractional coordinates through a panned, zoomed camera', () => {
  for (const zoom of [.23, .8, 1, 2.7]) {
    const camera = {x: 492, y: -83, zoom};
    for (const [x,y] of [[0,0],[13.5,12.5],[27,27],[-3.2,9.8]]) {
      const point = project(x,y,camera);
      const back = unproject(point.x,point.y,camera);
      assert.ok(Math.abs(back.x-x)<1e-9);
      assert.ok(Math.abs(back.y-y)<1e-9);
    }
  }
});

test('picking and tile centres use exact canvas-local coordinates, not nearest diamond', () => {
  const map={width:28,height:28,tiles:Array.from({length:784},(_,id)=>({id,x:id%28,y:Math.floor(id/28)}))};
  for (const camera of [{x:400,y:28,zoom:.45},{x:-190,y:220,zoom:2.6}]) {
    for (const id of [0,27,28,240,783]) {
      const p=tileScreen(id,map,camera);
      assert.equal(pickTile(p.x,p.y,map,camera),id);
    }
    const p=project(5.02,6.99,camera);
    assert.equal(pickTile(p.x,p.y,map,camera),6*28+5);
    const outside=project(-.01,4,camera);
    assert.equal(pickTile(outside.x,outside.y,map,camera),null);
    const edge=project(28,4,camera);
    assert.equal(pickTile(edge.x,edge.y,map,camera),null);
  }
  assert.equal(tileScreen(null,map,{x:0,y:0,zoom:1}),null);
  assert.equal(tileScreen(800,map,{x:0,y:0,zoom:1}),null);
});

test('default camera frames the settlement at a legible medium zoom; overview remains available', () => {
  const renderer=Object.create(Renderer.prototype);
  Object.assign(renderer,{width:1280,height:900,world:{map:{width:28,height:28,tiles:[]}}});
  renderer.resetCamera();
  assert.ok(renderer.camera.zoom>=.7,'settlement must not be postage-stamp sized');
  const center=project(14,14,renderer.camera);
  assert.ok(Math.abs(center.x-640)<90);
  assert.ok(Math.abs(center.y-450)<90);
});

test('zoom preserves the ground coordinate under its anchor and rejects invalid factors', () => {
  const renderer=Object.create(Renderer.prototype);
  renderer.camera={x:400,y:32,zoom:.8};
  const anchor={x:820,y:420},before=unproject(anchor.x,anchor.y,renderer.camera);
  renderer.zoomAt(1.7,anchor);
  const after=unproject(anchor.x,anchor.y,renderer.camera);
  assert.ok(Math.abs(before.x-after.x)<1e-9&&Math.abs(before.y-after.y)<1e-9);
  const snapshot=JSON.stringify(renderer.camera);
  for(const factor of [0,-1,NaN,Infinity])renderer.zoomAt(factor,anchor);
  assert.equal(JSON.stringify(renderer.camera),snapshot);
  renderer.zoomAt(9999,anchor);assert.equal(renderer.camera.zoom,2.8);
  renderer.zoomAt(.0001,anchor);assert.equal(renderer.camera.zoom,.2);
});

test('a new picture of the whole map is painted in slices beside the old one, and finished even while the town changes', () => {
  const made=[],canvas=()=>{const c={width:0,height:0,getContext:()=>({scale(){},translate(){}})};made.push(c);return c;},kept=globalThis.document;globalThis.document={createElement:canvas};
  try {
    const r=Object.create(Renderer.prototype);let steps=0;
    Object.assign(r,{scene:canvas(),sceneScale:1,sceneSize:[40,20],sceneOffset:{x:0,y:0},sceneVersion:1,overviewVersion:null,painting:null,*scenery(){for(let i=0;i<5;i++){steps++;yield;}}});
    r.paintOverview();assert.equal(steps,5);assert.equal(r.overviewVersion,1);assert.equal(r.scene.width,40);
    const old=r.scene;r.sceneVersion=2;r.paintOverview(0);assert.equal(r.overviewVersion,1);assert.equal(r.scene,old,'the old picture stays until the new one is done');assert.equal(old.width,40);
    r.sceneVersion=3;for(let i=0;i<5;i++)r.paintOverview(0);
    assert.equal(r.overviewVersion,2,'a change halfway does not start the work anew');assert.notEqual(r.scene,old);assert.equal(old.width,0,'and the old picture gives its memory back');assert.equal(made.length,3);
  } finally { globalThis.document=kept; }
});

test('while time runs a repainting is followed by a rest; at a standstill it follows every change at once', () => {
  const r=Object.create(Renderer.prototype);let painted=0;const paint=()=>{painted++;const end=performance.now()+4;while(performance.now()<end);};
  Object.assign(r,{restUntil:0,reducedMotion:false});r.repaint(paint);r.repaint(paint);assert.equal(painted,1);
  r.reducedMotion=true;r.repaint(paint);r.repaint(paint);assert.equal(painted,3);
});
