// Read-only scene descriptors; no stores, people or production are created here.
export function estateScene(e,day){
 const month=Math.floor(((day%360)+360)%360/30),orchard=/olive|fruit|vine|grape/.test(e.crop)||!!e.grove;
 const activity=e.labor<=0?'No field labour':e.grazing?.length?'Tending herds':orchard?(month>=6&&month<=9?'Gathering fruit':month>=10?'Pruning trees and vines':'Tending the grove'):['Hoeing young grain','Hoeing young grain','Cutting grain','Cutting grain','Threshing','Threshing','Autumn ploughing','Autumn ploughing','Field work','Field work','Winter maintenance','Winter maintenance'][month];
 const xs=e.polygon.map(p=>p[0]),ys=e.polygon.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys),w=right-left,h=bottom-top;
 return {activity,workers:Math.min(3,Math.max(0,Math.floor(e.labor??0))),fields:Array.from({length:3},(_,i)=>[[left+w*.05,top+h*(.08+i*.29)],[right-w*.05,top+h*(.08+i*.29)],[right-w*.05,top+h*(.29+i*.29)],[left+w*.05,top+h*(.29+i*.29)]]),yard:{x:e.x,y:e.y+18,rx:46,ry:27}};
}
export function hamletSummary(model,hamlet){
 const members=model.estates.filter(e=>hamlet.members.includes(e.id));
 return {holdings:members.length,connected:members.filter(e=>e.connected).length,grain:members.reduce((n,e)=>n+(e.grain??0),0),labor:members.reduce((n,e)=>n+(e.labor??0),0),shipments:members.reduce((n,e)=>n+e.shipments.filter(s=>s.status!=='arrived').length,0)};
}
