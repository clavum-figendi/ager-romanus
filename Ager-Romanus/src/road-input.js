// Capture only planned-route gestures; ordinary pan/inspect stays renderer-owned.
export class RoadInput{
 constructor(canvas,{active,pick,preview,cancel}){
 this.canvas=canvas;this.gesture=null;this.start=null;
 const swallow=e=>{e.preventDefault();e.stopImmediatePropagation();};
 canvas.addEventListener('pointerdown',e=>{
 if(e.button===2&&active()){swallow(e);cancel();return;}
 if(!active()||e.button!==0||e.shiftKey)return;
 if(e.isPrimary===false||this.gesture){swallow(e);this.cancel();cancel();return;}
 swallow(e);const id=pick(e);if(id===null)return;
 this.start??=id;this.gesture={pointer:e.pointerId,end:id};canvas.setPointerCapture?.(e.pointerId);preview(this.start,id);
 },true);
 canvas.addEventListener('pointermove',e=>{if(this.gesture?.pointer!==e.pointerId)return;swallow(e);if(!active()){this.cancel();return;}const id=pick(e);if(id!==null&&id!==this.gesture.end){this.gesture.end=id;preview(this.start,id);}},true);
 canvas.addEventListener('pointerup',e=>{if(this.gesture?.pointer!==e.pointerId)return;swallow(e);if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);this.gesture=null;},true);
 canvas.addEventListener('pointercancel',e=>{if(this.gesture?.pointer!==e.pointerId)return;swallow(e);this.cancel();cancel();},true);
 canvas.addEventListener('contextmenu',e=>{if(active()){swallow(e);cancel();}},true);
 }
 cancel(){const id=this.gesture?.pointer;this.gesture=null;this.start=null;if(id!==undefined&&this.canvas.hasPointerCapture?.(id))this.canvas.releasePointerCapture(id);}
}
