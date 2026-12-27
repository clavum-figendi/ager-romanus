import {weatherAt} from './scene-weather.js';
import {layerClasses,foodShare} from './landscape-engine.js';
import {hourTint} from './hour-tint.js';
import {patrol} from './street-business.js';
import {signals,network} from './signals.js';
import {pixelDensity,solarDirection,latitudeOf,ADULT_HEIGHT} from './scene-scale.js';
import {skyAt,romanHour,hourNote,DAY_SECONDS} from './roman-day.js';
import {createLamps,lampSites} from './scene-lamps.js';
import {createLighting,STILL} from './scene-lighting.js';
import {Pace} from './pace.js';
import {createCompany,COMPANY_REACH} from './street-company.js';
import {createWalk} from './scene-walk.js';
import {createInterior} from './scene-interior.js';
import {moonOf} from './moon.js';
import * as THREE from 'three';
import {createTurf} from './turf.js';
import {civicFrame} from './city-framing.js';
import {Renderer as CanvasRenderer} from './renderer.js';
import {nearTown} from './travellers.js';
import {feriaOn} from './house.js';
import {clamp,renderBudget,sceneSignature,terrainHeights,heightAt,placementHint,visualFor,snowDepth,skyOf} from './scene-model.js';
import {localCulture,localGround,lookFor} from './place-look.js';
import {buildHorizon} from './scene-horizon.js';
import {createMaterials,createGeometries} from './scene-materials.js';
import {buildLandscape} from './scene-architecture.js';
import {createActivity} from './scene-activity.js';
import {createBattlefield} from './scene-battle.js';
import {happenings,happeningsKey} from './happenings.js';
import {cityPicture} from './military-picture.js';
import {createArtResources} from './scene-art.js';
import {loadModels,modelsReady} from './art-models.js';

/** What of the landscape is drawn anew into every picture: the water, which has its own motion. */
const MOVING=/^terrain\/(water|sea)$/;
// One detached context, zero RAFs. Preview the same local model/atlas data as
// the interactive world; no runtime network artwork or substitute geometry.
let previewState=null;
// Soft vertical sky wash behind the orthographic map (presentation only).
function skyTexture(){
 if(typeof document==='undefined')return new THREE.Color('#bfcbbf');
 const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'#9fb7c4');grad.addColorStop(.55,'#cdd3bf');grad.addColorStop(1,'#d9cfae');g.fillStyle=grad;g.fillRect(0,0,4,256);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function createBuildingPreview(type,size=144,definitions=null){
 if(!modelsReady())return null;
 const visual=visualFor(type,definitions);size=Math.round(clamp(Number(size)||144,48,512));
 if(!previewState){
  const canvas=document.createElement('canvas');let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});}catch{return null;}
  renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);camera.position.set(3.2,3,3.5);camera.lookAt(.5,.62,.5);
  previewState={canvas,renderer,scene,camera,geometries:createGeometries('high'),materialSet:createMaterials('economy'),cache:new Map()};
  const state=previewState;state.art=createArtResources('economy',{onChange:()=>{if(previewState===state)state.cache.clear();}});
 }
 const p=previewState;if(!p.art.diagnostics().ready)return null;const key=`${type}/${visual}/${size}/${definitions?.[type]?.footprint ?? 1}`;if(p.cache.has(key))return p.cache.get(key);
 const map={width:1,height:1,tiles:[{id:0,x:0,y:0,terrain:visual==='farm'?'field':visual==='mine'||visual==='quarry'?'hill':'grass',owner:'public',road:visual==='road',building:{type,progress:100,level:1}}]},world={map,day:0};
 // The preview has one parcel. Keep the model centred on it even for two-by-two works.
 const previewDefinitions=definitions?.[type]?.footprint===2?{...definitions,[type]:{...definitions[type],footprint:1}}:definitions;
 const heights=terrainHeights(map);heights.fill(-.02);const landscape=buildLandscape(world,previewDefinitions,heights,p.geometries,p.materialSet.materials,'high',p.art);
 p.scene.add(landscape.group);if(p.canvas.width!==size||p.canvas.height!==size)p.renderer.setSize(size,size,false);
 let url;try{p.renderer.render(p.scene,p.camera);url=p.canvas.toDataURL('image/png');}finally{p.scene.remove(landscape.group);landscape.dispose();}
 p.cache.set(key,url);if(p.cache.size>128)p.cache.delete(p.cache.keys().next().value);return url;
}
export async function createBuildingPreviewAsync(type,size=144,definitions=null){await loadModels();createBuildingPreview(type,size,definitions);const p=previewState;if(!p)return null;await p.art.ready;if(previewState!==p)return null;return createBuildingPreview(type,size,definitions);}
export function disposeBuildingPreviews(){if(!previewState)return;const p=previewState;previewState=null;p.cache.clear();for(const g of Object.values(p.geometries))g.dispose();p.materialSet.dispose();p.art.dispose();p.renderer.dispose();p.renderer.forceContextLoss();}

function fallback(canvas,options,reason){
 const r=new CanvasRenderer(canvas,options);r.mode='canvas';r.fallbackReason=reason;r.quality='canvas';
 // The legacy fallback stays honestly labelled Canvas, not 3D.
 const destroy=r.destroy.bind(r),setReduced=r.setReducedMotion.bind(r);let reduced=false,paused=false,visible=true;
 // Preference, simulation pause and view visibility are independent inputs.
 const applyMotion=()=>setReduced(reduced||paused||!visible);
 r.setReducedMotion=v=>{reduced=!!v;applyMotion();};r.setActivity=({paused:p=false}={})=>{paused=!!p;applyMotion();};
 r.setVisible=v=>{r.visible=visible=!!v;applyMotion();};r.feedback=()=>{};r.touch=()=>{r.dirty=true;};
 const setWorld=r.setWorld.bind(r);r.setWorld=w=>{setWorld(w);r.military=w?.map?cityPicture(w,r.definitions,r.military):null;r.travellers=w?.map?nearTown(w,2):[];r.festival=w?.settlement?.realm?feriaOn(w,w.day)?.[2]??null:null;};
 r.focusTile=id=>{if(!Number.isSafeInteger(id)||!r.world?.map.tiles[id])return false;const p=r.screenForTile(id);r.camera.x+=r.width*.5-p.x;r.camera.y+=r.height*.5-p.y;r.dirty=true;return true;};
 r.focusCivic=()=>{if(!r.world)return;const f=civicFrame(r.world.map,r.width,r.height,r.definitions);r.camera.zoom=Math.min(2.8,r.height/(36*f.span));const p=r.screenForTile(Math.floor(f.center.z)*r.world.map.width+Math.floor(f.center.x));r.camera.x+=r.width*.5-p.x;r.camera.y+=r.height*.5-p.y;r.dirty=true;};
 r.diagnostics=()=>({mode:'canvas',fallbackReason:reason,destroyed:r.destroyed});r.destroy=()=>{disposeBuildingPreviews();destroy();};return r;
}
// The capability test opens the context the scene will actually use. Opening
// and losing a second one here makes some software drivers start twice.
function openContext(canvas,quality){
 try{return canvas.getContext('webgl2',{alpha:false,antialias:quality==='ultra',powerPreference:'high-performance'});}
 catch{return null;}
}

