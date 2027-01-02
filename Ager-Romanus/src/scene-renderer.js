import {feastNow, VOTED} from './feasts.js';
import {weatherAt} from './scene-weather.js';
import {layerClasses,foodShare} from './landscape-engine.js';
import {byDay,hourTint,sunDirection} from './hour-tint.js';
import {patrol} from './street-business.js';
import {signals,network} from './signals.js';
import {pixelDensity,printSize,solarDirection,latitudeOf,ADULT_HEIGHT} from './scene-scale.js';
import {skyAt,romanHour,hourNote,DAY_SECONDS} from './roman-day.js';
import {createLamps,lampSites} from './scene-lamps.js';
import {createAir,falling} from './scene-air.js';
import {Rig,FOV,FARTHEST,distanceFor,naturalPitch} from './camera-rig.js';
import {loadLandform,shapeLand} from './landform.js';
import {buildCountry,drawnGround,namedWays,outerRoads} from './country-land.js';
import {roadLines,roadNear} from './roman-roads.js';
import {countryLife} from './country-life.js';
import {countryVillages} from './country-villages.js';
import {namesOf} from './land-names.js';
import {Pace,chipName} from './pace.js';
import {createCompany,COMPANY_REACH} from './street-company.js';
import {wearWeather} from './local-weather.js';
import {createWalk} from './scene-walk.js';
import {createInterior} from './scene-interior.js';
import {moonOf} from './moon.js';
import * as THREE from 'three';
import {createTurf} from './turf.js';
import {civicFrame} from './city-framing.js';
import {Renderer as CanvasRenderer} from './renderer.js';
import {nearTown} from './travellers.js';
import {clamp,isNarrow,renderBudget,sceneSignature,terrainHeights,placementHint,visualFor,snowDepth,skyOf} from './scene-model.js';
import {localCulture,localGround,lookFor} from './place-look.js';
import {createMaterials,createGeometries,farGeometries,paintGrain} from './scene-materials.js';
import {buildLandscape,landscapeSteps} from './scene-architecture.js';
import {surfacesDrawn} from './portrait-mesh.js';
import {complete,inTurns} from './scene-preparation.js';
import {createActivity} from './scene-activity.js';
import {createBattlefield} from './scene-battle.js';
import {happenings,happeningsKey} from './happenings.js';
import {cityPicture} from './military-picture.js';
import {createArtResources} from './scene-art.js';
import {loadModels,modelsReady} from './art-models.js';
import {candid} from './candid.js';

/** Sets `camera` where a view of the rig ({x,z,span,yaw,pitch,sx,sy}) has it, over the land whose height is `level(x,z)`; `target` receives the point looked at. */
function aim(camera,r,width,height,level,target=new THREE.Vector3()){
 const distance=distanceFor(r.span),flat=Math.cos(r.pitch)*distance;
 target.set(r.x,Math.max(0,level(r.x,r.z)),r.z);
 camera.position.set(r.x+Math.sin(r.yaw)*flat,target.y+Math.sin(r.pitch)*distance,r.z+Math.cos(r.yaw)*flat);
 // A hill between the eye and the town lifts the eye over it.
 camera.position.y=Math.max(camera.position.y,Math.max(0,level(camera.position.x,camera.position.z))+Math.min(1.2,.12+distance*.05));
 camera.lookAt(target);camera.aspect=width/height;camera.near=clamp(distance*.05,.025,3);camera.top=r.span/2;camera.right=camera.top*camera.aspect;
 if(r.sx||r.sy)camera.setViewOffset(width,height,r.sx*width,r.sy*height,width,height);else if(camera.view?.enabled)camera.clearViewOffset();
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
// One detached context, zero RAFs. Preview the same local model/atlas data as
// the interactive world; no runtime network artwork or substitute geometry.
let previewState=null;
const previewKey=(type,size,definitions)=>`${type}/${visualFor(type,definitions)}/${size}/${definitions?.[type]?.footprint ?? 1}`;
/** The renderer whose town the shared numbers describe: the light of the hour (hour-tint.js) and the rock of the place (forge.js) belong to all renderers together, and a second one shows a town that is visited (visit-street.js). */
let reigning=null;
/** A finished miniature only. Looking up a card must never create a context or wait for the GPU. */
export const cachedBuildingPreview=(type,size,definitions)=>previewState?.cache.get(previewKey(type,size,definitions))??null;
export function createBuildingPreview(type,size=144,definitions=null){
 if(!modelsReady()||!candid())return null;
 const visual=visualFor(type,definitions);size=Math.round(clamp(Number(size)||144,48,512));
 if(!previewState){
  const canvas=document.createElement('canvas');let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});}catch{return null;}
  renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  canvas.addEventListener('webglcontextlost',()=>{if(previewState?.canvas===canvas)previewState=null;});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);camera.position.set(3.2,3,3.5);camera.lookAt(.5,.62,.5);
  previewState={canvas,renderer,scene,camera,geometries:createGeometries('high'),materialSet:createMaterials('economy'),cache:new Map()};
  const state=previewState;state.art=createArtResources('economy',{onChange:()=>{if(previewState===state)state.cache.clear();}});
 }
 const p=previewState;if(!p.drawn||!p.art.diagnostics().ready)return null;const key=previewKey(type,size,definitions);if(p.cache.has(key))return p.cache.get(key);
 const map={width:1,height:1,tiles:[{id:0,x:0,y:0,terrain:visual==='farm'?'field':visual==='mine'||visual==='quarry'?'hill':'grass',owner:'public',road:visual==='road',building:{type,progress:100,level:1}}]},world={map,day:0};
 // The preview has one parcel. Keep the model centred on it even for two-by-two works.
 const previewDefinitions=definitions?.[type]?.footprint===2?{...definitions,[type]:{...definitions[type],footprint:1}}:definitions;
 const heights=terrainHeights(map);heights.fill(-.02);const landscape=buildLandscape(world,previewDefinitions,heights,p.geometries,p.materialSet.materials,'high',p.art);
 p.scene.add(landscape.group);if(p.canvas.width!==size||p.canvas.height!==size)p.renderer.setSize(size,size,false);
 let url;try{byDay(()=>p.renderer.render(p.scene,p.camera));url=p.canvas.toDataURL('image/png');}finally{p.scene.remove(landscape.group);landscape.dispose();}
 p.cache.set(key,url);if(p.cache.size>128)p.cache.delete(p.cache.keys().next().value);return url;
}
export async function createBuildingPreviewAsync(type,size=144,definitions=null){await loadModels();createBuildingPreview(type,size,definitions);const p=previewState;if(!p)return null;await Promise.all([p.art.ready,surfacesDrawn()]);if(previewState!==p)return null;p.drawn=true;return createBuildingPreview(type,size,definitions);}
export function disposeBuildingPreviews(){if(!previewState)return;const p=previewState;previewState=null;p.cache.clear();for(const g of Object.values(p.geometries))g.dispose();p.materialSet.dispose();p.art.dispose();p.renderer.dispose();p.renderer.forceContextLoss();}

function fallback(canvas,options,reason){
 const r=new CanvasRenderer(canvas,options);r.mode='canvas';r.fallbackReason=reason;r.quality='canvas';
 // The legacy fallback stays honestly labelled Canvas, not 3D.
 const destroy=r.destroy.bind(r),setReduced=r.setReducedMotion.bind(r);let reduced=false,paused=false,visible=true;
 // Preference, simulation pause and view visibility are independent inputs.
 const applyMotion=()=>setReduced(reduced||paused||!visible);
 r.setReducedMotion=v=>{reduced=!!v;applyMotion();};r.setActivity=({paused:p=false}={})=>{paused=!!p;applyMotion();};
 r.setVisible=v=>{r.visible=visible=!!v;applyMotion();};r.feedback=()=>{};r.touch=()=>{r.dirty=true;};
 const setWorld=r.setWorld.bind(r);r.setWorld=w=>{
  setWorld(w);r.military=w?.map?cityPicture(w,r.definitions,r.military):null;r.travellers=w?.map?nearTown(w,2):[];
  const feast=w?.options&&feastNow(w);
  r.festival=VOTED.has(feast?.name)?feast.name:null;
 };
 r.focusTile=id=>{if(!Number.isSafeInteger(id)||!r.world?.map.tiles[id])return false;const p=r.screenForTile(id);r.camera.x+=r.width*.5-p.x;r.camera.y+=r.height*.5-p.y;r.dirty=true;return true;};
 r.focusCivic=()=>{if(!r.world)return;const f=civicFrame(r.world.map,r.width,r.height,r.definitions);r.camera.zoom=Math.min(2.8,r.height/(36*f.span));const p=r.screenForTile(Math.floor(f.center.z)*r.world.map.width+Math.floor(f.center.x));r.camera.x+=r.width*.5-p.x;r.camera.y+=r.height*.5-p.y;r.dirty=true;};
 r.diagnostics=()=>({mode:'canvas',fallbackReason:reason,destroyed:r.destroyed});r.destroy=()=>{disposeBuildingPreviews();destroy();};return r;
}
/** Whether the browser had to draw without a graphics chip; how it names itself then does not always say so. */
let unaided=false;
/**
 * The context the scene will use, opened once: to open another only to ask makes some software drivers start twice. A browser
 * without the use of a chip refuses at first and obliges when it is asked again. What is put on the canvas is one finished
 * picture, so that the canvas itself needs neither depth nor smoothing.
 */