/** The light of the season: the sun's colour and strength, how high it stands, and the colour of sky and ground fill. */
const SEASON_LIGHT=[{sun:'#ffe4b0',power:1,lift:1.25,sky:'#dfe9f0',ground:'#6b6a40'},{sun:'#fff0c6',power:1.07,lift:1.6,sky:'#e7edee',ground:'#7a6c3e'},{sun:'#ffd79c',power:.95,lift:1.02,sky:'#dde4ea',ground:'#70603c'},{sun:'#f1e3cf',power:.84,lift:.8,sky:'#d6dfe8',ground:'#5f6048'}];
/** The sky of the day's weather: what is left of the sun, how much the cloud gives back, and the haze at the edge of the map. */
const WEATHER_LIGHT={fair:{sun:1,fill:1,cloud:null,mist:'#cfd5c4'},dry:{sun:1.06,fill:.95,cloud:null,mist:'#d8d3b8'},rain:{sun:.46,fill:1.34,cloud:'#cbd3d8',mist:'#b7bfbf'},storm:{sun:.34,fill:1.38,cloud:'#b6bfc6',mist:'#a2aaad'}};
/** Ground tints by climate (see BIOMES in renderer.js for the painted plan). */
const GROUND_TINTS={grass:{dry:'#dccf98',normal:'#d0d5a1',wet:'#bcd39a'},rock:{dry:'#dccba2',normal:'#d4c7a6',wet:'#c8c4a6'},earth:{dry:'#e2c99a',normal:'#ddc8a1',wet:'#cfbf9c'}};
export class Renderer{
 constructor(canvas,options={}){
  const context=options.graphics==='canvas'?null:openContext(canvas,options.quality);
  if(!context)return fallback(canvas,options,'WebGL 2 unavailable or Canvas requested');
  this.canvas=canvas;this.onSelect=options.onSelect||(()=>{});this.onUnit=options.onUnit||(()=>{});this.unit=null;this.onHover=options.onHover||(()=>{});this.mode='webgl';this.quality=options.quality==='low'?'low':'high';
  this.drift=new THREE.Vector2();this.world=null;this.definitions=null;this.overlay='none';this.customOverlay=null;this.tool=null;this.selected=null;this.hovered=null;this.reducedMotion=false;this.livingLight=false;this.walk=null;this.walker=null;this.striding=false;this.lookSense=-1;this.placementTest=null;this.indoor=null;this.interior=null;this.hourOverride=null;this.lightStart=.16;this.hourLight=null;this.lamps=null;this.visible=true;this.paused=false;this.speed=1;this.animationTime=0;this.destroyed=false;this.contextLost=false;this.dirty=true;this.listeners=[];this.rebuilds=0;this.retired=[];this.stale=false;this.restUntil=0;this.frames=0;this.renderSamples=[];
  this.width=1;this.height=1;this.yaw=Math.PI/4;this.pitch=.77;this.span=22;this.target=new THREE.Vector3();
  try{this.webgl=new THREE.WebGLRenderer({canvas,context});}catch(error){
   // Never request 2D on a canvas which may already own a WebGL context.
   const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);return fallback(replacement,options,error.message);
  }
  // Asking each shader for its errors makes the page wait for each in turn; a release has been drawn before.
  this.webgl.debug.checkShaderErrors=typeof AGER_RELEASE==='undefined';
  const gl=this.webgl.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';this.software=/swiftshader|llvmpipe|software/i.test(this.gpu);
  // Software rasterizers need a real pixel/shader budget, not more queued frames.
  this.budget=renderBudget(options.quality,this.software);
  this.pace=new Pace({gpu:this.gpu,quality:options.quality,software:this.software,level:options.level?.gpu===this.gpu?options.level.at:null,onChange:at=>{this.tune();this.resize();this.dirty=true;options.onLevel?.({gpu:this.gpu,at});}});this.resolution=options.quality==='ultra'?'ultra':null;this.webgl.outputColorSpace=THREE.SRGBColorSpace;this.webgl.toneMapping=THREE.ACESFilmicToneMapping;this.webgl.toneMappingExposure=this.budget==='economy'?1.08:1.02;
  this.lighting=createLighting(this.webgl);this.change=2;this.tune();
  this.scene=new THREE.Scene();this.scene.background=skyTexture();this.scene.fog=new THREE.Fog('#c9cfb8',108,187);
  this.camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,400);this.camera.layers.enable(STILL);this.raycaster=new THREE.Raycaster();this.raycaster.layers.enable(STILL);
  // Late-morning Mediterranean light: warm key, cool sky fill, olive-earth bounce.
  this.lightBase={hemi:this.budget==='economy'?2.3:1.55,sun:this.budget==='economy'?3.4:3.9};this.hemi=new THREE.HemisphereLight('#dfe9f0','#6b6440',this.lightBase.hemi);this.scene.add(this.hemi);this.sun=new THREE.DirectionalLight('#ffe0a8',this.lightBase.sun);this.scene.add(this.sun,this.sun.target);this.hemi.layers.enable(STILL);this.sun.layers.enable(STILL);
  this.overlayMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
  this.selectionMaterial=new THREE.LineBasicMaterial({color:'#fff0ac',depthTest:false,transparent:true,opacity:1});
  const points=[[-.48,0,-.48],[.48,0,-.48],[.48,0,.48],[-.48,0,.48],[-.48,0,-.48]].map(p=>new THREE.Vector3(...p));
  this.selection=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),this.selectionMaterial);this.selection.renderOrder=20;this.selection.visible=false;this.scene.add(this.selection);
  this.hoverMaterial=this.selectionMaterial.clone();this.hoverRing=new THREE.Line(this.selection.geometry,this.hoverMaterial);this.hoverRing.renderOrder=21;this.hoverRing.visible=false;this.scene.add(this.hoverRing);
  this.feedbackMaterial=new THREE.MeshBasicMaterial({color:'#fff0aa',transparent:true,opacity:.55,depthWrite:false,depthTest:false,side:THREE.DoubleSide});this.feedbackMesh=new THREE.Mesh(new THREE.RingGeometry(.4,.47,32),this.feedbackMaterial);this.feedbackMesh.rotation.x=-Math.PI/2;this.feedbackMesh.visible=false;this.feedbackMesh.renderOrder=25;this.scene.add(this.feedbackMesh);
  this.unitRing=new THREE.Mesh(new THREE.RingGeometry(.3,.36,40),this.feedbackMaterial.clone());this.unitRing.material.opacity=.9;this.unitRing.rotation.x=-Math.PI/2;this.unitRing.visible=false;this.unitRing.renderOrder=24;this.scene.add(this.unitRing);
  this.oldTouchAction=canvas.style.touchAction;canvas.style.touchAction='none';canvas.style.cursor='grab';
  const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);this.listeners.push([target,type,fn,opts]);};
  const local=e=>{const rect=canvas.getBoundingClientRect();return{x:e.clientX-rect.left,y:e.clientY-rect.top};};
  listen(canvas,'pointerdown',e=>{if(e.button!==0&&e.button!==2)return;const p=local(e);this.pointer={id:e.pointerId,start:p,last:p,dragged:false,orbit:e.button===2||(e.shiftKey&&!this.walk)};canvas.setPointerCapture?.(e.pointerId);});
  // On foot, both mouse buttons together walk ahead. A second button joins the first without a pointerdown of its own.
  const stride=e=>{const on=!!this.walk&&e.pointerType==='mouse'&&(e.buttons&3)===3;if(on!==this.striding){this.striding=on;this.walk?.key('forward',on);if(on&&this.pointer)this.pointer.dragged=true;}};
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])listen(canvas,type,stride);
  listen(canvas,'pointermove',e=>{
   const p=local(e),a=this.pointer;
   if(a&&a.id===e.pointerId){if(Math.hypot(p.x-a.start.x,p.y-a.start.y)>5)a.dragged=true;if(a.dragged){const dx=p.x-a.last.x,dy=p.y-a.last.y;if(this.walk)this.walk.look(dx*this.lookSense,dy*this.lookSense);else if(a.orbit){this.yaw-=dx*.006;this.pitch=clamp(this.pitch+dy*.004,.43,1.2);}else this.pan(dx,dy);this.updateCamera();}a.last=p;}
   if(!a?.dragged)this.updateHover(p);
  });
  const end=e=>{const a=this.pointer;if(!a||a.id!==e.pointerId)return;if(e.type==='pointerup'&&!a.dragged&&this.walk){if(!a.orbit){// On foot a click on a cart, a boat, a herd or a gang goes along with it; a click on the ground walks there.
    const p=local(e),unit=this.indoor?null:this.pickUnit(p);if(unit)this.selectUnit(unit.actor);else{this.selectUnit(null);this.walk.walkTo(p);}}}else if(!this.photoMode&&e.type==='pointerup'&&!a.dragged&&!a.orbit){const p=local(e),unit=this.tool?null:this.pickUnit(p);if(unit)this.selectUnit(unit.actor);else{this.selectUnit(null);const id=this.pick(p);this.setSelected(id);this.onSelect(id);}}if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);this.pointer=null;};
  listen(canvas,'pointerup',end);listen(canvas,'pointercancel',end);listen(canvas,'pointerleave',()=>{if(!this.pointer){this.hovered=null;this.onHover(null);this.updateMarkers();}});
  listen(canvas,'contextmenu',e=>e.preventDefault());listen(canvas,'wheel',e=>{e.preventDefault();if(this.walk){this.walk.raise(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-150,150)*.0035));return;}this.zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-150,150)*.002));},{passive:false});
  // Scoped to the focused canvas, so forms and application shortcuts are untouched.
  listen(canvas,'keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||this.walk)return;let handled=true;if(e.key.toLowerCase()==='q')this.yaw-=Math.PI/12;else if(e.key.toLowerCase()==='e')this.yaw+=Math.PI/12;else if(e.key==='ArrowLeft')this.pan(70,0);else if(e.key==='ArrowRight')this.pan(-70,0);else if(e.key==='ArrowUp')this.pan(0,70);else if(e.key==='ArrowDown')this.pan(0,-70);else handled=false;if(handled){e.preventDefault();this.updateCamera();}});
  listen(document,'visibilitychange',()=>{this.lastFrame=null;if(document.hidden){cancelAnimationFrame(this.raf);this.raf=null;}else this.dirty=true;});
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();this.contextLost=true;this.gpuFence=null;cancelAnimationFrame(this.raf);this.raf=null;});listen(canvas,'webglcontextrestored',()=>{this.contextLost=false;this.dirty=true;});
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);listen(window,'resize',()=>this.resize());this.resize();
  this.frame=t=>{
   this.raf=null;if(this.destroyed)return;const dt=this.lastFrame===null||this.lastFrame===undefined?0:Math.min(.05,(t-this.lastFrame)/1000);this.lastFrame=t;
   if(!this.visible||document.hidden||this.contextLost)return;
   const active=!this.reducedMotion&&!this.paused&&!!this.world;
   if(active){
    const elapsed=dt*Math.min(3,Math.sqrt(this.speed));this.animationTime+=elapsed;
    if(this.air){this.drift.x+=this.air.x*elapsed*.023;this.drift.y+=this.air.z*elapsed*.023;}
    this._dirty=true;
   }
   // On foot the walker moves on the wall clock, whether or not the calendar is running.
   const afoot=!!this.walk?.update(dt);if(afoot)this._dirty=true;
   // Stepping back over a threshold returns the walker to the street.
   if(this.indoor?.left){this.leaveInterior();this.onIndoor?.(null);}
   if(this.stale&&(this.paused||t>=this.restUntil))this.setWorld(this.world);
   if(this.lightPhase()!==null)this.applyLight();
   if(this.feedbackUntil){const f=(t-this.feedbackStart)/900;if(f>=1){this.feedbackMesh.visible=false;this.feedbackUntil=false;}else{this.feedbackMesh.scale.setScalar(1+f*.9);this.feedbackMaterial.opacity=(1-f)*.65;}this.touch();}
   // At most thirty pictures a second, and never so many that the page has no share of the chip. A still scene is drawn only when dirty.
   const free=this.gpuReady();// asked at every turn, or the wait below would be counted as the chip's own time
   if(free&&this.dirty&&(this.lastDraw===undefined||t-this.lastDraw>this.pace.rest(active||afoot))&&!this.compiling){if(this.activity){this.activity.night=this.hourLight?.night??0;this.activity.afoot=this.company?this.companyRound():null;this.activity.crafts=!!this.art?.house;this.activity.sight=this.walk&&!this.indoor?this.walk.sight(this.pace.at.sight):null;}this.activity?.update(this.animationTime,this.walk?this.walk.survey:this.camera);this.meet();this.battlefield?.update(dt*(this.battlefield.live?1:active?1:0),this.walk?this.walk.camera.position:this.target,this.walk?0:this.span);this.followUnit();this.materialSet.time.value=this.art.cityArt.time.value=this.animationTime;this.draw(t);}
   if(active||afoot||this.feedbackUntil||this.dirty)this.scheduleFrame();
  };
  Object.defineProperty(this,'dirty',{configurable:true,get:()=>this._dirty,set:value=>{this._dirty=!!value;if(value){this.change=2;this.scheduleFrame();}}});this.dirty=true;
 }
 /** Asks for a picture in which only figures or marks have changed (0), or the light and the season as well (1); `dirty` means the town itself. */
 touch(change=0){this.change=Math.max(this.change,change);this._dirty=true;this.scheduleFrame();}
 /** Sets the lighting to the level the chip can keep up with. Painted surfaces of the economy budget have no edges worth smoothing. */
 tune(){const at=this.pace.at;this.lighting.tune(at,this.budget==='economy'?0:Math.min(this.walk?at.afoot:at.samples,this.webgl.capabilities.maxSamples));}
 /** Paints the materials and fetches the models, once: behind the title page when it is idle, or when a campaign begins. */
 prepare(priority){return this.preparing??=loadModels(priority).then(()=>{if(!this.destroyed)this.furnish();}).catch(error=>{this.preparing=null;throw error;});}
 furnish(){
  if(this.materialSet)return;
  this.materialSet=createMaterials(this.budget,this.webgl);this.materials=this.materialSet.materials;this.geometries=createGeometries(this.budget==='high'?'high':'economy');
  this.setArt('italic',null);
  this.ghost=new THREE.Mesh(this.geometries.box,this.materials.ghost);this.ghost.scale.set(.7,.5,.65);this.ghost.visible=false;this.ghost.renderOrder=19;this.scene.add(this.ghost);
 }
 setArt(culture,ground){
  if(this.art?.culture===culture&&this.art?.country===ground)return;
  this.art?.dispose();
  this.art=createArtResources(this.budget,{culture,ground,forge:this.materialSet.forge,onChange:()=>{if(!this.destroyed){this.dirty=true;}}});
  this.artReady=this.art.ready;
 }
 scheduleFrame(){if(this.frame&&!this.raf&&!this.destroyed&&this.visible&&!document.hidden&&!this.contextLost)this.raf=requestAnimationFrame(this.frame);}
 resize(){if(this.destroyed||this.canvas.hidden)return;const r=this.canvas.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);// The canvas backing store is CSS size × pixel ratio; compare like with like or every call reallocates it.
  const ratio=pixelDensity(this.width,this.height,window.devicePixelRatio,this.resolution??this.pace.at[this.walk?'road':'density'],this.webgl.capabilities.maxTextureSize);
  const w=Math.floor(this.width*ratio),h=Math.floor(this.height*ratio);
  // Resizing clears the WebGL buffer. On a slow device retain the map
  // until the very frame that draws the street (and conversely).
  this.pendingSize=this.canvas.width!==w||this.canvas.height!==h?{w,h}:null;
  if(!this.frames)this.sizeBuffer();
  this.walk?.resize();this.updateCamera();}
 sizeBuffer(){if(!this.pendingSize)return;const {w,h}=this.pendingSize;this.pendingSize=null;this.webgl.setSize(w,h,false);}
 /** The widest useful view: the whole map on screen. Beyond it there is only haze. */
 fitSpan(){const m=this.world?.map;if(!m)return 128;const footprint=(m.width+m.height)*Math.SQRT1_2;return Math.max(footprint*Math.sin(this.pitch)+2,footprint/(this.width/this.height))*1.08;}
 updateCamera(){if(!this.camera)return;const aspect=this.width/this.height,m=this.world?.map;if(m){this.target.x=clamp(this.target.x,0,m.width);this.target.z=clamp(this.target.z,0,m.height);}this.camera.left=-this.span*aspect/2;this.camera.right=this.span*aspect/2;this.camera.top=this.span/2;this.camera.bottom=-this.span/2;const dist=100;this.camera.position.set(this.target.x+Math.sin(this.yaw)*Math.cos(this.pitch)*dist,this.target.y+Math.sin(this.pitch)*dist,this.target.z+Math.cos(this.yaw)*Math.cos(this.pitch)*dist);this.camera.lookAt(this.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();this.touch();}
 pan(dx,dy){const k=this.span/this.height;this.target.x-=dx*Math.cos(this.yaw)*k;this.target.z+=dx*Math.sin(this.yaw)*k;this.target.x-=dy*Math.sin(this.yaw)*k/Math.sin(this.pitch);this.target.z-=dy*Math.cos(this.yaw)*k/Math.sin(this.pitch);}
 /** Turns and tilts the view to the given angles (radians); the tilt keeps to the range a drag allows. */
 orbitTo(yaw,pitch){this.yaw=yaw;this.pitch=clamp(pitch,.43,1.2);this.updateCamera();}
 resetCamera(){if(!this.world)return;const m=this.world.map;this.target.set(m.width*.5,.12,m.height*.5);this.yaw=Math.PI/4;this.pitch=.77;this.span=this.fitSpan();this.updateCamera();}
 focusCivic(){if(!this.world)return;const f=civicFrame(this.world.map,this.width,this.height,this.definitions);this.target.set(f.center.x,this.ground(f.center.x,f.center.z)+.1,f.center.z);this.yaw=Math.PI/4;this.pitch=.67;this.span=this.width>900?f.span*.65:f.span*.88;this.updateCamera();}
 zoomBy(factor){if(!Number.isFinite(factor)||factor<=0)return;if(factor<1&&this.span>=this.fitSpan()-.001&&this.crossScale?.())return;this.span=clamp(this.span/factor,.85,Math.max(this.fitSpan(),this.span));this.updateCamera();}
 setWorld(world){
  if(this.destroyed)return;if(modelsReady())this.furnish();const same=this.world===world,old=this.mapDimensions,next=world?.map?`${world.map.width}/${world.map.height}`:null;this.world=world;this.air=world?.map?weatherAt(world):null;
  this.military=cityPicture(world,this.definitions,this.military);
  if(world?.battles)this.battlefield??=createBattlefield(this);
  const signature=sceneSignature(world,this.definitions),changed=signature!==this.signature||this.forceRebuild,start=performance.now();
  // While time runs, the town is drawn anew at most for a ninth of it: what changes meanwhile is shown together, a moment later.
  this.stale=changed&&same&&!this.forceRebuild&&!this.paused&&!!this.landscape&&start<this.restUntil;
  const rebuilding=changed&&!this.stale;
  if(rebuilding){this.signature=signature;this.forceRebuild=false;this.rebuild();const now=performance.now();this.restUntil=now+Math.min(2500,(now-start)*8);}else{this.activity?.setWorld?.(world,this.military);this.activity?.update(this.animationTime);}
  const posts=signals(world);
  const relay=posts.length?posts.map(e=>e.data.tile).join(',')+':'+network(world).live.map(t=>t.id).join(','):'';
  const activityKey=`${patrol(world).join(",")}/${(world?.herds||[]).map(h=>`${h.species}:${Math.min(88,h.count)}`).join(',')}/${(world?.fires||[]).map(f=>f.tile+':'+f.intensity).join(',')}/${(world?.festivalUntil??0)>(world?.day??0)}/${this.military.key}/${relay}/${this.world?.map?happeningsKey(world,this.definitions):''}`;
  if(this.world?.map&&activityKey!==this.activityKey){this.activityKey=activityKey;if(!rebuilding)this.rebuildActivity();}
  this.battlefield?.setWorld(world);
  if(old!==next){this.mapDimensions=next;this.resetCamera();if(!old&&next)this.compile();}
  if(this.world?.map){this.art?.setSeason?.(this.world.day,snowDepth(this.world));this.applyLight();}
  this.updateOverlay();this.updatePlanPreview();this.updateMarkers();if(rebuilding)this.dirty=true;else this.touch(world?.day===this.drawnDay?0:1);this.drawnDay=world?.day;
 }
 /** Has the first town's shaders made side by side where the driver can, and draws nothing until they are there, or for three seconds. */
 compile(){
  const done=()=>{this.compiling=false;this.dirty=true;};this.compiling=true;
  Promise.race([this.webgl.compileAsync(this.scene,this.camera),new Promise(resolve=>setTimeout(resolve,3000))]).then(done,done);
 }
 rebuild(){
  if(this.landscape){this.scene.remove(this.landscape.group);this.retire(this.landscape);this.landscape=null;}
  if(!this.world?.map){this.terrainMeshes=[];this.clearActivity();return;}
  this.setArt(localCulture(this.world.geography),localGround(this.world.geography));
  this.heights=terrainHeights(this.world.map,this.world.geography);this.art?.setSeason?.(this.world.day,snowDepth(this.world));
  // The place's own colours: soil, rock, water and leaf, and what its houses are built of.
  const look=this.look=lookFor(this.world.geography);this.art?.setLook?.(look,this.world.geography);
  for(const set of [this.materials,this.art?.materials])for(const [name,m] of Object.entries(set??{})){const kind=name==='crag'||name==='hewn'||name==='rock'?'stone':/^(plaster|roof|stone)/.exec(name)?.[1],colour=m?.color??m?.uniforms?.tint?.value;if(!kind||!colour?.isColor)continue;m.userData.placeBase??=colour.clone();colour.copy(m.userData.placeBase).multiply(new THREE.Color(...look.tints[kind]));}
  for(const [name,tone] of [['sea',look.sea],['water',look.fresh]]){const m=this.materials[name],colour=m?.color??m?.uniforms?.tint?.value;if(colour?.isColor){m.userData.placeBase??=colour.clone();colour.copy(m.userData.placeBase).multiply(new THREE.Color(...tone));}}
  // The country's climate colours its ground: tawny in the dry south, deep green in the wet north.
  for(const [name,tints] of Object.entries(GROUND_TINTS))this.materials[name]?.uniforms?.tint?.value.set(tints[this.world.options?.climate]??tints.normal).multiply(new THREE.Color(...look.land));this.landscape=buildLandscape(this.world,this.definitions,this.heights,this.geometries,this.materials,this.quality,this.art,{softwareBatching:this.software&&this.budget==='economy'});this.scene.add(this.landscape.group);this.terrainMeshes=this.landscape.group.children.filter(o=>o.name.startsWith('terrain/'));this.rebuilds++;
  this.retire(this.turf);this.turf=null;
  if(this.materialSet.forge?.value&&this.quality!=='low'){this.turf=createTurf(this.world.map,this.heights,this.art.ground,{time:this.materialSet.time,reach:globalThis.matchMedia?.('(pointer:coarse)').matches?1.25:1.9,crops:new Map((this.world.logistics?.crops??[]).map(c=>[c.estate,c.crop]))});this.landscape.group.add(this.turf.mesh);}
  const {width:w,height:h}=this.world.map;this.sun.target.position.set(w/2,0,h/2);this.lightKey=null;this.applyLight();
  this.retire(this.lamps);this.lamps=createLamps(lampSites(this.world,this.definitions,this.heights));
  if(this.horizon){this.scene.remove(this.horizon.group);this.retire(this.horizon);}this.horizon=buildHorizon(this.world.map,look,this.art?.materials.sea??this.materials.sea);this.horizon.setMist(this.mistColor);this.scene.add(this.horizon.group);this.rebuildActivity();
 }
 /** Sun and sky follow the season and the day's weather: a high white summer sun, a low pale winter one, grey light under rain. */
 applyLight(){
  const map=this.world?.map;if(!map)return;const season=Math.floor((((Number(this.world.day)||0)%360)+360)%360/90),weather=this.air?.sky??skyOf(this.world),phase=this.lightPhase(),key=`${season}/${weather}/${map.width}/${map.height}/${Math.floor((this.world.day??0)/5)}${phase===null?'':'/'+Math.round(phase*2400)+'/'+(this.world.day??0)}`;
  if(key===this.lightKey)return;this.lightKey=key;const s=SEASON_LIGHT[season],sky=WEATHER_LIGHT[weather],size=Math.max(map.width,map.height);
  this.sun.color.set(sky.cloud??s.sun);this.sun.intensity=this.lightBase.sun*s.power*sky.sun;this.hemi.color.set(sky.cloud??s.sky);this.hemi.groundColor.set(s.ground);this.hemi.intensity=this.lightBase.hemi*sky.fill*(sky.cloud?1:2-s.power);
  // The living day: the sun crosses the sky for this latitude and date, reddens at the horizon and gives way to the moon.
  const hour=phase===null?null:skyAt(latitudeOf(this.world),this.world.day,phase,moonOf(this.world));
  if(hour){
   this.sun.color.multiply(new THREE.Color(...hour.sunColor));this.sun.intensity*=hour.sunPower;this.hemi.intensity*=hour.fill;this.hemi.color.multiply(new THREE.Color(...hour.fillColor));
   this.hourLight={grade:hour.grade,night:hour.night,lamps:hour.lamps,cloudiness:({fair:.5,dry:.24}[weather]??0)*hour.clouds};
  }else this.hourLight=null;
  // The painted surfaces of the economy budget are lit by the grade alone, as its houses are.
  if(hour&&this.budget!=='economy')hourTint.value.setRGB(...hour.fillColor).multiplyScalar(hour.fill);else hourTint.value.setRGB(1,1,1);
  const direction=new THREE.Vector3(...(hour?hour.direction:solarDirection(this.world)));
  this.sun.position.copy(this.sun.target.position).addScaledVector(direction,size);
  for(const set of [this.materials,this.art.materials])for(const material of Object.values(set)){
   material.uniforms?.sunDirection?.value.copy(direction);
  }
  this.mistColor=sky.mist;this.horizon?.setMist(sky.mist);this.scene.fog.color.set(sky.mist);
  this.touch(1);
 }
 screenFor(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.eye);if(this.walk&&v.z>1)return{x:-1e6,y:-1e6};return{x:(v.x+1)/2*this.width,y:(1-v.y)/2*this.height};}
 /** Selects a moving figure (boat, cart, herd, townsperson); null clears it. Reports its facts. */
 trackGrain(){
  const cart=this.activity?.actors.find(a=>a.journey?.grain);
  if(!cart)return false;
  this.selectUnit(cart);this.lastStep=null;this.tracking=true;this.followUnit();return true;
 }
 selectUnit(actor){this.tracking=false;this.unit=actor??null;this.unitRing.visible=!!actor&&!this.walk;if(actor){this.selected=null;this.updateMarkers();}this.onUnit(this.unitInfo());this.touch();}
 /** Screen positions of visible figures by kind, for tests and tours. */
 unitScreens(kind){return(this.activity?.actors??[]).filter(a=>a.kind===kind&&a.visible!==false&&a.matrix).map(a=>({traffic:a.traffic??null,...this.screenFor(a.matrix.elements[12],a.matrix.elements[13]+(a.kind==='boat'?.15:a.kind==='merchant'?.3:ADULT_HEIGHT/2),a.matrix.elements[14])}));}
 unitInfo(){return this.unit&&this.unit.visible!==false?this.activity?.describe?.(this.unit)??null:null;}
 followUnit(){const a=this.unit;if(!a)return;if(a.visible===false||!a.matrix){this.unitRing.visible=false;return;}const e=a.matrix.elements;this.unitRing.visible=!this.photoMode&&!this.walk;this.unitRing.position.set(e[12],e[13]+.03,e[14]);if(this.tracking&&!this.walk){
   this.focusPoint(e[12],e[14],7);
   const info=this.unitInfo(),step=info?.title+Math.floor((a.progress??0)*20);
   if(info&&step!==this.lastStep){this.lastStep=step;this.onUnit(info);}
  }
  this.unitRing.scale.setScalar(a.kind==='boat'?1.6:a.kind==='merchant'?1.2:.56);}
 clearActivity(){if(this.unit){this.unit=null;this.unitRing.visible=false;this.onUnit(null);}if(this.activity){this.scene.remove(this.activity.group);this.retire(this.activity);this.activity=null;}}
 /**
  * Lets go of a part of the scene once its successor has been drawn. Disposed of before, the last user of a shader would take
  * the shader along, and the chip's driver would compile it again for the successor, with the page waiting.
  */
 retire(part){if(!part)return;this.retired.push(part);if(this.retired.length>12)this.retired.shift().dispose();}
 /** Where, and how far round, people are shown as bodies and not as figures: about the walker, or about the middle of a close view. */
 companyRound(){
  if(this.quality==='low'||this.indoor)return null;
  if(this.walk)return{x:this.walk.camera.position.x,z:this.walk.camera.position.z,reach:Math.min(COMPANY_REACH,this.pace.at.street)};
  return this.budget==='high'&&this.span<this.pace.at.bodies?{x:this.target.x,z:this.target.z,reach:2+this.span*Math.max(1,.62*this.width/this.height)}:null;
 }
 closeFigures(){return this.quality!=='low'&&(!!this.walk||this.span<this.pace.at.figures);}
 rebuildActivity(){this.smokes=this.world?.map?happenings(this.world,this.definitions).find(h=>h.scene==='horizon')?.ways:null;const resume=this.tracking&&this.unit?.journey?.grain;this.detailedFigures=this.closeFigures();this.clearActivity();if(!this.world?.map)return;this.activity=createActivity(this.world,this.definitions,this.heights,this.geometries,this.materials,this.budget==='economy'?'low':this.quality,this.military,this.detailedFigures,this.art,this.held??null,this.landscape?.stalls);this.activity.update(this.animationTime,this.camera);this.scene.add(this.activity.group);if(resume)this.trackGrain();}
 /** While a scene is played in the town, nothing else of its size goes on at that parcel. */
 hold(tile){if(this.held===tile)return;this.held=tile;if(this.world?.map)this.rebuildActivity();}
 setDefinitions(definitions){this.definitions=definitions;this.forceRebuild=true;if(this.world)this.setWorld(this.world);}
 setOverlay(name){this.overlay=['ownership','food','access','resources','density'].includes(name)?name:'none';this.customOverlay=null;this.updateOverlay();}
 setCustomOverlay(cells){if(cells!==null&&(!Array.isArray(cells)||cells.length>16384||cells.some(c=>!Number.isSafeInteger(c.id)||!/^#[a-fA-F0-9]{6}$/.test(c.color))))throw new Error('Invalid extension overlay');this.customOverlay=cells===null?null:cells.map(c=>({id:c.id,color:c.color}));this.updateOverlay();}
 updateOverlay(){
  if(this.overlayMesh){this.scene.remove(this.overlayMesh);this.overlayMesh.dispose();this.overlayMesh=null;}
  if(!this.world?.map)return;
  const map=this.world.map,cells=[],mode=this.overlay;
  if(mode&&mode!=='none'){
   const colors={
    ownership:['#5ea9af','#dc995c','#ac8fcb'],
    resources:['#b5bea1','#429560','#a292c5',null,'#e7c55d','#529fb4'],
    density:['#67a597','#e3bb67','#df8353'],
    access:['#61b29a','#e1c16b','#be7864']
   };
   if(mode==='food'){
    const f=foodShare(this.world);
    colors.food=[null,f===null?null:new THREE.Color().lerpColors(new THREE.Color('#d55e00'),new THREE.Color('#2a7fba'),f)];
   }
   const palette=colors[mode],classes=layerClasses(map,mode,false,this.definitions);
   for(let i=0;i<map.tiles.length;i++){
    const c=palette[classes[i]];
    if(c)cells.push({t:map.tiles[i],c});
   }
  }
  for(const c of this.customOverlay||[]){const t=map.tiles[c.id];if(t)cells.push({t,c:c.color});}
  if(cells.length){const mesh=new THREE.InstancedMesh(this.geometries.box,this.overlayMaterial,cells.length),d=new THREE.Object3D();for(let i=0;i<cells.length;i++){const {t,c}=cells[i];d.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.035,t.y+.5);d.scale.set(.95,.012,.95);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,c instanceof THREE.Color?c:new THREE.Color(c));}mesh.renderOrder=10;mesh.frustumCulled=false;this.scene.add(mesh);this.overlayMesh=mesh;}
  this.touch();
 }
 getViewContext(){if(this.walk){const at=this.walk.info(),a=at.heading;return {center:{x:at.x,z:at.z},span:9,right:{x:-Math.cos(a),z:Math.sin(a)},mapWidth:this.world?.map.width||0,mapHeight:this.world?.map.height||0,afoot:true};}return {center:{x:this.target.x,z:this.target.z},span:this.span,right:{x:Math.cos(this.yaw),z:-Math.sin(this.yaw)},mapWidth:this.world?.map.width||0,mapHeight:this.world?.map.height||0};}
 setPlanPreview(cells){if(cells!==null&&(!Array.isArray(cells)||cells.length>256||cells.some(c=>!Number.isSafeInteger(c.id)||c.id<0||typeof c.valid!=='boolean')))throw new Error('Invalid plan preview');this.planPreview=cells===null?null:cells.map(({id,valid})=>({id,valid}));this.updatePlanPreview();}
 updatePlanPreview(){if(this.planMesh){this.scene.remove(this.planMesh);this.planMesh.dispose();this.planMesh=null;}if(!this.world?.map)return;const cells=(this.planPreview||[]).filter(c=>this.world.map.tiles[c.id]);if(cells.length){const mesh=new THREE.InstancedMesh(this.geometries.box,this.overlayMaterial,cells.length),d=new THREE.Object3D();cells.forEach((c,i)=>{const t=this.world.map.tiles[c.id];d.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.07,t.y+.5);d.scale.set(.88,.016,.88);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,new THREE.Color(c.valid?'#7bdaa3':'#e36a51'));});mesh.renderOrder=15;this.scene.add(mesh);this.planMesh=mesh;}this.touch();}
 ground(x,z){return this.world?.map&&this.heights?heightAt(x,z,this.world.map,this.heights):0;}
 setTool(type){this.tool=type??null;this.canvas.style.cursor=this.tool?'crosshair':'grab';this.updateMarkers();}
 setSelected(id){this.selected=id??null;this.updateMarkers();}
 setReducedMotion(value){this.reducedMotion=!!value;this.lastFrame=null;this.lightKey=null;this.applyLight();this.dirty=true;}
 /** The living day turns the light through the Roman hours; off (or with reduced motion) the town keeps its classic afternoon. */
 setLivingLight(value){this.livingLight=!!value;this.lightKey=null;this.applyLight();this.dirty=true;}
 /** Holds the light at a phase of the day (0 sunrise, 0.8 sunset, then night), for photographs; null lets it turn again. */
 setHour(phase){this.hourOverride=Number.isFinite(phase)?((phase%1)+1)%1:null;this.lightKey=null;this.applyLight();this.dirty=true;}
 /** The phase of the turning light, or null under the classic afternoon. */
 lightPhase(){if(this.hourOverride!==null)return this.hourOverride;if(!this.livingLight||this.reducedMotion)return null;return (this.lightStart+this.animationTime/DAY_SECONDS)%1;}
 /** The Roman hour now showing, for the header: null under the classic afternoon. */
 hourInfo(){const phase=this.lightPhase();if(phase===null||!this.world)return null;const lat=latitudeOf(this.world);return{phase,...romanHour(lat,this.world.day,phase),note:hourNote(lat,this.world.day,phase)};}
 setVisible(value){this.visible=!!value;this.sent=null;this.lastFrame=null;if(this.visible)this.dirty=true;else{cancelAnimationFrame(this.raf);this.raf=null;}}
 setActivity({paused=false,speed=1}={}){speed=Number.isFinite(speed)?clamp(speed,0,80):1;if(this.paused===!!paused&&this.speed===speed)return;this.paused=!!paused;this.speed=speed;this.lastFrame=null;this.touch();}
 /** The camera the picture is drawn through: the walker's eyes on foot, else the map's. */
 get eye(){return this.walk?this.walk.camera:this.camera;}
 /**
  * Steps down into the town at eye level (scene-walk.js). `at` may name a parcel point {x,z,heading}; without one the
  * walker is set down in the street by the forum. Returns false where there is no town to stand in.
  */
 enterWalk(at=null){if(this.destroyed||!this.world?.map)return false;this.walker??=createWalk(this);if(!this.walker.enter(at))return false;this.walk=this.walker;this.walkSeen=null;this.selectUnit(null);this.updateMarkers();this.canvas.style.cursor='crosshair';this.lastFrame=null;this.resize();this.dirty=true;return true;}
 /** Returns to the map, looking down on the place the walker stood. */
 /** Bodies for the people near the eye, made the first time anybody is seen from close by. */
 meet(){
  const round=this.companyRound();
  if(!round){if(this.company)this.company.group.visible=false;return;}
  const home=this.world?.geography?.placeId;if(this.company&&(this.companyArt!==this.art||this.companyHome!==home)){this.company.dispose();this.company=null;}
  if(!this.company){this.companyArt=this.art;this.companyHome=home;this.company=createCompany(this.scene,this.budget!=='economy',120,{world:this.world,art:this.art});this.touch();return;}
  this.company.group.visible=true;
  // From the map a face is made out only when the view is brought right down to the street.
  if(this.activity)this.company.update(this.activity.actors,this.walk?this.walk.camera.position:this.span<4?this.target:this.camera.position,this.animationTime);
 }
 leaveWalk(){if(!this.walk)return;this.leaveInterior();const at=this.walk.info();if(this.unit)this.selectUnit(null);this.walk.leave();this.walk=null;this.resize();this.landscape?.updateView?.(this.camera,null,this.pace.at);this.target.set(at.x,this.ground(at.x,at.z),at.z);this.updateCamera();this.updateMarkers();this.canvas.style.cursor=this.tool?'crosshair':'grab';this.dirty=true;}
 /** Movement keys of the walk: forward, back, left, right, turn-left, turn-right, run. */
 walkKey(name,down){this.walk?.key(name,down);}
 /** Sets the walker's place and gaze directly, for tours and tests. */
 walkPose(to){return this.walk?.pose(to)??null;}
 /** Where the walker stands and looks, or null on the map. */
 walkInfo(){if(!this.walk)return null;if(this.indoor)return{...this.indoor.info(),following:null};const with_=this.unitInfo();return{...this.walk.info(),seen:this.walkSeen?{title:this.walkSeen.title,text:this.walkSeen.text}:null,following:with_?{title:with_.title,text:with_.text,fairSlot:with_.fairSlot}:null};}
 /**
  * Goes in at a door (scene-interior.js): `plan` is the interior of a parcel (interior-plan.js). Only from the street.
  * While inside, the interior stands in for the walker, so the same keys, drags and strip serve.
  */
 enterInterior(plan){if(this.destroyed||!this.walk||this.indoor||!plan)return false;const at=this.walker.info();this.interior??=createInterior(this);if(this.unit)this.selectUnit(null);if(!this.interior.enter(plan,at))return false;this.indoor=this.interior;this.walk=this.interior;this.walkSeen=null;this.lastFrame=null;this.dirty=true;return true;}
 /** Back out into the street, facing away from the door that was entered. */
 leaveInterior(){if(!this.indoor)return false;const turned=this.indoor.info().heading;this.indoor.leave();this.indoor=null;this.walk=this.walker;this.walker.pose({heading:turned});this.lastFrame=null;this.dirty=true;return true;}
 /** Brings the people of the interior being walked up to a new list (interior-plan.js). */
 interiorPeople(list,wayOut){this.indoor?.people(list,wayOut);}
 /** The interior being walked, or null in the street and on the map. */
 interiorInfo(){return this.indoor?{...this.indoor.info().indoors,plan:this.indoor.plan}:null;}
 /** Photo mode hides selection, hover, placement ghost and the unit ring. */
 drawPicture(){
  if(this.destroyed||this.contextLost)throw new Error('View unavailable');
  if(this.walk)this.walk.draw();else this.lighting.draw(this,2,true);
 }
 /** The client's own ruling on a parcel for the work in hand; without one the marker falls back to the plain hint. */
 setPlacementTest(test){this.placementTest=test;}
 setPhotoMode(value){this.photoMode=!!value;this.updateMarkers();if(this.photoMode)this.unitRing.visible=false;this.dirty=true;}
 feedback({type='build',tile,ok=true}={}){const t=this.world?.map.tiles[tile];if(!t)return;this.feedbackMesh.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.06,t.y+.5);this.feedbackMaterial.color.set(ok?'#ffe49a':'#ea795a');this.feedbackStart=performance.now();this.feedbackUntil=true;this.feedbackMesh.visible=true;this.touch();}
 updateMarkers(){
  if(!this.ghost)return;
  if(this.photoMode||this.walk){this.selection.visible=this.hoverRing.visible=this.ghost.visible=false;this.touch();return;}
  for(const [marker,id]of [[this.selection,this.selected],[this.hoverRing,this.hovered]]){const t=this.world?.map.tiles[id];marker.visible=!!t;if(t)marker.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.06,t.y+.5);}
  const t=this.world?.map.tiles[this.hovered],eligible=t&&this.tool?this.placementTest?.(t.id)??placementHint(t,this.tool,this.world.map,this.definitions)==='eligible':true;this.hoverMaterial.color.set(this.tool?(eligible?'#bfe59e':'#ed8066'):'#fff4c7');this.ghost.visible=!!(t&&this.tool&&eligible);
  if(this.ghost.visible){this.ghost.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.27,t.y+.5);this.ghost.scale.set(.7,this.tool==='road'?.04:.5,.65);}this.touch();
 }
 // At close range a canopy or the wares beneath it are a much larger
 // target than a person's head. Limit these hits to the stall itself so
 // the rest of the parcel remains available for inspection.
 counterHit(p){
  if(!this.landscape?.stalls?.size||this.tool||this.indoor||!this.activity)return null;
  this.raycaster.setFromCamera(new THREE.Vector2(p.x/this.width*2-1,1-p.y/this.height*2),this.eye);
  const ray=this.raycaster.ray,hit=new THREE.Vector3(),box=new THREE.Box3();
  let best=null,near=this.walk?3.5:Infinity;
  for(const [id,site] of this.landscape.stalls){
   const {slot,x,z,turn}=site,side=Math.abs(Math.sin(turn))>.5;
   const hx=side?.194:.37,hz=side?.37:.194,y=this.ground(x,z);
   box.min.set(x-hx,y+.055,z-hz);box.max.set(x+hx,y+.354,z+hz);
   if(!ray.intersectBox(box,hit))continue;
   const gap=hit.distanceTo(ray.origin),actor=this.activity.merchants[slot];
   if(gap<near&&actor&&!actor.asleep&&actor.visible!==false){best={id,actor,info:this.activity.describe(actor)};near=gap;}
  }
  return best;
 }
 pickUnit(p){return this.counterHit(p)??this.activity?.pick?.(p,(x,y,z)=>this.screenFor(x,y,z));}
 pick(p){if(!this.world?.map||!this.terrainMeshes?.length)return null;this.raycaster.setFromCamera(new THREE.Vector2(p.x/this.width*2-1,1-p.y/this.height*2),this.eye);const hit=this.raycaster.intersectObjects(this.terrainMeshes,false)[0];if(!hit)return null;const x=Math.floor(hit.point.x),z=Math.floor(hit.point.z),m=this.world.map;return x>=0&&z>=0&&x<m.width&&z<m.height?m.tiles[z*m.width+x]?.id??null:null;}
 updateHover(p){if(this.indoor){this.indoor.hover(p);return;}if(this.walk){// On foot, whoever the pointer rests on is named in the strip (cart, boat, herd, builders: the figures the map can select).
   const seen=this.pickUnit(p)?.info??null;if(seen?.title!==this.walkSeen?.title){this.walkSeen=seen;this.dirty=true;}}
  const counter=this.walk?null:this.counterHit(p),id=counter?.id??this.pick(p);
  if(id!==this.hovered||this.hoverOffer!==counter?.info){this.hovered=id;this.hoverOffer=counter?.info;this.updateMarkers();this.onHover(id);}}
 landmarkExtents(){return (this.landscape?.landmarkBounds||[]).map(({id,visual,bounds})=>{const points=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).project(this.eye);points.push({x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2});}const left=Math.min(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y));return {id,visual,left,top,width:Math.max(...points.map(p=>p.x))-left,height:Math.max(...points.map(p=>p.y))-top,parcelBounds:{minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z}};});}
 screenForPoint(x,z){if(!this.world?.map)return null;const v=new THREE.Vector3(x,this.ground(x,z),z).project(this.eye);return{x:(v.x+1)/2*this.width,y:(1-v.y)/2*this.height};}
 screenForTile(id){const t=this.world?.map.tiles[id];return t?this.screenForPoint(t.x+.5,t.y+.5):null;}
 /** The view from the map as four numbers and a point, to go somewhere and come back. */
 view(){return{x:this.target.x,z:this.target.z,span:this.span,yaw:this.yaw,pitch:this.pitch};}
 setView({x,z,span,yaw,pitch}){if(!this.world?.map)return false;this.target.set(x,this.ground(x,z),z);Object.assign(this,{span,yaw,pitch});this.updateCamera();return true;}
 focusPoint(x,z,span=24){if(!this.world?.map)return false;this.target.set(x,this.ground(x,z),z);this.span=Math.min(this.span,span);this.updateCamera();return true;}
 focusTile(id){const t=Number.isSafeInteger(id)?this.world?.map.tiles[id]:null;return !!t&&this.focusPoint(t.x+.5,t.y+.5);}
 /** Whether the chip has finished the last picture; the first to find it so tells the pace how long it took. */
 gpuReady(){if(!this.gpuFence)return true;const gl=this.webgl.getContext(),status=gl.clientWaitSync(this.gpuFence,0,0);if(status===gl.TIMEOUT_EXPIRED)return false;gl.deleteSync(this.gpuFence);this.gpuFence=null;if(this.sent){
   const now=performance.now(),took=now-this.sent.at;
   // Include the upload in the cost of a new town. Cap the delay so a
   // slow first shader compile cannot hide construction for minutes.
   if(this.sent.anew)this.restUntil=Math.max(this.restUntil,now+Math.min(2500,took*10));
   if(!this.indoor)this.pace.done(took,this.sent.town);
   this.sent=null;
  }
  return true;}
 /** A picture of the whole town is rare and its cost decides the level: look for its end more often than the screen does. */
 watch(){if(!this.destroyed&&this.gpuFence&&!this.contextLost&&!this.gpuReady())setTimeout(()=>this.watch(),4);}
 /** Fine grass and corn stand round (x, z), or nowhere; the coarser tufts of the open country give place to them. */
 standGrass(x,z){if(!this.turf)return;this.turf.follow(x,z);this.art.materials.flora.uniforms.clearing.value.set(x??0,z,x===null?0:this.turf.reach*.8);}
 draw(time=performance.now()){if(this.destroyed||this.contextLost||!this.gpuReady())return;this.sizeBuffer();const start=performance.now();if(!this.walk){this.landscape?.updateView?.(this.camera,null,this.pace.at);const close=this.span<3.6;this.standGrass(close?this.target.x:null,this.target.z);}
  if(this.activity&&this.closeFigures()!==this.detailedFigures){
   // The population and its order are independent of mesh detail. Retain
   // the selected actor across the switch without dispatching a deselection.
   const index=this.activity.actors.indexOf(this.unit);
   this.unit=null;
   this.rebuildActivity();
   this.unit=this.activity.actors[index]??null;
   this.followUnit();
  }
  this.tune();
  let town=true,owed=false;
  if(this.walk||this.change===2||this.lighting.stale(this.camera))for(const o of this.landscape?.group.children??[])o.traverse(part=>part.layers.set(MOVING.test(part.name)?0:STILL));
  if(this.walk)this.sceneStats=this.walk.draw();
  else{
   // Paused, nothing else will ask for the light of a new day.
   ({stats:this.sceneStats,town,owed}=this.lighting.draw(this,this.change===1&&(this.paused||this.reducedMotion)?2:this.change));
  }
  const gl=this.webgl.getContext();this.gpuFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();this.renderSamples.push(performance.now()-start);if(this.renderSamples.length>120)this.renderSamples.shift();this.frames++;this.lastDraw=time;this._dirty=false;if(town)this.change=0;this.sent={at:start,town,anew:this.rebuilds!==this.shown};this.shown=this.rebuilds;if(town||this.paused||this.reducedMotion)this.watch();if(owed)this.touch();for(const part of this.retired.splice(0))part.dispose();}
 diagnostics(){const samples=[...this.renderSamples].sort((a,b)=>a-b);return{artReady:this.art?.diagnostics().ready||false,hour:this.hourInfo()?.label??null,lamps:this.lamps?.count??0,art:this.art?.diagnostics(),artCounts:{...this.landscape?.artCounts},planCells:this.planPreview?.length||0,light:this.lightKey,sun:this.sun.intensity,horizon:this.horizon?{sea:this.horizon.sea,features:this.horizon.features}:null,relief:this.heights?Math.max(...this.heights):0,mode:this.mode,quality:this.quality,budget:this.budget,gpu:this.gpu,level:this.pace.level,kept:this.pace.at.kept,latency:[this.pace.pictures.at(-1),this.pace.towns.at(-1)].map(ms=>Math.round(ms??0)),towns:this.lighting.towns,gpuFramesInFlight:this.gpuFence?1:0,bufferWidth:this.canvas.width,bufferHeight:this.canvas.height,width:this.width,height:this.height,mapWidth:this.world?.map.width,mapHeight:this.world?.map.height,rebuilds:this.rebuilds,frames:this.frames,drawCalls:this.sceneStats?.calls??0,triangles:this.sceneStats?.triangles??0,geometries:this.webgl.info.memory.geometries,textures:this.webgl.info.memory.textures,animationTime:this.animationTime,visualCounts:this.landscape?.visualCounts||{},actors:this.activity?.counts||{},cpuFrameMedianMs:samples[Math.floor(samples.length*.5)]||0,cpuFrameP95Ms:samples[Math.floor(samples.length*.95)]||0,destroyed:this.destroyed,contextLost:this.contextLost};}
 destroy({loseContext=false}={}){if(this.destroyed)return;this.destroyed=true;this.walk=null;this.indoor=null;this.interior?.dispose();this.interior=null;this.turf?.dispose();this.turf=null;this.company?.dispose();this.company=null;this.battlefield?.dispose();this.battlefield=null;this.walker?.dispose();this.walker=null;this.lamps?.dispose();this.lamps=null;this.scene.background?.dispose?.();this.unitRing.geometry.dispose();this.unitRing.material.dispose();cancelAnimationFrame(this.raf);this.raf=null;this.resizeObserver.disconnect();for(const [target,type,fn,opts]of this.listeners)target.removeEventListener(type,fn,opts);this.listeners=[];this.landscape?.dispose();this.art?.dispose();disposeBuildingPreviews();this.clearActivity();for(const part of this.retired.splice(0))part.dispose();this.overlayMesh?.dispose();this.planMesh?.dispose();this.horizon?.dispose();this.overlayMaterial.dispose();this.selection.geometry.dispose();this.selectionMaterial.dispose();this.hoverMaterial.dispose();this.feedbackMesh.geometry.dispose();this.feedbackMaterial.dispose();for(const g of Object.values(this.geometries))g.dispose();this.materialSet.dispose();if(this.gpuFence)this.webgl.getContext().deleteSync(this.gpuFence);this.gpuFence=null;this.lighting.dispose();this.webgl.dispose();if(loseContext)this.webgl.forceContextLoss();this.canvas.style.touchAction=this.oldTouchAction;this.canvas.style.cursor='';this.world=null;}
}