function openContext(canvas){
 const wish={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'};
 try{const aided=canvas.getContext('webgl2',{...wish,failIfMajorPerformanceCaveat:true});if(aided)return aided;const plain=canvas.getContext('webgl2',wish);unaided=!!plain;return plain;}
 catch{return null;}
}

/** The light of the season: the sun's colour and strength, how high it stands, and the colour of sky and ground fill. */
const SEASON_LIGHT=[{sun:'#ffe4b0',power:1,lift:1.25,sky:'#dfe9f0',ground:'#6b6a40'},{sun:'#fff0c6',power:1.07,lift:1.6,sky:'#e7edee',ground:'#7a6c3e'},{sun:'#ffd79c',power:.95,lift:1.02,sky:'#dde4ea',ground:'#70603c'},{sun:'#f1e3cf',power:.84,lift:.8,sky:'#d6dfe8',ground:'#5f6048'}];
/** The sky of the day's weather: what is left of the sun, how much the cloud gives back, and the haze at the edge of the map. */
const WEATHER_LIGHT={fair:{sun:1,fill:1,cloud:null,mist:'#cfd5c4'},dry:{sun:1.06,fill:.95,cloud:null,mist:'#d8d3b8'},rain:{sun:.46,fill:1.34,cloud:'#cbd3d8',mist:'#b7bfbf'},storm:{sun:.34,fill:1.38,cloud:'#b6bfc6',mist:'#a2aaad'}};
/** Strength of sun and sky over a scene that is lit, and over one where most is painted. */
const DAYLIGHT={sun:3.9,sky:1.55},PAINTED={sun:3.4,sky:2.3};
/** The light of a season under a day's weather, at an hour of the living day, from `toward`. */
function lightOf(strength,season,weather,hour,toward){
 const s=SEASON_LIGHT[season],air=WEATHER_LIGHT[weather],light={sun:new THREE.Color(air.cloud??s.sun),power:strength.sun*s.power*air.sun,toward,sky:new THREE.Color(air.cloud??s.sky),fill:strength.sky*air.fill*(air.cloud?1:2-s.power)};
 if(hour){light.sun.multiply(new THREE.Color(...hour.sunColor));light.power*=hour.sunPower;light.sky.multiply(new THREE.Color(...hour.fillColor));light.fill*=hour.fill;}
 return light;
}
/** How bright a light is, and how bright that of a fine spring afternoon on open ground. */
const brightness=([r,g,b])=>.2126*r+.7152*g+.0722*b,SPRING=3.2;
/** What paint shows of a sun that stands `toward`: it knows only its height, and falls little with it. */
const onPaint=toward=>falling({toward},true)[0];
/** The light for what is lit among painted things: that of a fine afternoon whatever the hour, and falling with the sun as little as paint does. */
function besidePaint(season,toward,afternoon){
 const [now,fine]=[toward,afternoon].map(at=>{const light=lightOf(PAINTED,season,'fair',null,at);return{...light,part:onPaint(at)/brightness(falling(light))};}),even=now.part/fine.part;
 return{...now,power:now.power*even,fill:now.fill*even};
}
/** Ground tints by climate (see BIOMES in renderer.js for the painted plan). */
const GROUND_TINTS={grass:{dry:'#dccf98',normal:'#d0d5a1',wet:'#bcd39a'},rock:{dry:'#dccba2',normal:'#d4c7a6',wet:'#c8c4a6'},earth:{dry:'#e2c99a',normal:'#ddc8a1',wet:'#cfbf9c'}};
export class Renderer{
 constructor(canvas,options={}){
  const context=options.graphics==='canvas'?null:openContext(canvas);
  if(!context)return fallback(canvas,options,'WebGL 2 unavailable or Canvas requested');
  this.canvas=canvas;this.onContext=options.onContext||(()=>{});this.onSelect=options.onSelect||(()=>{});this.onUnit=options.onUnit||(()=>{});this.unit=null;this.onHover=options.onHover||(()=>{});this.mode='webgl';this.quality=options.quality==='low'?'low':'high';
  this.drift=new THREE.Vector2();this.world=null;this.definitions=null;this.overlay='none';this.customOverlay=null;this.tool=null;this.selected=null;this.hovered=null;this.reducedMotion=false;this.livingLight=false;this.brightness=1;this.walk=null;this.walker=null;this.striding=false;this.lookSense=-1;this.placementTest=null;this.indoor=null;this.interior=null;this.hourOverride=null;this.lightStart=.16;this.hourLight=null;this.lamps=null;this.visible=true;this.paused=false;this.speed=1;this.animationTime=0;this.destroyed=false;this.contextLost=false;this.dirty=true;this.listeners=[];this.rebuilds=0;this.retired=[];this.stale=false;this.restUntil=0;this.frames=0;this.renderSamples=[];
  this.width=1;this.height=1;this.rig=new Rig();this.target=new THREE.Vector3();this.fingers=new Map();
  try{this.webgl=new THREE.WebGLRenderer({canvas,context});}catch(error){
   // Never request 2D on a canvas which may already own a WebGL context.
   const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);return fallback(replacement,options,error.message);
  }
  // Asking each shader for its errors makes the page wait for each in turn; a release has been drawn before.
  this.webgl.debug.checkShaderErrors=typeof AGER_RELEASE==='undefined';
  const gl=this.webgl.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';this.software=/swiftshader|llvmpipe|software/i.test(this.gpu)||unaided;
  // Software rasterizers need a real pixel/shader budget, not more queued frames.
  const {software}=this,serial=!gl.getExtension('KHR_parallel_shader_compile')&&!!globalThis.matchMedia?.('(pointer:coarse)').matches;
  this.budget=renderBudget(options.quality,{software,serial,narrow:isNarrow(this.webgl.capabilities)});
  this.pace=new Pace({gpu:this.gpu,quality:options.quality,software,serial,level:options.level?.gpu===chipName(this.gpu)?options.level.at:null,onChange:at=>{this.tune();this.resize();this.dirty=true;options.onLevel?.({gpu:chipName(this.gpu),at});}});this.resolution=options.quality==='ultra'?'ultra':null;this.webgl.outputColorSpace=THREE.SRGBColorSpace;this.webgl.toneMapping=THREE.ACESFilmicToneMapping;this.webgl.toneMappingExposure=this.budget==='economy'?1.08:1.02;
  this.lighting=createAir(this.webgl);this.change=2;this.lively=false;this.tune();
  this.scene=new THREE.Scene();
  this.camera=new THREE.PerspectiveCamera(FOV,1,.1,3600);
  // Late-morning Mediterranean light: warm key, cool sky fill, olive-earth bounce.
  this.hemi=new THREE.HemisphereLight('#dfe9f0','#6b6440',DAYLIGHT.sky);this.scene.add(this.hemi);this.sun=new THREE.DirectionalLight('#ffe0a8',DAYLIGHT.sun);this.scene.add(this.sun,this.sun.target);this.hemi.layers.enableAll();this.sun.layers.enableAll();
  this.overlayMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
  this.selectionMaterial=new THREE.LineBasicMaterial({color:'#fff0ac',depthTest:false,transparent:true,opacity:1});
  const points=[[-.48,0,-.48],[.48,0,-.48],[.48,0,.48],[-.48,0,.48],[-.48,0,-.48]].map(p=>new THREE.Vector3(...p));
  this.selection=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),this.selectionMaterial);this.selection.renderOrder=20;this.selection.visible=false;this.scene.add(this.selection);
  this.hoverMaterial=this.selectionMaterial.clone();this.hoverRing=new THREE.Line(this.selection.geometry,this.hoverMaterial);this.hoverRing.renderOrder=21;this.hoverRing.visible=false;this.scene.add(this.hoverRing);
  this.feedbackMaterial=new THREE.MeshBasicMaterial({color:'#fff0aa',transparent:true,opacity:.55,depthWrite:false,depthTest:false,side:THREE.DoubleSide});this.feedbackMesh=new THREE.Mesh(new THREE.RingGeometry(.4,.47,32),this.feedbackMaterial);this.feedbackMesh.rotation.x=-Math.PI/2;this.feedbackMesh.visible=false;this.feedbackMesh.renderOrder=25;this.scene.add(this.feedbackMesh);
  this.unitRing=new THREE.Mesh(new THREE.RingGeometry(.3,.36,40),this.feedbackMaterial.clone());this.unitRing.material.opacity=.9;this.unitRing.rotation.x=-Math.PI/2;this.unitRing.visible=false;this.unitRing.renderOrder=24;this.scene.add(this.unitRing);
  this.oldTouchAction=canvas.style.touchAction;canvas.style.touchAction='none';canvas.style.cursor='grab';
  const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);this.listeners.push([target,type,fn,opts]);};
  // Under a finger the canvas stays where it is: it is not asked for its place at every step, for which the page would be laid out anew.
  let rect;const local=e=>{if(!this.pointer||!rect)rect=canvas.getBoundingClientRect();return{x:e.clientX-rect.left,y:e.clientY-rect.top};};
  listen(canvas,'pointerdown',e=>{if(e.button!==0&&e.button!==2)return;const p=local(e);this.rig.halt();
   if(e.pointerType==='touch'){this.fingers.set(e.pointerId,p);if(this.fingers.size===2){this.pinch=this.grip();if(this.pointer)this.pointer.dragged=true;canvas.setPointerCapture?.(e.pointerId);return;}}
   this.pointer={id:e.pointerId,start:p,last:p,dragged:false,orbit:e.button===2||(e.shiftKey&&!this.walk),speed:[0,0],at:performance.now()};canvas.setPointerCapture?.(e.pointerId);});
  // On foot, both mouse buttons together walk ahead. A second button joins the first without a pointerdown of its own.
  const stride=e=>{const on=!!this.walk&&e.pointerType==='mouse'&&(e.buttons&3)===3;if(on!==this.striding){this.striding=on;this.walk?.key('forward',on);if(on&&this.pointer)this.pointer.dragged=true;}};
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])listen(canvas,type,stride);
  listen(canvas,'pointermove',e=>{
   const p=local(e),a=this.pointer;
   if(this.fingers.has(e.pointerId))this.fingers.set(e.pointerId,p);
   if(this.fingers.size===2){this.squeeze();return;}
   if(a&&a.id===e.pointerId){if(Math.hypot(p.x-a.start.x,p.y-a.start.y)>5)a.dragged=true;if(a.dragged){const dx=p.x-a.last.x,dy=p.y-a.last.y,now=performance.now(),dt=Math.max(1,now-a.at)/1000;a.at=now;
     if(this.walk)this.walk.look(dx*this.lookSense,dy*this.lookSense);
     else if(a.orbit)this.rig.turnBy(-dx*.006,dy*.004);
     else{this.drag(a.last,p);const k=Math.min(1,dt*18);a.speed=[a.speed[0]+(dx/this.height/dt-a.speed[0])*k,a.speed[1]+(dy/this.height/dt-a.speed[1])*k];}
     this.updateCamera();}a.last=p;}
   if(!a?.dragged)this.updateHover(p);
  });
  const end=e=>{this.fingers.delete(e.pointerId);if(this.fingers.size<2)this.pinch=null;const a=this.pointer;if(!a||a.id!==e.pointerId)return;if(e.type==='pointerup'&&a.dragged&&!a.orbit&&!this.walk&&!this.fingers.size&&performance.now()-a.at<60&&!this.reducedMotion){this.rig.fling(...a.speed);this.scheduleFrame();}if(e.type==='pointerup'&&!a.dragged&&this.walk){if(!a.orbit){// On foot a click on a cart, a boat, a herd or a gang goes along with it; a click on the ground walks there.
    const p=local(e),unit=this.indoor?null:this.pickUnit(p);if(unit)this.selectUnit(unit.actor);else{this.selectUnit(null);this.walk.walkTo(p);}}}else if(!this.photoMode&&e.type==='pointerup'&&!a.dragged&&!a.orbit){const p=local(e),unit=this.tool?null:this.pickUnit(p);if(unit)this.selectUnit(unit.actor);else{this.selectUnit(null);const id=this.pick(p);this.setSelected(id);this.onSelect(id);}}if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);this.pointer=null;};
  listen(canvas,'pointerup',end);listen(canvas,'pointercancel',end);listen(canvas,'pointerleave',()=>{if(!this.pointer){this.hovered=null;this.onHover(null);this.updateMarkers();}});
  listen(canvas,'contextmenu',e=>e.preventDefault());listen(canvas,'wheel',e=>{e.preventDefault();if(this.walk){this.walk.raise(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-150,150)*.0035));return;}this.zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-150,150)*.0026),local(e));},{passive:false});
  // Scoped to the focused canvas, so forms and application shortcuts are untouched.
  listen(canvas,'keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||this.walk)return;let handled=true;if(e.key.toLowerCase()==='q')this.rig.fly({yaw:this.yaw-Math.PI/8},.35);else if(e.key.toLowerCase()==='e')this.rig.fly({yaw:this.yaw+Math.PI/8},.35);else if(e.key==='ArrowLeft')this.pan(70,0);else if(e.key==='ArrowRight')this.pan(-70,0);else if(e.key==='ArrowUp')this.pan(0,70);else if(e.key==='ArrowDown')this.pan(0,-70);else handled=false;if(handled){e.preventDefault();this.updateCamera();}});
  listen(document,'visibilitychange',()=>{this.lastFrame=null;if(document.hidden){cancelAnimationFrame(this.raf);this.raf=null;}else{this.dirty=true;if(this.contextLost)this.awaitContext();}});
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();this.contextLost=true;this.gpuFence=null;this.compiling=null;this.lightingReady=null;cancelAnimationFrame(this.raf);this.raf=null;this.awaitContext();});listen(canvas,'webglcontextrestored',()=>this.restore());
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);listen(window,'resize',()=>this.resize());this.resize();
  // Start the shared lighting passes as the title opens. Without a flush
  // a hidden canvas can hold all these jobs until the town is submitted.
  this.prime();gl.flush();
  this.frame=t=>{
   this.raf=null;if(this.destroyed)return;const passed=this.lastFrame===null||this.lastFrame===undefined?0:(t-this.lastFrame)/1000,dt=Math.min(.05,passed);this.lastFrame=t;
   if(!this.visible||!this.world||document.hidden||this.contextLost)return;
   const active=this.lively=!this.reducedMotion&&!this.paused;
   if(active){
    const elapsed=dt*Math.min(3,Math.sqrt(this.speed));this.animationTime+=elapsed;
    if(this.air){this.drift.x+=this.air.x*elapsed*.023;this.drift.y+=this.air.z*elapsed*.023;}
    this._dirty=true;
   }
   // The eye keeps to the clock on the wall, or a slow chip would make every journey a long one.
   const gliding=!this.walk&&!!this.world&&this.rig.update(Math.min(.3,passed));if(gliding)this.updateCamera();
   // On foot the walker moves on the wall clock, whether or not the calendar is running.
   const afoot=!!this.walk?.update(dt);if(afoot)this._dirty=true;
   // Hysteresis keeps rapid key taps and drags from reallocating every frame.
   if(this.walk&&(afoot||this.pointer?.dragged))this.lastStride=t;
   const moving=!!this.walk&&!this.photoMode&&t-this.lastStride<240;
   if(this.streetBusy&&!moving)this._dirty=true;
   // Stepping back over a threshold returns the walker to the street.
   if(this.indoor?.left){this.leaveInterior();this.onIndoor?.(null);}
   if(this.stale&&(this.paused||t>=this.restUntil))this.setWorld(this.world);
   // The hour is reckoned for the pictures that are drawn; where none is due, it may ask for one.
   const live=this.lightPhase()!==null;if(live&&!this._dirty)this.applyLight();
   if(this.feedbackUntil){const f=(t-this.feedbackStart)/900;if(f>=1){this.feedbackMesh.visible=false;this.feedbackUntil=false;}else{this.feedbackMesh.scale.setScalar(1+f*.9);this.feedbackMaterial.opacity=(1-f)*.65;}this.touch();}
   // Keep the map cadence when idle and indoors. Never submit two frames together.
   const free=this.gpuReady();// asked at every turn, or the wait below would be counted as the chip's own time
   const delay=this.pace.rest(active||afoot,gliding||moving&&!this.indoor||this.pointer?.dragged||this.fingers.size>1);
   if(free&&this.dirty&&(this.lastDraw===undefined||t-this.lastDraw>delay)&&!this.compiling){
    if(moving!==!!this.streetBusy&&this.software&&this.resolution!=='ultra'&&this.quality!=='low'){this.streetBusy=moving;this.resize();}
    if(live)this.applyLight();this.life?.update(this.animationTime,this.world,this.hourLight?.night);
    this.meet();this.battlefield?.update(dt*(this.battlefield.live?1:active?1:0),this.walk?this.walk.camera.position:this.target,this.walk?0:this.span);this.followUnit();this.materialSet.time.value=this.art.cityArt.time.value=this.animationTime;this.draw(t,true);}
   if(active||afoot||gliding||this.streetBusy||this.feedbackUntil||this.dirty)this.scheduleFrame();
  };
  Object.defineProperty(this,'dirty',{configurable:true,get:()=>this._dirty,set:value=>{this._dirty=!!value;if(value){this.change=2;this.scheduleFrame();}}});this.dirty=true;
 }
 /** Asks for a picture in which only figures or marks have changed (0), or the light and the season as well (1); `dirty` means the town itself. */
 touch(change=0){this.change=Math.max(this.change,change);this._dirty=true;this.scheduleFrame();}
 /** Sets the lighting to the level the chip can keep up with. Painted surfaces of the economy budget have no edges worth smoothing. */
 tune(){const at=this.pace.at;this.lighting.tune(at,this.budget==='economy'?0:Math.min(this.walk?at.afoot:at.samples,this.webgl.capabilities.maxSamples));}
 /** Paints the materials and fetches the models, once: behind the title page when it is idle, or when a campaign begins. */
 prepare(priority){
  if(this.preparing||this.destroyed)return this.preparing;
  this.prime();
  const grain=inTurns(paintGrain(this.budget),()=>!this.materialSet&&!this.destroyed);
  return this.preparing=Promise.all([loadModels(priority),grain]).then(()=>{if(!this.destroyed)this.furnish();}).catch(error=>{this.preparing=null;throw error;});
 }
 prime(){return this.lightingReady??=this.lighting.prime(this.camera).catch(()=>{});}
 /**
  * A phone takes the chip from a page that lies behind another app, and gives it back when the page is seen again. Three.js then
  * sends once more all that the page holds; what was painted on the chip alone is painted here anew, and so is a town in work.
  */
 restore(){
  this.contextLost=false;clearTimeout(this.missing);this.lighting.restore();this.materialSet?.restore();
  if(this.renewing){this.renewing=null;this.signature=null;this.stale=true;}
  this.prime();this.dirty=true;this.onContext(true);
 }
 /** A chip that stays away for some seconds while the page is seen does not come back to it: only a fresh page gets another. */
 awaitContext(){clearTimeout(this.missing);this.missing=setTimeout(()=>{if(this.contextLost&&!this.destroyed&&!document.hidden)this.onContext(false);},6000);}
 furnish(){
  if(this.materialSet)return;
  this.materialSet=createMaterials(this.budget,this.webgl);this.materials=this.materialSet.materials;this.geometries=createGeometries(this.budget==='high'?'high':'economy');
  // The chosen town supplies its own regional art when buildTown begins.
  this.ghost=new THREE.Mesh(this.geometries.box,this.materials.ghost);this.ghost.scale.set(.7,.5,.65);this.ghost.visible=false;this.ghost.renderOrder=19;this.scene.add(this.ghost);
 }
 setArt(culture,ground){
  if(this.art?.culture===culture&&this.art?.country===ground)return;
  this.art?.dispose();
  this.art=this.makeArt(culture,ground);
  this.artReady=this.art.ready;
 }
 makeArt(culture,ground){
  let art;
  art=createArtResources(this.budget,{culture,ground,forge:this.materialSet.forge,onChange:()=>{
   if(!this.destroyed&&this.art===art)this.dirty=true;
  }});
  return art;
 }
 scheduleFrame(){if(this.frame&&!this.raf&&!this.destroyed&&this.visible&&!document.hidden&&!this.contextLost)this.raf=requestAnimationFrame(this.frame);}
 resize(){if(this.destroyed||this.canvas.hidden)return;const r=this.canvas.getBoundingClientRect();this.width=Math.max(1,r.width);this.height=Math.max(1,r.height);// The canvas backing store is CSS size × pixel ratio; compare like with like or every call reallocates it.
  const ratio=pixelDensity(this.width,this.height,window.devicePixelRatio,this.resolution??this.pace.at[this.walk?'road':'density'],this.webgl.capabilities.maxTextureSize);
  const scale=this.walk&&this.streetBusy&&!this.photoMode?Math.min(ratio,.77,Math.sqrt(440000/(this.width*this.height))):ratio;
  const w=Math.max(1,Math.floor(this.width*scale)),h=Math.max(1,Math.floor(this.height*scale));
  // Resizing clears the WebGL buffer. On a slow device retain the map
  // until the very frame that draws the street (and conversely).
  this.pendingSize=this.canvas.width!==w||this.canvas.height!==h?{w,h}:null;
  if(!this.frames)this.sizeBuffer();
  this.walk?.resize();this.updateCamera();}
 // Firefox asks the chip how large the canvas is before it next paints the page, and waits behind all that was sent until then: it is made to ask at once.
 sizeBuffer(){if(!this.pendingSize)return;const {w,h}=this.pendingSize;this.pendingSize=null;this.webgl.setSize(w,h,false);void this.webgl.getContext().drawingBufferWidth;}
 get span(){return this.rig.span;}set span(v){this.rig.span=v;}
 get yaw(){return this.rig.yaw;}set yaw(v){this.rig.yaw=v;}
 get pitch(){return this.rig.pitch;}set pitch(v){this.rig.pitch=v;}
 /** The view that holds the whole map of the rules. */
 fitSpan(){const m=this.world?.map;if(!m)return 128;const footprint=(m.width+m.height)*Math.SQRT1_2;return Math.max(footprint*Math.sin(this.pitch)+2,footprint/(this.width/this.height))*.92;}
 updateCamera(){if(!this.camera)return;this.rig.hold();aim(this.camera,this.rig,this.width,this.height,(x,z)=>this.ground(x,z),this.target);this.touch();}
 /** Where the ray under a point of the canvas meets the land or the water: {x, y, z}, or null in the sky. */
 landHit(p,limit=1600){
  if(!this.world?.map)return null;const eye=this.eye,ray=new THREE.Vector3(p.x/this.width*2-1,1-p.y/this.height*2,.5).unproject(eye).sub(eye.position).normalize(),from=eye.position;let t=0,before=0;
  for(let i=0;i<220&&t<limit;i++){const x=from.x+ray.x*t,y=from.y+ray.y*t,z=from.z+ray.z*t,clear=y-Math.max(-.035,this.ground(x,z));
   if(clear<=.002){let a=before,b=t;for(let k=0;k<14;k++){const m=(a+b)/2;if(from.y+ray.y*m-Math.max(-.035,this.ground(from.x+ray.x*m,from.z+ray.z*m))>0)a=m;else b=m;}return{x:from.x+ray.x*b,y:from.y+ray.y*b,z:from.z+ray.z*b};}
   before=t;t+=Math.max(.02+t*.002,clear*(ray.y<-.15?.75:.45));if(ray.y>0&&clear>45)return null;}
  return null;
 }
 /** Drags the ground: what was under the hand at `from` comes to lie under it at `to`. */
 drag(from,to){const a=this.landHit(from),b=this.landHit(to),far=this.span*2.5;if(a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<far&&this.pitch>.24){this.rig.x+=a.x-b.x;this.rig.z+=a.z-b.z;this.rig.hold();}else this.rig.pan((to.x-from.x)/this.height,(to.y-from.y)/this.height);}
 pan(dx,dy){this.rig.pan(dx/this.height,dy/this.height);}
 /** Two fingers: how far apart they are, how they lie and where their middle is. */
 grip(){const [a,b]=[...this.fingers.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,wide:Math.max(24,Math.hypot(a.x-b.x,a.y-b.y)),turn:Math.atan2(b.y-a.y,b.x-a.x)};}
 squeeze(){
  const was=this.pinch??this.grip(),now=this.pinch=this.grip();
  if(this.walk){this.walk.raise(now.wide/was.wide<1?1/(now.wide/was.wide):was.wide/now.wide);this.walk.look((now.x-was.x)*this.lookSense,(now.y-was.y)*this.lookSense);return;}
  this.drag(was,now);const at=this.landHit(now);this.rig.zoom(now.wide/was.wide,at);let d=now.turn-was.turn;d=Math.atan2(Math.sin(d),Math.cos(d));if(at){const c=Math.cos(d),s=Math.sin(d),x=this.rig.x-at.x,z=this.rig.z-at.z;this.rig.x=at.x+x*c+z*s;this.rig.z=at.z-x*s+z*c;}this.rig.yaw+=d;this.updateCamera();
 }
 /** Turns and tilts the view to the given angles (radians); the tilt keeps to the range a drag allows. */
 orbitTo(yaw,pitch){this.rig.set({yaw,pitch});this.updateCamera();}
 /** Carries the eye to another view; without motion where the player asked for none. */
 fly(to,seconds){if(this.reducedMotion||!this.visible||this.pace.latency>220){this.rig.set({...to,pitch:to.pitch??(to.span?naturalPitch(to.span):undefined)});this.updateCamera();return Promise.resolve(true);}const arrived=this.rig.fly(to,seconds);this.scheduleFrame();return arrived;}
 resetCamera(){if(!this.world)return;const m=this.world.map;this.rig.bounds={x0:-46,z0:-46,x1:m.width+46,z1:m.height+46};this.rig.set({x:m.width*.5,z:m.height*.5,yaw:Math.PI/4,span:this.fitSpan(),pitch:.62});this.updateCamera();}
 civicView(world=this.world,definitions=this.definitions,width=this.width,height=this.height){const f=civicFrame(world.map,width,height,definitions),span=(width>900?f.span*.82:f.span)*.94;return{x:f.center.x,z:f.center.z,yaw:Math.PI/4,span,pitch:naturalPitch(span)};}
 countryView(){const m=this.world.map,wide=this.width/this.height;return{x:m.width*.5,z:m.height*.5,span:clamp(112/Math.min(1.25,Math.max(.62,wide)),96,170),yaw:this.yaw,pitch:.6};}
 /** The first sight of a town: from the sea or the hills down to its forum. A slow chip stands there at once. */
 arrive(){
  const to=this.civicView();if(this.reducedMotion||this.software||this.pace.level>3){this.focusCivic();return Promise.resolve(true);}
  this.rig.set({x:to.x,z:to.z,span:210,yaw:to.yaw-1.15,pitch:.24});this.updateCamera();return this.fly({...to,level:true},6.5);
 }
 focusCivic(){if(!this.world)return;this.rig.set(this.civicView());this.updateCamera();}
 zoomBy(factor,at=null){if(!Number.isFinite(factor)||factor<=0)return;if(factor<1&&(this.rig.wish?.span??this.span)>=FARTHEST-.5&&this.crossScale?.())return;this.rig.zoom(factor,at&&this.landHit(at),!this.reducedMotion);if(this.reducedMotion)this.updateCamera();else this.scheduleFrame();}
 setWorld(world){
  if(this.destroyed)return;if(modelsReady())this.furnish();const same=this.world===world,old=this.mapDimensions,next=world?.map?`${world.map.width}/${world.map.height}`:null;this.world=world;this.air=world?.map?weatherAt(world):null;
  if(!same&&this.staging&&this.staging.world!==world)this.cancelStage();
  if(!same)this.lastDraw=undefined;
  this.military=cityPicture(world,this.definitions,this.military);
  if(world?.battles)this.battlefield??=createBattlefield(this);
  const signature=sceneSignature(world,this.definitions),changed=signature!==this.signature||this.forceRebuild,start=performance.now();
  // While time runs, the town is drawn anew at most for a ninth of it: what changes meanwhile is shown together, a moment later.
  // And it is built beside the one on show, a little with every picture, and takes its place when all of it is there.
  const live=same&&!this.forceRebuild&&!!this.landscape;
  this.stale=changed&&live&&(!!this.renewing||!this.paused&&start<this.restUntil);
  const rebuilding=changed&&!this.stale&&!live;
  let staged=false;
  if(changed&&!this.stale){this.signature=signature;this.forceRebuild=false;}
  if(rebuilding){staged=this.rebuild();const now=performance.now();this.restUntil=now+Math.min(2500,(now-start)*8);}
  else{
   if(changed&&!this.stale)this.renew();
   this.activity?.setWorld?.(world,this.military);this.activity?.update(this.animationTime);this.life?.update(this.animationTime,world,this.hourLight?.night);}
  const posts=signals(world);
  const relay=posts.length?posts.map(e=>e.data.tile).join(',')+':'+network(world).live.map(t=>t.id).join(','):'';
  const activityKey=`${patrol(world).join(",")}/${(world?.herds||[]).map(h=>`${h.species}:${Math.min(88,h.count)}`).join(',')}/${(world?.fires||[]).map(f=>f.tile+':'+f.intensity).join(',')}/${(world?.festivalUntil??0)>(world?.day??0)}/${this.military.key}/${relay}/${this.world?.map?happeningsKey(world,this.definitions):''}`;
  if(this.world?.map&&activityKey!==this.activityKey){this.activityKey=activityKey;if(!rebuilding)this.rebuildActivity();}
  this.battlefield?.setWorld(world);
  if(world?.settlement?.realm&&this.villages?.set(world))this.dirty=true;
  const place=world?.map?`${world.seed}/${world.geography?.placeId}/${world.startYearBCE}/${next}`:null;
  if(place!==this.place){this.place=place;this.lighting.forget();}
  if(old!==next){this.mapDimensions=next;this.resetCamera();if(!old&&next&&!staged)this.compile();}
  if(this.world?.map){this.art?.setSeason?.(this.world.day,snowDepth(this.world));this.applyLight();}
  this.updateOverlay();this.updatePlanPreview();this.updateMarkers();if(rebuilding)this.dirty=true;else this.touch(world?.day===this.drawnDay?0:1);this.drawnDay=world?.day;
 }
 /** On drivers without parallel shader compilation, compileAsync only waits
  * ten milliseconds. Poll a fence after linking so the first draw needn't
  * synchronously wait for a whole queue of programs. */
 linked(){
  const gl=this.webgl.getContext(),fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return;
  gl.flush();
  return new Promise(resolve=>{
   const poll=()=>{
    if(!this.destroyed&&!this.contextLost&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){setTimeout(poll,8);return;}
    gl.deleteSync(fence);resolve();
   };
   poll();
  });
 }
 compile(objects=this.scene){
  // Collect just the images used by this town before its groups transfer
  // from staging to the live scene. Uploading them on first use would
  // interleave texture transfers with rendering and stall every few meshes.
  const images=new Set(),add=image=>{
   if(image?.isTexture&&!image.isRenderTargetTexture&&!image.isDepthTexture)images.add(image);
  };
  objects.traverseVisible(o=>{
   const m=o.material;if(!m)return;
   add(m.map);add(m.aoMap);
   if(m.uniforms)for(const u of Object.values(m.uniforms))add(u.value);
  });
  const warm=this.warmPrograms??=new WeakSet();
  const upload=function*(renderer,software){
   // Three r187 discovers the active uniforms the first time a linked
   // program is used. Do this before draw calls enter the queue, while the
   // driver is idle. Other Three versions may not expose this cache.
   const gl=renderer.getContext();
   for(const program of renderer.info.programs??[]){
    if(warm.has(program))continue;
    // On software drivers reading three log strings for each *successful*
    // link can block longer than the actual draw. A failed link still
    // produces Three's full development diagnostic.
    const check=renderer.debug.checkShaderErrors;
    if(software&&check&&program.program&&gl.getProgramParameter(program.program,gl.LINK_STATUS))renderer.debug.checkShaderErrors=false;
    try{program.getUniforms?.();}finally{renderer.debug.checkShaderErrors=check;}
    warm.add(program);
    yield;
   }
   for(const image of images)if(image.version>0){renderer.initTexture(image);yield;}
  };
  const done=()=>{if(this.compiling===ready){this.compiling=null;if(!this.destroyed)this.dirty=true;}};
  const current=()=>this.compiling===ready&&!this.destroyed&&!this.contextLost;
  const ready=this.compiling=Promise.all([this.prime(),this.lighting.compile(objects,this.scene,this.camera),this.linked()])
   .then(()=>inTurns(upload(this.webgl,this.software),current)).then(()=>current()&&this.linked());
  ready.then(done,done);
 }
 /** Build the first selected town while its introduction is open. Until
  * setWorld adopts it there is no live scene, selection or simulation. A
  * subsequent campaign keeps its old, interactive town until the swap. */
 stage(world,definitions){
  if(this.destroyed||this.world===world||!world?.map)return;
  if(this.staging?.world===world&&this.staging.definitions===definitions)return this.staging.promise;
  this.cancelStage();
  const job=this.staging={world,definitions,day:world.day};
  const current=()=>this.staging===job;
  // The builds keep the measured country of each town in a file of its own.
  job.promise=Promise.all([this.prepare(),loadLandform(world.geography)]).then(()=>{
   if(!current())return;
   job.signature=sceneSignature(world,definitions);
   return inTurns(this.buildTown(job,true),current);
  }).then(()=>{
   if(!current())return;
   const objects=new THREE.Group();
   objects.add(job.landscape.group,job.activity.group);if(job.country)objects.add(job.country.group);
   // Three's compile() walks hidden descendants. Only compile the visible
   // branches of this temporary group, just as the upload pass does.
   objects.traverse=objects.traverseVisible;
   this.compile(objects);
   job.compiling=this.compiling;job.done=true;
   // The synchronous handoff and briefing get a fresh task of their own.
   return new Promise(resolve=>setTimeout(resolve,0));
  }).catch(error=>{if(current())this.cancelStage();throw error;});
  return job.promise;
 }
 cancelStage(){
  const job=this.staging;if(!job)return;
  this.staging=null;
  if(this.compiling===job.compiling)this.compiling=null;
  if(job.art!==this.art)job.art?.dispose();
  for(const part of [job.landscape,job.activity,job.country,job.life,job.villages,job.lamps])part?.dispose();
 }
 /** Everything a town is drawn from, in small steps. Nothing of it touches the town on show until `rebuild` takes it over. */
 *buildTown(job,opening=false,beside=false){
  const {world,definitions}=job,culture=localCulture(world.geography),soil=localGround(world.geography);
  // A second campaign gets its own shade map, palette and model set.
  // Never paint on, or dispose, the town still visible behind the menu.
  if(opening&&this.world)job.art=this.makeArt(culture,soil);
  else{this.setArt(culture,soil);job.art=this.art;}
  const {art}=job,land=job.land=shapeLand(world),{heights}=land,look=job.look=lookFor(world.geography);
  yield;
  art.setLand(land,latitudeOf(world));art.setSeason(world.day,snowDepth(world));art.setLook(look,world.geography);
  job.landscape=yield* landscapeSteps(world,definitions,heights,this.geometries,this.materials,this.quality,art,{softwareBatching:this.software&&this.budget==='economy'});
  yield;
  job.lamps=createLamps(lampSites(world,definitions,heights));
  // The country beyond the map changes only with the place: its shape is kept while the town is built anew within it.
  const key=[world.options?.scenario,world.options?.era,world.geography?.placeId,world.geography?.like,world.map.width,world.map.tiles.reduce((h,t,i)=>t.terrain==='water'?(h*31+i)|0:h,7)].join('/');
  if(key!==this.countryKey||art!==this.countryArt){
   yield;
   const rich=this.budget!=='economy'&&!globalThis.matchMedia?.('(pointer:coarse)').matches,{land:meadow,sea,paintedTrees}=art.materials;
   job.countryKey=key;const roads=outerRoads(world,land),ground=drawnGround(world.map,land,rich);
   job.villages=countryVillages(world,land,look,roads,ground);yield;
   job.country=buildCountry(world,land,look,{land:meadow,sea,paintedTrees},{rich,roads,ground,villages:job.villages.seats,towns:namesOf(world,land).filter(n=>n.kind==='town'&&Math.hypot(n.x-land.centre.x,n.z-land.centre.z)<430)});
   yield;
   job.life=countryLife(world,land,roads,{rich,ground,villages:job.villages.seats});job.country.group.add(job.villages.group,job.life.group);
  }
  if(opening){
   yield;
   // The opening camera goes straight to the forum. Building its figures
   // at overview detail first would replace them all on the very next draw.
   const {innerWidth:width,innerHeight:height}=window,view=this.civicView(world,definitions,width,height),camera=this.camera.clone();
   aim(camera,view,width,height,(x,z)=>land.at(x,z));
   // Plant the visible patches before choosing images and shader variants.
   // The distant grove atlas isn't needed while real trees stand in view.
   job.landscape.updateView(camera,null,this.pace.at);
   yield;
   job.detailedFigures=this.quality!=='low'&&view.span<this.pace.at.figures;
   job.activity=this.makeActivity(world,definitions,heights,cityPicture(world,definitions),job.detailedFigures,art,null,job.landscape.stalls);
   yield;
  }
  if(beside){
   yield;
   job.landscape.updateView(this.eye,this.walk?.sight(this.pace.at.street),this.pace.at);
   yield;
   job.detailedFigures=this.closeFigures();
   job.activity=this.makeActivity(world,definitions,heights,this.military,job.detailedFigures,art,this.held??null,job.landscape.stalls);
   yield;
  }
  return job;
 }

 /** A running town that has changed is built anew in turns with play. What changes meanwhile is taken up by the next one. */
 renew(){
  const job=this.renewing={world:this.world,definitions:this.definitions,day:this.world.day},start=performance.now();
  const current=()=>this.renewing===job&&this.world===job.world&&!this.destroyed&&!this.contextLost;
  inTurns(this.buildTown(job,false,true),current).then(town=>{
   if(!town||!current()){for(const part of [job.landscape,job.activity,job.lamps])part?.dispose();return;}
   this.renewing=null;this.adopt(town);const now=performance.now();this.restUntil=now+Math.min(2500,(now-start)*2);
   this.updateOverlay();this.updateMarkers();this.dirty=true;this.scheduleFrame();
  },()=>{
   // The town was changed under the builder's hands: once more, at one go.
   if(current()){this.renewing=null;this.rebuild();this.dirty=true;this.scheduleFrame();}
  });
 }

 rebuild(){
  const {world,definitions,staging}=this;this.renewing=null;
  const staged=!!(staging?.done&&staging.world===world&&staging.definitions===definitions&&staging.signature===this.signature);
  if(staged)this.staging=null;else if(staging?.world===world)this.cancelStage();
  if(!world?.map){if(this.landscape){this.scene.remove(this.landscape.group);this.retire(this.landscape);this.landscape=null;}this.clearActivity();return false;}
  this.adopt(staged?staging:complete(this.buildTown({world,definitions})));
  return staged;
 }
 /** Puts a finished town in the place of the one on show. */
 adopt(town){
  const {world}=this;
  if(this.landscape){this.scene.remove(this.landscape.group);this.retire(this.landscape);}
  // Tomorrow during the opening can change the people in the street
  // without changing a single building. The signature covers the terrain,
  // season and structures. Only the activity needs today's appointments.
  if(town.activity&&town.day!==world.day){town.activity.dispose();town.activity=null;}
  if(town.art!==this.art){this.art?.dispose();this.art=town.art;this.artReady=this.art.ready;}
  const {land,look}=town;this.land=land;this.heights=land.heights;this.look=look;this.landscape=town.landscape;
  // The place's own colours: soil, rock, water and leaf, and what its houses are built of.
  for(const set of [this.materials,this.art.materials])for(const [name,m] of Object.entries(set)){const kind=name==='crag'||name==='hewn'||name==='rock'?'stone':/^(plaster|roof|stone)/.exec(name)?.[1],colour=m?.color??m?.uniforms?.tint?.value;if(!kind||!colour?.isColor)continue;m.userData.placeBase??=colour.clone();colour.copy(m.userData.placeBase).multiply(new THREE.Color(...look.tints[kind]));}
  for(const [name,tone] of [['sea',look.sea],['water',look.fresh]]){const m=this.materials[name],colour=m?.color??m?.uniforms?.tint?.value;if(colour?.isColor){m.userData.placeBase??=colour.clone();colour.copy(m.userData.placeBase).multiply(new THREE.Color(...tone));}}
  // The country's climate colours its ground: tawny in the dry south, deep green in the wet north.
  for(const [name,tints] of Object.entries(GROUND_TINTS))this.materials[name]?.uniforms?.tint?.value.set(tints[world.options?.climate]??tints.normal).multiply(new THREE.Color(...look.land));
  this.scene.add(this.landscape.group);this.rebuilds++;
  this.retire(this.turf);this.turf=null;
  if(this.materialSet.forge?.value&&this.quality!=='low'){this.turf=createTurf(world.map,this.heights,this.art.ground,{time:this.materialSet.time,reach:globalThis.matchMedia?.('(pointer:coarse)').matches?1.25:1.9,crops:new Map((world.logistics?.crops??[]).map(c=>[c.estate,c.crop]))});this.landscape.group.add(this.turf.mesh);}
  const {width:w,height:h}=world.map;this.sun.target.position.set(w/2,0,h/2);this.lightKey=null;this.applyLight();
  this.retire(this.lamps);this.lamps=town.lamps;
  if(town.country){
   if(this.country){this.scene.remove(this.country.group);this.retire(this.country);this.retire(this.life);this.retire(this.villages);}
   ({country:this.country,life:this.life,villages:this.villages,countryKey:this.countryKey}=town);this.countryArt=this.art;this.scene.add(this.country.group);
  }
  this.rebuildActivity(town);
 }
 /**
  * Sun and sky follow the season and the day's weather: a high white summer sun, a low pale winter one, grey light under rain.
  * By the living day the sun crosses the sky for this latitude and date, reddens at the horizon and gives way to the moon.
  * What is painted knows nothing of all this, and is told by its share of a fine afternoon's light: paving and leaves one by
  * one; and in the economy budget, where most is painted, the finished picture as a whole, which is drawn as on that afternoon
  * (`even` takes out what paint shows of the sun's height).
  */
 applyLight(){
  const map=this.world?.map;if(!map)return;const season=Math.floor((((Number(this.world.day)||0)%360)+360)%360/90),weather=this.air?.sky??skyOf(this.world),phase=this.lightPhase(),key=`${season}/${weather}/${map.width}/${map.height}/${Math.floor((this.world.day??0)/5)}${phase===null?'':'/'+Math.round(phase*2400)+'/'+(this.world.day??0)}`;
  if(key===this.lightKey)return;this.lightKey=key;
  const painted=this.budget==='economy',afternoon=new THREE.Vector3(...solarDirection(this.world)),hour=phase===null?null:skyAt(latitudeOf(this.world),this.world.day,phase,moonOf(this.world)),toward=hour?new THREE.Vector3(...hour.direction):afternoon;
  const now=lightOf(DAYLIGHT,season,weather,hour,toward),falls=falling(now),fine=falling(lightOf(DAYLIGHT,season,'fair',null,afternoon)),even=painted?onPaint(afternoon)/onPaint(toward):1,share=falls.map((v,i)=>v/fine[i]*even),tone=hour?.grade??[1,1,1];
  const {sun,power,sky,fill}=painted?besidePaint(season,toward,afternoon):now;
  this.sun.color.copy(sun);this.sun.intensity=power;this.hemi.color.copy(sky);this.hemi.groundColor.set(SEASON_LIGHT[season].ground);this.hemi.intensity=fill;hourTint.value.setRGB(...(painted?[1,1,1]:share));
  this.hourLight={grade:tone,share:painted?share:[1,1,1],strength:brightness(falls.map((v,i)=>v*tone[i]))/SPRING,beam:Math.min(1,now.power/3.2),night:hour?.night??0,lamps:hour?.lamps??0,cloudiness:hour?({fair:.5,dry:.24}[weather]??0)*hour.clouds:0};
  this.aimSun(toward.clone().multiplyScalar(Math.max(map.width,map.height)));reigning=this;
  this.touch(1);
 }
 /** Another renderer has shown another town meanwhile: the rock of the place and the light of the hour are this town's again. */
 reclaim(){if(!this.world?.map||!this.look)return;this.art.setLook(this.look,this.world.geography);this.lightKey=null;this.applyLight();}
 /** Has the sun shine from `toward`, seen from the middle of the map. */
 aimSun(toward){this.sun.position.addVectors(this.sun.target.position,toward);sunDirection.value.copy(toward).normalize();}
 /** The light of the scene as it stands: colour and strength of sun and sky, and where the sun is. */
 lightNow(){const {sun,hemi}=this;return{sun:sun.color.clone(),power:sun.intensity,toward:new THREE.Vector3().subVectors(sun.position,sun.target.position),sky:hemi.color.clone(),soil:hemi.groundColor.clone(),fill:hemi.intensity,tint:hourTint.value.clone()};}
 setLight({sun,power,toward,sky,soil,fill,tint}){this.sun.color.copy(sun);this.sun.intensity=power;this.hemi.color.copy(sky);this.hemi.groundColor.copy(soil);this.hemi.intensity=fill;hourTint.value.copy(tint);this.aimSun(toward);}
 /** Does `work` under the light of an earlier moment: a town drawn share by share has one light, however the hour moves on meanwhile. */
 underLight(light,work){const now=this.lightNow();this.setLight(light);try{return work();}finally{this.setLight(now);}}
 screenFor(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.eye);if(v.z>1)return{x:-1e6,y:-1e6,z:2};return{x:(v.x+1)/2*this.width,y:(1-v.y)/2*this.height,z:v.z};}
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
  if(this.indoor)return null;
  // Even in low mode a merchant within arm's reach needs a face. Use the
  // smaller meshes in a short radius, keeping the overhead map unchanged.
  if(this.walk)return{x:this.walk.camera.position.x,z:this.walk.camera.position.z,reach:Math.min(this.quality==='low'?2:this.budget==='economy'?4:COMPANY_REACH,this.pace.at.street)};
  return this.budget==='high'&&this.span<this.pace.at.bodies?{x:this.target.x,z:this.target.z,reach:2+this.span*Math.max(1,.62*this.width/this.height)}:null;
 }
 closeFigures(){return this.quality!=='low'&&(this.walk?this.budget!=='economy':this.span<this.pace.at.figures);}
 makeActivity(world,definitions,heights,military,detailed,art=this.art,held=this.held??null,stalls=this.landscape?.stalls){
  // From a height a figure is a few dots tall: shapes with a fifth of the faces serve as well.
  const near=detailed||this.quality==='low';if(!near)this.farShapes??=farGeometries();
  return createActivity(world,definitions,heights,near?this.geometries:this.farShapes,this.materials,this.budget==='economy'?'low':this.quality,military,detailed,art,held,near,stalls);
 }
 rebuildActivity(town=null){
  this.smokes=this.world?.map?happenings(this.world,this.definitions).find(h=>h.scene==='horizon')?.ways:null;
  const resume=this.tracking&&this.unit?.journey?.grain;
  this.detailedFigures=town?.detailedFigures??this.closeFigures();
  this.clearActivity();if(!this.world?.map)return;
  this.activity=town?.activity??this.makeActivity(this.world,this.definitions,this.heights,this.military,this.detailedFigures);
  this.activity.update(this.animationTime,this.camera);this.scene.add(this.activity.group);if(resume)this.trackGrain();
 }
 /** While a scene is played in the town, nothing else of its size goes on at that parcel. */
 hold(tile){if(this.held===tile)return;this.held=tile;if(this.world?.map)this.rebuildActivity();}
 // When switching campaigns, apply the new catalogue at the next setWorld. Never rebuild the outgoing town with it.
 setDefinitions(definitions,{defer=false}={}){this.definitions=definitions;this.forceRebuild=true;if(this.world&&!defer)this.setWorld(this.world);}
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
  if(cells.length){const mesh=new THREE.InstancedMesh(this.geometries.box,this.overlayMaterial,cells.length),d=new THREE.Object3D();for(let i=0;i<cells.length;i++){const {t,c}=cells[i];d.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.035,t.y+.5);d.scale.set(.95,.012,.95);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,c instanceof THREE.Color?c:new THREE.Color(c));}mesh.renderOrder=10;mesh.frustumCulled=false;mesh.visible=!this.walk;this.scene.add(mesh);this.overlayMesh=mesh;}
  this.touch();
 }
 getViewContext(){if(this.walk){const at=this.walk.info(),a=at.heading;return {center:{x:at.x,z:at.z},span:9,right:{x:-Math.cos(a),z:Math.sin(a)},mapWidth:this.world?.map.width||0,mapHeight:this.world?.map.height||0,afoot:true};}return {center:{x:this.target.x,z:this.target.z},span:this.span,right:{x:Math.cos(this.yaw),z:-Math.sin(this.yaw)},mapWidth:this.world?.map.width||0,mapHeight:this.world?.map.height||0};}
 setPlanPreview(cells){if(cells!==null&&(!Array.isArray(cells)||cells.length>256||cells.some(c=>!Number.isSafeInteger(c.id)||c.id<0||typeof c.valid!=='boolean')))throw new Error('Invalid plan preview');this.planPreview=cells===null?null:cells.map(({id,valid})=>({id,valid}));this.updatePlanPreview();}
 updatePlanPreview(){if(this.planMesh){this.scene.remove(this.planMesh);this.planMesh.dispose();this.planMesh=null;}if(!this.world?.map)return;const cells=(this.planPreview||[]).filter(c=>this.world.map.tiles[c.id]);if(cells.length){const mesh=new THREE.InstancedMesh(this.geometries.box,this.overlayMaterial,cells.length),d=new THREE.Object3D();cells.forEach((c,i)=>{const t=this.world.map.tiles[c.id];d.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.07,t.y+.5);d.scale.set(.88,.016,.88);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,new THREE.Color(c.valid?'#7bdaa3':'#e36a51'));});mesh.renderOrder=15;this.scene.add(mesh);this.planMesh=mesh;}this.touch();}
 ground(x,z){
  const map=this.world?.map;
  if(this.walk&&map&&(x<0||z<0||x>=map.width||z>=map.height)&&this.villages?.ground)return this.villages.ground(x,z);
  return this.land?this.land.at(x,z):0;
 }
 setTool(type){this.tool=type??null;this.canvas.style.cursor=this.tool?'crosshair':'grab';this.updateMarkers();}
 setSelected(id){this.selected=id??null;this.updateMarkers();}
 setReducedMotion(value){this.reducedMotion=!!value;this.lastFrame=null;this.lightKey=null;this.applyLight();this.dirty=true;}
 /** The living day turns the light through the Roman hours; off (or with reduced motion) the town keeps its classic afternoon. */
 /** How much lighter than by nature the player wants the map. */
 setBrightness(value=1){this.brightness=value;this.dirty=true;}
 setLivingLight(value){this.livingLight=!!value;this.lightKey=null;this.applyLight();this.dirty=true;}
 /** Holds the light at a phase of the day (0 sunrise, 0.8 sunset, then night), for photographs; null lets it turn again. */
 setHour(phase,gently=false){this.hourOverride=Number.isFinite(phase)?((phase%1)+1)%1:null;if(!gently)this.lightKey=null;this.applyLight();if(!gently)this.dirty=true;}
 /** The phase of the turning light, or null under the classic afternoon. */
 lightPhase(){if(this.hourOverride!==null)return this.hourOverride;if(!this.livingLight||this.reducedMotion)return null;if(Number.isFinite(this.civicPhase))return this.civicPhase;return (this.lightStart+this.animationTime/DAY_SECONDS)%1;}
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
 enterWalk(at=null){if(this.destroyed||!this.world?.map)return false;this.walker??=createWalk(this);if(!this.walker.enter(at))return false;this.walk=this.walker;this.lastStride=-Infinity;this.walkSeen=null;this.selectUnit(null);this.updateMarkers();this.canvas.style.cursor='crosshair';this.lastDraw=undefined;this.lastFrame=null;this.resize();this.dirty=true;return true;}
 /** Returns to the map, looking down on the place the walker stood. */
 /** Bodies for the people near the eye, made the first time anybody is seen from close by. */
 meet(){
  if(this.activity&&this.closeFigures()!==this.detailedFigures){
   // The population and its order are independent of mesh detail. Retain
   // the selected actor across the switch without dispatching a deselection.
   const index=this.activity.actors.indexOf(this.unit);
   this.unit=null;
   this.rebuildActivity();
   this.unit=this.activity.actors[index]??null;
   this.followUnit();
  }
  const round=this.companyRound();
  if(this.activity){
   this.activity.night=this.hourLight?.night??0;
   this.activity.afoot=round;
   this.activity.sight=this.walk&&!this.indoor?this.walk.sight(this.pace.at.sight):null;
   this.activity.crafts=!!this.art?.house;
   this.activity.update(this.animationTime,this.walk?this.walk.survey:this.camera);
  }
  if(!round){if(this.company)this.company.group.visible=false;return;}
  // A second start in the same town can be centuries apart from the first.
  const year=(this.world?.startYearBCE??240)-Math.floor((this.world?.day??0)/360);
  const home=this.world?.geography?.placeId+'/'+year;if(this.company&&(this.companyArt!==this.art||this.companyHome!==home)){this.company.dispose();this.company=null;}
  if(!this.company){this.companyArt=this.art;this.companyHome=home;this.company=createCompany(this.scene,this.budget!=='economy',120,{world:this.world,art:this.art,redraw:()=>{if(!this.destroyed)this.touch();}});}
  this.company.group.visible=true;
  // From the map a face is made out only when the view is brought right down to the street.
  if(this.activity)this.company.update(this.activity.actors,this.walk?this.walk.camera.position:this.span<4?this.target:this.camera.position,this.animationTime,this.walk?.camera,feastNow(this.world),this.world?wearWeather(this.world):null);
 }
 leaveWalk(){if(!this.walk)return;this.leaveInterior();const at=this.walk.info();if(this.unit)this.selectUnit(null);this.walk.leave();this.walk=null;this.streetBusy=false;this.lastDraw=undefined;this.resize();this.landscape?.updateView?.(this.camera,null,this.pace.at);this.rig.set({x:at.x,z:at.z});this.updateCamera();this.updateMarkers();this.canvas.style.cursor=this.tool?'crosshair':'grab';this.dirty=true;}
 /** Movement keys of the walk: forward, back, left, right, turn-left, turn-right, run. */
 walkKey(name,down){this.walk?.key(name,down);}
 /** Sets the walker's place and gaze directly, for tours and tests. */
 walkPose(to){return this.walk?.pose(to)??null;}
 /** Where the walker stands and looks, or null on the map. */
 walkInfo(){if(!this.walk)return null;if(this.indoor)return{...this.indoor.info(),following:null};const with_=this.unitInfo();return{...this.walk.info(),seen:this.walkSeen?{title:this.walkSeen.title,text:this.walkSeen.text}:null,following:with_?{title:with_.title,text:with_.text,fairSlot:with_.fairSlot,said:with_.said}:null};}
 /**
  * Goes in at a door (scene-interior.js): `plan` is the interior of a parcel (interior-plan.js). Only from the street.
  * While inside, the interior stands in for the walker, so the same keys, drags and strip serve.
  */
 enterInterior(plan){if(this.destroyed||!this.walk||this.indoor||!plan)return false;const at=this.walker.info();this.interior??=createInterior(this);if(this.unit)this.selectUnit(null);if(!this.interior.enter(plan,at))return false;this.indoor=this.interior;this.walk=this.interior;this.walkSeen=null;this.lastDraw=undefined;this.lastFrame=null;this.dirty=true;return true;}
 /** Back out into the street, facing away from the door that was entered. */
 leaveInterior(){if(!this.indoor)return false;const turned=this.indoor.info().heading;this.indoor.leave();this.indoor=null;this.walk=this.walker;this.walker.pose({heading:turned});this.lastDraw=undefined;this.lastFrame=null;this.dirty=true;return true;}
 /** Brings the people of the interior being walked up to a new list (interior-plan.js). */
 interiorPeople(list,wayOut){this.indoor?.people(list,wayOut);}
 /** The interior being walked, or null in the street and on the map. */
 interiorInfo(){return this.indoor?{...this.indoor.info().indoors,plan:this.indoor.plan}:null;}
 /** Photo mode hides selection, hover, placement ghost and the unit ring. */
 drawPicture(print=false){
  if(this.destroyed||this.contextLost)throw new Error('View unavailable');
  const compact=this.resolution!=='ultra'&&(this.budget==='economy'||this.pace.level>1||globalThis.matchMedia?.('(pointer:coarse)').matches);
  const size=print&&printSize(this.width,this.height,this.webgl.capabilities.maxTextureSize,compact);
  const enlarge=size&&size.w>this.canvas.width;
  if(enlarge)this.pendingSize=size;
  // Leave the fresh buffer available to toBlob in the caller's task. The next frame takes
  // back the normal playing size, even if a device failed to allocate the larger target.
  try{this.paint({change:2,whole:true});}
  finally{if(enlarge){this.resize();this.dirty=true;}}
 }
 /** The client's own ruling on a parcel for the work in hand; without one the marker falls back to the plain hint. */
 setPlacementTest(test){this.placementTest=test;}
 setPhotoMode(value){this.photoMode=!!value;if(this.walk)this.resize();this.updateMarkers();if(this.photoMode)this.unitRing.visible=false;this.dirty=true;}
 feedback({type='build',tile,ok=true}={}){const t=this.world?.map.tiles[tile];if(!t)return;this.feedbackMesh.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.06,t.y+.5);this.feedbackMaterial.color.set(ok?'#ffe49a':'#ea795a');this.feedbackStart=performance.now();this.feedbackUntil=true;this.feedbackMesh.visible=true;this.touch();}
 updateMarkers(){
  if(!this.ghost)return;
  // The colours of a lens or of a building's reach are a map: on foot they would hang across the street.
  if(this.overlayMesh)this.overlayMesh.visible=!this.walk;
  if(this.photoMode||this.walk){this.selection.visible=this.hoverRing.visible=this.ghost.visible=false;this.touch();return;}
  // In a battle the ground is marked only while a place to stand is being chosen.
  const fight=this.battlefield?.live;
  for(const [marker,id]of [[this.selection,fight?null:this.selected],[this.hoverRing,fight&&!fight.placing?null:this.hovered]]){const t=this.world?.map.tiles[id];marker.visible=!!t;if(t)marker.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.06,t.y+.5);}
  const t=this.world?.map.tiles[this.hovered],eligible=t&&this.tool?this.placementTest?.(t.id)??placementHint(t,this.tool,this.world.map,this.definitions)==='eligible':true;this.hoverMaterial.color.set(this.tool?(eligible?'#bfe59e':'#ed8066'):'#fff4c7');this.ghost.visible=!!(t&&this.tool&&eligible);
  if(this.ghost.visible){this.ghost.position.set(t.x+.5,this.ground(t.x+.5,t.y+.5)+.27,t.y+.5);this.ghost.scale.set(.7,this.tool==='road'?.04:.5,.65);}this.touch();
 }
 // At close range a canopy or the wares beneath it are a much larger
 // target than a person's head. Limit these hits to the stall itself so
 // the rest of the parcel remains available for inspection.
 counterHit(p){
  if(!this.landscape?.stalls?.size||this.tool||this.indoor||!this.activity)return null;
  this.raycaster??=new THREE.Raycaster();this.raycaster.setFromCamera(new THREE.Vector2(p.x/this.width*2-1,1-p.y/this.height*2),this.eye);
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
 /** What is known of the named road under a point of the canvas, seen from over the country: a line each, or null. */
 roadAt(x,y){const ways=this.country?namedWays(this.world,this.land,this.country.roads):[],hit=ways.length?this.landHit({x,y}):null,road=hit&&roadNear(ways,hit.x,hit.z,Math.max(.6,11*this.span/this.height));return road&&roadLines(road);}
 pickUnit(p){return this.counterHit(p)??this.activity?.pick?.(p,(x,y,z)=>this.screenFor(x,y,z));}
 pick(p){const hit=this.landHit(p);if(!hit)return null;const x=Math.floor(hit.x),z=Math.floor(hit.z),m=this.world.map;return x>=0&&z>=0&&x<m.width&&z<m.height?m.tiles[z*m.width+x]?.id??null:null;}
 updateHover(p){if(this.indoor){this.indoor.hover(p);return;}if(this.walk){// On foot, whoever the pointer rests on is named in the strip (cart, boat, herd, builders: the figures the map can select).
   const seen=this.pickUnit(p)?.info??null;if(seen?.title!==this.walkSeen?.title){this.walkSeen=seen;this.dirty=true;}}
  const counter=this.walk?null:this.counterHit(p),id=counter?.id??this.pick(p);
  if(id!==this.hovered||this.hoverOffer!==counter?.info){this.hovered=id;this.hoverOffer=counter?.info;this.updateMarkers();this.onHover(id);}}
 landmarkExtents(){return (this.landscape?.landmarkBounds||[]).map(({id,visual,bounds})=>{const points=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).project(this.eye);points.push({x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2});}const left=Math.min(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y));return {id,visual,left,top,width:Math.max(...points.map(p=>p.x))-left,height:Math.max(...points.map(p=>p.y))-top,parcelBounds:{minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z}};});}
 screenForPoint(x,z){if(!this.world?.map)return null;const v=new THREE.Vector3(x,this.ground(x,z),z).project(this.eye);return{x:(v.x+1)/2*this.width,y:(1-v.y)/2*this.height};}
 /** What stands by the wayside on a parcel that is open to the rules (wayside.js). */
 waysideAt(id){return this.landscape?.wayside?.get(id);}
 screenForTile(id){const t=this.world?.map.tiles[id];return t?this.screenForPoint(t.x+.5,t.y+.5):null;}
 /** The view from the map as four numbers and a point, to go somewhere and come back. */
 view(){return this.rig.state;}
 setView(to){if(!this.world?.map)return false;this.rig.set(to);this.updateCamera();return true;}
 focusPoint(x,z,span=24){if(!this.world?.map)return false;const near=Math.min(this.span,span);this.rig.set({x,z,span:near,pitch:near===this.span?this.pitch:clamp(this.pitch+naturalPitch(near)-naturalPitch(this.span),.1,1.38)});this.updateCamera();return true;}
 /** Goes to a parcel: by a short flight where it can be seen, at once for callers who need to know where it now is on the screen. */
 focusTile(id,{fly=false}={}){const t=Number.isSafeInteger(id)?this.world?.map.tiles[id]:null;if(!t)return false;if(fly&&!this.reducedMotion){this.fly({x:t.x+.5,z:t.y+.5,span:Math.min(this.span,24)},.9);return true;}return this.focusPoint(t.x+.5,t.y+.5);}
 /** Whether the chip has finished the last picture; the first to find it so tells the pace how long it took. */
 gpuReady(){
  if(!this.gpuFence)return true;const gl=this.webgl.getContext(),status=gl.clientWaitSync(this.gpuFence,0,0);if(status===gl.TIMEOUT_EXPIRED)return false;
  gl.deleteSync(this.gpuFence);this.gpuFence=null;
  if(this.sent&&!this.indoor){
   const now=performance.now(),ms=now-this.sent.at,{kind,slice,done,shown,anew}=this.sent;
   if(kind==='share')this.pace.sliced(ms,done,{count:slice,alone:!shown});else if(kind!=='other')this.pace.done(ms);
   // A new town has its cost counted in. The wait is capped: a slow first link of the shaders must not hide what is built for minutes.
   if(anew&&(done||kind==='whole'))this.restUntil=Math.max(this.restUntil,now+Math.min(2500,Math.max(ms,this.pace.town)*10));
  }
  this.sent=null;return true;
 }
 /** A picture of the whole town is rare and its cost decides the level: look for its end more often than the screen does. */
 watch(){if(!this.destroyed&&this.gpuFence&&!this.contextLost&&!this.gpuReady())setTimeout(()=>this.watch(),4);}
 /** Fine grass and corn stand round (x, z), or nowhere; the coarser tufts of the open country give place to them. */
 standGrass(x,z){if(!this.turf)return;this.turf.follow(x,z,this.walk?.camera);this.art.materials.flora.uniforms.clearing.value.set(x??0,z,x===null?0:this.turf.reach*.8);}
 /** Has the landscape show what a camera will see: the finished shapes near by, the plants of the parcels in view, fine grass at the foot of a very close view. */
 prepareView(camera){this.landscape?.updateView?.(camera,null,this.pace.at);const close=this.span<3.6;this.standGrass(close?this.target.x:null,this.target.z);}
 /** One picture through the eye in use. Shadows of the map view lie round what the eye is set on, no farther than they can be made out. */
 paint(options){
  const {pendingSize:size}=this;options={size,ready:()=>this.sizeBuffer(),...options};
  if(this.indoor){this.sizeBuffer();return{stats:this.indoor.draw(),kind:'other',shown:true,taken:true,owed:false};}
  if(this.walk)return this.walk.draw(options);
  const radius=clamp(this.span*Math.max(.8,.62*this.width/this.height)*(1+.5*Math.max(0,.7-this.pitch)),6,74);
  return this.lighting.draw(this,this.camera,{focus:this.target,radius,reach:radius*3.2,...options});
 }
 /** Draws the town as it is now; `paced` lets the parts that stand still be spread over several pictures. */
 draw(time=performance.now(),paced=false){
  if(this.destroyed||this.contextLost||!this.gpuReady())return;
  if(!this.world?.map){this.sizeBuffer();this.webgl.clear();this._dirty=false;return;}
  const start=performance.now();this.tune();if(reigning!==this)this.reclaim();
  this.villages?.update?.(this.walk?.camera??this.camera,this.animationTime,this.reducedMotion);
  // Paused, nothing else will ask for the light of a new day.
  const seen=this.paint({change:this.change===1&&!this.lively?2:this.change,paced});if(seen.stats)this.sceneStats=seen.stats;
  const gl=this.webgl.getContext();this.gpuFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();this.renderSamples.push(performance.now()-start);if(this.renderSamples.length>120)this.renderSamples.shift();
  if(seen.shown){this.frames++;if(!this.walk)this.onPicture?.();}this.lastDraw=time;this._dirty=false;if(seen.taken)this.change=0;
  this.sent={...seen,at:performance.now(),anew:this.rebuilds!==this.shown};if(seen.done||seen.kind==='whole')this.shown=this.rebuilds;
  if(seen.kind==='share'||this.paused||this.reducedMotion)this.watch();if(seen.owed)this.touch();
  // A town drawn share by share is complete with the last one: only then may the parts of the old one go.
  if(!this.lighting.busy)for(const part of this.retired.splice(0))part.dispose();
 }
 diagnostics(){const samples=[...this.renderSamples].sort((a,b)=>a-b);return{artReady:this.art?.diagnostics().ready||false,hour:this.hourInfo()?.label??null,lamps:this.lamps?.count??0,art:this.art?.diagnostics(),artCounts:{...this.landscape?.artCounts},planCells:this.planPreview?.length||0,light:this.lightKey,sun:this.sun.intensity,country:this.country?{roads:this.country.roads.length,farms:this.country.farms.length,scale:this.land.scale,rivers:this.land.rivers.length}:null,relief:this.heights?Math.max(...this.heights):0,mode:this.mode,quality:this.quality,budget:this.budget,gpu:this.gpu,level:this.pace.level,kept:this.pace.at.kept,latency:[this.pace.pictures.at(-1),this.pace.towns.at(-1)].map(ms=>Math.round(ms??0)),slices:this.pace.slices,software:this.software,towns:this.lighting.towns,gpuFramesInFlight:this.gpuFence?1:0,bufferWidth:this.canvas.width,bufferHeight:this.canvas.height,width:this.width,height:this.height,mapWidth:this.world?.map.width,mapHeight:this.world?.map.height,rebuilds:this.rebuilds,frames:this.frames,drawCalls:this.sceneStats?.calls??0,triangles:this.sceneStats?.triangles??0,geometries:this.webgl.info.memory.geometries,textures:this.webgl.info.memory.textures,animationTime:this.animationTime,visualCounts:this.landscape?.visualCounts||{},actors:this.activity?.counts||{},cpuFrameMedianMs:samples[Math.floor(samples.length*.5)]||0,cpuFrameP95Ms:samples[Math.floor(samples.length*.95)]||0,destroyed:this.destroyed,contextLost:this.contextLost};}
 destroy({loseContext=false,previews=true}={}){if(this.destroyed)return;this.destroyed=true;if(reigning===this)reigning=null;this.cancelStage();this.walk=null;this.indoor=null;this.interior?.dispose();this.interior=null;this.turf?.dispose();this.turf=null;this.company?.dispose();this.company=null;this.battlefield?.dispose();this.battlefield=null;this.walker?.dispose();this.walker=null;this.lamps?.dispose();this.lamps=null;this.unitRing.geometry.dispose();this.unitRing.material.dispose();cancelAnimationFrame(this.raf);this.raf=null;this.resizeObserver.disconnect();for(const [target,type,fn,opts]of this.listeners)target.removeEventListener(type,fn,opts);this.listeners=[];for(const g of new Set(Object.values(this.farShapes??{})))g.dispose();this.landscape?.dispose();this.art?.dispose();if(previews)disposeBuildingPreviews();this.clearActivity();for(const part of this.retired.splice(0))part.dispose();this.overlayMesh?.dispose();this.planMesh?.dispose();this.country?.dispose();this.overlayMaterial.dispose();this.selection.geometry.dispose();this.selectionMaterial.dispose();this.hoverMaterial.dispose();this.feedbackMesh.geometry.dispose();this.feedbackMaterial.dispose();for(const g of Object.values(this.geometries))g.dispose();this.materialSet.dispose();if(this.gpuFence)this.webgl.getContext().deleteSync(this.gpuFence);this.gpuFence=null;this.lighting.dispose();this.webgl.dispose();if(loseContext)this.webgl.forceContextLoss();this.canvas.style.touchAction=this.oldTouchAction;this.canvas.style.cursor='';this.world=null;}
}
