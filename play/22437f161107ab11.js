(()=>{var us=1;var fs=3;var Jn=0,Kn=1,Qn=2,jn=3,$n=4,ti=5,ei=6,ni=7,ds=0,ps=1,ms=2;var gi=1,xi=2,vi=3,yi=4,_i=5,Mi=6,Si=7;var bi=300;var gs=302;var ii=1e3,We=1001,si=1002;var xs=1006;var vs=1008;var ys=1009;var Ei=1015;var wi=1023;var qe=2300,fn=2301,cn=2302,ri=2303,ai=2400,oi=2401,li=2402;var Ti="",Nt="srgb",ci="srgb-linear",hi="linear",hn="srgb";var _s=35044;var Xe=2e3,ui=2001;function Mr(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Sr(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function fi(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var Qi={},dn=null;function Ms(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function ht(...s){s=Ms(s);let t="THREE."+s.shift();if(dn)dn("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function $(...s){s=Ms(s);let t="THREE."+s.shift();if(dn)dn("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function un(...s){let t=s.join(" ");t in Qi||(Qi[t]=!0,ht(...s))}var br={[Jn]:Jn,[Qn]:ei,[$n]:$n,[jn]:ti,[Kn]:Kn,[ei]:Qn,[ni]:ni,[ti]:jn},ye=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,t);t.target=null}}},gt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Sc=Math.PI/180,Er=180/Math.PI;function In(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(gt[s&255]+gt[s>>8&255]+gt[s>>16&255]+gt[s>>24&255]+"-"+gt[t&255]+gt[t>>8&255]+"-"+gt[t>>16&15|64]+gt[t>>24&255]+"-"+gt[e&63|128]+gt[e>>8&255]+"-"+gt[e>>16&255]+gt[e>>24&255]+gt[n&255]+gt[n>>8&255]+gt[n>>16&255]+gt[n>>24&255]).toLowerCase()}function k(s,t,e){return Math.max(t,Math.min(e,s))}function wr(s,t){return(s%t+t)%t}function zn(s,t,e){return(1-e)*s+e*t}function Ai(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Tr(s,t){if(t.constructor===Float32Array)return s;let e=Ai(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Ar(s,t){if(t.constructor===Float32Array)return s;let e=Ai(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var Z=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(k(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*i+t.x,this.y=r*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Vt=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,a,l){let c=n[i+0],o=n[i+1],h=n[i+2],u=n[i+3],f=r[a+0],d=r[a+1],p=r[a+2],m=r[a+3];if(u!==m||c!==f||o!==d||h!==p){let y=c*f+o*d+h*p+u*m;y<0&&(f=-f,d=-d,p=-p,m=-m,y=-y);let x=1-l;if(y<.9995){let _=Math.acos(y),T=Math.sin(_);x=Math.sin(x*_)/T,l=Math.sin(l*_)/T,c=c*x+f*l,o=o*x+d*l,h=h*x+p*l,u=u*x+m*l}else{c=c*x+f*l,o=o*x+d*l,h=h*x+p*l,u=u*x+m*l;let _=1/Math.sqrt(c*c+o*o+h*h+u*u);c*=_,o*=_,h*=_,u*=_}}t[e]=c,t[e+1]=o,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,a){let l=n[i],c=n[i+1],o=n[i+2],h=n[i+3],u=r[a],f=r[a+1],d=r[a+2],p=r[a+3];return t[e]=l*p+h*u+c*d-o*f,t[e+1]=c*p+h*f+o*u-l*d,t[e+2]=o*p+h*d+l*f-c*u,t[e+3]=h*p-l*u-c*f-o*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,a=t._order,l=Math.cos,c=Math.sin,o=l(n/2),h=l(i/2),u=l(r/2),f=c(n/2),d=c(i/2),p=c(r/2);switch(a){case"XYZ":this._x=f*h*u+o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u-f*d*p;break;case"YXZ":this._x=f*h*u+o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u+f*d*p;break;case"ZXY":this._x=f*h*u-o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u-f*d*p;break;case"ZYX":this._x=f*h*u-o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u+f*d*p;break;case"YZX":this._x=f*h*u+o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u-f*d*p;break;case"XZY":this._x=f*h*u-o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u+f*d*p;break;default:ht("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],a=e[1],l=e[5],c=e[9],o=e[2],h=e[6],u=e[10],f=n+l+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-o)*d,this._z=(a-i)*d}else if(n>l&&n>u){let d=2*Math.sqrt(1+n-l-u);this._w=(h-c)/d,this._x=.25*d,this._y=(i+a)/d,this._z=(r+o)/d}else if(l>u){let d=2*Math.sqrt(1+l-n-u);this._w=(r-o)/d,this._x=(i+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-l);this._w=(a-i)/d,this._x=(r+o)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(k(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,l=e._x,c=e._y,o=e._z,h=e._w;return this._x=n*h+a*l+i*o-r*c,this._y=i*h+a*c+r*l-n*o,this._z=r*h+a*o+n*c-i*l,this._w=a*h-n*l-i*c-r*o,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,l=this.dot(t);l<0&&(n=-n,i=-i,r=-r,a=-a,l=-l);let c=1-e;if(l<.9995){let o=Math.acos(l),h=Math.sin(o);c=Math.sin(c*o)/h,e=Math.sin(e*o)/h,this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this._onChangeCallback()}else this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},M=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(ji.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(ji.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,a=t.y,l=t.z,c=t.w,o=2*(a*i-l*n),h=2*(l*e-r*i),u=2*(r*n-a*e);return this.x=e+c*o+a*u-l*h,this.y=n+c*h+l*o-r*u,this.z=i+c*u+r*h-a*o,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this.z=k(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this.z=k(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,a=e.x,l=e.y,c=e.z;return this.x=i*c-r*l,this.y=r*a-n*c,this.z=n*l-i*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return kn.copy(this).projectOnVector(t),this.sub(kn)}reflect(t){return this.sub(kn.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(k(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},kn=new M,ji=new Vt,O=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,a,l,c,o){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,l,c,o)}set(t,e,n,i,r,a,l,c,o){let h=this.elements;return h[0]=t,h[1]=i,h[2]=l,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=o,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],l=n[3],c=n[6],o=n[1],h=n[4],u=n[7],f=n[2],d=n[5],p=n[8],m=i[0],y=i[3],x=i[6],_=i[1],T=i[4],b=i[7],E=i[2],A=i[5],L=i[8];return r[0]=a*m+l*_+c*E,r[3]=a*y+l*T+c*A,r[6]=a*x+l*b+c*L,r[1]=o*m+h*_+u*E,r[4]=o*y+h*T+u*A,r[7]=o*x+h*b+u*L,r[2]=f*m+d*_+p*E,r[5]=f*y+d*T+p*A,r[8]=f*x+d*b+p*L,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8];return e*a*h-e*l*o-n*r*h+n*l*c+i*r*o-i*a*c}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8],u=h*a-l*o,f=l*c-h*r,d=o*r-a*c,p=e*u+n*f+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=u*m,t[1]=(i*o-h*n)*m,t[2]=(l*n-i*a)*m,t[3]=f*m,t[4]=(h*e-i*c)*m,t[5]=(i*r-l*e)*m,t[6]=d*m,t[7]=(n*c-o*e)*m,t[8]=(a*e-n*r)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,a,l){let c=Math.cos(r),o=Math.sin(r);return this.set(n*c,n*o,-n*(c*a+o*l)+a+t,-i*o,i*c,-i*(-o*a+c*l)+l+e,0,0,1),this}scale(t,e){return un("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Gn.makeScale(t,e)),this}rotate(t){return un("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Gn.makeRotation(-t)),this}translate(t,e){return un("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Gn.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Gn=new O,$i=new O().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ts=new O().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Rr(){let s={enabled:!0,workingColorSpace:ci,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===hn&&(i.r=Jt(i.r),i.g=Jt(i.g),i.b=Jt(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===hn&&(i.r=Ne(i.r),i.g=Ne(i.g),i.b=Ne(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Ti?hi:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[ci]:{primaries:t,whitePoint:n,transfer:hi,toXYZ:$i,fromXYZ:ts,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Nt},outputColorSpaceConfig:{drawingBufferColorSpace:Nt}},[Nt]:{primaries:t,whitePoint:n,transfer:hn,toXYZ:$i,fromXYZ:ts,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Nt}}}),s}var Dt=Rr();function Jt(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Ne(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var we,pn=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{we===void 0&&(we=fi("canvas")),we.width=t.width,we.height=t.height;let i=we.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=we}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=fi("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=Jt(r[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Jt(e[n]/255)*255):e[n]=Jt(e[n]);return{data:e,width:t.width,height:t.height}}else return ht("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Cr=0,mn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Cr++}),this.uuid=In(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,l=i.length;a<l;a++)i[a].isDataTexture?r.push(Vn(i[a].image)):r.push(Vn(i[a]))}else r=Vn(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function Vn(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?pn.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(ht("Texture: Unable to serialize Texture."),{})}var Ir=0,Hn=new M,Ue=class s extends ye{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=We,i=We,r=xs,a=vs,l=wi,c=ys,o=s.DEFAULT_ANISOTROPY,h=Ti){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ir++}),this.uuid=In(),this.name="",this.source=new mn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=o,this.format=l,this.internalFormat=null,this.type=c,this.offset=new Z(0,0),this.repeat=new Z(1,1),this.center=new Z(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new O,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Hn).x}get height(){return this.source.getSize(Hn).y}get depth(){return this.source.getSize(Hn).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){ht(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){ht(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==bi)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ii:t.x=t.x-Math.floor(t.x);break;case We:t.x=t.x<0?0:1;break;case si:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ii:t.y=t.y-Math.floor(t.y);break;case We:t.y=t.y<0?0:1;break;case si:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ue.DEFAULT_IMAGE=null;Ue.DEFAULT_MAPPING=bi;Ue.DEFAULT_ANISOTROPY=1;var di=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*i+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,c=t.elements,o=c[0],h=c[4],u=c[8],f=c[1],d=c[5],p=c[9],m=c[2],y=c[6],x=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-m)<.01&&Math.abs(p-y)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+m)<.1&&Math.abs(p+y)<.1&&Math.abs(o+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let T=(o+1)/2,b=(d+1)/2,E=(x+1)/2,A=(h+f)/4,L=(u+m)/4,D=(p+y)/4;return T>b&&T>E?T<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(T),i=A/n,r=L/n):b>E?b<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(b),n=A/i,r=D/i):E<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(E),n=L/r,i=D/r),this.set(n,i,r,e),this}let _=Math.sqrt((y-p)*(y-p)+(u-m)*(u-m)+(f-h)*(f-h));return Math.abs(_)<.001&&(_=1),this.x=(y-p)/_,this.y=(u-m)/_,this.z=(f-h)/_,this.w=Math.acos((o+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this.z=k(this.z,t.z,e.z),this.w=k(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this.z=k(this.z,t,e),this.w=k(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var dt=class s{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y)}set(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y){let x=this.elements;return x[0]=t,x[4]=e,x[8]=n,x[12]=i,x[1]=r,x[5]=a,x[9]=l,x[13]=c,x[2]=o,x[6]=h,x[10]=u,x[14]=f,x[3]=d,x[7]=p,x[11]=m,x[15]=y,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Te.setFromMatrixColumn(t,0).length(),r=1/Te.setFromMatrixColumn(t,1).length(),a=1/Te.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,a=Math.cos(n),l=Math.sin(n),c=Math.cos(i),o=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=a*h,d=a*u,p=l*h,m=l*u;e[0]=c*h,e[4]=-c*u,e[8]=o,e[1]=d+p*o,e[5]=f-m*o,e[9]=-l*c,e[2]=m-f*o,e[6]=p+d*o,e[10]=a*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,p=o*h,m=o*u;e[0]=f+m*l,e[4]=p*l-d,e[8]=a*o,e[1]=a*u,e[5]=a*h,e[9]=-l,e[2]=d*l-p,e[6]=m+f*l,e[10]=a*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,p=o*h,m=o*u;e[0]=f-m*l,e[4]=-a*u,e[8]=p+d*l,e[1]=d+p*l,e[5]=a*h,e[9]=m-f*l,e[2]=-a*o,e[6]=l,e[10]=a*c}else if(t.order==="ZYX"){let f=a*h,d=a*u,p=l*h,m=l*u;e[0]=c*h,e[4]=p*o-d,e[8]=f*o+m,e[1]=c*u,e[5]=m*o+f,e[9]=d*o-p,e[2]=-o,e[6]=l*c,e[10]=a*c}else if(t.order==="YZX"){let f=a*c,d=a*o,p=l*c,m=l*o;e[0]=c*h,e[4]=m-f*u,e[8]=p*u+d,e[1]=u,e[5]=a*h,e[9]=-l*h,e[2]=-o*h,e[6]=d*u+p,e[10]=f-m*u}else if(t.order==="XZY"){let f=a*c,d=a*o,p=l*c,m=l*o;e[0]=c*h,e[4]=-u,e[8]=o*h,e[1]=f*u+m,e[5]=a*h,e[9]=d*u-p,e[2]=p*u-d,e[6]=l*h,e[10]=m*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Pr,t,Lr)}lookAt(t,e,n){let i=this.elements;return Tt.subVectors(t,e),Tt.lengthSq()===0&&(Tt.z=1),Tt.normalize(),ne.crossVectors(n,Tt),ne.lengthSq()===0&&(Math.abs(n.z)===1?Tt.x+=1e-4:Tt.z+=1e-4,Tt.normalize(),ne.crossVectors(n,Tt)),ne.normalize(),tn.crossVectors(Tt,ne),i[0]=ne.x,i[4]=tn.x,i[8]=Tt.x,i[1]=ne.y,i[5]=tn.y,i[9]=Tt.y,i[2]=ne.z,i[6]=tn.z,i[10]=Tt.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],l=n[4],c=n[8],o=n[12],h=n[1],u=n[5],f=n[9],d=n[13],p=n[2],m=n[6],y=n[10],x=n[14],_=n[3],T=n[7],b=n[11],E=n[15],A=i[0],L=i[4],D=i[8],S=i[12],P=i[1],U=i[5],F=i[9],V=i[13],X=i[2],z=i[6],at=i[10],Pt=i[14],Bt=i[3],q=i[7],lt=i[11],St=i[15];return r[0]=a*A+l*P+c*X+o*Bt,r[4]=a*L+l*U+c*z+o*q,r[8]=a*D+l*F+c*at+o*lt,r[12]=a*S+l*V+c*Pt+o*St,r[1]=h*A+u*P+f*X+d*Bt,r[5]=h*L+u*U+f*z+d*q,r[9]=h*D+u*F+f*at+d*lt,r[13]=h*S+u*V+f*Pt+d*St,r[2]=p*A+m*P+y*X+x*Bt,r[6]=p*L+m*U+y*z+x*q,r[10]=p*D+m*F+y*at+x*lt,r[14]=p*S+m*V+y*Pt+x*St,r[3]=_*A+T*P+b*X+E*Bt,r[7]=_*L+T*U+b*z+E*q,r[11]=_*D+T*F+b*at+E*lt,r[15]=_*S+T*V+b*Pt+E*St,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],a=t[1],l=t[5],c=t[9],o=t[13],h=t[2],u=t[6],f=t[10],d=t[14],p=t[3],m=t[7],y=t[11],x=t[15],_=c*d-o*f,T=l*d-o*u,b=l*f-c*u,E=a*d-o*h,A=a*f-c*h,L=a*u-l*h;return e*(m*_-y*T+x*b)-n*(p*_-y*E+x*A)+i*(p*T-m*E+x*L)-r*(p*b-m*A+y*L)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],a=t[5],l=t[9],c=t[2],o=t[6],h=t[10];return e*(a*h-l*o)-n*(r*h-l*c)+i*(r*o-a*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8],u=t[9],f=t[10],d=t[11],p=t[12],m=t[13],y=t[14],x=t[15],_=e*l-n*a,T=e*c-i*a,b=e*o-r*a,E=n*c-i*l,A=n*o-r*l,L=i*o-r*c,D=h*m-u*p,S=h*y-f*p,P=h*x-d*p,U=u*y-f*m,F=u*x-d*m,V=f*x-d*y,X=_*V-T*F+b*U+E*P-A*S+L*D;if(X===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let z=1/X;return t[0]=(l*V-c*F+o*U)*z,t[1]=(i*F-n*V-r*U)*z,t[2]=(m*L-y*A+x*E)*z,t[3]=(f*A-u*L-d*E)*z,t[4]=(c*P-a*V-o*S)*z,t[5]=(e*V-i*P+r*S)*z,t[6]=(y*b-p*L-x*T)*z,t[7]=(h*L-f*b+d*T)*z,t[8]=(a*F-l*P+o*D)*z,t[9]=(n*P-e*F-r*D)*z,t[10]=(p*A-m*b+x*_)*z,t[11]=(u*b-h*A-d*_)*z,t[12]=(l*S-a*U-c*D)*z,t[13]=(e*U-n*S+i*D)*z,t[14]=(m*T-p*E-y*_)*z,t[15]=(h*E-u*T+f*_)*z,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,a=t.x,l=t.y,c=t.z,o=r*a,h=r*l;return this.set(o*a+n,o*l-i*c,o*c+i*l,0,o*l+i*c,h*l+n,h*c-i*a,0,o*c-i*l,h*c+i*a,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,a){return this.set(1,n,r,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,a=e._y,l=e._z,c=e._w,o=r+r,h=a+a,u=l+l,f=r*o,d=r*h,p=r*u,m=a*h,y=a*u,x=l*u,_=c*o,T=c*h,b=c*u,E=n.x,A=n.y,L=n.z;return i[0]=(1-(m+x))*E,i[1]=(d+b)*E,i[2]=(p-T)*E,i[3]=0,i[4]=(d-b)*A,i[5]=(1-(f+x))*A,i[6]=(y+_)*A,i[7]=0,i[8]=(p+T)*L,i[9]=(y-_)*L,i[10]=(1-(f+m))*L,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=Te.set(i[0],i[1],i[2]).length(),l=Te.set(i[4],i[5],i[6]).length(),c=Te.set(i[8],i[9],i[10]).length();r<0&&(a=-a),kt.copy(this);let o=1/a,h=1/l,u=1/c;return kt.elements[0]*=o,kt.elements[1]*=o,kt.elements[2]*=o,kt.elements[4]*=h,kt.elements[5]*=h,kt.elements[6]*=h,kt.elements[8]*=u,kt.elements[9]*=u,kt.elements[10]*=u,e.setFromRotationMatrix(kt),n.x=a,n.y=l,n.z=c,this}makePerspective(t,e,n,i,r,a,l=Xe,c=!1){let o=this.elements,h=2*r/(e-t),u=2*r/(n-i),f=(e+t)/(e-t),d=(n+i)/(n-i),p,m;if(c)p=r/(a-r),m=a*r/(a-r);else if(l===Xe)p=-(a+r)/(a-r),m=-2*a*r/(a-r);else if(l===ui)p=-a/(a-r),m=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return o[0]=h,o[4]=0,o[8]=f,o[12]=0,o[1]=0,o[5]=u,o[9]=d,o[13]=0,o[2]=0,o[6]=0,o[10]=p,o[14]=m,o[3]=0,o[7]=0,o[11]=-1,o[15]=0,this}makeOrthographic(t,e,n,i,r,a,l=Xe,c=!1){let o=this.elements,h=2/(e-t),u=2/(n-i),f=-(e+t)/(e-t),d=-(n+i)/(n-i),p,m;if(c)p=1/(a-r),m=a/(a-r);else if(l===Xe)p=-2/(a-r),m=-(a+r)/(a-r);else if(l===ui)p=-1/(a-r),m=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return o[0]=h,o[4]=0,o[8]=0,o[12]=f,o[1]=0,o[5]=u,o[9]=0,o[13]=d,o[2]=0,o[6]=0,o[10]=p,o[14]=m,o[3]=0,o[7]=0,o[11]=0,o[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Te=new M,kt=new dt,Pr=new M(0,0,0),Lr=new M(1,1,1),ne=new M,tn=new M,Tt=new M,es=new dt,ns=new Vt,ae=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],a=i[4],l=i[8],c=i[1],o=i[5],h=i[9],u=i[2],f=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(k(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,o),this._z=0);break;case"YXZ":this._x=Math.asin(-k(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(l,d),this._z=Math.atan2(c,o)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(k(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,o)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-k(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,o));break;case"YZX":this._z=Math.asin(k(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,o),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(l,d));break;case"XZY":this._z=Math.asin(-k(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,o),this._y=Math.atan2(l,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:ht("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return es.makeRotationFromQuaternion(t),this.setFromRotationMatrix(es,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return ns.setFromEuler(this),this.setFromQuaternion(ns,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ae.DEFAULT_ORDER="XYZ";var gn=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Dr=0,is=new M,Ae=new Vt,Yt=new dt,en=new M,ke=new M,Nr=new M,Ur=new Vt,ss=new M(1,0,0),rs=new M(0,1,0),as=new M(0,0,1),os={type:"added"},Fr={type:"removed"},Re={type:"childadded",child:null},Wn={type:"childremoved",child:null},_e=class s extends ye{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Dr++}),this.uuid=In(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new M,e=new ae,n=new Vt,i=new M(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new dt},normalMatrix:{value:new O}}),this.matrix=new dt,this.matrixWorld=new dt,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new gn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ae.setFromAxisAngle(t,e),this.quaternion.multiply(Ae),this}rotateOnWorldAxis(t,e){return Ae.setFromAxisAngle(t,e),this.quaternion.premultiply(Ae),this}rotateX(t){return this.rotateOnAxis(ss,t)}rotateY(t){return this.rotateOnAxis(rs,t)}rotateZ(t){return this.rotateOnAxis(as,t)}translateOnAxis(t,e){return is.copy(t).applyQuaternion(this.quaternion),this.position.add(is.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ss,t)}translateY(t){return this.translateOnAxis(rs,t)}translateZ(t){return this.translateOnAxis(as,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Yt.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?en.copy(t):en.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),ke.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Yt.lookAt(ke,en,this.up):Yt.lookAt(en,ke,this.up),this.quaternion.setFromRotationMatrix(Yt),i&&(Yt.extractRotation(i.matrixWorld),Ae.setFromRotationMatrix(Yt),this.quaternion.premultiply(Ae.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?($("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(os),Re.child=t,this.dispatchEvent(Re),Re.child=null):$("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Fr),Wn.child=t,this.dispatchEvent(Wn),Wn.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Yt.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Yt.multiply(t.parent.matrixWorld)),t.applyMatrix4(Yt),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(os),Re.child=t,this.dispatchEvent(Re),Re.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ke,t,Nr),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ke,Ur,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,l=r.length;a<l;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(l=>({...l,boundingBox:l.boundingBox?l.boundingBox.toJSON():void 0,boundingSphere:l.boundingSphere?l.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(l=>({...l})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(l,c){return l[c.uuid]===void 0&&(l[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){let c=l.shapes;if(Array.isArray(c))for(let o=0,h=c.length;o<h;o++){let u=c[o];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let l=[];for(let c=0,o=this.material.length;c<o;c++)l.push(r(t.materials,this.material[c]));i.material=l}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let l=0;l<this.children.length;l++)i.children.push(this.children[l].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let l=0;l<this.animations.length;l++){let c=this.animations[l];i.animations.push(r(t.animations,c))}}if(e){let l=a(t.geometries),c=a(t.materials),o=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),d=a(t.animations),p=a(t.nodes);l.length>0&&(n.geometries=l),c.length>0&&(n.materials=c),o.length>0&&(n.textures=o),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function a(l){let c=[];for(let o in l){let h=l[o];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};_e.DEFAULT_UP=new M(0,1,0);_e.DEFAULT_MATRIX_AUTO_UPDATE=!0;_e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ss={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ie={h:0,s:0,l:0},nn={h:0,s:0,l:0};function Xn(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var rt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Nt){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Dt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Dt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Dt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Dt.workingColorSpace){if(t=wr(t,1),e=k(e,0,1),n=k(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=Xn(a,r,t+1/3),this.g=Xn(a,r,t),this.b=Xn(a,r,t-1/3)}return Dt.colorSpaceToWorking(this,i),this}setStyle(t,e=Nt){function n(r){r!==void 0&&parseFloat(r)<1&&ht("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=i[1],l=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:ht("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);ht("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Nt){let n=Ss[t.toLowerCase()];return n!==void 0?this.setHex(n,e):ht("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Jt(t.r),this.g=Jt(t.g),this.b=Jt(t.b),this}copyLinearToSRGB(t){return this.r=Ne(t.r),this.g=Ne(t.g),this.b=Ne(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Nt){return Dt.workingToColorSpace(xt.copy(this),t),Math.round(k(xt.r*255,0,255))*65536+Math.round(k(xt.g*255,0,255))*256+Math.round(k(xt.b*255,0,255))}getHexString(t=Nt){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Dt.workingColorSpace){Dt.workingToColorSpace(xt.copy(this),e);let n=xt.r,i=xt.g,r=xt.b,a=Math.max(n,i,r),l=Math.min(n,i,r),c,o,h=(l+a)/2;if(l===a)c=0,o=0;else{let u=a-l;switch(o=h<=.5?u/(a+l):u/(2-a-l),a){case n:c=(i-r)/u+(i<r?6:0);break;case i:c=(r-n)/u+2;break;case r:c=(n-i)/u+4;break}c/=6}return t.h=c,t.s=o,t.l=h,t}getRGB(t,e=Dt.workingColorSpace){return Dt.workingToColorSpace(xt.copy(this),e),t.r=xt.r,t.g=xt.g,t.b=xt.b,t}getStyle(t=Nt){Dt.workingToColorSpace(xt.copy(this),t);let e=xt.r,n=xt.g,i=xt.b;return t!==Nt?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ie),this.setHSL(ie.h+t,ie.s+e,ie.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ie),t.getHSL(nn);let n=zn(ie.h,nn.h,e),i=zn(ie.s,nn.s,e),r=zn(ie.l,nn.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},xt=new rt;rt.NAMES=Ss;var oe=class{constructor(t=new M(1/0,1/0,1/0),e=new M(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Gt.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Gt.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Gt.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,l=r.count;a<l;a++)t.isMesh===!0?t.getVertexPosition(a,Gt):Gt.fromBufferAttribute(r,a),Gt.applyMatrix4(t.matrixWorld),this.expandByPoint(Gt);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),sn.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),sn.copy(n.boundingBox)),sn.applyMatrix4(t.matrixWorld),this.union(sn)}let i=t.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Gt),Gt.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ge),rn.subVectors(this.max,Ge),Ce.subVectors(t.a,Ge),Ie.subVectors(t.b,Ge),Pe.subVectors(t.c,Ge),se.subVectors(Ie,Ce),re.subVectors(Pe,Ie),xe.subVectors(Ce,Pe);let e=[0,-se.z,se.y,0,-re.z,re.y,0,-xe.z,xe.y,se.z,0,-se.x,re.z,0,-re.x,xe.z,0,-xe.x,-se.y,se.x,0,-re.y,re.x,0,-xe.y,xe.x,0];return!qn(e,Ce,Ie,Pe,rn)||(e=[1,0,0,0,1,0,0,0,1],!qn(e,Ce,Ie,Pe,rn))?!1:(an.crossVectors(se,re),e=[an.x,an.y,an.z],qn(e,Ce,Ie,Pe,rn))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Gt).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Gt).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Zt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Zt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Zt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Zt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Zt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Zt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Zt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Zt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Zt),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Zt=[new M,new M,new M,new M,new M,new M,new M,new M],Gt=new M,sn=new oe,Ce=new M,Ie=new M,Pe=new M,se=new M,re=new M,xe=new M,Ge=new M,rn=new M,an=new M,ve=new M;function qn(s,t,e,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){ve.fromArray(s,r);let l=i.x*Math.abs(ve.x)+i.y*Math.abs(ve.y)+i.z*Math.abs(ve.z),c=t.dot(ve),o=e.dot(ve),h=n.dot(ve);if(Math.max(-Math.max(c,o,h),Math.min(c,o,h))>l)return!1}return!0}var st=new M,on=new Z,Or=0,et=class extends ye{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Or++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=_s,this.updateRanges=[],this.gpuType=Ei,this.version=0,this._normalizationScale=t!==void 0?Ai(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)on.fromBufferAttribute(this,e),on.applyMatrix3(t),this.setXY(e,on.x,on.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyMatrix3(t),this.setXYZ(e,st.x,st.y,st.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyMatrix4(t),this.setXYZ(e,st.x,st.y,st.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyNormalMatrix(t),this.setXYZ(e,st.x,st.y,st.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.transformDirection(t),this.setXYZ(e,st.x,st.y,st.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Tr(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Ar(t,this.array)}};var xn=class extends et{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var vn=class extends et{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var nt=class extends et{constructor(t,e,n){super(new Float32Array(t),e,n)}},Br=new oe,Ve=new M,Yn=new M,yn=class{constructor(t=new M,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Br.setFromPoints(t).getCenter(n);let i=0;for(let r=0,a=t.length;r<a;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ve.subVectors(t,this.center);let e=Ve.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Ve,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Yn.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ve.copy(t.center).add(Yn)),this.expandByPoint(Ve.copy(t.center).sub(Yn))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},zr=0,Lt=new dt,Zn=new _e,Le=new M,At=new oe,He=new oe,ct=new M,bt=class s extends ye{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:zr++}),this.uuid=In(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Mr(t)?vn:xn)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new O().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Lt.makeRotationFromQuaternion(t),this.applyMatrix4(Lt),this}rotateX(t){return Lt.makeRotationX(t),this.applyMatrix4(Lt),this}rotateY(t){return Lt.makeRotationY(t),this.applyMatrix4(Lt),this}rotateZ(t){return Lt.makeRotationZ(t),this.applyMatrix4(Lt),this}translate(t,e,n){return Lt.makeTranslation(t,e,n),this.applyMatrix4(Lt),this}scale(t,e,n){return Lt.makeScale(t,e,n),this.applyMatrix4(Lt),this}lookAt(t){return Zn.lookAt(t),Zn.updateMatrix(),this.applyMatrix4(Zn.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Le).negate(),this.translate(Le.x,Le.y,Le.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let a=t[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new nt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&ht("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new oe);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){$("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new M(-1/0,-1/0,-1/0),new M(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];At.setFromBufferAttribute(r),this.morphTargetsRelative?(ct.addVectors(this.boundingBox.min,At.min),this.boundingBox.expandByPoint(ct),ct.addVectors(this.boundingBox.max,At.max),this.boundingBox.expandByPoint(ct)):(this.boundingBox.expandByPoint(At.min),this.boundingBox.expandByPoint(At.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&$('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new yn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){$("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new M,1/0);return}if(t){let n=this.boundingSphere.center;if(At.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let l=e[r];He.setFromBufferAttribute(l),this.morphTargetsRelative?(ct.addVectors(At.min,He.min),At.expandByPoint(ct),ct.addVectors(At.max,He.max),At.expandByPoint(ct)):(At.expandByPoint(He.min),At.expandByPoint(He.max))}At.getCenter(n);let i=0;for(let r=0,a=t.count;r<a;r++)ct.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(ct));if(e)for(let r=0,a=e.length;r<a;r++){let l=e[r],c=this.morphTargetsRelative;for(let o=0,h=l.count;o<h;o++)ct.fromBufferAttribute(l,o),c&&(Le.fromBufferAttribute(t,o),ct.add(Le)),i=Math.max(i,n.distanceToSquared(ct))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&$('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){$("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new et(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let l=[],c=[],o=new Uint8Array(n.count);for(let S=0;S<n.count;S++)l[S]=new M,c[S]=new M;let h=new M,u=new M,f=new M,d=new Z,p=new Z,m=new Z,y=new M,x=new M;function _(S,P,U){o[S]=o[P]=o[U]=1,h.fromBufferAttribute(n,S),u.fromBufferAttribute(n,P),f.fromBufferAttribute(n,U),d.fromBufferAttribute(r,S),p.fromBufferAttribute(r,P),m.fromBufferAttribute(r,U),u.sub(h),f.sub(h),p.sub(d),m.sub(d);let F=1/(p.x*m.y-m.x*p.y);isFinite(F)&&(y.copy(u).multiplyScalar(m.y).addScaledVector(f,-p.y).multiplyScalar(F),x.copy(f).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(F),l[S].add(y),l[P].add(y),l[U].add(y),c[S].add(x),c[P].add(x),c[U].add(x))}let T=this.groups;T.length===0&&(T=[{start:0,count:t.count}]);for(let S=0,P=T.length;S<P;++S){let U=T[S],F=U.start,V=U.count;for(let X=F,z=F+V;X<z;X+=3)_(t.getX(X+0),t.getX(X+1),t.getX(X+2))}let b=new M,E=new M,A=new M,L=new M;function D(S){A.fromBufferAttribute(i,S),L.copy(A);let P=l[S];b.copy(P),b.sub(A.multiplyScalar(A.dot(P))).normalize(),E.crossVectors(L,P);let F=E.dot(c[S])<0?-1:1;a.setXYZW(S,b.x,b.y,b.z,F)}for(let S=0,P=n.count;S<P;++S)o[S]&&D(S);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new et(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let i=new M,r=new M,a=new M,l=new M,c=new M,o=new M,h=new M,u=new M;if(t)for(let f=0,d=t.count;f<d;f+=3){let p=t.getX(f+0),m=t.getX(f+1),y=t.getX(f+2);i.fromBufferAttribute(e,p),r.fromBufferAttribute(e,m),a.fromBufferAttribute(e,y),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),l.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.fromBufferAttribute(n,y),l.add(h),c.add(h),o.add(h),n.setXYZ(p,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z),n.setXYZ(y,o.x,o.y,o.z)}else for(let f=0,d=e.count;f<d;f+=3)i.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ct.fromBufferAttribute(t,e),ct.normalize(),t.setXYZ(e,ct.x,ct.y,ct.z)}toNonIndexed(){function t(l,c){let o=l.array,h=l.itemSize,u=l.normalized,f=new o.constructor(c.length*h),d=0,p=0;for(let m=0,y=c.length;m<y;m++){l.isInterleavedBufferAttribute?d=c[m]*l.data.stride+l.offset:d=c[m]*h;for(let x=0;x<h;x++)f[p++]=o[d++]}return new et(f,h,u)}if(this.index===null)return ht("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let l in i){let c=i[l],o=t(c,n);e.setAttribute(l,o)}let r=this.morphAttributes;for(let l in r){let c=[],o=r[l];for(let h=0,u=o.length;h<u;h++){let f=o[h],d=t(f,n);c.push(d)}e.morphAttributes[l]=c}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let l=0,c=a.length;l<c;l++){let o=a[l];e.addGroup(o.start,o.count,o.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let o in c)c[o]!==void 0&&(t[o]=c[o]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let o=n[c];t.data.attributes[c]=o.toJSON(t.data)}let i={},r=!1;for(let c in this.morphAttributes){let o=this.morphAttributes[c],h=[];for(let u=0,f=o.length;u<f;u++){let d=o[u];h.push(d.toJSON(t.data))}h.length>0&&(i[c]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let l=this.boundingSphere;return l!==null&&(t.data.boundingSphere=l.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let o in i){let h=i[o];this.setAttribute(o,h.clone(e))}let r=t.morphAttributes;for(let o in r){let h=[],u=r[o];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[o]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let o=0,h=a.length;o<h;o++){let u=a[o];this.addGroup(u.start,u.count,u.materialIndex)}let l=t.boundingBox;l!==null&&(this.boundingBox=l.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Rt=class s extends bt{constructor(t=1,e=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};let l=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);let c=[],o=[],h=[],u=[],f=0,d=0;p("z","y","x",-1,-1,n,e,t,a,r,0),p("z","y","x",1,-1,n,e,-t,a,r,1),p("x","z","y",1,1,t,n,e,i,a,2),p("x","z","y",1,-1,t,n,-e,i,a,3),p("x","y","z",1,-1,t,e,n,i,r,4),p("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(c),this.setAttribute("position",new nt(o,3)),this.setAttribute("normal",new nt(h,3)),this.setAttribute("uv",new nt(u,2));function p(m,y,x,_,T,b,E,A,L,D,S){let P=b/L,U=E/D,F=b/2,V=E/2,X=A/2,z=L+1,at=D+1,Pt=0,Bt=0,q=new M;for(let lt=0;lt<at;lt++){let St=lt*U-V;for(let Xt=0;Xt<z;Xt++){let zt=Xt*P-F;q[m]=zt*_,q[y]=St*T,q[x]=X,o.push(q.x,q.y,q.z),q[m]=0,q[y]=0,q[x]=A>0?1:-1,h.push(q.x,q.y,q.z),u.push(Xt/L),u.push(1-lt/D),Pt+=1}}for(let lt=0;lt<D;lt++)for(let St=0;St<L;St++){let Xt=f+St+z*lt,zt=f+St+z*(lt+1),$e=f+(St+1)+z*(lt+1),ee=f+(St+1)+z*lt;c.push(Xt,zt,ee),c.push(zt,$e,ee),Bt+=6}l.addGroup(d,Bt,S),d+=Bt,f+=Pt}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Me=class s extends bt{constructor(t=1,e=1,n=4,i=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:t,height:e,capSegments:n,radialSegments:i,heightSegments:r},e=Math.max(0,e),n=Math.max(1,Math.floor(n)),i=Math.max(3,Math.floor(i)),r=Math.max(1,Math.floor(r));let a=[],l=[],c=[],o=[],h=e/2,u=Math.PI/2*t,f=e,d=2*u+f,p=n*2+r,m=i+1,y=new M,x=new M;for(let _=0;_<=p;_++){let T=0,b=0,E=0,A=0;if(_<=n){let S=_/n,P=S*Math.PI/2;b=-h-t*Math.cos(P),E=t*Math.sin(P),A=-t*Math.cos(P),T=S*u}else if(_<=n+r){let S=(_-n)/r;b=-h+S*e,E=t,A=0,T=u+S*f}else{let S=(_-n-r)/n,P=S*Math.PI/2;b=h+t*Math.sin(P),E=t*Math.cos(P),A=t*Math.sin(P),T=u+f+S*u}let L=Math.max(0,Math.min(1,T/d)),D=0;_===0?D=.5/i:_===p&&(D=-.5/i);for(let S=0;S<=i;S++){let P=S/i,U=P*Math.PI*2,F=Math.sin(U),V=Math.cos(U);x.x=-E*V,x.y=b,x.z=E*F,l.push(x.x,x.y,x.z),y.set(-E*V,A,E*F),y.normalize(),c.push(y.x,y.y,y.z),o.push(P+D,L)}if(_>0){let S=(_-1)*m;for(let P=0;P<i;P++){let U=S+P,F=S+P+1,V=_*m+P,X=_*m+P+1;a.push(U,F,V),a.push(F,X,V)}}}this.setIndex(a),this.setAttribute("position",new nt(l,3)),this.setAttribute("normal",new nt(c,3)),this.setAttribute("uv",new nt(o,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}};var vt=class s extends bt{constructor(t=1,e=1,n=1,i=32,r=1,a=!1,l=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:l,thetaLength:c};let o=this;i=Math.floor(i),r=Math.floor(r);let h=[],u=[],f=[],d=[],p=0,m=[],y=n/2,x=0;_(),a===!1&&(t>0&&T(!0),e>0&&T(!1)),this.setIndex(h),this.setAttribute("position",new nt(u,3)),this.setAttribute("normal",new nt(f,3)),this.setAttribute("uv",new nt(d,2));function _(){let b=new M,E=new M,A=0,L=(e-t)/n;for(let D=0;D<=r;D++){let S=[],P=D/r,U=P*(e-t)+t;for(let F=0;F<=i;F++){let V=F/i,X=V*c+l,z=Math.sin(X),at=Math.cos(X);E.x=U*z,E.y=-P*n+y,E.z=U*at,u.push(E.x,E.y,E.z),b.set(z,L,at).normalize(),f.push(b.x,b.y,b.z),d.push(V,1-P),S.push(p++)}m.push(S)}for(let D=0;D<i;D++)for(let S=0;S<r;S++){let P=m[S][D],U=m[S+1][D],F=m[S+1][D+1],V=m[S][D+1];(t>0||S!==0)&&(h.push(P,U,V),A+=3),(e>0||S!==r-1)&&(h.push(U,F,V),A+=3)}o.addGroup(x,A,0),x+=A}function T(b){let E=p,A=new Z,L=new M,D=0,S=b===!0?t:e,P=b===!0?1:-1;for(let F=1;F<=i;F++)u.push(0,y*P,0),f.push(0,P,0),d.push(.5,.5),p++;let U=p;for(let F=0;F<=i;F++){let X=F/i*c+l,z=Math.cos(X),at=Math.sin(X);L.x=S*at,L.y=y*P,L.z=S*z,u.push(L.x,L.y,L.z),f.push(0,P,0),A.x=z*.5+.5,A.y=at*.5*P+.5,d.push(A.x,A.y),p++}for(let F=0;F<i;F++){let V=E+F,X=U+F;b===!0?h.push(X,X+1,V):h.push(X+1,X,V),D+=3}o.addGroup(x,D,b===!0?1:2),x+=D}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Ye=class s extends vt{constructor(t=1,e=1,n=32,i=1,r=!1,a=0,l=Math.PI*2){super(0,t,e,n,i,r,a,l),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:a,thetaLength:l}}static fromJSON(t){return new s(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var le=class s extends bt{constructor(t=[new Z(0,-.5),new Z(.5,0),new Z(0,.5)],e=12,n=0,i=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:i},e=Math.floor(e),i=k(i,0,Math.PI*2);let r=[],a=[],l=[],c=[],o=[],h=1/e,u=new M,f=new Z,d=new M,p=new M,m=new M,y=0,x=0;for(let _=0;_<=t.length-1;_++)switch(_){case 0:y=t[_+1].x-t[_].x,x=t[_+1].y-t[_].y,d.x=x*1,d.y=-y,d.z=x*0,m.copy(d),d.normalize(),c.push(d.x,d.y,d.z);break;case t.length-1:m.normalize(),c.push(m.x,m.y,m.z);break;default:y=t[_+1].x-t[_].x,x=t[_+1].y-t[_].y,d.x=x*1,d.y=-y,d.z=x*0,p.copy(d),d.x+=m.x,d.y+=m.y,d.z+=m.z,d.normalize(),c.push(d.x,d.y,d.z),m.copy(p)}for(let _=0;_<=e;_++){let T=n+_*h*i,b=Math.sin(T),E=Math.cos(T);for(let A=0;A<=t.length-1;A++){u.x=t[A].x*b,u.y=t[A].y,u.z=t[A].x*E,a.push(u.x,u.y,u.z),f.x=_/e,f.y=A/(t.length-1),l.push(f.x,f.y);let L=c[3*A+0]*b,D=c[3*A+1],S=c[3*A+0]*E;o.push(L,D,S)}}for(let _=0;_<e;_++)for(let T=0;T<t.length-1;T++){let b=T+_*t.length,E=b,A=b+t.length,L=b+t.length+1,D=b+1;r.push(E,A,D),r.push(L,D,A)}this.setIndex(r),this.setAttribute("position",new nt(a,3)),this.setAttribute("uv",new nt(l,2)),this.setAttribute("normal",new nt(o,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.points,t.segments,t.phiStart,t.phiLength)}};var ut=class s extends bt{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,a=0,l=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:a,thetaLength:l},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(a+l,Math.PI),o=0,h=[],u=new M,f=new M,d=[],p=[],m=[],y=[];for(let x=0;x<=n;x++){let _=[],T=x/n,b=a+T*l,E=t*Math.cos(b),A=Math.sqrt(t*t-E*E),L=0;x===0&&a===0?L=.5/e:x===n&&c===Math.PI&&(L=-.5/e);for(let D=0;D<=e;D++){let S=D/e,P=i+S*r;u.x=-A*Math.cos(P),u.y=E,u.z=A*Math.sin(P),p.push(u.x,u.y,u.z),f.copy(u).normalize(),m.push(f.x,f.y,f.z),y.push(S+L,1-T),_.push(o++)}h.push(_)}for(let x=0;x<n;x++)for(let _=0;_<e;_++){let T=h[x][_+1],b=h[x][_],E=h[x+1][_],A=h[x+1][_+1];(x!==0||a>0)&&d.push(T,b,A),(x!==n-1||c<Math.PI)&&d.push(b,E,A)}this.setIndex(d),this.setAttribute("position",new nt(p,3)),this.setAttribute("normal",new nt(m,3)),this.setAttribute("uv",new nt(y,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var H=class s extends bt{constructor(t=1,e=.4,n=12,i=48,r=Math.PI*2,a=0,l=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:i,arc:r,thetaStart:a,thetaLength:l},n=Math.floor(n),i=Math.floor(i);let c=[],o=[],h=[],u=[],f=new M,d=new M,p=new M;for(let m=0;m<=n;m++){let y=a+m/n*l;for(let x=0;x<=i;x++){let _=x/i*r;d.x=(t+e*Math.cos(y))*Math.cos(_),d.y=(t+e*Math.cos(y))*Math.sin(_),d.z=e*Math.sin(y),o.push(d.x,d.y,d.z),f.x=t*Math.cos(_),f.y=t*Math.sin(_),p.subVectors(d,f).normalize(),h.push(p.x,p.y,p.z),u.push(x/i),u.push(m/n)}}for(let m=1;m<=n;m++)for(let y=1;y<=i;y++){let x=(i+1)*m+y-1,_=(i+1)*(m-1)+y-1,T=(i+1)*(m-1)+y,b=(i+1)*m+y;c.push(x,_,b),c.push(_,T,b)}this.setIndex(c),this.setAttribute("position",new nt(o,3)),this.setAttribute("normal",new nt(h,3)),this.setAttribute("uv",new nt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};function bs(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(ls(i))i.isRenderTargetTexture?(ht("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(ls(i[0])){let r=[];for(let a=0,l=i.length;a<l;a++)r[a]=i[a].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function Et(s){let t={};for(let e=0;e<s.length;e++){let n=bs(s[e]);for(let i in n)t[i]=n[i]}return t}function ls(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function De(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function ln(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var ce=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<i)){for(let l=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===l)break;if(r=i,i=e[++n],t<i)break t}a=e.length;break e}if(!(t>=r)){let l=e[1];t<l&&(n=2,r=l);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(i=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let l=n+a>>>1;t<e[l]?a=l:n=l+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let a=0;a!==i;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},_n=class extends ce{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ai,endingEnd:ai}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,a=t+1,l=i[r],c=i[a];if(l===void 0)switch(this.getSettings_().endingStart){case oi:r=t,l=2*e-n;break;case li:r=i.length-2,l=e+i[r]-i[r+1];break;default:r=t,l=n}if(c===void 0)switch(this.getSettings_().endingEnd){case oi:a=t,c=2*n-e;break;case li:a=1,c=n+i[1]-i[0];break;default:a=t-1,c=e}let o=(n-e)*.5,h=this.valueSize;this._weightPrev=o/(e-l),this._weightNext=o/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),m=p*p,y=m*p,x=-f*y+2*f*m-f*p,_=(1+f)*y+(-1.5-2*f)*m+(-.5+f)*p+1,T=(-1-d)*y+(1.5+d)*m+.5*p,b=d*y-d*m;for(let E=0;E!==l;++E)r[E]=x*a[h+E]+_*a[o+E]+T*a[c+E]+b*a[u+E];return r}},Mn=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=(n-e)/(i-e),u=1-h;for(let f=0;f!==l;++f)r[f]=a[o+f]*u+a[c+f]*h;return r}},Sn=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},bn=class extends ce{interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=this.inTangents,u=this.outTangents;if(!h||!u){let p=(n-e)/(i-e),m=1-p;for(let y=0;y!==l;++y)r[y]=a[o+y]*m+a[c+y]*p;return r}let f=l*2,d=t-1;for(let p=0;p!==l;++p){let m=a[o+p],y=a[c+p],x=d*f+p*2,_=u[x],T=u[x+1],b=t*f+p*2,E=h[b],A=h[b+1],L=Gr(n,e,_,E,i);r[p]=Es(L,m,T,A,y)}return r}};function Es(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function kr(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function Gr(s,t,e,n,i){let r=(s-t)/(i-t);for(let a=0;a<8;a++){let l=Es(r,t,e,n,i)-s;if(Math.abs(l)<1e-10)break;let c=kr(r,t,e,n,i);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-l/c))}return r}var Ct=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=De(e,this.TimeBufferType),this.values=De(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:De(t.times,Array),values:De(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),ln(t.settings)&&(n.settings={inTangents:De(t.settings.inTangents,Array),outTangents:De(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Sn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Mn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new _n(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new bn(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case qe:e=this.InterpolantFactoryMethodDiscrete;break;case fn:e=this.InterpolantFactoryMethodLinear;break;case cn:e=this.InterpolantFactoryMethodSmooth;break;case ri:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return ht("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return qe;case this.InterpolantFactoryMethodLinear:return fn;case this.InterpolantFactoryMethodSmooth:return cn;case this.InterpolantFactoryMethodBezier:return ri}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;ln(this.settings)&&(cs(this.settings.inTangents,t),cs(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;ln(this.settings)&&(hs(this.settings.inTangents,t),hs(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,a=i-1;for(;r!==i&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==i){r>=a&&(a=Math.max(a,1),r=a-1);let l=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*l,a*l)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&($("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&($("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let l=0;l!==r;l++){let c=n[l];if(typeof c=="number"&&isNaN(c)){$("KeyframeTrack: Time is not a valid number.",this,l,c),t=!1;break}if(a!==null&&a>c){$("KeyframeTrack: Out of order keys.",this,l,c,a),t=!1;break}a=c}if(i!==void 0&&Sr(i))for(let l=0,c=i.length;l!==c;++l){let o=i[l];if(isNaN(o)){$("KeyframeTrack: Value is not a valid number.",this,l,o),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===cn,r=t.length-1,a=1;for(let l=1;l<r;++l){let c=!1,o=t[l],h=t[l+1];if(o!==h&&(l!==1||o!==t[0]))if(i)c=!0;else{let u=l*n,f=u-n,d=u+n;for(let p=0;p!==n;++p){let m=e[u+p];if(m!==e[f+p]||m!==e[d+p]){c=!0;break}}}if(c){if(l!==a){t[a]=t[l];let u=l*n,f=a*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++a}}if(r>0){t[a]=t[r];for(let l=r*n,c=a*n,o=0;o!==n;++o)e[c+o]=e[l+o];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,ln(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function cs(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function hs(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Ct.prototype.ValueTypeName="";Ct.prototype.TimeBufferType=Float32Array;Ct.prototype.ValueBufferType=Float32Array;Ct.prototype.DefaultInterpolation=fn;var he=class extends Ct{constructor(t,e,n){super(t,e,n)}};he.prototype.ValueTypeName="bool";he.prototype.ValueBufferType=Array;he.prototype.DefaultInterpolation=qe;he.prototype.InterpolantFactoryMethodLinear=void 0;he.prototype.InterpolantFactoryMethodSmooth=void 0;var En=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};En.prototype.ValueTypeName="color";var wn=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};wn.prototype.ValueTypeName="number";var Tn=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=(n-e)/(i-e),o=t*l;for(let h=o+l;o!==h;o+=4)Vt.slerpFlat(r,0,a,o-l,a,o,c);return r}},Ze=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Tn(this.times,this.values,this.getValueSize(),t)}};Ze.prototype.ValueTypeName="quaternion";Ze.prototype.InterpolantFactoryMethodSmooth=void 0;var ue=class extends Ct{constructor(t,e,n){super(t,e,n)}};ue.prototype.ValueTypeName="string";ue.prototype.ValueBufferType=Array;ue.prototype.DefaultInterpolation=qe;ue.prototype.InterpolantFactoryMethodLinear=void 0;ue.prototype.InterpolantFactoryMethodSmooth=void 0;var An=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};An.prototype.ValueTypeName="vector";var Rn=class{constructor(t,e,n){let i=this,r=!1,a=0,l=0,c,o=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){l++,r===!1&&i.onStart!==void 0&&i.onStart(h,a,l),r=!0},this.itemEnd=function(h){a++,i.onProgress!==void 0&&i.onProgress(h,a,l),a===l&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return o.push(h,u),this},this.removeHandler=function(h){let u=o.indexOf(h);return u!==-1&&o.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=o.length;u<f;u+=2){let d=o[u],p=o[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},ws=new Rn,Cn=class{constructor(t){this.manager=t!==void 0?t:ws,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Cn.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ri="\\[\\]\\.:\\/",Vr=new RegExp("["+Ri+"]","g"),Ci="[^"+Ri+"]",Hr="[^"+Ri.replace("\\.","")+"]",Wr=/((?:WC+[\/:])*)/.source.replace("WC",Ci),Xr=/(WCOD+)?/.source.replace("WCOD",Hr),qr=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ci),Yr=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ci),Zr=new RegExp("^"+Wr+Xr+qr+Yr+"$"),Jr=["material","materials","bones","map"],pi=class{constructor(t,e,n){let i=n||Y.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},Y=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Vr,"")}static parseTrackName(t){let e=Zr.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Jr.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let l=r[a];if(l.name===e||l.uuid===e)return l;let c=n(l.children);if(c)return c}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){ht("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let o=e.objectIndex;switch(n){case"materials":if(!t.material){$("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){$("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){$("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===o){o=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){$("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){$("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){$("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(o!==void 0){if(t[o]===void 0){$("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[o]}}let a=t[i];if(a===void 0){let o=e.nodeName;$("PropertyBinding: Trying to update property for track: "+o+"."+i+" but it wasn't found.",t);return}let l=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?l=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(l=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){$("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){$("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][l]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Y.Composite=pi;Y.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Y.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Y.prototype.GetterByBindingType=[Y.prototype._getValue_direct,Y.prototype._getValue_array,Y.prototype._getValue_arrayElement,Y.prototype._getValue_toArray];Y.prototype.SetterByBindingTypeAndVersioning=[[Y.prototype._setValue_direct,Y.prototype._setValue_direct_setNeedsUpdate,Y.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_array,Y.prototype._setValue_array_setNeedsUpdate,Y.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_arrayElement,Y.prototype._setValue_arrayElement_setNeedsUpdate,Y.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_fromArray,Y.prototype._setValue_fromArray_setNeedsUpdate,Y.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var bc=new Float32Array(1);var mi=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?ht("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var ia=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,sa=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,ra=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,aa=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,oa=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,la=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,ca=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,ha=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ua=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,fa=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,da=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,pa=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,ma=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,ga=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,xa=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,va=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,ya=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,_a=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ma=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Sa=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ba=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Ea=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,wa=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Ta=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Aa=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Ra=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ca=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Ia=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Pa=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,La="gl_FragColor = linearToOutputTexel( gl_FragColor );",Da=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Na=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Ua=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Fa=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Oa=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ba=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,za=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,ka=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ga=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Va=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Ha=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Wa=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Xa=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,qa=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Ya=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,Za=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Ja=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ka=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Qa=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ja=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,$a=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,to=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,eo=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,no=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,io=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,so=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,ro=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,ao=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,oo=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,lo=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,co=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,ho=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,uo=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,fo=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,po=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,mo=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,go=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,xo=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,vo=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,yo=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,_o=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Mo=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,So=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,bo=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Eo=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,wo=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,To=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Ao=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Ro=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Co=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Io=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Po=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Lo=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Do=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,No=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Uo=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Fo=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Oo=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Bo=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,zo=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,ko=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Go=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Vo=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Ho=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Wo=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Xo=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,qo=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Yo=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Zo=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Jo=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ko=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Qo=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,jo=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,$o=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,tl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,el=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,nl=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,il=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,sl=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,rl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,al=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ol=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ll=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cl=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,hl=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,ul=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,fl=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,dl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,pl=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ml=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,gl=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,xl=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,vl=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,yl=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,_l=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ml=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Sl=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,bl=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,El=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,wl=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Tl=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Al=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Rl=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Cl=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Il=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Pl=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Ll=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Dl=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Nl=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Ul=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Fl=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,G={alphahash_fragment:ia,alphahash_pars_fragment:sa,alphamap_fragment:ra,alphamap_pars_fragment:aa,alphatest_fragment:oa,alphatest_pars_fragment:la,aomap_fragment:ca,aomap_pars_fragment:ha,batching_pars_vertex:ua,batching_vertex:fa,begin_vertex:da,beginnormal_vertex:pa,bsdfs:ma,iridescence_fragment:ga,bumpmap_pars_fragment:xa,clipping_planes_fragment:va,clipping_planes_pars_fragment:ya,clipping_planes_pars_vertex:_a,clipping_planes_vertex:Ma,color_fragment:Sa,color_pars_fragment:ba,color_pars_vertex:Ea,color_vertex:wa,common:Ta,defaultnormal_vertex:Aa,displacementmap_pars_vertex:Ra,displacementmap_vertex:Ca,emissivemap_fragment:Ia,emissivemap_pars_fragment:Pa,colorspace_fragment:La,colorspace_pars_fragment:Da,envmap_fragment:Na,envmap_common_pars_fragment:Ua,envmap_pars_fragment:Fa,envmap_pars_vertex:Oa,envmap_physical_pars_fragment:Za,envmap_vertex:Ba,fog_vertex:za,fog_pars_vertex:ka,fog_fragment:Ga,fog_pars_fragment:Va,gradientmap_pars_fragment:Ha,lightmap_pars_fragment:Wa,lights_lambert_fragment:Xa,lights_lambert_pars_fragment:qa,lights_pars_begin:Ya,lights_toon_fragment:Ja,lights_toon_pars_fragment:Ka,lights_phong_fragment:Qa,lights_phong_pars_fragment:ja,lights_physical_fragment:$a,lights_physical_pars_fragment:to,lights_fragment_begin:eo,lights_fragment_maps:no,lights_fragment_end:io,lightprobes_pars_fragment:so,logdepthbuf_fragment:ro,logdepthbuf_pars_fragment:ao,logdepthbuf_pars_vertex:oo,logdepthbuf_vertex:lo,map_fragment:co,map_pars_fragment:ho,map_particle_fragment:uo,map_particle_pars_fragment:fo,metalnessmap_fragment:po,metalnessmap_pars_fragment:mo,morphinstance_vertex:go,morphcolor_vertex:xo,morphnormal_vertex:vo,morphtarget_pars_vertex:yo,morphtarget_vertex:_o,normal_fragment_begin:Mo,normal_fragment_maps:So,normal_pars_fragment:bo,normal_pars_vertex:Eo,normal_vertex:wo,normalmap_pars_fragment:To,clearcoat_normal_fragment_begin:Ao,clearcoat_normal_fragment_maps:Ro,clearcoat_pars_fragment:Co,iridescence_pars_fragment:Io,opaque_fragment:Po,packing:Lo,premultiplied_alpha_fragment:Do,project_vertex:No,dithering_fragment:Uo,dithering_pars_fragment:Fo,roughnessmap_fragment:Oo,roughnessmap_pars_fragment:Bo,shadowmap_pars_fragment:zo,shadowmap_pars_vertex:ko,shadowmap_vertex:Go,shadowmask_pars_fragment:Vo,skinbase_vertex:Ho,skinning_pars_vertex:Wo,skinning_vertex:Xo,skinnormal_vertex:qo,specularmap_fragment:Yo,specularmap_pars_fragment:Zo,tonemapping_fragment:Jo,tonemapping_pars_fragment:Ko,transmission_fragment:Qo,transmission_pars_fragment:jo,uv_pars_fragment:$o,uv_pars_vertex:tl,uv_vertex:el,worldpos_vertex:nl,background_vert:il,background_frag:sl,backgroundCube_vert:rl,backgroundCube_frag:al,cube_vert:ol,cube_frag:ll,depth_vert:cl,depth_frag:hl,distance_vert:ul,distance_frag:fl,equirect_vert:dl,equirect_frag:pl,linedashed_vert:ml,linedashed_frag:gl,meshbasic_vert:xl,meshbasic_frag:vl,meshlambert_vert:yl,meshlambert_frag:_l,meshmatcap_vert:Ml,meshmatcap_frag:Sl,meshnormal_vert:bl,meshnormal_frag:El,meshphong_vert:wl,meshphong_frag:Tl,meshphysical_vert:Al,meshphysical_frag:Rl,meshtoon_vert:Cl,meshtoon_frag:Il,points_vert:Pl,points_frag:Ll,shadow_vert:Dl,shadow_frag:Nl,sprite_vert:Ul,sprite_frag:Fl},C={common:{diffuse:{value:new rt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new O},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new O}},envmap:{envMap:{value:null},envMapRotation:{value:new O},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new O}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new O}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new O},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new O},normalScale:{value:new Z(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new O},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new O}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new O}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new O}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new rt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new rt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0},uvTransform:{value:new O}},sprite:{diffuse:{value:new rt(16777215)},opacity:{value:1},center:{value:new Z(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new O},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0}}},Ts={basic:{uniforms:Et([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.fog]),vertexShader:G.meshbasic_vert,fragmentShader:G.meshbasic_frag},lambert:{uniforms:Et([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.fog,C.lights,{emissive:{value:new rt(0)},envMapIntensity:{value:1}}]),vertexShader:G.meshlambert_vert,fragmentShader:G.meshlambert_frag},phong:{uniforms:Et([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.fog,C.lights,{emissive:{value:new rt(0)},specular:{value:new rt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:G.meshphong_vert,fragmentShader:G.meshphong_frag},standard:{uniforms:Et([C.common,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.roughnessmap,C.metalnessmap,C.fog,C.lights,{emissive:{value:new rt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag},toon:{uniforms:Et([C.common,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.gradientmap,C.fog,C.lights,{emissive:{value:new rt(0)}}]),vertexShader:G.meshtoon_vert,fragmentShader:G.meshtoon_frag},matcap:{uniforms:Et([C.common,C.bumpmap,C.normalmap,C.displacementmap,C.fog,{matcap:{value:null}}]),vertexShader:G.meshmatcap_vert,fragmentShader:G.meshmatcap_frag},points:{uniforms:Et([C.points,C.fog]),vertexShader:G.points_vert,fragmentShader:G.points_frag},dashed:{uniforms:Et([C.common,C.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:G.linedashed_vert,fragmentShader:G.linedashed_frag},depth:{uniforms:Et([C.common,C.displacementmap]),vertexShader:G.depth_vert,fragmentShader:G.depth_frag},normal:{uniforms:Et([C.common,C.bumpmap,C.normalmap,C.displacementmap,{opacity:{value:1}}]),vertexShader:G.meshnormal_vert,fragmentShader:G.meshnormal_frag},sprite:{uniforms:Et([C.sprite,C.fog]),vertexShader:G.sprite_vert,fragmentShader:G.sprite_frag},background:{uniforms:{uvTransform:{value:new O},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:G.background_vert,fragmentShader:G.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new O}},vertexShader:G.backgroundCube_vert,fragmentShader:G.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:G.cube_vert,fragmentShader:G.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:G.equirect_vert,fragmentShader:G.equirect_frag},distance:{uniforms:Et([C.common,C.displacementmap,{referencePosition:{value:new M},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:G.distance_vert,fragmentShader:G.distance_frag},shadow:{uniforms:Et([C.lights,C.fog,{color:{value:new rt(0)},opacity:{value:1}}]),vertexShader:G.shadow_vert,fragmentShader:G.shadow_frag}};Ts.physical={uniforms:Et([Ts.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new O},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new O},clearcoatNormalScale:{value:new Z(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new O},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new O},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new O},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new O},sheen:{value:0},sheenColor:{value:new rt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new O},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new O},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new O},transmissionSamplerSize:{value:new Z},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new O},attenuationDistance:{value:0},attenuationColor:{value:new rt(0)},specularColor:{value:new rt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new O},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new O},anisotropyVector:{value:new Z},anisotropyMap:{value:null},anisotropyMapTransform:{value:new O}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag};var Ol=new O;Ol.set(-1,0,0,0,1,0,0,0,1);var Gm={[gi]:"LINEAR_TONE_MAPPING",[xi]:"REINHARD_TONE_MAPPING",[vi]:"CINEON_TONE_MAPPING",[yi]:"ACES_FILMIC_TONE_MAPPING",[Mi]:"AGX_TONE_MAPPING",[Si]:"NEUTRAL_TONE_MAPPING",[_i]:"CUSTOM_TONE_MAPPING"};var Vm=new Float32Array(16),Hm=new Float32Array(9),Wm=new Float32Array(4);var Xm={[gi]:"Linear",[xi]:"Reinhard",[vi]:"Cineon",[yi]:"ACESFilmic",[Mi]:"AgX",[Si]:"Neutral",[_i]:"Custom"};var qm={[us]:"SHADOWMAP_TYPE_PCF",[fs]:"SHADOWMAP_TYPE_VSM"};var Ym={[gs]:"ENVMAP_MODE_REFRACTION"};var Zm={[ds]:"ENVMAP_BLENDING_MULTIPLY",[ps]:"ENVMAP_BLENDING_MIX",[ms]:"ENVMAP_BLENDING_ADD"};var Bl=new O;Bl.set(-1,0,0,0,1,0,0,0,1);var Jm=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var Ut=Uint8Array,Fe=Uint16Array,zl=Int32Array,As=new Ut([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Rs=new Ut([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),kl=new Ut([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Cs=function(s,t){for(var e=new Fe(31),n=0;n<31;++n)e[n]=t+=1<<s[n-1];for(var i=new zl(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)i[r]=r-e[n]<<5|n;return{b:e,r:i}},Is=Cs(As,2),Ps=Is.b,Gl=Is.r;Ps[28]=258,Gl[258]=28;var Ls=Cs(Rs,0),Vl=Ls.b,Qm=Ls.r,Li=new Fe(32768);for(W=0;W<32768;++W)Kt=(W&43690)>>1|(W&21845)<<1,Kt=(Kt&52428)>>2|(Kt&13107)<<2,Kt=(Kt&61680)>>4|(Kt&3855)<<4,Li[W]=((Kt&65280)>>8|(Kt&255)<<8)>>1;var Kt,W,Je=(function(s,t,e){for(var n=s.length,i=0,r=new Fe(t);i<n;++i)s[i]&&++r[s[i]-1];var a=new Fe(t);for(i=1;i<t;++i)a[i]=a[i-1]+r[i-1]<<1;var l;if(e){l=new Fe(1<<t);var c=15-t;for(i=0;i<n;++i)if(s[i])for(var o=i<<4|s[i],h=t-s[i],u=a[s[i]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)l[Li[u]>>c]=o}else for(l=new Fe(n),i=0;i<n;++i)s[i]&&(l[i]=Li[a[s[i]-1]++]>>15-s[i]);return l}),Ke=new Ut(288);for(W=0;W<144;++W)Ke[W]=8;var W;for(W=144;W<256;++W)Ke[W]=9;var W;for(W=256;W<280;++W)Ke[W]=7;var W;for(W=280;W<288;++W)Ke[W]=8;var W,Ds=new Ut(32);for(W=0;W<32;++W)Ds[W]=5;var W;var Hl=Je(Ke,9,1);var Wl=Je(Ds,5,1),Ii=function(s){for(var t=s[0],e=1;e<s.length;++e)s[e]>t&&(t=s[e]);return t},Ht=function(s,t,e){var n=t/8|0;return(s[n]|s[n+1]<<8)>>(t&7)&e},Pi=function(s,t){var e=t/8|0;return(s[e]|s[e+1]<<8|s[e+2]<<16)>>(t&7)},Xl=function(s){return(s+7)/8|0},ql=function(s,t,e){return(t==null||t<0)&&(t=0),(e==null||e>s.length)&&(e=s.length),new Ut(s.subarray(t,e))};var Yl=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Qt=function(s,t,e){var n=new Error(t||Yl[s]);if(n.code=s,Error.captureStackTrace&&Error.captureStackTrace(n,Qt),!e)throw n;return n},Zl=function(s,t,e,n){var i=s.length,r=n?n.length:0;if(!i||t.f&&!t.l)return e||new Ut(0);var a=!e,l=a||t.i!=2,c=t.i;a&&(e=new Ut(i*3));var o=function(Zi){var Ji=e.length;if(Zi>Ji){var Ki=new Ut(Math.max(Ji*2,Zi));Ki.set(e),e=Ki}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,p=t.d,m=t.m,y=t.n,x=i*8;do{if(!d){h=Ht(s,u,1);var _=Ht(s,u+1,3);if(u+=3,_)if(_==1)d=Hl,p=Wl,m=9,y=5;else if(_==2){var A=Ht(s,u,31)+257,L=Ht(s,u+10,15)+4,D=A+Ht(s,u+5,31)+1;u+=14;for(var S=new Ut(D),P=new Ut(19),U=0;U<L;++U)P[kl[U]]=Ht(s,u+U*3,7);u+=L*3;for(var F=Ii(P),V=(1<<F)-1,X=Je(P,F,1),U=0;U<D;){var z=X[Ht(s,u,V)];u+=z&15;var T=z>>4;if(T<16)S[U++]=T;else{var at=0,Pt=0;for(T==16?(Pt=3+Ht(s,u,3),u+=2,at=S[U-1]):T==17?(Pt=3+Ht(s,u,7),u+=3):T==18&&(Pt=11+Ht(s,u,127),u+=7);Pt--;)S[U++]=at}}var Bt=S.subarray(0,A),q=S.subarray(A);m=Ii(Bt),y=Ii(q),d=Je(Bt,m,1),p=Je(q,y,1)}else Qt(1);else{var T=Xl(u)+4,b=s[T-4]|s[T-3]<<8,E=T+b;if(E>i){c&&Qt(0);break}l&&o(f+b),e.set(s.subarray(T,E),f),t.b=f+=b,t.p=u=E*8,t.f=h;continue}if(u>x){c&&Qt(0);break}}l&&o(f+131072);for(var lt=(1<<m)-1,St=(1<<y)-1,Xt=u;;Xt=u){var at=d[Pi(s,u)&lt],zt=at>>4;if(u+=at&15,u>x){c&&Qt(0);break}if(at||Qt(2),zt<256)e[f++]=zt;else if(zt==256){Xt=u,d=null;break}else{var $e=zt-254;if(zt>264){var U=zt-257,ee=As[U];$e=Ht(s,u,(1<<ee)-1)+Ps[U],u+=ee}var On=p[Pi(s,u)&St],Bn=On>>4;On||Qt(3),u+=On&15;var q=Vl[Bn];if(Bn>3){var ee=Rs[Bn];q+=Pi(s,u)&(1<<ee)-1,u+=ee}if(u>x){c&&Qt(0);break}l&&o(f+131072);var qi=f+$e;if(f<q){var Yi=r-q,_r=Math.min(q,qi);for(Yi+f<0&&Qt(3);f<_r;++f)e[f]=n[Yi+f]}for(;f<qi;++f)e[f]=e[f-q]}}t.l=d,t.p=Xt,t.b=f,t.f=h,d&&(h=1,t.m=m,t.d=p,t.n=y)}while(!h);return f!=e.length&&a?ql(e,0,f):e.subarray(0,f)};var Jl=new Ut(0);function Ns(s,t){return Zl(s,{i:2},t&&t.out,t&&t.dictionary)}var Kl=typeof TextDecoder<"u"&&new TextDecoder,Ql=0;try{Kl.decode(Jl,{stream:!0}),Ql=1}catch{}var jl=s=>Uint8Array.fromBase64?.(s)??Uint8Array.from(atob(s),t=>t.charCodeAt(0)),$l=s=>new WebAssembly.Module(Ns(jl(s))),Us=(s,t)=>new WebAssembly.Instance($l(s),t).exports;var Fs="7H0LmFxFlXDdV/ftvt0zPa/Mo5PMqUsCk4FAIDATSGZ6apq8DCFZ37uGGFRY7UFhYIwohhkEBBUl9nRcQMSJIKIiX9bwa3YNMDz8N8uG3biLa/Zf3A0SNShqXECzml7+nHPq3r7dmbxUVveRQPpW1b3n1q06rzrn1Clx8VXvNoQQxj1G6zpzdNQYXWeN0o85OirWGaNiXXx0dMOGDWGTWCfEOmd0dJTbjdF19ig/YXOdg/fjbVS1YYN+cINYZ45u0Ldt0GDpgdjoaHjBINxR3WiMrjM2GBv0+4xR67IhyzIt/GM7Mcuy4m7MNc2Y6QjDSohEUoiYFUuYppuMmSbeKEzHTFqmIQxh4h/PSqZSqXSdY1pWfSrluknPSmacBqdRpJpSqZTb7KZSLdNa8I/tGFcYzc2OZQgz5hqjhhobs7140WyNvfuSd19+5ftNYb/zkovfIdwE/rz1iouvHBH1Sbp+3+VXvuMq0ZD+04uvfPcl7xl569svf+97RsRgfVB+13ve8a63X3KVyGeCmvWXXDlCVefHRi5+12WXXykW22+/7OL3ixUp/Hnr2y+/8j2XXHmVuCBJxUsvxntXcuFd77nivSPiwgQVqBurnLe9912XvUP8ceztl13+3ndcJf7E4S6siQevvij17ksufsfl79N9WxsUGdhb07p41SWXXfL2EbHOuepdI5dcJS6OX/XeK/Hl4m1u2OW3J9oNoQyvKTuzs/Xc8xYuOv2MeWfNObund0H3OcmHb4wNHbSM5Kg5YA6AWJwWILpMIQ0QSvSYAgxlDOva6VjbZbZJE3+apYU/GWnjT0o6+OPKGP7YUqQMT9nSVEIaSkhLCWkrWzpKyJgSUnj4vspfJeaK7Z+7YUyo0UKdKUzDU0KZ53EdNneZ9+ClH1+cFli6j0qu+mChyxR+Ql097CeVrVxIKGvYT2QhrswRP15YnrbMAUjgFyQhrk4prEg7HriZ68bGxoSHkLZUwX3w2HAthmvXwo1F4SpDd14JMHrMbfrS7OE3KAFWD79aCbB7zPv1pdPDn6YExHr4m5UA0WNO4GW9Jzy15RNYuQf/zXwIXyc8tZ/qJm6N1h3nfd9NGM4oCHV1wcdJ5w838cNFQVo8PWAqYzgtwFTm8OK0AQbdA6IghTkABphDvoGjt++zN4yJpWkBVpdpK2tYWUvTBvd/DzaBxS3XDveYNuDrjCvxysI7RL2HoDL30BBW4wd1Ah/1sQv4AnzdCwhzSdrk0j4uOWABdV9DQpggCn7wLgNEATRqV7oc7WW9RyBqOxk+6B2ijTFzedpUnUgDamxszF2eNlIxjyebuqUInfbSV+Pbe/R1CA8HLjpmighuT/BsDzfgu0SXeQCvfXtlOqZWY/mGCSwbQ+p9w8pako6Fo+GLxVhCwtNv9x01Z3naBmNx2lKTn7lhTEjDwuGkSbRArEDqBgvLdmE5orGBhGykhIdvPxmEctf/qW8NrVfGMFjKGLlS9V8lrZTtMel2mbvpRZbCj7PWj/g4RYjiYF7Zw42HEOyAMax24fsLvpBWyvC4zhe6lsZyN10iBxI4C0aP6QINagoMJBn8ET2mW6/Hel9lrPdExnpP9VhX5q7eU1sI+zcz9nP/d3yGhpN4gDQtwveCNGkgfCMtPHwbDenNPPBggrEiq0bByPaYY1gHDtgrEY3UaA9PF6LzoOg1M9zz6WApc0RN3knfagZD9wx9gAHWiG8TieFXEdL2mG1gBJ+OA8GfSQ+AfWUPX6UML6BRnE8byevqYSAqtINhFqodJ279EFiqc0l2hL7RBlPNWK/s4YLvdJkZ31qcNvHDR6QJlrSZUjUoz8Oi6+up0BNjIJq2VU8MvtBRmULwGfZhn+GxTMBvoZFTozRlPIpicdrw6qumRfC0GBYSjFFgIeT6Qk+LUZkWmnGaFhFMi5dB1PuuACPzKZ7xn8aM9OhJY1hQ84Z8YxZd6jGsCEAzEIDE+gyeSzGbfiwAo5wSNX/KnpXRIs9SprSVCMVdXNnSVUImlJBJmpIucxYLTmAxOp3lZyhbYyxb4yxbXZatCZatSfzMOaKPugNijrmAegSiLMwu7AVenyEWLzRoUuaKpeeJuikYKgrdG+4+XOhSHc/AE5+rzECXuYNKnpYRKWSyaRKOKRSOqSwINf0yX2ihm8KxTIMIhK6nhSND3lUF+eljQ57FkJ1ayPEKZCKPKrh7jg3XGCG4sVq4bhQuovGeiuB+piKtd1ck+9MVwb1LX8Z7zJ360u3h8VMCEj08sEpAssecDNSEOVam19wblMrCait75gthq5jdK/49KJ1hpBaK6+7Wpbmi7jxxPZdQ86AZBEPNKzB2vxp6w/He98W0Mb1au3wHk/A6xvU1TABvZnJ4PdPBaiaAC5gAljEBnM8EMCCT+LNIEhktkCn8OVum8WeerMOf02Q9/nTJDFNaA1NaI1NaE1NaM1NaC1PaNKa0Vqa0Nqa0duYFHQEv6GBecBTFtorSlS2R2aWUkGllyzolZL0SErlEgxKyUQnZpGzZrIRsUUJOU7ZsVUK2KSHbp6DXqf4iDd85heJ8Z0Vx3r45ShGTVMpqiuhAiphOFNGBFNGBFGGOhDTcgVM2vULD2Soa3lEFeeexIacqNFwFOV4L+ekqyLuPG3K8FnKiFvKeKsh7jw3ZHvHFlcvTiVrIXi3kF6og7z/uPnu1kNO1kA9UQT543DOYroVcXwv5hipuefPnjhdyfS3khgpkhLSxCm7puOFmauE2RuEia7uzsqi6rcJ6SxXevLGyqLqlwqZvrvDmGyq8eazCm2lUmTcf2Bzy5pf0pdfDE6oEpHp4ppWAdI+5T1/W9TAuKQH1PYxkSkCmx3xGXzb0MBorAY09jN9KQFOPuUtfNvcwBSkBLT1MWkrAtB7zCX3Z2sPEqwS09TBVKwHtPea2zTf8fln8f5f7brCN5mpRdQGLqmUsqs5nUTXAomoRi6oFLKrOZlE1j0XVaSyqulhUzWJRBSyqprOoamNR1cyiKsOiKsWiymVRZbOoEiiqWAA1hwLIUWaNEPoNBZBXESQHJg4XJFy3Bf/NfDhCh1xPdPjSREiH+ydCOnxhIqTDfRMhHe6dCOlwz0RIh89MhHS4eyKkw6cnQjrcNRHS4c6JkA53TIR0+MRESIeTEyEdbp8I6XDbREiHD06EdLhlIqTD+yc0Ff27Y9ijR5a4NCO0VqQp8k3N1ixkazaxNQvZmpUFA1m8UVieNtB6gU/YYBBbszwwQ0ZMEx9CzBwXRKsWolMLsS2EOP3oEK0RgujUQozXQpwVQuw6OkSTIcZrISZqIc4LIZ59XF+dqIXo1UJcFEIc8C0NUZA1iCAKhCgQosF99AJiNzXEtAeWhlj/P44BvmQbqWBtnAnXxqTummwLBEGL8erFrWCOoxe2yHcEskhiWVPdCElloH1CzBXAvDRc/lpTLX9N5oku88QEL2pPOk/U8UJXLjRSU9iTH9x8ODejOlZ9bqtSqu7cHF0oJhFjUoQxScSYJKooXZWlbRIxJnX40pbs1FVw7zs2XL0AtWvhxqoXoOeJLZtDNnr/5pDP3re5Yi7eHHLUic0hT75zc8hcb6soOaXN0ZXkn2+OriS3bg5XkjRgYKjMq7iS3HvuNHPU3GCNxjYYo9YG4xpzg0nXsWu4bGwwrsFfd4M5alyr8XOPGPLjgfGmIr2MJTjwmRurjMg4E8Tfycw6qpl9VKopMWj2BuILrXZaZg3iCyZFbyCtBu3eQEThXbtq7tpRuWuycte2mrvoveYAOEgDKrYqbZIGrCbHyDbo5sXYU3mZyC97Fhe7KRtNeLHldFdMbbkOO/0RHrrMR/mXWnaPRVp4feGpfRomeN3mfryWSbx8gS4TnjpHTQMjqyaFagQjC7GsTKkFqgPrdgnVpuvSRPvY30ReiDc+XpR1eTH21bysz/clf5mTGaT9BOvxTrc5iX0cl3XgdJu78VrW52/8sTEgMx643aZALQeE2lBAhrw8u1U25oUYy+XRjIZAVmRlE6TR2NcMFjY9UpQtYOeH+z7aX8ove/a8XFFOAzv/1M6d/aX8Hbe354qyFRJQP15ugroyGJAsN5V/aMg2SG+V7ZDaKjuUkFkl5HRrAKZvhY5N0qZviqE0yQvxnnwpL8SuR4tyBplUwc7PWVPff1Fa0PVw32tyF9Gth64eKeaF2D5Yyvcl39S/KS/EC4P4mOnxQw9j85ODpfyll56cw+abFUOlF502WCLIm4LXEZbCDCq+lW2dbNWlum1cZ0TrVnOdGa2bGKA6K1q3Q1GdHa2bN0h1TrTuQ1wXi9bdw3XxaN2TXOdG617gukS0LpWnumS07iSu86J153BdKlp3Ptelo3WruK6OvYr1krDbJkw7SNg1ExHtAF124uVLdAmEZGLpEK3hg3vrQAT31uMl3ysJ9xAn8Pn9WOf72MyX1lrkzDPAGgcfrPFN0vZgOuLnSTCj3OTPgrby9w1/NhqFxwaEmJwMjcJ7jXLqjts/MjB/ftNAWPlDwz8ZTi4/a5R/YPgnlztF5nmkWmnByeVOQxd8IHgDCGusCt78+a8bwBk/FrxyUwReGW3WT+28bODSS5dUnsT7wSo3gU/tl176Yex+Ltp+SnmvwV1ZrareupeM4BMD8+fPr+pKF3TprnRFu9JV3ZU7bm8fuOP226te1VX+vgEnwyn404Xw08IwreaWaa34i//LUwgjxGNIY2P9pXITlR+jMqhNZTi+oZ2FXd/2qBB7Hjvse4TIqBMfWn6y8n/t0DJm7Bmo/t69Bndl3aNCfKq2K5MDQlxR1ZU5MEd3ZU60K3NquzJQjR90Pw0tjfCcqYe2Ky/Ej/LESyABSZhRGvct4r8TAxdl9eWP8muzvp8XYiC/FvB3KH/RMBjDsjvCwpkh4ZTsV5v0g0KEMMZya+kSOe7AADqFi+MleWoAIArlPoVQdh83lHF52lRgdhCY+waPH8xcmF3uFD7eMe9RfHhyYFO5iZ/oLx0JzWrRQs6hJ/Y/WvStchPiA4qDR4t6mkAJsa9qgk+H0zXQ06NAT68CejpzY8L5e/ibbilxM3LfQfyUMVUEf1yeweh1x2NCfLAWvdzBQ99W9fZZMEu/fVb07bOq3j4PR8bgkVGb/DPhzODl8kz6vnU0Xhm1yT8LzgrbzqK2LTQRY32lmk5PDJTgrPz8+VsHSnBm/o7b/2myVCzK+XByQDhCHUYcT+28oIrvzIbZuvezo72fXdX7s6EeOqF+HOxS0begDmZCHRfqxrH/UIcdFLmSPAtamNfQ57jV40xDnCvKc2BG/vLG688ryR6QACAJlgQU4vT0O2mW9gxs8m2ww8HoJdJ54+PYtlpVty2wBkBsxaoitG/S2g8KphitfPNrbjVzJbDxL41iCTWiX/WXiiiUzoIzwc7/c/3ygZJvZfYhQN8u8RcVZR2cAyYAWJkf0Uf49aWSlFD/MVzckXYiBEk6i7SMopypNSRZbmLphhi7+pg4IzsjOCPPhZlMP/5MmBl+5kyogy6YzeT4WEARuxTS/InOatBKtdBL79szUCrRJ43lwB6ncS4xjZegFeZBZ7kJztVvvVkJsVFF2GUVwGKpiH9kHapw4UgMqOOhnsNH4tJL/zHkJJmQE4zlkK9EGfaU0GZGoZ0XjJ2/kChrk78IFoXjuwjq4BSYDQv1G7Yp7vOJUXvQSrUwHxaV4GyYWW6C8wjs/Pn/MPDUztRAzdDRE9Gxn1cZ+2lwetXYX1Hdrx+EHJU4KY49vXu8WCzCHI0vu/S4MQeYOGEugB3fmhMCBqaY83G6d7wo0WfORHcazK2VKkiHj/UX8503DuUIsQOpwpckVWbCTC1VZsJMlColf+bhcB5YenF/MZ/8zkm5TX4ndAZw+JLgdEKnhtMJnQgHa6BzDbUgbJi5JuufC51wLt8dtp2GfyttslMHnUxwYBB62iZ0+BFdZD4W2jF2c1SLMkcK0LnAJMODMgraWIuME7v0KHIVD+o0E6wDqa8kv2lb5U1bgjfxsvuW8E0P6jelLiv4LtQtMF1woWeBaYMLMvpmAgY++HAGnFoZQxy77YhnGx97uX+TXwd1wRjyJY1hHdTpMayDuuJ4ya8rQZ3WDS7KlooQy+JTC0vQRALgkYDD10EDZKC+VNTNjUUCs0nW60CGyhfuCL6QLjIfD79wp/5Ca8T39Dfix9VXPs53tZEbLZx5IS4YvIj5cW4ty1S1dngYujEUE5coanRJWsACarIfC0RqRIqUpA3uVi08rEofvEK3acs67vq+Stf3BF3fUzM5e6smx+bJ0f23opNDwHB9Ngqu2n99xBRhDsB0MsriP1mM0HLVaEH2gQvpId/B635w1LUFGXhS2V7SxZ4F3xlSzoq0UC/orsSUqczMJ9hso2+Sjkc9iRVCf0QXm3OweyMF34G+hUYSHHAXGi444C00YlyywYH+hYbJlcID9LYYBZ/iniALzQWZhemQWiIFnCSn02eEnCGORp2DHxsbm8z1minVqJJgZH2Pv8/bKs+EpvyzH2jOVePUWdBQi03nQFw1F5RbkGmIK5uuUtq/I6wBsgqaIwU0nswICUueBGmFYT9b0JxT9sx5ujyhy6DLG3U5o8tjuiwgjlbaNTDjkM7w1wMleSqcQ0TxBCmRYiHTzKaiPANOkv1KyG5rALrBuwxOwmFJQ7eyRgpzTOHnvvCwX4/fN0AqBRo/BkpyJtSzdid9utqtSvI0yA3CzV94GEFPFmUnmoetAZgBJnGzUyG2tQRnboroL0WwQYJdKo2XAt2FqGNgoES0UYR6ki8ClV6wcd1yaNRLD5eKpZAxWfrKgtOANKL7B4u6yo7yKnEcvEoQOThIAIhLNpKDg1RBwboVXhXlEOI4OITAwfQdOIsBnhEFuKsC8JkKwGOwb8IZDFA9aPVEYD2jOU03onA/xPCd3pCczqyoGa/dKUlRVJGimJoUyV4tpiJFQaQooBlJUYCDpCiQBmP8Y3OlCQKmEyn2QQx7FCNS/F8E+f0gSBbxwYEYZAt+7FXHjSzjRoxxw2HccBg3YowbLuFGP3goOLoRQbqViyiCZlLasSBjypAGsWjPi04eRUo/wWJlZVqAgx8DMXCGfBqV7SwyhlamhdLX4ClbpSofQk9Ll24nIz+4ONsUCu8pc3laIDw1elXBd1R8WMbIvuupawsqjo2OunpYOrjIQ9brArkICGUKwVVzgd39QrWFdRDWzQrrTgvr5oV1C8K6RWHdEyKs3CHC2l2V2mcql09XbtiDAf7Y34LvIAHGMDh3yo5LATGM441RqLAHbgEloOvV3OqiyZTC5GPaZR912YWIhGh+xZA/XVnL0xUMQSERUSkhdoYhfLEy7YADMWUW/Gas8FambaqwC34fVnSvTFuRSQexMm2GhIpljsPyyS9RR9ONtOthESF1Myljsb4y5Rhmjq4M8qu4vjXum2g4trFo+3Lcn1nCZhvkuC+xxQVr3PfJoia6TVFcgCMHdWCP+3Xgl8CEeryuL437Nt5hF5HEBUioR0V1ZgnvE92mW1yAkeCV72nWw2BGOkddxvj7yKuqoE4Nqu+3AwUxFSvIGExXGwo4eavSzGmYYGKhzhRTqctkLHwHqjfoWO7G8HWwS2jb5wEn60YR9x/w9JASXyQtQ9spXKiD+k/69ZuwY7jzg6+wi3TlVbBzRGMnR56zAxBZ3f0BG2KNCjWiPUJ7OwGD+JECxm6Iuta6wVG7/yxa4x1WI2pr3moaFeclDPmWfoUVhNQToViKPL5fGYQP+zZYyi185YZeqw0swFKKShm17QbaTINh9mYQ1z5gGBHXvQg+QH0ogAdC1dPzQn33Rp7bF27DDmoAo4Z1uO8fDGUXOOSFvPA27RDAaAowlb0iS3EVduaf2Q1Le0jYt49bJ/CfVKaoR4R2lVhAPmnacUIbM0LP8m/x/tTv+f3u7+T9XzEMM9IBJ/BtY2gK7s0yV/EmoRCgU9M15SobbGUsyfox3U3QO1V8E2Jg0q8Flelywu462F0n2l2sweCMoLs2dtepdHfV0dzuFRJ75ZVXXkGxl9kY8Uvj+mYSEdBZntW61BHx9/qj4O/BKP5+2jiBHq1Ki+qgrjrHMC3bYY71EseChVxBWZfVV1hZWGLvvzHCpWcqD+0Lbws+e7oIowrByIxr732Jf9O0cSWziUutQu3A71InqWc+Gvk+fdfDXFpaGa5aZpJhZpLCLT8Ljem4DQs34VjEQHrMZrBUcyFzO8NpJqhdJkezZW6j4fr3tJkejV8ThLu5voUq4qTB5ofKhjysHdP7Q88w6nwbN0BJM2V6tGcws5wDqzDIrKA+OOw7Q36s4MeVNUwRRBQMRBsIHZosDO2RSYu8T6cJoR4ZfU2Bo4UKMqlXAqzQgY3vdCCuDuJsDhf84AHpEgmQbEieJgwGgpVmWGnqSg93ia5HSwkkCrQGdfDOxWkHbDVp0D/Ls9xf9tLTrtKU2h8f9tPcY7R4YMddmcQdJOoK1PrmLadXOcpej52uo14aw369skcKMnn43iGZAdzeU096YeLQAl34DfSb8RvL6VS6rn76jJmdgaeOWsBvot95fjP78vD/4E6usZ1YvK29I4s1fkt5pYqXv2JAi4qVv2KUV5dTRs0fv6V8ITRAYzntJpIePhm+sQkibwlap3jLtOAt0/RbIISJ90X9jdUwg9YTg4n3Zhoam6aGGbROAbMhgNkQhZkpP2CE/8kMJNSkQAx01Ae1CpyBDDTw+OBYB28pP2D4DdCATfiaaAcQWBYxpA7ql+BGMhfSBZrnpHIL5Ytwqms7M8XUNJQv9BvLWQMay1kBSXquMXiuMfgIvKsB72rAuxKFQoEJKFPwk+DwRj4b4kOE86mCdCCh3PXqlesOxochwb8Fdd2YfZnKrAfS5jxcQ4GLpGYM42rRT3Ao2+hVKr4ekiq2/kp13YducIeJAjwmvgSGxjr6HqdyDySRlD0mxgSyloS+KVFzk4fjg12bPgzJqXpG+0/BJDLEAphIpxz3LHDVhRKaOJBKDYdBiMheYhggVCivEaKceqTmT/kUHEChjOECNJRvMspfMGhEh3BITfrXGpJoOkyimpoky0Ricdr2CKiGX2FfsYB9JXB9lEiLlO3RPucCdccEQybAZrr3kxBbkqatoQQBx+YC3GGOEBIcD5NQ61ZRlclV2A1lQUJdviJbkAmMwkoOIXQT16CMtcihHJx4Z0jGPIghs075SYIDsSEKzMQxc0O+PmO9sobrbFMYpulBXNK2zrj6j1esYWWsR85poRwVwxy+aXP4Jo06IfYrr1jD4NLPqrShjAgXx250mZkGElj0T9rCrcZ0U4wUFtRDGq6rtBsQB3eIoFHMe5IWDPotJq0R671jvcTk/cxdpt4R3mXa1a+hwfMWRNX0iB4o5tCmUIMlqwFmL2lvdiFzfxg760YUGLtqX6ml98/PFcJ3SEg6GC6G0hH35ZKiGO2Kg+ONlRw4G+xIdiPC15lUo68hcwJKloQaM5akDeRYxtI0rhYM1Nds3uluD06MjY3FenGBQRkMaMuv4FGyI6O0OG0qQzopWqyxCEPoDsSi80ENBWmmbI/udvhuU1lomzLPEAbqm9VPOISTKYufsBGbjIKMgytNFKHUP2Igjk44YSoH5bbZJQyZ9FhToGbeXC49/Si4irDdPUMI6Xn6Jt5LzXhr4g0u9gvnWN/g4g1TQIh71JyhPljgEZLhiJ1h2AQeHAW6MVHVmEAKSyw06sBGR0IKbNy54FZPBeLCMWZA0AhZwQh5AdaIgIxDHRwc719jpleFr6aO2U5yKLXwbYmR/bbah1o4VTO3MVWsAFbBj6kPFsAho8vGvxXv8R38uWzIj/PH7RXv8V1ljJwhXkBldKHAtfS1BaRItVdcxlRZ3Y5x97SZ/5X7v2evYIWNxi2xgixugicFX6+uLfhWARzEs+Bt4ghwGYqtPUkVEKMEAvXwueIneO95GGd8Km7Op33iinRU38lSTPrY2Jg9rFrXy0QwAoh11L2W9SoJ1hC66OIUF+274TJBp3kgpEH5mdLbbtywucIyhelBilEvFWWZQrPMOC0TZYwyMNBcWNUM0yQ7poXTb6GSC7FqXrY4LVIOSRFjjun66S9g3155/7DaMjY2hikXXDaE4vQ79DIfOWIicyezW+w7fQaz1HilB/Hal6t5U73c9tjU6kAULnrQkuDhA1Xs24RUyL5R5bcsZon8zct1xKvtHcdXW+GLp3qRAQake9GmxZGi4SBwcgvfiXQW6Rdh1MgajC01KwQmvCW0Amd/Ky1mDuuUMjBfAVgshoByk9QydO8ps8b8Uy0fBJgraH1nrjgkLkMTEIpVMFamTeYempcgZ8EVSkrbhrjkatvQRrINIZMAK1g6Vh436fGIkenIgH42NSDjhAHdd+OxAcGJPd6Ihpl7P46r5Da9ZqWqD1MV6KrXHsGkMB35sVCTuAmBjd43VIwM+FI3tDC4BfXMrZFFeJNQD96C75gPYV2bUE9R3YtC7fizyM1fjhnx0WozAy4kbKJL3AoSo60gDm4FiWcB9yMhtsXJSKr3I5mcLiOS9cWlrC8bCmCtTDsqA5byCpinw1Le8izuO1RXa56mXxrnLEUxFLcxSKxKowSqpM+xubQvSKYTZ9XdHE4nyFeB0h8dP4nl6QTEwdFpdWKQQCGRWZ42kKwAv0oZw1cqZED4vgQqA3FlUQKWJMOIkcGJahyIZz6PkFKuBwlKqOMi0JVpF/fB0PUQegxGVqRdMsTayG1q31IDlpLwBLlggm6zB0Z3uH4F7R9DNQNiR4SjtyuRHoZf50z1aUb00+LYpEFQ6iCPt+roDDXYTr1KOR53Jabq0VdxBOgxPXBxmo9wzGJ6zGyvkl6IP3NFmvSx49xzM/Vr40HP9Bigm2Zvpf8vcEYi2qVEWZIy95L/NUZmIfVBdTXNj28oaxj32F09jHZLCxPELM/6FqO1AOtgkgyBvLkJYhJ1Xa9oGfao3u8Voq5BeCH03rAg0Q1ntxGqWdGm2WbfzNL2KiM0P7HVymDmQil1XM6E04yaAprNs9LGHDjSAcM3sdqkaoRmoKZgEnQjAEzmVk7+hHlyNNPGnWuVpD4+ypolnP0qAwLVcTK9NYOZxmxJnNRHgLk4bWMfqTEDZtrQBjPutb2EEFR33dbJjsI0S+paNKetf9+wzqxU7+EiosdsY1tdhjdAmmwI5DRCHo9SpaFZN9R7AehnNGj8IgRNZcyVg3MCRqEyJ/wa29dLGkunBBNazhakQUNjDbH/OUwJZlanBDOCJE0mt3C2LfLeEqpzHiSWp1Upweh23+I0YGZVGjAzwsdsWlpdPezrpznFVcEP4ONHcY4iUZMGzKikAUMQtR0LH/Qq+Kk6cWmoE4HZtB6KJsYyFZlA14/4FifGMsEKE2MZ0cRYBi9IqM43gsRYCLuSGAs1XxbnejEqGFeo55wYS0yRhAy/PUhCFvma40hBFoA8LNcWg9xTCzIYIEyApU4Gg9KHmZw+zAzShyGNcnYs6v50XKWF2bGs6txYps6NxWni2HXSBiL4enGk3Fj1XiVzXCU1lsGpsfRAY2osk1JjmZway6LUWFZVaixzMSWZM0akBSYyhwgo3ILMzEYwxbLDm1Nj1UwNZ8YSoUOl5iO8/9NluKMRZeFlg7XjqPwPpL9YmcY1locoffUwJ3x7hvOwLabUdDi5L5OrwwAznAfB84DLpSHVX5B2mECs4obfrfPGZQi+OmDh/d5ydHZZ631jvY/bqEkIoO3OGEZEiGFwY5DKDR1SFYz1aR0WX0J2HM3W4siRTY9JljBoJaVgEunKROIm2jiId1YQA4HF9dibQ9KAOC5uaTkRx3lCtT6OrA4NGR47xehWXNBBHIzlfjyLKR1Q+8iidi3jZBZyUL7YgWUFt+MLMpeCQ2LAIZgsC+IkZAR23qHvCmYwHmY/ay7oic6SUyEmXYj7FdlDzDiexU3OBD0eAEY7qxYy6ITgzuBbokImzkIGl8IoZhyWFgKZOhq5XK3sZ0CkjVTcg7jGt8W4UZmxjr8xQ0kvueMZvq3N40+NowuEGpp1g+ZpiMkjygTcs4xMYejK4Xf6LqUQCKY+HmVWPkm02BKS/HEcpzjqFC55TTDmE9xQkHlsQorwEJo4JhYzonGFKEN0GTIwFDxR/I0h5yCu6zLXjYEbcl3MEBkiq4yxRYLSBGieix7UCs81UWejBYsZpLKLaTsgI7L+mljkaygZYph90GcHW5CPULmF+iMoiLTqqJXLTpVcDrUj8rA54bChkY0mwNC6o+bElRHDEJ7KiInqEXOVgXrnema3uGWceCmPWCwyYjG2bsR4DaNHDOM/KiOG2VCZFcYCAnH5JxbQCVnBfRH2vWaQGEfilQEKZA2SmFtAdcbgkUdWEHJNu5pdOMRA44FJQMg48hzVjl7C9UNgM9OPqSAMxfEd5hq+S6ZlcBELXTBWke0KDZYGuMyV0ZaFdWisI7px2WYKMS09kMicpVmszVIQijGCrgPtwxQQv1L3zgQ7pCjAFBWLkblXcz7a9hpEYOk+xrBzOJAOGMuzOAVgLpcxJFqsWpWljUOkFjqsRjejCdEAF3d1I0u08SLOX0LCLM7KfIgxgocBmaY5tArtbvEos4wzs4wjs4wzO4swS6fCLOPICZwAFxyNBBj0DPEaZunUMkunwiydAHCFWWqrYNAhfFOUYTrVDDNewzDtKoaJMxkyTCPCMEm+OMwwHbzb0QyTPtchFRgbmnUDIVuUguOHUXBAv/GQfuNEEIdrUtGVEBiZh2gJaHq18jrQMmNMvQ7EjqRlOlNomU6tlunUaJlORZWhqaum33gt/eLkIpmmDa+iWoQ4tSrAsr1BzQpNVGbF1CEK6owCUQWRhInRHQcpTCvO6SmooDbeTTsA1NjYzUFpJWVLiFQMrUDTBnozDoGJ1ksXnRIkY4ZCDZmn7oWgawU/WP1CPDI7obTCYH2DwFTJIobJJoeIQh1Rs48mJEL+tyfgfyQFNRCoGCAouW1cZ41laJ6WMEhD68nwbA0rsbTgxwcwLnh0CdElvjwzwsgbxyuhrihQ5BoO+ZIsBblS/CW90aU8rfsr4/PSZzkZrs672sMVU6cpDEaTkuxyGmLc1sB+Qz/Oa8pYAZdxQXpXsvZiwrtAGcRIT7E87aBaY4CzimjHWMGMLYX0yv3SD+Dd4CzP9nAF7vYoyHjw8qBrls7oFAPSUMOXm+wtZLBhh4P8T/q9yEGx5wU/vhyTOlGeGsGeRqQXwUYCG9wCh0/Vo6mOAmpD7IlVKuMswQWptlVL26iJzmJ2hKmn0LewVLOQSMprk9bhzE7wTtRf4mFK6+NlMLEjLmPjwTI2/motY1N6Pw8NjU/ZyWPhohYnFk2Dby4gh3ALvh0sbGNQMZWJguoibZEcQDopM86YWheMNy9bM4XlWT+msjwZiOW0R4bmHPfIcO6cJz4TZt+Z/EyYln3HZ0KC3vkZVpOmFwizhWLVFaMEBKDzjXTIJelYlZUQNUkwhsL05LHATSj0fGDMF89HvGY+4mG+bYfnIw7OkfJtx6fItx2vzbcdr8m3HY+kdY4hRscYj6u4o54ig/C3MkUCjKGK8QHlAM2UE8xUHK2PIRJOMVOMAcdtyWBN8DewUuiliGYSvIDTyvmUs86j12M+o4u7ubi3unW3Lu7h4gvVN+/RxX1cfKn65n26uJ+LB6tv3q+LB7h4w11VNx/QrWN3UfGWu6puHtPFm7m1dFfVzTffFY6czqcdzaQdQXIl1EZ+5M5qgBvvqmq9TRdv4+I91cUJXZzg4v3Vxft08T4uPlhd3KKLW7i4vbq4TRe3cfGJ6uKkLk5ycacu7uDi09WtO6pbd+niLi4+o4u7ubi3unV3deseXdzDxReqi/t0cR8XX6ou7g9mmYsHq4sHglnm4g2frSqO6SL99pi3VBdv1sWbuViqLm7UxY1cvLO6eJsu3sbFe3Rxgov3V7dO6OJ9XHyw+ub7dHELF7dX37xFF7dx8Ynqm7fp4iQXd1bfPKmLO7j4dPXNOwKJEpU0kTMc9FO7jiB44pVjHeJHFzw6631E312ZFr+92ok2Vu+vqyPHtWuZgd2yWa8NCj18TaEOYllahCngNweJ0TBz+OawG2Obgy0SfIVsQQMbvQCd/YrC0p0L00ZmIvAqKRcVSKPLbGv4UOj9ZhZrqNFCD4PAF+h3oTdEZO7j54VnCeElhM4diD5dlsUHPq5lsVenO7oRHxaeJ0BkvsJP32JMFcEfaGxm4LRYzM4IjubC6CuWwiYfCTL5cZITpAXOFS5mGkxkvhCE8GPuOBEGgalnjnLzGPamKmWoMpbVJg2l1JRWdWpKnS9UcIzRYflCjz8r5UcQLfTbOYDBCOK8qc8UFFEdp1DvcWyKybEppA6ntB1PUJIQ6r7Qw4gOLoHxa+bhYNDJASJzB3X6n0zTrgp/MMPJMah3estEinPZ4hoQreMmpczLoJeATPgWBcxUDoPR08kBduvZw4h+PMyMmPlzVoXJWMFZQ9G7BzaGG2kXJMZVWAVerfODt32CVwoWd7zDY/9Um2+x8c+cY2b8WK8l+NQLVF5jvWZld4fB+90MjBaMgRH0X2gfHZgQ67Uy5oBKad+pgQnaVCrYEoDj1mW2MWSTTgSgjQ4cqmCzboYfCcE+jM8aVVEO1jG3jVhT72ipbBVRLpjKxavMVg3LCjeK4DEg+E9lo4hFp8VUNopQtJtV2ShSNn6DuZ9emfvmE5n75pq5nx6Z+7Yp5346z33zEed+Os59hue+GeferZ37o87PdTg/Suh0g5YSF1KEn6HYBcWGoCADrQFW5m6KQ8Llf+Bgl7aOfeMnkeTYPqC35aBo8ZTL57aQGb2A9XoyhHdtLSda/J/Kh0IufvMnAi7+J4YxWvHma67k+hbuuyVPramnkBbUdIqNyTF/QdfBIgeBDiXAJwrkBvTuM01n1LiGnzSDKAI03yqDIHFFZhVlUMQKZSmbvLf28qy0KJaL+2Tq7pgBRnmaYAp6NhEwrdFU4/pyPeYpXu875VZcJsfW+7FyqwlGudUqp17J5XJVZ8VcWE7tp9GJ1K2W8UrfMEy//GZhYChvTE0aV54n2OR3SAi98oq1IrzDtIJbTQpr2RPcStV/IoTgGBbjvNqR2kCTQAfcVMyn6Av1f8dzQnYopi484ItFwqyKONJPHy6OvAsMc7RKIqFn2K1inW6UdbIot3jh/UI1UeJWp8MrU0Qlc0zRawnvcdOwR9GZz/MwNoYBoP+TnNjWUZ3Y1nE5sbUN6cs8K9970mixR22d3dfeYF7jjBobzGsl/jtqYJZfyu6bGjU3GNdoIbExGe5/RFjnCTwSJcb9aQ72lDskILb8YOftuV5r0gCnnBpc939ynTf+uG/NrY/1bR9p2l727C3UsPrjf9Z376ef+AbS2bMfeH2u7NkT1HDrYy/3YQqnT+W/kbvrZ1/oK3v2Rmqw3/hwbnbsur6vvbiBnix79hg1fPvqd/Ulv3P3N65pfqAfs8KWPfsKrH/85a7crY+dk7vxx4/mbpr2xwhpHb/hm7lzH1zW985PvrsPExWVPXs11pun3tR362Pv3T5//lW5a5pPRzgDWI8ZYh5YKnPXTz6Zy55xEcKZh/Xve/jvcqOFRX1Yt31kHOHAodVVm0phxpn4EDqZt8qENRBJLuUoKEBMtV1W8I1uM+MnIRmkRvLA06mRZAr4fCk/XZB1kMbw5npI5l/4owX9JZkBo9tslg34k5KN+OPKJvyxZTP+6LNrrAFohCaYtpUTyUBik9+q03N4nDtJAO6T9tZkfU8XeR931m+rJMWCVs7e4bd+LP/A0mcfLkJm/GOUPa7kRx8fy+n+X5QdL/le/vJGa2GpKNuhATx8sE+n2oEktFGaXkwN4nt8KdvAy//q2h/1l2RHsBcPcwxiEjYx4GfByyNelMog5HRohtaS9IKdkDOIYVH8WWYyIhNmqC4cZUgtMGeBAdPLHkVZtS2gKKyOBWRJa19AWkPLAmJTHm9Vn0FrLExDkebzp6YVfKyjDHnTCn4nXoM+JkBHcnGqDdrcjrKmkmmDXXykGRiUZYNOOcpQwnvs3kzMrmHADMyuYQBgdg36sbkStcBOyq7hwjRc300rkH7m/decXPj9TuU03Ok3A6ZBfcEHHE2irWm/o6lMV03lNJ7KaVVTCTSVvHFWoYvWyz/+8jv1ZNgqM+zLrPTBVv9h0CYFQ3vQ7WF/GmsElE2F4mBQgTu4kRQ4S5tJsWr7J3VVUHG/rsjoe+aYJXzKPwkVZyrfQuVZuIhyYFavhb7Uk3qtNjIfDMvZxLbUFqMgT+bLCaMgT+HLjUZBdvHlmFGQc/hyvyjIbr7EnCWn8uUuUZCn8SVu45zLl/MK8nS+goI8g68yBTlP32gU5JmY8CFekGeBo/bHCnI+alWxgjwbHLUrVpDngKMmYwXZA47aEivIXmy3+dkF+hp7f66+xu6fp6+x/wv1NX7AIn2NX9Cnr/ET+vU1fkMugC8KckBfzytIpS+hIAf1ZaYg8xgxVBZWxp9e9iwAB/GXHG34u07/oiij2wTdhrKQ6ieDiz3BxZipLyaCi8ngYk9wMWYF9wQXk8HFHgtlF0pXlH8ouzApetmzSKa9Y+Ejudh1m/ou6P1I36WXXor1JBt/+sFHcq9/7vN9KLYRV8ueRTJ2ouOR3Dlr/7Lv0Sc3B/Usrd/5yYdy9376ib4f/vqLfd+5+wpsYMHv3r89d8qZbv9oYXvwxC5qWPbsX6I47b9+8sm+Zc9+ABv2U0Nf8uu53Dlr+2+a9k9Bw0YTGx598s9zL5Vf37/kay8GoLZQw33/98u5NbcO9punxvuDd1DDd2fdm7vnir5+7IBu2E8NuXPuytXNPQvzffZf0/weeofFysKmXMo8tf+f/vaXqBzQO6hh4b/eSk9sm+n065HaRQ2/6LoltyF3Dr1DN+ynhh/++iME6msvlvuaH1hK77Cx4a6f3ZR738Od9B2YdRLfQQ3PfuCG3KNPyv6DX/x5MEu77Co8GbODiQ4uJnHxeb4Sqks1o/mrLesvHpIzYfFW2Qg+8t7+Un7bTCdXlEtgmhJLwbiSDz5yZScnZ1lq6aXpXNGGizQ4f0Td86SN5xzVqjLnK2ek4C9DVaYFDwN4hBMNl7Q2U6vYNERyRGJWc2jBXKQwcKT7lzNj9OF8FVuehSVwvnpfQW1YnpXNMJNlBhRkPQAsHpKvgRZ+uVxBV5j37gI4H3Muioe1gKJ3/JlsgmXd5nSZwZ+UTOEP7vZfhjrUSvwR8kL8aZOr8KdZrtYaVShwGzfJVs5Qj9KrThnDvpsW0Mp5bmHFOAtW6cFyuICqV6tSkStRfC4qAYrR6xeWiiXpedACTTysgRhvgzZoW5P127m6PZDe7dAO7aVSCbXBh0gGN8PqihwvYS5dr4SnL7TBKvCKpTzqxkXZBgnI0MjOU3owSr6HInkleCWZhAvx57hFcQOJYlL4xzjX4nQgAd3GEhnlc5Lls8fyuY3lczvL59Za+QzQictaCJWtGNTjNe25TE8poZeemHiOVYnnNIvndJV4jpN4nlmjaUUnvY0xJ8mY08KY08CYk2HMSTHmJBhzCJ0ykrFbtpoDGKsGbRpPPMo5HCAGThpjCpPAQA3GtGqMqaUiL6CiVmgNqIgvkYpKshV1OY1fbRq/CI/WZP0Oru4I8KsDOqAjgl8dEZL3joPEm6AZ2jQ2erCyVAIPWkuIf+2QgNYQH1F3TFIfq/GxFbEU8TF1QvjYNCU+tjA+tk6Fj1pf7GB8bKvCxwAbpwGwvviaUF9cfCR9cemrpCyej+89XzUuTQcbbqdSAPe4NdreLpcwSXoVzfDOT9bce0v0XlDIh1i47HFJuuwhKXTH7R/Jzf3qjP6vfuZngXjaH0ibMbw/de+nb8glv3NSPyr2a24dJMnmBILJYRjvz7353LP7h/uS/VqGbwnumKQ7Xv/cJbnrNuX7H/5sR79WGHZRw/Mn/xEu1/tREAZ6QfDonuBiLBa8LriYjPHandeSwf/+H4FZBpSdqfc9/Nm+wXWX9KOicM8VG3KYxd6ztvDzKVaMLu2/99Pns6ZArbtCoKh3sMIwlstjF/Nfe7EvB+Z4vvPGH/eXxsuAA7tRQ3tq5wV9H7vsT/v/ZvPiCLT9uvXeTz+x6NtXv6t//xeWRFo3xrn1uc9/OmxF04Tup24dXPf9hUErmk10PyluaYG5Pw7O4Jbvb35x61/s+1x/r/kSBnl8568e+7XVYx7UEDCh5oHXvb2/8fqBfuy7frvLrYe4QN+3/Lf0o+1h28wbdesWVyPKLtfP4jzgl+DFWLwagybiwXTE9R17gpoxN5gyl07kAQ9kltgB8ReQWVJAcPNXgxJqgZqOZpVAl8lUayyo80yhtezYJbTWIgSdSsRqeVRtaRr3j7BQxkzi/cQHc0WZivDcvuRNOWgaz+OpL0dgg37jIU3rvf1FmYDG/PaRpkUluVIlVQKa6GiAi/CrXOWqOBhZWTeVLuOT+CjJC4lxDwyU5Cq6Qq1mNTTpbL7LWRytYHF0AYujJSyOXsvi6HUsjl7PGkyEm/MnVaRbZpPvVcwBd9x+7kAp1ELYZgBt2ggAjSVqCz68Tbeszcp2WAIrYDlaBkpFWE0jMoGCjMRO/hddz/QHBb/j0OBu6yvlkd6LJb8N2f5roa0kW+B1+NPGQ6tKsGqcH5HN4PEVvB4S0IzCZGEJOvJvPvfsRaViye8olmQztMKFgFcd0EQgOOusyGlxCitLRelBHbhaXq7NbiXRfFyipp2tEK0LTGDvIkqaC1jSJFnStLCkaWNJ08ySxmNJ0/FfR/Op0jMCCiKq8cZRwYDWNVm/VeutU1DN4QgW6KltAYIFakg739uuEayW2ryA2tq1JnxRVl8StbWXSqi4BC18SeiYhAZoRXWK6KVI3ZwYiOhXh6Ol7OCP0VrYwEApQL4WJqXmQEmHZmhnOoeWwzCxhTCxLSBkwHILKkNT4GM78whS55GEiaqhhjxaEZ+RstFmRisYgVetxEa8kK8QmzGymjgRsz3mDm3Hi+BJRnCvCsHbqlT7Jkbw1ioE16p9yx+6KlXPqhTYnDdGCTVLNeq18huGZCe8YavsQFNTAvfQOGp3As3wjprEnHTgqPsSGKrpqP0u2XrqwVEH3IJcxiLpfBZJb1RCvqlWJL1pRKVQIEFnaN9fCml4w5B8M8ODN6FvABPK03LTZYsemeemU3b4ZcC/9azsRVrirONRTZZqYsC/dfoZZ/Dur33h4OOlZx7O9Zr70V/z7Z9//uD1rC7fnABn8D++eHdQnsDytodKQXkblu/9ejEo78LyZx785MHrv7jtoVyvuS9RIfQOlCRMWGgeKcEMzMHbSgw9WBrwUgZbBGJ9K/jg5a9pPr2/VCpJD2aUhenK6QHKwhFQFhhlEUlR/Res9uPnHr7k1CZhqJiE4fyVgX0fa+ViWIrXryFb/5SY+cYTw8zFjJnAmDmTMXMmYyYwZr6GMLOzZsn5vxN/fLzqRCY+YEh62kNfwJtDhvSGIzGkN75KDOlN+N43Kcqmjxxp9uK0yF9bWPRI/t+v7X4EZFZeyHvl1GlqmuZQ9agB12+VK6s04POrVLsLIb5Vn/iVLOU/+ZPtuaLfgpL5ET7d4kiL9xQejYGABGbWdJdg9pKKbhoDgPohuYxFdXJcZiBJJ2eWZCMk87jIKeVxOVWUDZDEY3T6SuTsKcrm0CLXVGtJW7nJ1zYJiWawZGg9aEWRikKx2p11mEFMWyoggwpJPnvGd7eXUJJ2AB4c0kRycJ4KJT0JWr+tWMq/85M/2V6ERmgvjRMeNkBbsaRNMBlVyr9229pc8USdU7UWiASLTY/FpncUC8SxLWK4mXAaJi89ol54/onhqXtsvbDu6Bax/528o09eqPUsC5lM/ZGYzPmvEpPBdYQfV8mAydgcXqQZS4dK1zCWVC1jqdZh4iPqS982a5wBxG5uVpt8Ly+3fPXhUv7xl7fliuDxwXchTnzp53//UAlZ0baZNxIrmhg40jqyeQrGwwbIhwOm0gSteQzAKOWf+3y2rygboVVrzHf97JQ+ZEIeeEWZ0RwnU0Hb1Ca/el0qEYOClWUrm1v91vyZ7ml9RTJeNlUEGDSiGdNvRyxtAcLgR1Bzj/BOD5khLz/0UoKV+ONHyOYpETJ5FISslnkd/4W4yf/gifkD5BONHH1GwVyk8z0y2mu2YZrPHrNZ1ak0mGgI6C/6Xv7RJ2VuLa45UzSyqdxaf1pWoUJx76ft3Fp/RlYl9dJ0rQ9ZlaCF+A/61/rprHLptif61/ozs7SCxQCutX5nVsXAy1/Q+5H+tb6bVQ54eXSbrvXrssoGLz+47vt9a/1YVlngHVptP9i31o9nlanqwMt/E+b1rfXrMcoEw7nW+suy8o3sqpyHi+IzYFoWTocZWZgLkIXTIJ2FU2FmFrqhMwtzwM1CF9Rl4RSIZeFkiGfhTH66PgvLsnIe2GrMHJZn4q8xLP8YM5KLYYpawNUgBgScD466M4GLCa5rK8jX6Esbl3uO2uPSYWJ/gutGpyDfFIk+eAM4aodToOXgFqcgJTjqNqdAIRhjDsdf7OGzyDD+Yp9RkG/BIAijINdQGCC2XIThxxRhYOCUrsVg6YvACE4rw7nd/vxTe1/81v6/XNRr3Yw24odKzxx47qV7P7ewl0y4gz+755Z9uv1ADJzBL3/i/x14/M+++5FFvWS1Hnzub3667+6bd391Ua+1D8s/OvD3B/T9aAse/Oajk88//vAjX1rUa+3G8t8+8Sg+/9eLesmGPvjnG7cE7TtivB45MP7hD/3jol4y3A9+7Ye//CH2Z1GvtQ3LXy9+OGhHCz31T7ffh+V7nn35ly/+3R3/sqiXPADR52/D8if+346gHW3yg788+B/77n725U/i92O59Mxdvxi/8Ts39fWSK2Hwhbufff7um3f/28Je64ADzuCvyl98Ge/v6yXnA33fi0898eh5vdY+h8fnpRf/9me39vWST4Lan3vp3u99Y7TX2o0Vf7Hvcy899+Kvx/t6ya1BA/DiU09ct7DX2oHlzXuefHHr9uc/3tdL/pDBB2698ccIYGGvtc3hDv38xb+7466+XnKcDO773Nd+bPVa9zk8eT99cdc37+/rJW/L4M6f3vOC1Wvdhtcv/foffrB17y+29/WSS2bw7q/9EJ+72dFI8I3n/uYB/Ggsf/SBW5+3eq0DNjiDd/3rZ5//8p4nr8cPtnkB+C9Wr7XP1n379VNPPLqw19pjK4solPQ5/61Z/1SUJ6epJoru2WMX5OnmQP7Ct+3qBwveCvawvy7rX4xHdT5U9FtxjfDQW2nPQCsK7YfoWPlGORfy8nSODG/NY2wl1TfIuTBYqX+p/PQiqs/IuaAq9X3J7/RRfb2cCwOVenRh6GPr50KuUi+3XNmvj7ifC/2V+nMfvJnrU3Iu9FXqT73pU1zvybmwqFL/q2u/xPVJORcWVuqbH/grrk/IuXBepb5u7r9xvSvnwrmV+nuuKHN9XM6FBZX63o8YOaqPybnQW6n/9tUJrnfkXOip1F/4tgzX23IunFOpL2xv5npLzoWzo981jetNORfmUz2NZivXGnIunCVP9+C0rbJdCdmlhEqpmFYe56DyOGerXAFefv+BmbmSbICLD7H38xcV5QVw6lbps1YZq1qnng5deAADxsIKvw2PDe0rknK3CdoQNx4u5j+3+GtUSn7n7r6L/GnZqX3cMhOxGD/+clc/tI3TOa6bpr6fVIj7F5VkCjxo4x7z0hVaDwmYS7ZjWEYiiD6ZlpUrI+roMgCYMyS7oS1/633LHinlMUKpKC/kiNxVHJG7miNyG+FUOA2mZbfK5doBg5ZxiCyhVmzyO7QGk2T1tUQxgcU8evugjeYdhR+0wQUX+Z3Yd4qglC00PRhh2UzohxGWrbAKVkMHK0y0kEpAIyRLfhL7ikdONwEe1ZAsFSE1Tvm9j0vtybBNeDnZhGHlAtR6MB7/Boo3J6NvM1uCI3bhDtZ8kqz5NB2uksZWUtRMRSmNwzK8rj+yUnriYZnxY+ul9Udf5VamCI3o5gB0op0GJ1K2MvXUpQVNF5UJpaIziQEYwaQlw0lriUwaTlJbyW8LJqn5sGnESWvjSWv7XU1atbeqetLaeNKaayfNjWqr3aG2Ouf3EEbbha/ugrnanH9xeAoZzdG6MEbi/jDugc9VlEYlJuKWqrYxG/u1JuLBtgW8hbzUlL6px3wat9n+/f5fvWT1mBhTiHXbse7WG7/zS6vH3Kbr7sE6fYrjhK67JVJ3M14/9zc/fcHqMfca4KgPf+gf8Xqnwfc+YVTundR190fq7tN1pUjdxmADxaI5a27t00eY5/Q+Cbz5g5V7r8ZbD62mtm+beWPkVuudfOc7KnfSnomndu7cjva8CNDVfOcFlTuX4Z1oz8HleATmAr7z7MqdFGt68IvDD6GAiMCEILwCgzOCeriYgilsDPqEi4k7FxeYFA97cf5Tee+h4gJzB5b+iO7E2A7cxnGope+12+7qx/8pasHWcbL42d/gzR4vY8iKjmm4T7filpC5X/1M5QOo9QCH36befO7ZD20fGa9u1XtasONBgCx3nBY7JY4FuQ0T/NQroaYpTwvNZSg0l2FgpraKy7dp20ut0aV+RH2peaoAzHraSxJH+dlKZhBkLg9Dq5aXRraYx+hRCtIHI7vpCNaWjHbiwsWbqnz+QoR+RL8J5TOJzLdBUyAdIxK3NZC4U77Cb9MSdyX5QKMSty2UuBcGEtfIylXgQzterK6xBC0bkl0kyDHUczky1ogQXgFxjLq7AH8ycgn+pORr8ceVr8MfO4iEgOXRwD5yY09WzA5tkAq9vK8nQyT5d9H46HeUihQvqZ3Z0FGCxLjfGvDuDlhBTucirByXLbCEhmBXEOTG3pDXoue2GV5HDtwTZOermZ2vWhANPGibSv4mq7ZE/C5MQifOzX9Tq1DUuPjbYneyaqbbeKYDFCqGzn3CjuYIJVAs5FQxkkwJQSwlNENHEACAfn+/mdSsGjQ/IrlkIBP0mS+JXDIBUQQmdWguwdugozRe0RI6COlBY9641hAySGjbyTiGRECelyr0oy9NMQYiYRASRigvE1BeiokpcYKBAylG0MyCqBF9SgWxqUrXOIZprCtUNpb9HpQNVEn9epXW1rFyavKFmYsub7x+O0qSUyYSi1BCJbABVyxXf2D2ons/ff5CvYNxjBrQOIWbKM50T1s0WtiOT+x3eSUl56C9hiIA5tByyJVJXkCs5i19K4KdiI+/fF//A0uvy2HYXrBzEWMucUcBBgAue/a8cOciRrX8omtNDsP9eVcD71xEbMOtCYiXgeRVQsWVU+MKWAUrDi2zX7+9qPceXpD/zt1bctC1NY8fFvDvM7L+EoygySE7ZvmlhEzXyrD0iHqawvEi/DweWPZXwAUs0NJ0FA8tCDFsOAOrYQm0lhh+GD+UKsHyTfl138/kMMSOpOd5sDrY08bRZSvH8abxEi/MbNmh+X4DXAgroQMiXGHVJr+lEkHvt5WQhpm4EkBLxFKpGNDdePGIa80mHWV9UVZfEik3BQTZCM0M4rBFZ1NA7UXZlt828/M5CFcM2I835Yp4CDyOA5lPs9AMaWWv8N3KarA5XFg0RRYWGfrQFr2QKBVly4l51tFsDfxTs3honioSqIUJunGqoOpQ4mjS5R6ExEtb296/sjo3Bu0ydtQutyC7CZtmYGqMOqJl34A6yo9hULYAm64wjw4Rt3+q+g88iXKFXg7M0HviM1CnTDhVJ3WYgSuBU3VShxkezEgbbOne5YIju+FUTJvbjRly6UTWXXQkayVzh07MJmAGpSs9OqsJ5WwVy4kHEtePMfOJHYfH5L8JCp849na8qtjbcRTsPaKnxj2yp+a31ZaOIo7SJAmVS+iAC2HZBXNUquDPUfOojk3E2kZ9swHO4K47/uXAc784+B/bR3tpuyHdoG3MVwc+AN1+hW6+/sufuGNRL64K0ZKMJv5fYfM6cAYfm9z0Y21ifzM4g3uefBw9CN/D5tVc/pH2ECwDZ/Af73zwwHP/tuub2DwAzuDuf9v1PJYX9eLycPDxH999AO3r2DwPnMFP3fSVwL7fxeb+A2gtR3M6aMe1O4W0mnrxFB9Rs6rXTozzJG/iFQPkcS5gGo+ygMmgJ5yWcqwynoFK1FSObBJJJZmoWb6sZBtiG9sQL6yNlVmFhqh9UVshWZ2KxzAJXghtocEPMpCANtD2rFLR76gYBldCA3SUitA4/rsjtJajLEw6jmgY/ANemLy6s1HR7Wk22ng22v4zZqPtd+WgfhW1cO2jjjOLQw/7DpcTv+sUJCquEvDWrI9TttVPLaD8fyn8JIdc1Dv7SgvMna52IaK3y9DuOnT3oXszKKO3C68/9I93voBsEV2bmo2i6/Bb5NozmJX9BJkTuvaw/MVtD+3DMvIytEshp/zZ9V/Z+4tFnBUF/W770JmKN2zDiltuuP/n+vVoSWLvo+aGaOhDj95L+AR6+DREYs14w21Y8ev7tr189/cmJtDNh+WD//B/fxy8gpj/vV8v/uIfbt96b5/m/cieX2QfHvL+H+y8/ZfIb/uY9f/Fvs8FzBtZ/47HfvzL8Zu+ck8fc/5v//zzP9atb2bQB7T7cTW7XlHsXKcZ/1O3bz3w3Mvf2tLHfH/XHf/yghZKyPcf3XTTv6PfuI/Z/jcfnfyJxSz/xu/81a+2bn/+qT7i+KpOxSueJhc9TRh2GgRBxsLM0Qa8EZNGGywRdewwOmsizH/OmvochgNUOH/TOHudjr1tGUzc+UORI1PfnMcFGm5yPClX9BvLTTKLTBzOxJ3WTWSoWDssZ/Jl/0XQRCurtcOyE1wg3xJyfv9ClCiLitqL5K/SxeUsHjLkRMPtpFUZQMJIvMBDURV6V7NPA51hpco/6KpbSDtFnW5zpyvbSYTOTItyCvkWcrHwaPTpNFi8M3RAJmGVbIELZXPK8HiJGv1fTqdxkUlYLltgNZlXxnKyA4N1OjghyPTyDww5HdpDQ0cL2S5oIyg0l4rFE92VHBgg2OERxObonQvTy28xU4Kjc1wWPkdYqsRW+nV/OM4p9zDz2H/O/JPYIkvTm/plkmeeY3lpxnk6m2G5XAWrtf2W23MyGZnrFpSG6IiUyWDmKxO+KjLhF/72E95cZXFKVmWJOcas1/0BebekAV3wxqV8zPBhjoNOdBw0M/tzp3AX+DX7TOKQZss574Csr9pn8qbDthucctimgpP1poLZlQ0IVJa6/s16s8Ebwk0Hf75xy/c5qMjEncQYNLT3ubs++kCu16QYk5/dc8tevamAYlPu/Xrxe7p8ny7/P71pgWJifnbPLU+jKMn1mruD8ovf+8m+Bb3mfoexOySH5pAc/KMQQID9Gv3DTQl6EwJtX5CtSBI7XNwSRKSBEW0UiJzHDCphkKvfAi1BnDJuccfNZgGGl0q41x086MCIt4UY4swYT6mU+ksY0frePtyT6KDeT2+0+YWi4qM/xiYYVOdmMaYD4310S4RXFYXYdvheGLd6L0wdWyZiR94Lc+K4X3fs7TCxKbfD/C9+/lfAz2Mx6xPHz8qWHbdqy84fhCtAL0LUXX/7ueesHpPiBLf+YOfPecopThBz+5yC9v7+p3buXLT6463oDNhDDRi43nj9QN+Fb8v0o2er7Nmc7wDD17DhpfLr+zAdETquqQGd0phnCd0IJ/3z+/GJLdQwZ009JVjEnAUaFGddQERCN/hL5af73vnJn5CLghr+ddXHsWK7eWq8Dxeu6KKgBty8ivt4zn1w2UPZM75LLgpKAnHohQ+1fv1bC2Z+4Z2LDqHVQ/gdNvwxmUspjmJjkEqCpJCkdFY9Jjo+2H7bYx6kpAFqB14f4OudeP0SX++xCz24OY11fQPDiMkhknmUc6fLbnKRYGCixYAxy9RPtg+u+/43sNtBd13tR+nGeFdS72UDOOrZl7+1P3xuouOM/vnz5/fjzHx/l9+vPTEqFtqUunCV0YV5Brq35s8e6/3LEsacLypi/Pgi6M7KVvLL4D6Uh4rBlok6JQ63PnWOqCTJ4kpOx2WQhq4hypWGPe1El4cELYs58FqvkdijhL4dTH2Boerz58/PUWAKfwlO8ZpbP5Rbc6tJ+jYyQxoDYgmBNoekHN2G3a7JHgBXFx0laOP9+mi6bX7gCznaPgPtQaoY2vi9Nsu1ncpY4ccwW0IQ0OSFAU1Bnj8PUgha0D4d2v7VCu3QEeR5QW6yCPkYcZMO5iZNzE0aj5ebdDA3aWJu0niM4CZvqp3Kh6l/aahbWZXxMaryz3xVVP5qKXg0lf9wzIAAD+BVn/X/jhMeTHcoVuaEYqXr9yBWMK2o36kcmutuLHQrZ0naosOr3ghvVC8gj818RPuenIoG9Lvlu+ko3w2w7mOs9+xz2T2219V7DAw5RxXUezlVy7SsjNMqZVrWT6tR3Bqf3ipb4E/CzQe8/fc89PJ4eZRXpWAN08UAgxSXSykOeRnBpf1qlFbZCHbZ+3WQHiLXIDJQQzVfphko1EHXCjnTGoClh+mMr6nRDBdHR9DEjTVaM1Tbn39qzzU0Ko56bHLTv17TY96Q0NdWj3lbQt9j9Zj3R7Y/t6BSpzN5HXbgWgxPK+lGzRGTnlIES5Fopuh7F6Hr0ir4M/AUNVqfzVCpy3DAgNvMo7QZR27TlUalEo3Eo8jcUnRamkrjYcRQFqYtp0NrFIhPe7fboyBQmtrQPg4eaaJ++zgJQWgf3+S3l4qUFrZYYu4DHnOjUh5zLSOT6cCHXBacqKU2BfEzlApDJ8QgvpGE1vFSkROFlUiXLRZZ6USmRsyj/QR1z7YFUcP41Lpn65QG8Jl05vFh/urYkfzVWv+Q3eyr7gx81Z1T+artGl+1jX5qkxlIZ5Wf2vLUqEqrnVEeoNIqrZ6p4gpT+bIJjW9JFsif7aI/29X+7P3kz74l+Zs5tCkZ8gzMP4AJa5Zk/c5CrXeb3DYuUIPfybyvs4r3uezO1KKOo2uWSQOWKRtPaKPjFebwjtXDeFHIg7qqdLfAH9gYYTyyoRKZErcGcJmzCE2vfXjsdBMGufTlv33181RspuQFuEe1H4stgQMvjQ68NDvwmPHEkSpCKwrlVfUwTeii9z3c+dDljVYfaWqsxD33+U9v/9qLZVKvDzU9RJoaK3Hf8v+ZsqNj6O6Z7v19/ttZnBO9BNK8tTqITScG5HVhayDIvZCmMLKW8y8g6SC5Mum4TDonbl1on2L1xunoSSZH3EotLHpbq9xKU2TfiMaCwHHFgtRp2ppDYgKQdNyAvtyjxIJ0V8eCQBgL4ioTujWNAcaCdGv6AQ/gMPqZA92yzoM5UHdM+oHjoJ/Q2FJlFmGSQWqoY3qpqzKQuFP6JFkV3BiogiT+fx9IdJy5s35LJJpRg0QVDe4PwjtpLw0YV5dmXNqAW3FiBQbcdm3ArVKMkzyoLXrOmq2Bqe24yIHqK6pPqPNUNJzXRKxkrNss1jrO+RXtSOs8n/3oAz+zKjoPXpPOc+/Xiz8NdJ7ihz/00xqdpz1M+aJDdNFW9QQlnAXKUKVjI2QrNAdbtfPIBykFm9Y8TnAJkGT0aVkwVdKX1iOiilu9tnsVLZxHW9tNbeH835k75sz9YVn/KkS+VpnaErgxGZwxNTrVwXcomKY66EvhhU0HfdmqK/PPlbO49BFfhj4brnLElz7cLDziy6JzdipHfN3uxuOjxobYqLnBuia2wabzrvDIvyHp4Lk1GRmjM8NknE8LoxPEbJmgM20w9BizxhFrStXas+wRdQ+l/+CjosNDSgw6pARsUokw50YDxtoGyOZt8hu1e7IJGhmZyjrWMND9yxg0Xr7ItMmsNYbYF/ic/WbcaPMDgw1e6AwPW1oggdiawQVJI7hkhOAlB+672WvIaUA7V/pL+TlrVuWKfhMFvWMkDl3ZJcoigZsMcFkaY+kWY+kWQ0ac5V0kIa5bU+A6nuNDywU+domw3mJxZ7G4syCLWG/BdHRPWpyU2OJDLCwUfimw0KrhggXTym8xhSDUTzHTaogcQdIw5REkVhT1rcNR3+JeRlDfItS3+AgSi1Hf4iNILD6CxGLUt/QRJA40IPI3hGGov9Hsgp5L+O87c8G8NSDLykADnjeS1gv1IdnwO5q3GTxvGZ63Bp63Bp63DM9bmubNxlfbQGzKGxB8yuiDfJroElSyMzfRYPD5WCVqeAUV5uVpkdkYaN9d5v3Y8tsAuO+3BTBBAN5zXADwGNOPBo/iOaEM9rbN+txpOkXukcrBrKXweNVScLzqnfS6sbdnE3RYlsUHZF2DB2M5Gxw6IMscxf+ta2Kj9jWJUeMad9S4xho1r3FHzfDwLDM8BRIMtUdchofVgaG+/aVvJ/nMWTtg7OGpgrZ0MPadThOTMbD1CWsONlXfXvnLpxZa6gAdJW6pvaIgcY2cCA47jP7F88hkEhKqpRCwehsSqrAibYAH9oq0wbspiCoS5Euxu81Zm2QK7G5ztUzjT5usw59mWY8/GZnh/iNBN5Abc43fmBaQgRQSaL1shjrZEkSNQN0mHSkC9Zt0YBBkNskmjP5IHzT8aern2+6s4xFqDUWf3W1eINvAPqQELZLtWFwgO/BnnsxSbZecjkWQM/BnupyJPynZiT+uBPyxpVRC+tTbaWqHuMznMW9VQp7EO7qDEW+tHnGYJk/iWZqWFuDJBGVJkDZMk7OsAeCR9GevStvgIdUlYPaqtAMeWvB8vI7xOY8nYxVbJk6Bk3mAsdAFJ4MfFNJ4OmWPebMB1qCgwD0rTGke/vHn0GEsFsyh42T4dzUNYELZq9Jx8JQVbJ9IpAV0c054D1PF+OCp961IN4IPs/HHgpO146y7y8zg5l8LusvCRBPzanyeFRI/AJHGs3189YEV6QY4FUE0gBt8ge8TiAy44DMIUxAI5ENwagCiEfHvVASB4T+z8ScOJ8OpBGK2BhGH2QEIDyzUUm42/Nm0jdoCa441ZvTiwTgWWGVhXcFHx3BhHZ+dw4XVfNqMjXpYF6qZNpxCP3hKsjXH2mX0UilToNt3G6Rh2xgnjuV9QXkelw8E5UlRgNk9dPmEKECCL3eIgrRhFtpbZ6G49DBmUfoezJSnmAPAFPKWNObprIcM/l2T9dNoYcK/a7L+KZCGUy7iurRuq8O/lbZb5CmMjj7He43JNA7rNGUNS42narSgrFVhsxJyNt9y8JVX6oflyZF6xGQLtQ4k4Y8V+RuCy41GeLlbXyIXUBN4+iacDLOVXfBnk2Lgkb2+FWYjbRWqYNIjPDIejozH++kgiYwRpVTjeWIN2NBe9sxlYEPHQaPH/P/tvQt8XUW1Pz77cd7nJCePpmlP2q7ZTdI0KW3apkkKzWMnpTQtjxYLIhShlCI9DX0GRF6JPBQVFE5OFRC1Fq6iIhcpf63yKsi9opZrVa5w78V7iyBvtcpDHj323++a2efsk6SUq73/+/v/Prafk9nz2DOz16xZM2vNmrUWks3MQgvZNIkmD7ebzWroZpCtbPfZ4CmIbIgPasjGqlxNNk3BUm0TYam2SWKptsnBam/TeOyZbZrKg0Wpz1B1lhKZdvM0spW+5+77r2uiCqrIUiX0EGkcNBMLg6HyVfDh1NZ2s4GiaqFlB45k4SAGazHfHrIgGYKwqrrf8WhL47EJUPla0GdLb1Hqye5LYALY65yYW3lCIky2aw5IrOLj0gU6rkiN7UTSjtNoLttvOLFjEwJUHaSmjupPSsD9aITqNDXZb7iB/jRIQRHkHUXFHUXFHabiCOIygSAspyGwZQMCpVK4MgHZVUnGKUMaOSW42cOla5yKDPRMaNzKFIeV+L8y5VTima36TaPSjDMZb5fSNBpR3EP8Ujx/GKLXBkpmnGpVvAHFvXmCsFA8ycXjVEYlw04pJahiuGjWFEomqPTMlEzQZFVyGkpOo2k0jefUNF/JaVxyGlWjZAlaH3YaqIEaVqY49GYiskrOTMkGuHito3r3jpv8EnlASn+3/h4ZR+KwTCBxWE5D4rBsgGC+lq/zx9T1pJg6y4wBw3GDK4EtZgxob1NM0a9aIFxM1uJCCSMd8EvWqd0AlHcb1q0/0f+TM3o5KEPwLzKhgmkqaGAJKNWBIpvKpYwsea/yKq9UBUlqZDTGPAfIKsg/VhX4vzLFqRVn4pJxCdluZZoPwCrIP1iFogmq+HCKKUY4na+1DP8Zpyp9RSu51jKuNenV6h/YQtFpXOs0Lhr3ivpHtlC0gYs28IqR70ABRUp9RUu5A6Vku9WgATFl2jBXQaU5MuQMHOkq187w8erE2LWzDdfOdorq0n0J3LK2sYGLUR27do5BGs2ud+OxGEWwK3Nf/AJQ60satVDyrc/7kQ3T/dov+FMcqnNv8qe4giKu5e7011S0wwEtr3d33uTPr6SYe1MRWlvqwkURkSvCirJDIV8efRJx8327rMY2VvmZXcbInaCyYTK3Xr/fcI7CHJhJDbkKmgYmc0butwaZuQpnVu4FI/eR3NuG05yLG0II/8+ZnbvLcKbnUoYzh6bnUsIJ9TuBfqdeuTCvB3VdzI6WsVq5gupd27ULjNkyGWEKfLzau0nIgtSGsl7tkWLsMVwT63o3cFI+jepBfhvdyzY5ta6xGZswquVKbKqVddhGjlak551GDA4FMeqXpZ06VhOg2kVYauvJWSdjTP21iRXBOFtM6+spksaxfCTmK4eNsILsSgJqgAFa5kFghYLAE2NBYCW2MqLBPE1t9/R2o+jrXQPGAw4PgchYEDgw4t/hIBDxIDB4qK93+OudmFfGgRQF21AXVhE9GDCSIclWz+0qoLy3Y4rlyy1UwQzXlgXH8czc2QP5ZT6m0mLuZemjBLy5Y5arqQ7eb38MdFvqo+B6/VJdwnRNqs8ffvlmqGvKupjaUEAOEWtlOYTdasZdIeeqmQmpRV0rSy1YPYYTZxzkI9hqqWgza11btpjdNFOZAp5L00ezFrk2Z3ruR0YuZSqXUyHXvohCbukmVxwHr5tzXPMimuNaKt7Ka4bn2iLrJHuf3PHrriwuXXVlnRK+IYeVsAR6RAsyspRm4v2Z3vttNIOm5xLCMC3/T7bTrLxPYPYHjEZwZ2Q+N3h2dzZXIY+mGbkpkD4lcxXyGEQMOY3ntWtskgtcW3bgK11bdrpCdlnd1OV0A0W6zG5akBDURTPx60tJlzppJn59KaBLD3VToF/2UjcwdSElyaTuHVkqy2RyFfJYV8hF1AqfidRN7km0iBZhH7yY5tBimtOXcvpOcpZsli20CK8vpeNQ53G0iEL9zvHUm5YnUJKmkUmLdmQzTgPqPJHmyZNcIZdZ3bRMLvd8jVc6Ngtrgb8U60sB/wGYSxb6f3LCGHS3BnPuGJpFy3NlCpa2ECIMV/Ts5z73Lgvk2iGYe86QJytpsK0kxbGxKhyrYaubLDqW3W9bdCK727boZDZSYcFEKTtA3yPSyR8xCbHdp0Q6F2EXRbbbrjneGDgrew9IM+b7BJqee5lFEZ2U2JqroESughN/a+T2Gvg7GmtfMeAbBtLi51FCTvCohs2eXG2qoQ/QdHzry7h4VAcSUcck4iQMzkm0HMWXkQUmxG6G4A9KuLDftMIVFKLl6xxwDqGlKccGCtseCp/i2vJUlq2scG38lqbkB11By+HgYznQ7UO0Qtq0XEatbjqF/b9jfh6PtZ8+uAiuBtCFU+kUBKew5E6uoChQajlaplBfilXmLDChtqdWlfgMleYtn7Uk9Apl0wlUju3kCRRNO3V9edGOWriYM5CNuJazzjUHnCCIKj4IC+pUsIcHQpuc08F9fJBC9CH8+lJ0Wto1B9zL0qqgLiY/hJGR07Gl6pNVtFBGqFuGaamsxwEC2ljEsgdbi04a6YMYikYZow8pik/Tx6bwU+l0pvCNFEwrCo+dsKLw3kZLrz3UhzWmnkL9MkYR2QS0j5ALVggLm2yi4zkjTItkfcwDEjQtA/1gmhhYdRpYpgKWiSUNlneLYNYkI0ovL2HHA3gH2LU7698zYQHJ0+KSdnOPoWj2+Sr1XIa7Am8VmRTdkaWKTK6C5mMKgnDzpFEyGAu+jLHqWDjqOY1Tdot0q7mCH+NYs8lyq9N6hj3GM8xqMEkd7dTIqXS6G+iTQeqWTVCm9qSAeX5Sm4Unh8YDiCY5O7I0LaPkCU3knuTYCYOWJAxqkAnqk+OpSdZSkwLrIqyqap5g3iRyFXr6m1TLtJITNnJD4THJ1nQ0w2dR9fosaqxCNFXaFGYsqCd7liGcuhMSAU1esPllIUJdEZ2Z7lGUCXlKUtdotjt5cjKdJhyGnEyn6QVyMp1Z7OK9BUvd7D2GRinIYyjUT7Vj4RV2+PYJCdPDmvv9WAPFz03HJuDEt76APZVjYM/fjh964IElTkxpy8SwBanLa8so1GlEZ+CdhHUyz8BWPG7FqE7vVM5IGK4p66lOnoFN1hl5RiImI5Ck6u0PfJvQGWAv90dVbj1y56KN2uNYcF2bTv7YQ9wG2RGjDpqrGeL6VmaIz2hlhjjSygxxdyszxItamSGOKjHLXFCvua3mjLgdo+CxCRMERyv86Pmr8aVKdYR3gQ5Nz+016Ohcb+4D1LhZNrqGtHmGg6O/NVPMQJ3u2u6dRcNWSz1kp2Qtjac+PMCtzSI8OHSaexkMen+oiPzTqQkjbsViuNtku7dm/azVSaB6i+UiUtpwnXixk9qAbW0sWAJ0WmIjJfpFRwFzj2Xzl+xNrkVBkT2Rh0DZjbRcRM3geVYAk8t5HyW6srkKh3eBQw9proND52Rsto6hQpaX3eXMR9ZKndXlz3bakXWmwjeImg20aMgPkXBr4TZdwGX6qdQiXSX6qnSW82bMxRbnFDpFUfejyKaj+lLO6SdBuKWybaeP+lT2h8jGmuQsAck6Bfu0mfDeNdkrKpwmalJFV5BNK/pSDlO3PszOmWlcS94h4346WATFKDVBhI9J7dh4L8LyFrKhNRsBMOvwbMJ+axqiu5MSFkUoAFm/jTOACAXTTi2eAxShqWmnEc9BitAi6EWyeB546agzFqdK74Js//GAnZfhQRJB9V6kBLJML1JKtmKhEGF+AMptandQ0W6+anBSo5dU2W6+iKRp7eYTCBOawjS0m08Zar16GmEpW9q0YMztOQN8t7rxTtNUmKYG76HEeyj1HpLeQ6X3oE0LpUsiUU1doyxKiINQGe6rGZYFCMzL0YRYTgebpi4+q8ZkA9/4j/H9GbtwroVxr3PDGCRsEhCtR9TkMxkZ0/PfA6SjP0Yn1+U3VSr5uITFAiim+PHjEiIO0UydG3afHvZP23o37L46XCz6S9C04a1OAk1dhIovcpx192TJ2ZGBVLCElx87dyZ0qcH72IFgyM/7YOtxUa7GoNm5E2kC1RVizoTcd4zcO7xtn4DwOYO3tHI6j8hQV0Y2eN2NsPjIdt8qEgzFRqXUjUqpH5XijEqpHZXSOColPDJFHUaxFEFNLJYjVLF2TCXo+AyaRdMh08m9YFDTjlwFxXNkaCWQ5wx5LJWRCWX/rTQZJqdK1N6hVu0dGtXsr8SxnpJG4XpB2B2UdWMxLu6grFLFpkGGe6w3FP4frUSzR6vMkTwqnYlMsDHGgIxQSa6CjkHKiehFUtqHahSd0g173RzkzXCdFifUqk1OPcQwiqcCb3W03lx9QPNWu4w0NVL9GJufsbY7E3g/tAsc1nvvemrYNINnnQF8mEQwReCPkcFfk/9abE6sMwurCNztugZzoeNQbBHrrkw789iEQY6so5isonoZpmmygRJyGlZoZIMvkXVxiw9+qeFMlhMhjoAcWUUJJV1HFO/jXZb51Lq7/UszTaAaxfHpLVrEvSLtRI5NmLyUYxLsHi4uj2XKGfujIIzO0gSa/x5FSqk0m6EJdPJ7lElSEuaVTL3M2az8cZxW+Uhel9eWSyrlKScG6ouNzbFKmUQwG9hqVhZoH2wuqBjs+VXkLV9DuH6jg4N1KsX5Os5lSrbKEm1QgVTj1arxan/jNfnGx6nGK9UxQ4nSxlM9IApTLehoI4UZ2/gkT1c+Q1XOe7nu5E/yNbP0fCBNMe8EN1/dDPViu3oRdsvoVF+XWvJdqtuBXoBCVeE8c1Fqhz4DoWkwxnL3w9nkS4WbJOi/10R7jFkUp4nGL9JYEKZa9+kirOlDiT5aovZbpyB2Cp3OAnxWwelitRLq8hj/rqUp1wL/6ywBzEFp5Clqqp9WzMNQF0scFXhmuvaAPJ1BIjsZ5rKRx1028eBAgyC/9VhODn59KcemLlBIG5CvRI7ag0BqjOww1YKnCEs7Pi7G2aY/u05l1xWyLX92TGXHOJuasGT0O1Uo0UR1eB4PitLEI+FEWQcEml1NFEZCX9qB2hYo86mmMPHHkhOoEXq1VdRI49POeGoE3xNV7zVSX9rpG/VKDY9tmOzcStPOnWrayLSRaVvyaKriXXV0rMwPQACafzecO9UMIzuM7LDle3NkFiyV7+zw/5zpam3xiCwLibwUkNsJVONLUecQpxySmR2TfT1N2nTKCPbV+t9nX5fTTAg6ltPMRQmLOiGqGnBi2DXb6tB3qKt37twdnUz94Uq5K8vi3K2cyoSSn5SugmcwL5FVKhZQuCFEbBUJcyTMkh7IdizvwN1rwnj/TbDeUVYd73OkMquO/JV+UhZqADHob4zVjvnfa4eySsWAI7VZpXbAkYYsTv9jEMmN1Y7132unOav0GzjSkm1ntQeOtGfbzXasizZ1ubtvLN68jWBTMZo0070/42dTWQa5nJZg6Jfw0Ls4rnSpl6ldCMKobprjDm6RrRDvD8gTXEFz1I0nc0CeQcJdkJYd1AIZutlNXeDWbKgFu7h+s8yTynl8WxtIV4CW9cvT6AwEnTSHlrmD6X65gE6gZf3OcWCPe5Da7xwPajnPFSz+/qDXgO1r4FSvAY/zA2NIEE8uoFPT/WBmT6MQtdKpacfux7cib57KC3LeqUw/+9NyPHVSN+Epyk8oP5OfFqvyi/jl41Wkik6iEPXQqeDTbKS4XN0cznamAjwGlzmOONvx+i98/Y95/ffYUZZYgtkbraI3Ql2vimJ5ZhTaHUodKw1ND32N6nhy0gQlHHVarbmauvyjU4cNmd5214InDaLORqwsQVqefw5Ref6Z9WJPcxpV1YqjbiTXi4SxFCxNOUuokWZ6ibW0hGp14iIvsZGWUOPSlDvIcmCqpbqUXEK1EAilJOJhPJyC5RkPYfVJC/BnoVOrlWQ7qNYNFh9DLpS1vEx3K/bXqaclkBXVUyNkRfXUBFlRPZ0CWVE9bj7aKhHbkFpWq12opHb10FiKgV3X0GWIRtF/HzCLIRjxQSpKjXyqiecYRfLPcQXBWj04YQWMWgUZp9YDaRMDrFYrCRRAGNYpYVoCSCv4hQvwY7Ah3qTg16Symv5m+IUV/BqL4Nek4Nc4NvymjoafcWj41Z+USCg4RfBKicJGTuA6SonTkwp+9Rp+DLCID1ARBlQj1SusdJp0Tj14oqXYIDUpkIf9+FfPQMKnKPyr12hHtSqrvgh+dXn41Y2GXx00tOsKoOhWIgTsmwDJOoWJdUpqWQe4hkGuAUlOFDHvtLpPKY3GFiWScQMMC8QVteCx693rssWKHvXu/uHilFr32puK+fC/JuXI1VN/2JTa91GmnEKg6ssRLCeXukF4g4gFaSqCqWQg0aDxiI2nKGJRmolgJjkIIIvtBj2vQpEqtQScqrb4MTqN2OPiSXQGDv86EXTSB4ldMy5DyWXUpkp2YbHs0otlCw6qbEudnSiUi/HJvpI3qZQ6KPsIVvapg7JPXUrJ2GPpvoTlScWxAEDjJxCjeqXxE2M1ImnTXMyGudpzLyTlDisOtHgNovo6rj6G6mMpvNjv2Lp67hDkOrr6Fl29qqxaVQYhv1Pnr7F+RI3GANcY8Gqs1zWGcArgrzGerzH53jVCPWJzXyI0ssZIoUZ9CK0qDmv1RtMT7zGktXBPeDMeLUW4pXq0VJ9SGqgO9KvQQyj38D4bTSViJArQ3luskqob15/ljax/UOtHDOpe0e/ENqt26tQnxbx27PwnuTeY+o5W6fvXffq/pBxLqJ8u2rU2yUaKSQfCHIdPVR2QEuis3eHXT/tEIhC81LrcvtQetC8lMydsciwychGzEiyNzUlJJ8BJSSQFOUk4IU6KIykMwxMkIwhqlHuNak9r5yixEvfschGzlsIQ5YQplqtw4pzUQHFOpCgnBRULSJFcBfbrmiF8fmzeawxFrpcNJ6x4MaeESlBvUDeApGC+fuz5vVQ7386zBvdpBv9tVgWeY8YuzJdFOE/1XX9IvusJrtrXAr6ghGsuagBCraKzHv7pS1vF1Y6qcqzqbMhw7Vz8rI2favb/cr25k2VYjwCmuIlpY2LGyiRff5RlY9x3CObiMGjn/yHlx13+H4Vyew0nThaCRO5ldDzB4zGqF68YuRe8oXDsXPy4aPf9/h8PrfmtD3b4fzxAnHPGwO8f8P8KOT3Nizr9v0LOthO++aD/V8i58i+DXf4fw1R17LcKJeIAmxe1KOiPhlSUlfnLmViW4WDKdG1WtKGAFhF0d/t/jIKHxFWbgrme3AfU0DwqmABWuHzSZXKl6DiT6QqmkWS61ao10w2rhxBaMN241wmFKqabVAmWRpXnMGBxMpVWsBNh+YbGVHVXIpWLX/W20+n/OQydOMUZU7r8P6cUtZ6P+YP8veoDH/b/nEpv4rr+nzNOYXv+vfPOO6/T/3Pi/N555y3q8v+cKk0KABGq4KtpDJEZHkRqiiBCIyFSOwoisAJpug2HhIjCDpQqfO14Go/D7Eq+ZKm/RKeh3zSil6bXy13C62ZzUTdbRnaz/RDdXHCYbkJlvtBNTLmR3dRpo7qJxSOMI5Uw/MWXQ+7slGvNH1DyBU4kf50G7avVoftQIjFU71UHbgqFW9T0eAXCPazOgipcy73TLz/5jWkmBo3LQZsqpYkgKS2+mQ31TQh+A4puBREIGUJQDV5W8/BhMvFbmpIR3PkekFEysXNw21mMbuFQzHSMRYkAXMOAJsZxihnkO+Nq0hkwOcLpNp5siqXhqEtdJzcHnESaoriRzdayTN6Y4Mgzit1qlEqgxR53CQM1THH+a1OCldstDF4plWYyZx6rXGryjZRo4dIsLrgU7qfGVELh8mwUF1PJOMYQzL0YFHdfLVruccF9f1EKylznF1v9DVfnq4/I1fm/vv3kEWk/rS+33rrdd7n1at/l1p1jXm7lVPd+73Jr8p8LF1t35i+27vQutu4puoj73k2NeRF3aPvfWMF+7sGNlhEZfD91sCkg7zOVQQLkPYqoYyxlHWZT3ZYF3wNLB46NEgoixjpcI9XP4Bs8Dj5fibS4W7u4iMVafgGtF2eyDJOr14czwIfBLbAdYus815AhNB+ETnsYqr4hCigNDGlSWEaUfahRpEhZ8EimZYAi0HiMgPcIUpg1HkOQnoh1MmB1kwmtL5BmGxVCsweXgWOgixartVsxrwwutMuikZcmyJloVZ/qMu7lcYE/uTTmodOJf92Y4jCz302m3RYSrtWX0pCPvRyJ2oPG5fagcakxaPIFamvQuPxgVdBD1ypktlIRs4s15A9iL8qwfjwek63qYA8TRscxED8P9csALnOzGkiwWGoKE2F60EzM3hD0rlXvLXXr3hxwLKXEiriJu258aRqcH18KjkLtBEJ3S/c2mjBcWxpkySgImM/6k+TlCJOTQhTYIi1dkYIjsS56nAQ3Z22SBt9qiUpc2xNkOZZ7/e7fin73v56/71krnSsjy/3G95/5vtHv3vOLXT+w046VqzGchFud+7ZBCTec+7aRWw7lD+xr5vp/WDbV2TEUV4DzERwLRlhwEefbmVF1cYWKG3WEW30R3rpoyw4cSszlMxyWQ0Vi7lCzBkHJsYkg7++kSaEdMG4kLSrhDwkhS5C1Qxv0K+X7AMdkneR+wzGY5rlsUNBIU2ijiofTlCRjxzAflfMlAtwcywxz4zgllwqrHcsdsrVF/DKy1R6XNUlCsIvBp8Vg1/sd0cdjECGxzjFOSBist224t271n4ZAFhBx7/Sn+ZS/UCmkAP2O4VVmrHPiUJ+GGQxZhgUzLCsoyliEVTiq7M3JSoZHOcOjhKy0g92AM45CvIBrqUUVojYJElh8wxSncUDGcbyHgmEavvPmlFKcqpDBd24pOZyFRgEuvKmS46mUKkllwmwil8hm2jWgGXJxhlzzokSAT8AN/u7rthZpK1OI4u7TRUqN4yjkvlokdqyikLu/KKXcHUpCPlemR4ZKtJBEuBdvcq9udq9tBkHY5FipvgQ0yCyWeLl3NJ+UsGJUoiQjnhgo6nvZsVjCwi+LFJ+ROEa6L2F7UwyghIAlGKOoJ2AxKYheHHnhSnK7dxEHsyBTiICK6ehnYxEYiTDYWETZ5cagcXnAt5cIeHsJoE1Q+fUMKd+UYW9xmPXr2zsf/on0HGKrs1cKkO0eMDa51nqHEcyJwDZndJittWc8pTjgHyyqIHnh/Rmtv5aVJRTmp4xUqnluko+jAktTTnKHU7ZVlhN2IFb/OjSyo/fzvZ9ZkJFKqYRNu9lusC8h2K+ZjFP5Z7SN0yiUyPhya5gsXG6NwlrLg9rorwxTKVkUhfGW0o6sUzXMdlvKP5PhCb5VVlMQau8w8Dm8gF0qh8ikcjT7UIZdDYpGs8WZIEvw0OxMlCk8zHBq5CQ8NDiT5RQ81DokpaddE1H2BJ28fs0vPEF9HHoYjWaLrk/XpuvSNUmJb0pk5FR9F86p9cyuOHUUcWvZmJV2N1KprFhVK3cjYWW+LqzM14W1+TqanFFWrWooqnyr0YTssLJ3RewJJUNRmqDm6ziq4sv4WeUBpZbG+IqkOm4AOVeHC7WqU0pV3KCph+9UjKboTk2iKKW4UyVepySVc1KUSlSngCi4/QAqPI21hliZDtYu+PZx7Q4CCilsmVhAGshaFcpMpHJlJ0hdDytgz3vii8QF6Qoq7/3R0o92ZT2kib0/pKn2kGaChzRVWHiBNOPViNc6NXLKWEgz7bAYoyrS1cgpMQ9V7DFQZWIRqsTeY1QSNF6PSpXCCCqnam9UahhvMCrVHqpID1Wq+fLQyL6PwhN7TDx5rx5V0yTdo/hoPJkyGk+uwEGLjb0oWrs87TmOrlaqZ55ttobRhtnIb5iNlDqaZ5gtogyzOcowm60Ms9nKMFudMswWOcaA5lutNsN2BFi52iPCyv0sYBqDocs9M0BgSXQfbOXXKwC1EZsCymZFQKmxBJSiDPsBC2JDGtYXKkPDTliZvGCnZRHkaZU3JzrsxJRCSlgpqUQomnEiygpGkEIZJ6j0YiLKBkawnW1gxJSGToD3vRn0p1uVWaDKtKv+tKiizSpxoSqyWOUdr9pcpoqsUImnqUQY8rAbzDCurdhkTzcFPMjx0wI4nuPqhgyVEm8z+1X5ylZzQKU1t5lXGyqxvdW8zmC9vr0iTVbvD984vyv5hIameul8ryKvkep8lZSvcrFq2G4wl7Xm215QaGfhiHYurZxZ1A7l26nOt1Obb2dGvp0V+XZWFtpZXGhn2Yh2Ht99fFE7M/Lt1ObbEfl2wj4Qee20F9pZUWhn5Yh2Xl3e7rXjmbLpveaVG31p3Jl4vjMw/KIRen/IMi6tutweJCtXAQHuRbkysAHQSs/FDwgh/L/ciZo3Gez1/yBt1+cDLIC0yFT7DmRudQIUyGYhVQOp5V1Sg9ol1R7iBAdBpYwjSMqE8pBXojZZpWp3lSTtBoTXhnIZUGtDBWzPY20YJ6u8taFarQ0TPAeolY6h1obUWBuKlFoeVH26Nl2Xrgnez9gIcdqpyS8Pk8hgYmwqYmyyVetYm1kNLhbT1CRbuakzKamXBZPNo1RkMxDpKyJs0gQq46RSKldEOCBLqVKWUZUsp2pZQRNhkotq6L16X6p6X6Z6X656X6F6n1RLyST1EWbamYyPmEQ177v/CarW/a+iOJvRKaGA1/+JVMJJcQpw/+Fybqy+cg8m0eT33WqUKnSr5RShsmyGYlTqtYobZEiKQHdbqTez9X2TB+iwAwpRQrEK9y88aSiWlryZPvN99zbkg1GQARL2wyjMScECjAprqpk3HlidJnP0smqiV6Z/WTV5WVVfjJVVj6uJ5VVAdgvm3cTyqtAWKyyni9hwIKjYG4N/vmXNKnA2uPXKky5All7D2kGALCwL1/ItpHbQJmWJYO9z1ze2mZeR1fP9f3786j037/haV5s5oDL3P7v75h1doHg6+q2v/Ua04eYjFx5SVuBXkgXvpe9qx1wryOr53DVPvqsLH68L3/D0l7/Z1WYuJKvnlh3Pv7Vj5wP3drWZC8iC1+t3dOEWXXjfO3e81dnG1hJu2fH861d9Y+eXutpgDhLund7WhWt04W07nr+usw2GGNQHvfHzG7ra2AS45V5tpOG9oKMXzp6YDXejbjz5K4YVxFHFohfDTV5ExhZcJjcHGswXYdkFYsTes3+7rCOjpFKQBJIx4j118TFIkR1O9Ebl+8sJUBQOXLqzTlS7T8/ocQhTAIvaQ0hQAwLzW54HYjU4FILdCwX3X9684/mONrNZpWqovHPVkz/arqCCVFKQfFOPQrVK9YCy7+f7ftDpB8qz//DFBTBVdBGkHHlJU+/tsEMOLxILMgpathvQ0OINdsRNKMtaviXpl6GoPWhfbuLHEkZj0L7cGqQg9qEhRcLDLL7Cd7Jx2igFd6hlI6yWDVstG7hRx/wNxFlJqztvdeIhT1zrmTaE4m6WlXozTjkvx47hX8NgNCzrVOYIVrzLcxXYFGKpNP6KpbKKqvRSWUVJCvZTGEpOFmtVwwBqgkxQMznBFXKi1U1x+JMebZg1m2HjSNWeedY8r6RIfZ65qSlibiZ7q2DgEBQvoG6mKIoX0EzPuFyM2Ykqz9fqhDwnUUNlmpOo8DiJyZqT4KVMEbgk316lIKykR2hi2iE8yzHZidL/HjsxRbETAcVOkGInSLETUrETythtiCYC5yYqkenfBtRqBdQaBdRJfw1QNd9WWEYMZSSsCMo1GsrVo6E86RBQHq+gzMCeeCQAPLEIwOMVgMcrAE9RAJ7IAMbdWBmhJCYnX32CWnSUz3QfSJr2oOWtMHv8K4xSpy4WiwdAOANbXGujDIKUPKSkZnYxmbRRyt7iGptSTqj3zYZbO7PqZJZMcHcUKC4eYB8PoFEBP40677znO8+G/Nxi/5BfvOe+vyjyT+HeRd997QFmumCjF94irVZeNp76055nXvv69T/rxLIBGgj7km5N2r1328ft5C/VlXemlDcUqtPVPH7zjud1NXh89s39D3aMrObloX8pVDNWrzr+13v1jZ0PvD7s65Wq5v6XHn9OV/OD4e+8DmecC0ZW87Xf7zHz1cBT+lVDQ0NdbWwXIdyuC9eke++sOb2z954v/aGDgm4wnfy5WmSPPeTQqk/b87u3c526susApBqy3Nff/SWAVE0W+/wcvvrO73e2wZ8Ht8R9K+7W7t/fvu+XqqawAhJMf2AkdDXffPanv7/t/7n/pQ6vGltXUwTrq+/8/r7hN67G1+VhrUDR++OLHuzgP+Qhe3Cj/kar5577HnxtdPMHnvjjb3Xz8BCgfLKPaN7/Fe6f9//lRf0CHl/72S1f7hj52fuu/Y3ub+yQcIVf1J8+vOuarqKx3vrdbUaruRs7v+zTX37HajMfNRRivPXslZ9MtZn3I/q9z37J2wbeqzeJ+2/79F2f62oz7zQKGxLkbzMUIr4DHwfI2/7UW1fue+eOnfDXivgPX7nt3ddue2ZrV5syofvmz/e989rP993SpXac2Mxd9Y2dD3S1mRu9lq7+zKw2mNjouWH4yU/u2ffOtV1tsK/R88d37nhLu3o9jayeV2975l1Vdplud0gh5WLVzJuvqW50k9Xzi33vvD6stp8t6ntfHb7rcwBOg2eO65XbPt7FO8r84AY28hbwOmwBAdY7DGVp71YdXq3Di1WwQAXNKqj1kObLf/h6R+9HH5zSoWZSqZt0ozDkvyCld1WqOz9UYzVyQuFtuFZzjeRTnrkQTSqNUXtXDD0XGE0xd04OdJ15mGl4w92//biHLhTqXXb9Fx7AKvV3vPlfwZtPVn2ooxf+VA+BN2yqR7E7r717lYc6FDrI59zP4+bhEBnJf9WKz4oRuO2ZN/LU1odqt9x8s0I1oVDtr2kAdyg1T3BHZYnBZtmNy81LA5dbzLTGLzcHQ5cbBbPsu8Q6J+htK2CDQYbcR7f9u+VdPWrnmymuuZTtfgCsT9wMjiwc8zzYhdWuPpzf1R84cOBdv3bHoXf1MYpB3S2Wi3/ukQs7/T/s9OMUdn8m8uwE7qE7MJt3YWdWllIIxu2SCCDTYo8dEXU+U+4KWcFm2CLur29484lL+t2rfvLTTDDtsFEFWMEq3jmN5sFueGReV7a38q4fdWayDq7nbN16+zuX9Lsv/W7HZy8f6wXILbMYwc4MPIJWokClv8CBA11sBTDelWFDVxH3xp+98FPR7977td8+eclYVfacvaYD/nbvXJCBswcWVlVrBy5qez1Bba8nqu11qnh7TRU7FOtLkWKCE0FLEV9LGWeydlsxhSbrcymiCXIyTZSSYLwHhrMmyVocBBBfmy/3S9CqVW8mq95I1RtH9Waq6k1tXv5Xl5f/1Wv5X0Rt6iOFTX0EBlcqKUJxtamPUFJv6iOU0ieIZd4JYoQmUVnxCWKUiMZlnWkwutgJe4I0BT7Ep2dkispoCvIavbwmIuTNGJY4dzyIXA/C1U+CveJlZQ0lKdF7+8aOrmxGTqLJcgJJOZEcOYWmSqJaeRTuORwaJsUjNEXBhBRMjlIyvfq8VHGmunFWp6ACPxsjoFJC47MKMDEan6tQ6i0Mn0k0VcPHoRRJNtM92YNPLc7JshlK0WQFH/7OzoycTA00fVhKaqIZGdhtpZmjPoU7WE8z36NTk/OdmjyiU6Q7NYUkj5BTGLSjyOEk6Q2aRZUj8LS1IJSsBGiShJk4Anl7d2Mce+86Tnbh5HMiD93Ojqx0qKr38d13dmVlgqIw4TaZyqgxo/CzRYkzm9UAzVBo2iBr1cjAmkRlnistP4Rks5JBUk0OQFJdAEk1lfDV7kqqxim6DyTVNJFqGSTVNJUm81mmpCoFkmqMEidNpioFEiOXhMleU5hsrFeT088aclYRi1rtF39Wj+ZSq9H1aj+XWs1cajVVgkutplm5MwwT3YOAk1hlO+1UHKe0XwPaali70gAcRUySF1Ekv+TezdK6aipjB7eYSWauQjZT0G1R+kD1mi6PoKcY6iBFWao3Nmk9OF0fzIBUAVZBClHziK7kykbSdaiJxZSaWOxwamJxtAKuNg9mlbj7QWTkEz3LO04sd4YlBFyCKQ2zStIdm4wDwiDFYCKAYYDDzSBcftVSEAakiILwnVOjEqH+EcqdYSWFeslwEjjcFBQE6xdmFl4fQWF64axaGd7xjCQhlLNY/jVytRsNyj/lVnRkodnSkck64w7StQc61Zyhcb0n75wMIudw5NXlO5EzlSOsP5ORtaPWrNGTkUVDsoTG5SpkXEtqrTEltUEoBbRTENNnBgVxEg/I1GLeBGkWxamEIjvyGhPburdimeLFyUmQXrCcyapzjoTJyMnaLlfWKRsGpBLK4IBTRZOhTdGVdSZkcmTSZJ2O8io9MZzz1PidWG6KhZNfHg4Tp75qYArjqkYUXSwjbliSarCKJgxzA5TIjKywNl9hTb7C6nyFSW/Eq8eYAJ3RJzuzvZs6lnRlNCpoObBykg1YjuvtQCEa13tp5V2dWfdRzEPXyguODRlhA55OvWupS5xB3HPQO8XH6uwAHPYU9LQgbDJVrtKDvfo2nx7sVVoPVmnC7tquNZNJHC2GuBwrKXO6y75A96tHLPTPFR6f2n61qr7B3I1HB0px7t4nLHfXfQaJlLTdoGvhgb0AWd0ULJQ1TsLVTvX2Y0ihoFsDESHs6zgh18h9S116KBIy57pzH0jwCU3SCd/vGgPQgf3oUpVU6URGJlU7UX+SKzBn39IfFmk3X9eP4XZzn34M8XC/WoiZ7eaL3EGT96xa/xP9ZlhI1rhmWMCrkGc9aoQNPmxznfB+uK0uiQgjZFqBQNCOxNxHVdWuSD7JPEOokGTopCB0op/6054/s1jD7Ml84so3Y218NpdnK00fW2kWs5XmCLbSHMFWmhB+vfPsNVt/JdrM2xG/647vXKMPpm5F/MkfPfKuZjuziH/l03e9rRjA67zid6uzqKsRL+I0zZ7HHnnlXV37AJnML979/O6b+UzM7LnmyR+9pc9bziWz5/Zn3nj3qnv+9I7AmZgqfIPiF1eojr/1wwey93fhTEz1S/Vjoe7G3i9/+vedOBIzizlPk3lY3YsZuvAN1zz5ow4c/phFjGge/sl0776v/3MH1Ls6+NKT4iExnXiaePKH/ODU6sF55bV3f9nhr6km3TvlmldQyXhPDjF6SK2/D+n/uUP67PsYUphQNpUfYNX8vscfffi+QR7WMdfQIzXYxWIh0ycWMkeIhcwRYqFRI1skFjKLxEJmsVjILBYLmUViIbNYLGQWi4VGjWSRWKh46Bh06kS5SCxksFjIxOp0qw6v1uHFKliggmYV1PpxAJIatt//3jgg1PjvueU/X7WKx55MJbEhsyBmN3tef/eXLyvCPNa5+N9H/H9xxKG7oA7sDz3iMORYNH/33PKf93Yoqvzl//rK7zQ5ePPn+/502zNv3LigmLCoin0nIfmq3r1j5+/effzRj9+vSIF75a9ufVXX9flPfvu5H770+KMdY9XlO9Yoquu1v7Wu79xw90v6JQb8F3794wUe4EfhrJ/i3XLzhE7wcx35EbI2+o6pvAlz4Ik/vvTTkT0pmjT6ax6/ecfLust/nzT/500aaOwoCfp7TBrc2BtzdRvNCOEQJ6svZkSUFf1eIfZ2n8GW+t9fHeCPzpQG+0TofXz3jO4sewY1YgX0Y4n761/7DZZedpqb8CMx7ia7EdJrNlgVmYjbsZElyvIl9j5hyQQ+MyBL+ArjH26/7qlLW1n5zSgWhLByTDGPXQopRkhJMUKHlWJEn7ytA3uTIinGwYQHok/edr9PiuGENAPKPAkzoOhMsVg8AYRI5DWxtjFCJHjEGWMtxipK8OAzSv8w+/SXFXIh1YOl3jcWEZWRgzVqnF7PrVgAV+wLj8k44d7Ku47ryuLOOPCowNaWSoNKcEBRkuBbT6WtJp+amO6L27/7giZRmAQ/feW2r3aO2H79uvYTnQdR6isdIzuT/+4i2vTdF/78yqW+Gh986OUFI2o8/8YLOnvNpk92uMH8a299/fo3/LTyMB05xAhsdBLMCydcsy+Vdo1Ct5744z+85q//PbsVyr82Aj4/PEy3isV1Rd2y3CAlUmnXPCSofviefQp7r41CfU28r/zVrfsKXX3zFU89omjr5NdQKFoyRpzv56uLe9Vt2/vpzja+/5DXVDCLNBXy1dm6uqI1+l/+9cF9+iWu7s9fv76oD0VaCx6JzWstjOrOT3/39gO6O3nNBbNIc2FUd4q+Lq+9YBZpL4wCSUGDgUwXmhN6vD53zZMv3HbtU/csGHvpjUFAURBYOAYllib4wreRdoJkHZcw4iZf/42Tuo9OcS3ogZdbT+ahcmJaGhRTF/SVvAg6X1py1GA+wVIRrLX5Y00yCpe0KUiGu3+r7yLmrqAZKyjlNq9zhHpLXYBmZ9bbfPfoOVIsaWEH3aoMnya6lnvdzSxMS+5RInW3Ou0G3Ns5MeglsjaYsmbMatHV0lJHdbY6RFFKbupeNrvwRhNOyD1wYAqsmofYbpE7NARPNXANQSGUuh2lkOoarqEu47BxaQjiTJefG1p1KS7XqirGfXhcfDD6UjheW+yZyRxw4A/B+0JH2QPgN9geABrJ2wPgIpK9QEfYO5ruDox1SJsCMmTBNYSRdsKQc6lLOIO92s+9o25jfoHTPr8f1+1iK1NHC0FQQ3WFZ1L3fbygrQKGEIT4pEwa2mAiJJlKwniHGkl1r9bU92cN3J+1+f6sgfuzRoptGjghfX/WUKZ6Qt79WbNgxS2oPIccsp6gV09wZD3hGAV0PXl8g3KfoXuqEvLQNNgFSAG3la1wWMrOX699DJYA3anu02wR8PP/M2bJvDl1l2Gag8YVriGDri1DSpvl22R9+won3EPXfl05yrOUe/Dw13Gjemho6GKyGZe8HL8rdpMCZODCjpW8jc+WQ+plC0CTIVi01zYFZChGIbawAusGcdauDLWacAMUjLlhZAsKpclSJ4Nwtpk3vjGmgLpAVsYyvvFckfWOv6KCvUUV3O83FTHkq2DbISvYyRV8s2D+Y8w68jRju490cYSEC4eM1JdyBIl+vhsO44yMX3cyhTaX4tq/tOJmgWyabKhKkLnOCTAmKjrPI6ifKVBsHYQrkzb3+g4uwl7XpKXVnfhs0JKiYB3EIHOdOz5vHcSSYizrIJa2DiK0dRDrENZBoJEjrTGtg5hpMta556elZXUrR5S+O/+wlqB9a9tsIMSOeWXsvIGQbXrlYesnMBByp5beWxrO+a+ObY/Ho2y8w2QDHlC1t/mCOxvzOCwWFI2eOgXZqR5Z3ybkWn08i8KFAYxQyCX8+lJOFCMco2i/W50+ThUE24LfkpQTcodMwp/FKde4yImzmUcAxsz330mwIaQSSrj7RVqWsqlHmaQogjK+9CbELlw03jk50JnBDbWs0qfBSr7OqZTj2KCaRePISN/jVGWd8Z917P0wKRJcBMtr65wQlZ20Wbv1HE/2sGP3fsoVXWelZDWnWWRnen9/2YHOs1NyAoUo2i8nosJ7sqq5FFXKGm4lBWdqOjlD5R9mawc1JNL3OJOyzmSv4cAiZWlENc3PE5V3PlfQZH8PnHDaCVH1OmcKhWhC2iFlMke6dnG/KLxOOmBEDkg2Yj4opyobJlY3TYGx3bTyKGBQHRFMYdQBe6awLogD48FwcKZ8gBBmhmvA170JMxgwius05G0B45umoAzunJfQFO11R+Vt9tza10E9JMxVwdYmPoJfKWFb5WwAYzqxXfmVKfbNMB3/V6Y4dfqHU9KmkoIjpOk0Ff9XphyEhaJTafqZKTmV2G26TaXUkGZLwJG0G0rzch9yL0m7ly1NBCjkXs4Gi5eyOdQImWwcBNed6+IBeLzFNYWwO+D/UEbwK9LqM6ZR2L3Y/6kSpAH5ckqcLY6G3EFdlr/WYhvQ76f/4fcDjzAIStjbVUg5DUZ3+xJGPBSLcdPQcMPsetq/v0RX3FeLUqaQ6e7eWmyE3nTvL0qZBosKSRkBuvQxOZLaz2Ci0Yzjj81dm0rTGRxnp7I4RG40RTZD4/EQzmYyOK9/8Ez1Ug3+VI79UtJ7qXrESzPwp3bsl8h7qWHESwvwp2Xsl5q9l9pHvHQ8/iwc+6Vu76XFI15aiT8rxn5pmffSab6XYG0RpO1ukDbQQ35IXq83X0qPJZQnsQ3mvbxyVcBEkhOmKmjihGkSVG1CsiJGNXxBleLqhHwcYuNUrGiVCKPusG9p4GoLbMm3AyYMPb2fbUXCf1auDXoNJflPXwrXXbzjblNRKiXdYONeWF+Vca9Hfcu3fmbjXjWF5Zsr0ca91Gm5hdNyqexN8eQFlwVrXqYb2qSsRbExAxd7FjLdizdJ01tfq0n0CNaJH8MwaUA5t3Fr0igjFDfjJbakvfW5PZ+9SxTy4SVPF3hC5Es87SvxaqHEkJEvca2RT93nK3ydUXi+vVDk1sKLuwqpOwupd/jee6KQ/HSh8KO+EnuxjwCI0o6JrYkBy1LvB1Z5SEk2pZZ2jJG2zN5fFWzqzPDz0FJobmO33skIH1f9WDG6XhOPW3mbZLhDaOH5UugOA+MUtl7nZ5uv25ZX3LhJpavIDdvURrcUyHpDnitNFhjLmBtie19AJZNFfcdkHew5mt0sr+bc+QAJfH+QdyOVPVkn5OWEVQ4ktlGrm62h5O3+KF+FXqUJ/WrJfuGUAraCSjGhk8cn1JIjy+KGfrWMIhRekk/vFSLpsi2XpMuKxMKpdOs2OMKdcqFbt4lE2v3l07tevNgTGELf9x4qGc5VyCqKyFKrm0q5u04picVyPHesisQ9FGI1ITGisj/v2fuPZj+NSzsiV0YjTjAE5L/VSv5bfVj578rP9XT5f5z4uUfe6PD/tLHSaqqG8nU13HVVw12XY1H5mbzHqmBfZZasYB7sMKbRZBmVywqyZDlcR5RSeMlmbTizEjAQVLmYebrk8QnYwyy/UWpHxQk97oceoor8EFXg5nd+iOJjDlFMQzV2mCEKvtcQ2XqIiiv7//sQxYuHKPCeQ6TuDVbcSOU3wq+YcLOOBQe6K1M8VYe6SAVnpnqFaOnNygoQG0ybxT3Zw0r2uY7HetiWkdCWvWK9t9w8v5vKhrPDTjmVU/nKlKNsKSmjRuLDqRsdeHz7RU82o3MKkiIuj+vK3Ie33Cz379yeLHvjrOvNZg71znhs+9EdN0tx3f+KTIa76C/NHy/HgQdSMqtDlKj000GPOjpinWvlKSJY02JBGxdSBFuwfvFN3utZ9QIP0NECJnbGHS1giGD80QLGTEohHoPtWSfqDpmsDGgiZupYnnDnVwShiXe+9sIy8DfIQZR894lo0Bg0LjMHjcsQjjY5JO6TZl40JO53LFUZRGv/8ZXb37H6tPnLX3z9d1fZXuRXz177SVtzU3kf3bhhwoYqjR7RZoV16r9/5fbf22y+ksyFVz324wuaz3qua/tCtVC2927znn64zQngedm78u2Htm+jwMLV50xcdW9y+YPbt8Gq6H5TsvCJTce44y9yX74CYozxA+sevG++xfcY2C4h1BGTv2XBFftnUM6jjSYrzFZSIeRcBzsQTVb4FtigsF1rU4ltWrbBBinEsIRXUvSWzO1OYDtYWQps306BhV9fdMx1n3z8nzu3Lxx44Se/eVs0PrRtO5vICCy85931n0qWfbxr+8KP3vnTFaec8k8Hs7Zt+64U8XBM1WQu/PiH47kDB/7rIe/j93Vt040s7Dk68MwHTvmHru1ICWwnc+HaZb/f2zP8duf2hdMml774yV2nokLUF9L1Bci85bCdO1TXyPwqVxY8kp27TrKylO3+1388dA280zP4B4/H2C/8hZw7eNm/le/aBiM6B7vsmOg8WkCFY3Y+AL7uPSAbiOVrJfOrR65eGPR2n/3CfwwVfcPC6qMWrjiIm11Hui0zX/MRhA37K4UFyKHdVp+afEcOBS3MQl4kLs3wDf5GMzxRef4UcTOmv2fCLu+BQbgkReY254j2w/CainhNRf5HmrpOgn/I204jEctVhCKDxmWBQeMymymrpqt32wVTmgFQwZsMFd6gw2t1OKTDi1WwUQXnq+BsFZymgmUqWKyCbhW0q6BZBQ0qIBVUqyCpgrAKdH92miq8W4d36HCbDm/S4Q06vFaHQzp8S/d7nw5f1OFeHT6lwz06fEyHu3S4U4d36/AOHW7z3rf0+zp8TIe7dLhTh3fr8A4dbtPhTTq8QYfX6nBIh2/p79inwxd1uFeHT+lwjw4f0+EuyN73WmkX3PD+mBK0N5h7cd7oBBWfGAInZLmXpx92qy94GCLidVJZMmbTu+vc11EaBu8DfA0jYXme3BNpV5yYEAvz7sRLsNLFGkzxPVkCCx8lWOHisGkcpxiEYzFKYE+RoPAJzNy61gAF0u7FaTbFE7W6fXURTMkIdrwRY6O/iSbU1mSJ7dtkCcXxVhw2m9OwNaPdfGl7hbvMNEUhmVFdCGHPEsKtUnyr2uRQ8ARVFuC5DHv3IB8eJN1ZfKno/P60U7bOnbJJlrvNpJ4qqMx9IZT+dk/LJx6SlaoddGMclbnnp50qVyyR4+FONw1TrJDCA/G5N2En5FoDTjzdZAlZYrJRZ6FaB0ThVJhK9Ndv7Ny+3/yeM8GLPrx92362hziO+H2asI2l7ja+HHBw4szrl1DldqdQza6u7bfqR9q1fRty9puO9b2vov38Bmg8742qvM4oIbA6q3THXyijcTPmmmyxe2K+5r1d5x2bsHHYVvwOnHvgjBM+RyoudOJUMbAOSj5wWV1+oYxSnCwWRURdY3HCgGg3oUGBUdbgiOMEG2Z3cA03f4OBrRljsxaSMaBZ4tiEgYUiLGNAtRgl1kFB0MAVCJngLZPkBmIUB6RwAXgw7YS1g4vxujZL8/rVJaYhzBiSDBkf9WEKrSm+iX3LsYzEck05kaKueVzCyBNpKvkqu+So/ColUmo+ROVENFiSR+1z4FRafSUOh1lA7CSUXZiQMnuNvjPyAAYU2yzV91Icnj3jFKQEv3MCD7uuS5l7Lu63jFtK9i1DVIXTmyoNVa+mxLEJrOaYYGElExmdD0F1GCcEPI2ixI400mwaHqdkATaqz5MtCvE+CMw+kIzvzbf8tIEMGSNLzenDzueC17BDTWYLBS1vMoOeQFmEIe0eCFHVOp6l2538pHLPKwYPZoNW8fJSjbQTV1n+magwuOhNSnxv1OSMyxCVyarCgXWVeyC0JCGoyr3y4sU+HJEl2IpUuX8pxWlPlfvxi9OyyptZg7Ikbsb47Z0bT+C3fxwq5J9tcT5VufvO5z9LU26mtJDvEeEqNzee//Sl3Cs3FvL3DYIyl3DfFB3bLks0jEM8pHH/l8oEhZj64gZdAoR9uyLpeqwuQwkfsGSJHjl30EeJVcUxCjE64r5l3DHWgQRTtC/FaOfrviu8ZYaAFW99EasPUCWmqJ/GFl5Uwno90Y1tM4owJYZuxniVg1WyhDr/JlvNExTWn+zH0pDX8sEmi/ASE05/lkklt1AJTUyhlUATtgElX/VT9W1GmjtY+I58bdzvkK/fRdWFFTqO3bex+sXEIzRGv1DN3ba397Pc0KbYP9p+G1DJddAXud8x3SkXqaN336pgFtjpPU/9YGueg4aqZghoKUrVVv0Lz/3TVsUnu4NLEiaxP+0hElvzO2yFzpwtxshWQjiYY7/32Yc+b5+QMMErsmxuMKsbuem5f3qDfUtwBx6zToDCEp+mCiGDJGRAcXCZb2X3IxPvH/PNnV1ZVtFpNHfeevWQyOwXktcsQ9eeYZvMjWZ8ouIKujKlTNq3kLWOj/bJvscJ9IrNsx/KZhxBgd7PPvjQvKwTHJYBtimm/mfhAaN33Mnz7sv2fu6bjZ2Z7LATYkWkbgoNb6XgcEab4w6Q8spRED2IJfxRVw6emLAogGLxLMPii1eckIAW1fPwocj6vgognPkXYylnfhwqCLwK+9787uX8Z2nK3W2klezB/27O5D8gC1ewAgMSxw/wwB7cJ/L4bnowiy8MxJ57v1KYv0tglAQmdKQFE8EjKNIJHGGRjn0kRTqa898LGUxfXmwxJjN+ZKUNepz9op4jO4S4k+BV3n2ERQmmgtpzkPoUoDamXEHBjAK3HBZshwIaBb5aaDQPNi0FeuiIf1mRhOnIDokxlpgpQObfgMXbtGjHEzFZWU/UpBqy+1L5JW+EVCYqSCSfY+E4Pz5feHyBH2MPkImzTzu2qyb65G0LhNjWs/Jzj3QKsb0HpsCEuLNnyjVNXULc0fNmw8ouIb7bo/xN3tWz+JlLuoS4tQc2yoW4tkcMXdMrhq7sFeKqXiE+0SuGEF7T+5JtiPFCiDlCiBMZtkj/JYwMdavyT/ROuSamnod+hguLXfzu0J7exc9Eu1GHEHtUGYHyP+mdO/e1Ln+9c7jeZQfrWtErxOqD9X+gV4iTe4VY2SuGvtsrxPd1ePA3dG+vEP+IOh/GUirE53uEyPYIsfNhIXa5+GYhFvQIsexhIWYgvUeIs11YdxDi/B4hfqDLPuYKceXBsvf3CLHiESGae4T4hI5//hGVl9Hlf/CIELf3qLZQ3+5HhPiJ126PEL96RIhXdf6DPUL8+yNC4BTnlh4F8188IsTUXiFu6sEYHWzjESHm9TLcxVDPwbofEWIhvv9gfe09Qlz9iBAnYXXuUd804xEFG4xd8mEhmh/24NcvhKgXQnjxW4UQTUKIqi39a1evobXrz11zMW0ZWLV5YAutGqBdCTrnwgFas/5cFRW6xIYLB2jDeXTOhgvXn7vlaBo4fw31r1lPa7fQrnJ+AymqKNJE+eZV6z+yRlWs03c5Xi0q77wNm0l1YsN5qOwjA+fTLpFUmWvWn/vfem3zhVsGZm3ZvHrWloHNa9YMzFrdv+pjMzdvGZmOpFmbN2wYmDUTORdunDWwYUP/6vNXrV2/ZdaWgVXn9K856uL21rNaW466cP269Rs+uv6o/rXrL7z4qI+sv3BW/9pzZuEthKiS6+5fe87mVZs/NmvLwLmqnY9tmbXlY+tXz9r80f4Nq9fNWr/hrIHzN69Zde6WMboza9XAmv61azb/z3dL9WFW/4bVq/r/51pb1d+/YbVKXvXRsy5as3rWBRvO/f+iOV9TI0F8/ppV/i6sXrX5IxtmbV7zkbVbBgCfzatnMZ7NXL151cCaLTPXbjhq9vyW+avPa1/des68c+bNaztv1rn9F3BTRzXPnDNzdgu/5KWh6lLbEOuFEJOEEAEhRHNz8+zmOc1zm1ua5zW3Nrc1tzfPn908e/bsObPnzm6ZPW926+y22e2z589pnjN7zpw5c+e0zJk3p3VO25z2OfPnNs+dPXfO3LlzW+bOm9s6t21u+9z5Lc0ts1vmtMxtaWmZ19La0tbS3jJ/XvO82fPmzJs7r2XevHmt89rmtc+b39rcOrt1Tuvc1pbWea2trW2t7a3z25rbZrfNaZvb1tI2r621ra2tvW1+e3P77PY57XPbW9rntbe2t7W3t8+f3zx/9vw58+fOb5k/b37r/Lb57fPnrxoYWHPBxgEa2EDnrr1o7blr6JyP0SVrNm/wZaxe1b/6wv5VA2uYAmxec8EqgHMzfXTtwPm0it/bsmEz5ipePHnNeb1r+vtpVT/Q8WN0wYUY/4/RORs2b97w0TXnjsz30tWqHRZC2BrGQSFESKdFhBBJnRcVQsSEEFBSSgghVr750llPm29+/48Pb+z/06qHa8O/r/hIbtOTM1e+2P/y27/O3VKiy+LdUl1PmRBi1ZYtazYPrN2wns5btbZ/zblH08Ytay9ZQ50dxGETXbB2/VkbLlqzGQgmhBEwxOlMZ1V/DvX+gsL7qy4e4/0/2KrfXvyEgBCThRCKnBBeOK8fICFAiJC4JWoZ4lIhRLUQYoYohlW5EML/jRVCiHeueLmzI/rBTih5CDHUDTXr13MrOr72xUcX4N2dk6/p/NeLX+qA+TnEz7/xAs772hcXcv4nLENMhJsnQ60lXnyXIUStL36cAbeHbLe961C/Zy6p7C5OE0XxH75xR9cL707v/PIfpnU2fbKqEzal/8tUa9k6Xb8/3u6L/1wIFiT6490j4qf64ms1vLz4KQfXyxpffIMhxHRfvM8QosoXX2WoMcA/2EozD+6GrDFwVug8w5cf1GW8fFvnB3TZoC4b8rUXMYSY6ovDupAcEW/2xccbQszyxScYQrT44r8c8f6zwL8R8QZf/N80vv3ZNBhuc0whVvjiLaYQqRHxxhHljxsRbx8Rb/LFP2Wq/vnjc3zxT5tCTPPFP2Oq8fLiaw0h5gMHVj8gTv3Uv4mmRbeLi+58QSxYfo34yJU3i4HbdouhL31LrP/4Z0V9224x49RXRd0Dr4mn/vSOuGvT53lcYF2zquVksfiZoxk/y9s+ovFbiOZvvSFqZ2fFvG2/Ecd86SZxZu/GPKw+IYQ42gc7xJeMiH/YF//0iPKfGgHrmaYQ43z7upuUHlO+/OCIsX8Lnj998UmGEGf54s2GWr+8+GxDiJm++Ew9t1ev2rhq9dqBj+UpkRDiCtsQadDPpKJdX7UMccHB7/uJqfaeXvwbphCOpk2weQZa+8wl2c4GhuuETqRPueaVzqSmQaTTMWdxqXyIw6kdmBjgZ4794r2ie8vnxZItZ+fnkTeXrnp7u1h44nqxf/o48fMPThO/bnlDnPMfu8SCm7cK94ZesXr5X8R9//kt8b1V/ySOXl8rfnFCj+gL7hWRl2eKmszPxSuT/iKmf6dGvNj5dfHGvCvFwvtmiltfulrcW79RuFecJX5143zxgavmi1tfny8+c9bVouHtB8RbU44R/3ngC6L0poAom/UHET39M+KCKReIn13RKiI/nSYWnfQ98eXzusRRL58lfjDtQvHbV34kOi79o/jz/JDInPxp8e66l8WU75wlwmdeL5qtU8Wl+xeJfd9aJ+j+n4nW128Rz35jkvjwqhtFOPW8uObmNWJb5Vni+u7zxdBTB8S0LSeIYHC2+Mmp48SP79giLv3N2WLddbuAlt1ghfFw1MIBmBYcumnRW6DjZy/ffTFQYuiq1D6eFlR3CabfkHPls60oP+m1tfNwLxKkXri7brVjr1ri7//+L/hniAOl/tjIXPXv/wU=";var tc,Oe=()=>tc??=Us(Fs);var g=(s,t,e,n,i,r,a)=>({a:s,b:[t[0]-s[0],t[1]-s[1],t[2]-s[2]],ra:e,rb:n,bone:i,dye:r,k:.05,...a}),v=(s,t,e,n,i)=>({c:s,r:t,bone:e,dye:n,k:.05,...i}),J=(s,t,e=1e9)=>({ripples:[{deep:s,from:e,waves:t.map(n=>[0,1,2,3,4].map(i=>n[i]??0))}]}),qt=(s,t)=>({ripples:[],lean:[t,s]}),fe=(...s)=>({ripples:s.flatMap(t=>t.ripples),lean:s.find(t=>t.lean)?.lean}),Qe=new rt,Os={ripples:[]},Bs=21,zs=3,ks=5,Gs=.09,Vs=(s,t)=>new et(t>65535?Uint32Array.from(s):Uint16Array.from(s),1);function B(s,t,e=Gs){let n=Gs/e,i=p=>p.map(m=>m*n),r=Oe(),a=s.reduce((p,{fold:m=Os})=>m.ripples.reduce((y,x)=>y+zs+ks*x.waves.length,p+Bs),0),l=r.clay_input(a),c=new Float32Array(r.memory.buffer,l,a),o=0;for(let p of s){let{ripples:m,lean:[y,x]=[0,0]}=p.fold??Os;Qe.set(p.dye[0]),c.set(p.r?[1,...i([...p.c,...p.r]),0,0]:[0,...i([...p.a,...p.b,p.ra,p.rb])],o),c.set([p.r?1:p.flat??1,(p.hem??-1e9)*n,p.k*n,y,x*n,p.bone,Qe.r,Qe.g,Qe.b,p.dye[1]??0,.2,m.length],o+9),o+=Bs;for(let{deep:_,from:T,waves:b}of m){c.set([_*n,T*n,b.length],o),o+=zs;for(let[E,A,L,D,S]of b)c.set([E/n,A/n,L/n,D,S],o),o+=ks}}let h=r.clay(s.length,t*n),u=(p,m)=>new Float32Array(r.memory.buffer,r.clay_part(p),h*m).slice(),f=u(0,3),d=u(3,3);if(n!==1){for(let p=0;p<f.length;p++)f[p]/=n;for(let p=2;p<d.length;p+=3)d[p]=.5*(2*d[p])**(1/n)}return Di(f,u(1,3),u(2,4),d,Vs(new Uint32Array(r.memory.buffer,r.clay_faces(),r.clay_corners()),h))}function Di(s,t,e,n,i){let r=new bt;return r.setAttribute("position",new et(s,3)),r.setAttribute("normal",new et(t,3)),r.setAttribute("dye",new et(e,4)),r.setAttribute("tie",new et(n,3)),r.setIndex(i),r}function I(s,t,e,n){n&&s.applyMatrix4(n);let{position:i,normal:r}=s.attributes,a=i.count,{r:l,g:c,b:o}=Qe.set(e[0]),h=[l,c,o,e[1]??0],u=new Float32Array(a*4),f=new Float32Array(a*3);for(let d=0;d<a;d++)u.set(h,d*4),f[d*3]=f[d*3+1]=t;return Di(i.array,r.array,u,f,s.index?.clone()??Vs({length:a,[Symbol.iterator]:()=>Array(a).keys()},a))}function K(...s){let t=(l,c)=>{let o=new Float32Array(s.reduce((u,f)=>u+f.attributes[l].count,0)*c),h=0;for(let u of s)o.set(u.attributes[l].array,h),h+=u.attributes[l].array.length;return o},e=s.reduce((l,c)=>l+c.attributes.position.count,0),n=new(e>65535?Uint32Array:Uint16Array)(s.reduce((l,c)=>l+c.index.count,0)),i=0,r=0;for(let l of s){for(let c of l.index.array)n[r++]=c+i;i+=l.attributes.position.count}let a=Di(t("position",3),t("normal",3),t("dye",4),t("tie",3),new et(n,1));for(let l of s)l.dispose();return a}var R=(s,t,e,n=0,i=0,r=0,a=1,l=a,c=a)=>new dt().compose(new M(s,t,e),new Vt().setFromEuler(new ae(n,i,r)),new M(a,l,c)),ec=[0,0,0],Ln=class{constructor(t){this.bones=t,this.at=t.map(()=>new dt),this.turn=new dt,this.euler=new ae,this.back=new dt}write(t,e,n){this.bones.forEach(([i,[r,a,l],c=0],o)=>{let h=this.at[o],u=t[o]??ec,f=o?this.bones[i][2]??0:0;u.isQuaternion?h.makeRotationFromQuaternion(u):h.makeRotationFromEuler(this.euler.set(...u)),c&&h.multiply(this.turn.makeRotationZ(-c)),f&&h.premultiply(this.turn.makeRotationZ(f)),h.setPosition(r+(o?0:t.move?.[0]??0),a+(o?0:t.move?.[1]??0),l+(o?0:t.move?.[2]??0)),h.multiply(this.back.makeTranslation(-r,-a,-l)),t.fixed?.[o]?h.copy(t.fixed[o]):o&&h.premultiply(this.at[i]);let d=h.elements;for(let p=0;p<3;p++)for(let m=0;m<4;m++)e[n+(o*3+p)*4+m]=d[m*4+p]})}};var nc=Math.PI*2,w=(s,t=0)=>Math.sin((s+t)*nc),Mt="#5a3420",Be="#6b6a66",wt="#a07f4c",ic="#6d1f18";function ki(s=.036){let t=["#ffffff",1],e=["#ffffff",2],n=["#3a3029",0],i=["#ffffff",3],r=["#8a7a72",1],a=[1,-1].flatMap(c=>{let o=c>0?3:6,h=c>0?9:12,u=c*.13;return[g([u*.95,1.12,.44],[u*1.05,.84,.5],.15,.1,o,t,{k:.1}),g([u,.84,.5],[u,.57,.505],.085,.056,o,t),v([u,.56,.51],[.052,.062,.056],o+1,t),g([u,.54,.505],[u,.25,.5],.038,.034,o+1,t),v([u,.22,.5],[.043,.048,.047],o+1,i),g([u,.2,.505],[u,.1,.55],.034,.04,o+2,i,{k:.03}),g([u,.085,.555],[u,.03,.575],.042,.056,o+2,n,{k:.012,hem:.005}),v([u*.95,1.08,-.5],[.15,.26,.24],h,t,{k:.12}),g([u*1.08,.92,-.47],[u*1.08,.6,-.61],.13,.06,h,t,{k:.08}),v([u*1.08,.57,-.63],[.045,.06,.062],h+1,t),g([u*1.08,.54,-.62],[u*1.08,.25,-.6],.042,.036,h+1,t),v([u*1.08,.22,-.6],[.044,.048,.048],h+1,i),g([u*1.08,.2,-.595],[u*1.08,.1,-.55],.035,.04,h+2,i,{k:.03}),g([u*1.08,.085,-.545],[u*1.08,.03,-.525],.042,.055,h+2,n,{k:.012,hem:.005})]}),l=J(.012,[[0,70]]);return K(B([v([0,1.09,.1],[.25,.285,.5],0,t,{k:.1}),v([0,1.15,-.26],[.225,.225,.34],0,t,{k:.1}),v([0,1.12,.4],[.235,.3,.28],0,t,{k:.12}),v([0,1.02,.56],[.17,.19,.16],0,t,{k:.12}),v([0,1.16,-.48],[.255,.275,.32],0,t,{k:.12}),g([0,1.38,.36],[0,1.26,-.04],.06,.1,0,t,{k:.1}),g([0,1.26,-.04],[0,1.3,-.46],.1,.12,0,t,{k:.1}),g([0,1.16,.56],[0,1.62,.9],.2,.105,1,t,{k:.14,flat:.72}),g([0,1.34,.5],[0,1.7,.88],.11,.06,1,t,{k:.1,flat:.7}),g([0,1.44,.5],[0,1.8,.92],.055,.045,1,e,{k:.03,flat:.5,fold:l}),g([0,1.8,.95],[0,1.76,1.05],.035,.02,2,e,{k:.025}),v([0,1.66,1],[.092,.125,.13],2,t,{k:.08}),g([0,1.64,1.03],[0,1.41,1.27],.088,.054,2,t,{k:.06,flat:.82}),v([0,1.39,1.29],[.05,.055,.058],2,r,{k:.04}),...[1,-1].flatMap(c=>[g([c*.055,1.76,.95],[c*.068,1.86,.965],.03,.008,2,t,{k:.02}),v([c*.075,1.65,1.065],[.014,.017,.02],2,["#120c08",0],{k:.008}),v([c*.03,1.4,1.33],[.012,.014,.01],2,["#2a1d18",0],{k:.01})]),g([0,1.26,-.76],[0,1.1,-.93],.055,.06,15,e,{k:.04}),g([0,1.1,-.93],[0,.78,-.94],.062,.018,15,e,{k:.04,fold:J(.008,[[90,30]])}),...a],s),I(new H(.2,.018,5,22),0,[Mt],R(0,1.17,.52,.62,0,0,1.12,1.5,1.4)),I(new H(.278,.014,5,26),0,[Mt],R(0,1.1,.24,0,0,0,1,1.1,1.6)),I(new H(.082,.009,4,14),2,[Mt],R(0,1.545,1.13,-.78,0,0,.95,1.08,1)),I(new H(.104,.009,4,14),2,[Mt],R(0,1.69,1,-.45,0,0,.92,1.22,1)),I(new ut(.026,8,6),0,[wt],R(0,1.02,.73,0,0,0,1,1,.5)))}function Gi(s=.045){let t=["#ffffff",1],e=["#ffffff",2],n=["#e8dcc0",0],i=["#2e2620",0],r=["#5b4a40",0];return B([v([0,1.02,.06],[.31,.33,.56],0,t,{k:.12}),v([0,1.08,-.34],[.28,.29,.4],0,t,{k:.12}),v([0,1.1,.44],[.27,.32,.3],0,e,{k:.14}),v([0,1.36,.36],[.13,.12,.26],0,e,{k:.14}),v([0,.82,-.02],[.27,.2,.46],0,t,{k:.1}),g([0,1.18,.6],[0,1.34,.96],.2,.13,1,e,{k:.14,flat:.75}),g([0,.98,.66],[0,1.14,.96],.07,.05,1,e,{k:.1,flat:.4}),v([0,1.4,1.02],[.125,.13,.15],2,e,{k:.07}),g([0,1.37,1.06],[0,1.16,1.32],.11,.075,2,t,{k:.06}),v([0,1.13,1.35],[.082,.066,.06],2,r,{k:.03}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.16;return[g([a*.09,1.5,1],[a*.27,1.58,1.04],.034,.026,2,n,{k:.02}),g([a*.27,1.58,1.04],[a*.35,1.78,1.12],.026,.008,2,n,{k:.015}),g([a*.12,1.42,.98],[a*.26,1.38,.94],.038,.018,2,t,{k:.03,flat:1.6}),v([a*.09,1.37,1.15],[.017,.02,.022],2,["#120c08",0],{k:.008}),v([a*.038,1.14,1.4],[.016,.012,.01],2,["#1c1512",0],{k:.008}),g([o*.9,1,.46],[o,.58,.5],.15,.07,l,e,{k:.1}),v([o,.55,.51],[.062,.07,.064],l+1,t),g([o,.52,.505],[o,.2,.5],.046,.04,l+1,t),g([o,.2,.5],[o,.1,.53],.045,.048,l+2,t,{k:.03}),g([o,.08,.535],[o,.03,.55],.052,.064,l+2,i,{k:.012,hem:.005}),v([o*.9,1,-.56],[.15,.28,.23],c,t,{k:.12}),g([o,.82,-.52],[o,.56,-.62],.13,.066,c,t,{k:.08}),v([o,.54,-.63],[.052,.07,.066],c+1,t),g([o,.5,-.62],[o,.2,-.6],.046,.04,c+1,t),g([o,.2,-.595],[o,.1,-.565],.044,.048,c+2,t,{k:.03}),g([o,.08,-.56],[o,.03,-.545],.05,.062,c+2,i,{k:.012,hem:.005})]}),g([0,1.3,-.74],[0,.7,-.84],.035,.018,15,t,{k:.03}),v([0,.6,-.85],[.04,.11,.04],15,["#2a211c",0],{k:.03})],s)}function Xs(s=.06){let t=["#ffffff",1],e=["#ffffff",2],n=["#2e2620",0],i=J(.022,[[34,11],[0,31,9],[7,0,33]]);return B([v([0,1.02,.02],[.36,.36,.62],0,t,{k:.1,fold:i}),v([0,1.06,.46],[.31,.33,.28],0,t,{k:.12,fold:i}),v([0,1.04,-.5],[.33,.33,.28],0,t,{k:.12,fold:i}),g([0,1.16,.62],[0,1.44,.9],.24,.16,1,t,{k:.12,fold:i}),v([0,1.52,1],[.115,.13,.15],2,e,{k:.06}),g([0,1.5,1.04],[0,1.3,1.3],.1,.062,2,e,{k:.05}),v([0,1.66,.94],[.12,.07,.12],2,t,{k:.05,fold:i}),...[1,-1].flatMap(r=>{let a=r>0?3:6,l=r>0?9:12,c=r*.17;return[g([r*.1,1.55,.98],[r*.29,1.46,.95],.045,.02,2,e,{k:.03}),v([r*.085,1.52,1.12],[.02,.022,.022],2,["#0e0a08",0],{k:.008}),g([c,.8,.46],[c,.52,.5],.09,.055,a,e,{k:.06}),g([c,.52,.5],[c,.12,.51],.05,.045,a+1,e),g([c,.12,.51],[c,.03,.54],.05,.06,a+2,n,{k:.02,hem:.005}),g([c,.82,-.52],[c,.52,-.6],.11,.058,l,e,{k:.06}),g([c,.52,-.6],[c,.12,-.59],.05,.045,l+1,e),g([c,.12,-.59],[c,.03,-.56],.05,.06,l+2,n,{k:.02,hem:.005})]}),g([0,1.14,-.76],[0,.62,-.88],.09,.05,15,t,{k:.06,fold:i})],s)}function qs(s=.06){let t=["#ffffff",1],e=["#ffffff",2],n=["#6a5c4a",0],i=["#2e2620",0],r=J(.012,[[9,46],[0,0,38]]);return B([v([0,1.06,.02],[.27,.32,.56],0,t,{k:.1,fold:r}),v([0,1.1,.42],[.24,.3,.26],0,t,{k:.12,fold:r}),v([0,1.1,-.46],[.25,.28,.26],0,t,{k:.12,fold:r}),g([0,1.38,.3],[0,1.36,-.5],.05,.05,0,e,{k:.06}),g([0,1.22,.6],[0,1.68,.88],.16,.1,1,t,{k:.12,flat:.75}),v([0,1.76,.96],[.095,.115,.14],2,t,{k:.06}),g([0,1.74,1],[0,1.52,1.28],.085,.05,2,e,{k:.05}),g([0,1.5,1.18],[0,1.26,1.16],.035,.012,2,e,{k:.03}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.14;return[g([a*.05,1.86,.92],[a*.1,2.12,.72],.036,.026,2,n,{k:.015}),g([a*.1,2.12,.72],[a*.16,2.08,.46],.026,.008,2,n,{k:.01}),g([a*.09,1.76,.92],[a*.28,1.7,.9],.034,.014,2,t,{k:.02}),v([a*.075,1.74,1.08],[.018,.02,.02],2,["#0e0a08",0],{k:.008}),g([o,.86,.44],[o,.54,.5],.085,.046,l,t,{k:.06}),g([o,.54,.5],[o,.1,.52],.036,.03,l+1,e),g([o,.1,.52],[o,.03,.54],.038,.042,l+2,i,{k:.01,hem:.005}),g([o,.9,-.5],[o,.56,-.6],.1,.05,c,t,{k:.06}),g([o,.56,-.6],[o,.1,-.56],.038,.032,c+1,e),g([o,.1,-.555],[o,.03,-.54],.038,.042,c+2,i,{k:.01,hem:.005})]}),g([0,1.28,-.7],[0,1.5,-.82],.05,.025,15,e,{k:.04})],s)}function Vi(s=.055){let t=["#ffffff",1],e=["#ffffff",2];return B([v([0,1.02,.3],[.25,.32,.36],0,t,{k:.12}),v([0,1.08,-.3],[.19,.23,.42],0,t,{k:.14}),g([0,1.18,.54],[0,1.52,.84],.19,.14,1,t,{k:.12}),v([0,1.58,.96],[.135,.13,.17],2,t,{k:.07}),g([0,1.53,1.05],[0,1.45,1.36],.085,.055,2,e,{k:.05}),v([0,1.48,1.41],[.032,.028,.024],2,["#120c08",0],{k:.01}),...[1,-1].flatMap(n=>{let i=n>0?3:6,r=n>0?9:12,a=n*.13;return[g([n*.09,1.67,.9],[n*.17,1.78,.84],.045,.015,2,t,{k:.02}),v([n*.06,1.6,1.1],[.018,.02,.018],2,["#0e0a08",0],{k:.008}),g([a,.84,.42],[a,.5,.48],.085,.052,i,t,{k:.06}),g([a,.5,.48],[a,.1,.5],.045,.036,i+1,e),g([a,.06,.5],[a,.04,.58],.045,.04,i+2,e,{k:.02}),g([a,.92,-.52],[a,.54,-.58],.11,.055,r,t,{k:.07}),g([a,.54,-.58],[a,.1,-.6],.042,.036,r+1,e),g([a,.06,-.59],[a,.04,-.51],.045,.04,r+2,e,{k:.02})]}),g([0,1.18,-.7],[0,1.24,-1.14],.055,.025,15,t,{k:.04})],s)}function Ys(s=.055){let t=["#ffffff",1],e=["#ffffff",2],n=["#2e2620",0],i=["#b98a78",0],r=J(.01,[[0,7,52],[31,0,9]]);return B([v([0,.92,.02],[.34,.37,.66],0,t,{k:.1,fold:r}),v([0,.95,.46],[.31,.35,.3],0,t,{k:.12,fold:r}),v([0,.94,-.48],[.33,.35,.3],0,t,{k:.12,fold:r}),g([0,1.26,.5],[0,1.24,-.5],.06,.05,0,e,{k:.05}),g([0,1,.6],[0,1.08,.9],.29,.22,1,t,{k:.12,fold:r}),v([0,1.1,1.02],[.2,.21,.22],2,t,{k:.08}),g([0,1.05,1.14],[0,.92,1.48],.13,.085,2,t,{k:.06}),g([0,.915,1.48],[0,.905,1.53],.09,.092,2,i,{k:.02}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.18;return[g([a*.13,1.25,.98],[a*.24,1.12,1.18],.07,.03,2,t,{k:.03,flat:.45}),v([a*.11,1.13,1.2],[.018,.02,.02],2,["#0e0a08",0],{k:.008}),g([o,.72,.44],[o,.42,.48],.11,.07,l,t,{k:.07}),g([o,.42,.48],[o,.1,.5],.058,.048,l+1,t),g([o,.1,.5],[o,.03,.53],.05,.055,l+2,n,{k:.015,hem:.005}),g([o,.74,-.5],[o,.42,-.57],.14,.075,c,t,{k:.07}),g([o,.42,-.57],[o,.1,-.57],.058,.048,c+1,t),g([o,.1,-.57],[o,.03,-.54],.05,.055,c+2,n,{k:.015,hem:.005})]}),g([0,1.08,-.76],[.05,.98,-.86],.026,.02,15,t,{k:.03}),g([.05,.98,-.86],[-.03,.92,-.9],.02,.014,15,t,{k:.02})],s)}var Zs=(s,{neck:t,bill:e,foot:n,comb:i})=>{let r=["#ffffff",1],a=["#ffffff",2],l=["#ffffff",3],c=[e,0],o=[n,0],h=J(.012,[[0,12,44],[38,0,8]]),u=1.2+t,f=.97;return B([v([0,1.06,.34],[.29,.3,.46],0,r,{k:.1,fold:h}),v([0,1.02,.62],[.23,.26,.22],0,r,{k:.1,fold:h}),g([0,1.16,0],[0,i?1.52:1.2,i?-.32:-.36],.15,.07,15,a,{k:.1,flat:.55,fold:h}),g([0,1.18,.66],[0,u,f-.04],i?.17:.13,.085,1,l,{k:.1,fold:h}),v([0,u+.05,f],[.09,.1,.12],2,l,{k:.04}),g([0,u+.03,f+.08],[0,u-.01,f+(i?.22:.28)],.04,i?.012:.03,2,c,{k:.015,flat:i?1:1.6}),...i?[g([0,u+.15,f-.05],[0,u+.13,f+.1],.035,.024,2,["#b3261f",0],{k:.02,flat:.5}),v([0,u-.06,f+.1],[.02,.045,.03],2,["#b3261f",0],{k:.015})]:[],...[1,-1].flatMap(d=>{let p=d>0?3:6,m=d*.13;return[v([d*.24,1.08,.26],[.075,.21,.36],0,a,{k:.04,fold:h}),v([d*.07,u+.07,f+.05],[.014,.016,.016],2,["#0e0a08",0],{k:.006}),g([m,.86,.42],[m,.56,.44],.1,.045,p,r,{k:.06}),g([m,.56,.44],[m,.1,.47],.03,.026,p+1,o),...[-.09,0,.09].map(y=>g([m,.05,.47],[m+y,.03,.63-Math.abs(y)*.4],.026,.016,p+2,o,{k:.012})),g([m,.05,.47],[m,.03,.36],.022,.014,p+2,o,{k:.012})]})],s)},Js=(s=.04)=>Zs(s,{neck:.44,bill:"#c9963c",foot:"#c79a45",comb:!0}),Ks=(s=.04)=>Zs(s,{neck:.86,bill:"#d9853a",foot:"#cf7a33",comb:!1});var sc=[[0,[0,.95,0]],[0,[0,1.08,0]],[1,[0,1.5,0]],[1,[.19,1.43,0],.62],[3,[.352,1.227,0],.62],[1,[-.19,1.43,0],-.62],[5,[-.352,1.227,0],-.62],[0,[.095,.92,0]],[7,[.1,.5,.01]],[0,[-.095,.92,0]],[9,[-.1,.5,.01]]],rc=()=>new Ln(sc),mt=["#c58f68",4],N=["#ffffff",1],tt=["#ffffff",2],pe=["#ffffff",3],pt=(s,t,e)=>J(t,[[0,2.2,0,s]],e),Qs=s=>[v([0,1.655,.012],[.077,.108,.095],2,mt,{k:.04}),g([0,1.585,.035],[0,1.565,.066],.046,.03,2,mt,{k:.04}),g([0,1.67,.1],[0,1.632,.114],.01,.016,2,mt,{k:.03}),...[1,-1].flatMap(t=>[v([t*.033,1.668,.09],[.015,.01,.012],2,["#5b3a28",0],{k:.01}),v([t*.079,1.645,.005],[.012,.028,.018],2,mt,{k:.015})]),...s?[]:[v([0,1.694,-.018],[.087,.09,.102],2,pe,{k:.012,fold:J(.005,[[95],[0,80,90]])}),v([0,1.625,-.055],[.072,.07,.055],2,pe,{k:.02})]],Bi=[g([0,1.42,-.012],[0,1.57,.012],.066,.056,1,mt,{k:.04})],_t=(s,t,e=0)=>[s*(.19+Math.sin(.67)*t),1.43-Math.cos(.67)*t,e],ac=.031,Nn=!1,oc=s=>B([1,-1].flatMap(t=>{let e=t>0?4:6,n=Math.cos(.67),i=Math.sin(.67),r=(l,c,o=0)=>{let[h,u]=_t(t,l);return[h-t*n*c,u-i*c,o+.012]},a=mt;return[g(r(.47,0),r(.525,0),.029,.027,e,a,{k:.02}),v(r(.555,0),[.034,.034,.0165],e,a,{k:.022}),v(r(.535,.012,-.008),[.022,.026,.014],e,a,{k:.02}),...[[-.026,.062,.0083],[-.009,.074,.0092],[.009,.078,.0095],[.026,.07,.0092]].flatMap(([l,c,o])=>{let h=r(.578,l,.002),u=r(.578+c*.52,l*1.08,-.004),f=r(.578+c*.97,l*1.05,-.02);return[g(h,u,o*1.06,o,e,a,{k:.006}),g(u,f,o,o*.82,e,a,{k:.006})]}),g(r(.525,.026,-.004),r(.562,.05,-.01),.0125,.011,e,a,{k:.012}),g(r(.562,.05,-.01),r(.598,.056,-.014),.0108,.0088,e,a,{k:.006})]}),s),Q=(s=N,t=.3,e=N)=>[1,-1].flatMap(n=>{let i=n>0?3:5;return[v([n*.172,1.42,0],[.075,.055,.068],i,e,{k:.07}),g(_t(n,.02),_t(n,.27),.055,.043,i,mt,{k:.03}),...s?[g(_t(n,0),_t(n,t*.72),.06,.064,i,s,{k:.03})]:[],g(_t(n,.27),_t(n,.5,.012),.043,.029,i+1,mt,{k:.03}),...Nn?[]:[v(_t(n,.575,.015),[.036,.05,.024],i+1,mt,{k:.03}),g(_t(n,.53,.035),_t(n,.59,.055),.013,.01,i+1,mt,{k:.015})]]}),ft=[1,-1].flatMap(s=>{let t=s>0?7:9;return[g([s*.095,.9,0],[s*.1,.52,.012],.085,.056,t,mt),v([s*.1,.5,.016],[.05,.058,.054],t+1,mt),g([s*.1,.48,0],[s*.1,.1,-.012],.05,.032,t+1,mt),v([s*.1,.37,-.024],[.045,.1,.045],t+1,mt),g([s*.1,.05,-.03],[s*.108,.035,.13],.036,.03,t+1,[Mt],{k:.025})]}),j=s=>[v([0,1.29,-.004],[.178,.215,.116],1,s,{k:.06}),v([0,1.06,0],[.156,.17,.112],0,s,{k:.08})],it=(s,t)=>s?Bi:[...Bi,...Qs(t)],Ni=new Map;function js(s,t,e=!1){let n=`${s}/${t}/${e}`;if(!Ni.has(n)){Nn=e&&t<ac;let i=lc(s,t,e);Ni.set(n,Nn?K(i,oc(Math.max(.0062,t*.3))):i),Nn=!1}return Ni.get(n)}function lc(s,t,e){return s==="tunica"?K(B([...it(e),...j(N),g([0,1.04,0],[0,.42,.005],.146,.235,0,N,{k:.05,flat:1.1,hem:.52,fold:pt(13,.012,1)}),...Q(),...ft],t),I(new H(.152,.011,6,26),0,[Mt],R(0,1.05,0,Math.PI/2,0,0,1.1,.985,1.7))):s==="toga"?B([...it(e),...j(N),...Q(),...ft,g([0,1.12,0],[0,.1,.01],.16,.26,0,tt,{k:.05,flat:1.08,hem:.24,fold:pt(9,.014,1.2)}),g([-.14,1.08,.05],[.14,1.44,.035],.078,.062,1,tt,{k:.05,fold:J(.007,[[95,-95]])}),g([-.15,1.04,.02],[.1,.92,.11],.07,.08,0,tt,{k:.06,fold:J(.006,[[90,90]])}),g([.14,1.45,.02],[.05,1,-.12],.068,.075,1,tt,{k:.06}),g(_t(1,-.03),_t(1,.28),.072,.082,3,tt,{k:.04}),g(_t(1,.28),_t(1,.46,.01),.08,.07,4,tt,{k:.04,fold:J(.008,[[60,0,110]])})],t):s==="palla"?B([...it(e,!0),...j(N),...Q(tt,.42),g([0,1.1,0],[0,-.05,.01],.15,.27,0,N,{k:.05,flat:1.06,hem:.04,fold:pt(15,.013,1.05)}),g([0,1.4,-.03],[0,.5,-.03],.165,.245,1,tt,{k:.04,flat:1.12,hem:.62,fold:fe(pt(8,.012,1.4),qt(.05,.9))}),v([0,1.68,-.03],[.1,.118,.112],2,tt,{k:.02,fold:qt(.02,1.1)}),g([0,1.6,-.06],[0,1.42,-.05],.098,.13,1,tt,{k:.05,fold:qt(.01,.9)}),v([0,1.7,.02],[.083,.078,.084],2,pe,{k:.012})],t):Object.hasOwn(Ws,s)?Ws[s](t,e):s==="miles"||s==="legionary"||s==="bellator"?cc(s,t,e):K(B([...Bi,...Qs(!0),v([0,1.695,-.012],[.09,.092,.108],2,[Mt],{k:.008}),...j(N),g([0,1.02,0],[0,.5,.005],.148,.235,0,N,{k:.06,flat:1.1,hem:.62,fold:pt(12,.012,1)}),...Q(null),...ft],t),...[1.02,1.07,1.12,1.17,1.22,1.27,1.32].map((n,i)=>I(new H(.17-Math.abs(i-5)*.004,.013,5,20),i<2?0:1,[Mt],R(0,n,0,Math.PI/2,0,0,1.06,.72,1))),I(new H(.05,.008,4,10,2.2),0,[Be],R(-.17,.98,.08,0,1.2,0)))}function $s(s,t,e,n,i){let r=new ut(1,22,14),a=r.attributes.position;for(let h=0;h<a.count;h++){let u=a.getX(h),f=a.getY(h),d=a.getZ(h);a.setXYZ(h,u*t,f*s,d*.022-u*u*e)}r.computeVertexNormals();let l=new H(1,.02,5,34),c=l.attributes.position;for(let h=0;h<c.count;h++){let u=c.getX(h),f=c.getY(h),d=c.getZ(h);c.setXYZ(h,u*t,f*s,d*.9-Math.min(1,u*u)*e)}l.computeVertexNormals();let o=new H(.55,.028,4,26);if(n===4){let h=o.attributes.position;for(let u=0;u<h.count;u++)h.setZ(u,h.getZ(u)-(h.getX(u)**2-.28)*e/.3+.012);o.computeVertexNormals()}return[I(r,n,["#ffffff",2],i),I(l,n,[wt],i),I(new Me(.017,s*1.5,3,7),n,["#c9a66a"],i.clone().multiply(R(0,0,.024))),I(new ut(.075,12,8),n,[Be],i.clone().multiply(R(0,0,.02,0,0,0,1,1.35,.62))),I(o,n,["#c9a66a"],i.clone().multiply(R(0,0,.014-e*.28,0,0,0,t,s,.3)))]}var tr=(s,t,e,n,i)=>[I(new vt(.013,.015,n,6),s,["#8a6a44"],R(t,n/2+.02,e)),I(new vt(.006,.008,i,5),s,[Be],R(t,n+i/2,e)),I(new Ye(.02,.1,6),s,[Be],R(t,n+i+.04,e,0,0,0,1,1,.45))];function cc(s,t,e){let n=s!=="bellator",i=["#ffffff",1],r=n?["#6f7074",0]:mt,a=R(.17,n?.98:1,.36,0,.5,0),l=J(.0035,[[0,260],[0,0,0,40]]),c=n?[...j(N),g([0,1.04,0],[0,.5,.005],.146,.225,0,N,{k:.05,flat:1.1,hem:.56,fold:pt(13,.012,1)}),v([0,1.29,-.002],[.187,.222,.127],1,r,{k:.05,fold:l}),g([0,1.1,0],[0,.74,.003],.158,.19,0,r,{k:.05,flat:1.12,hem:.77,fold:l}),...Q(),...ft]:[...j(mt),v([0,.96,0],[.16,.13,.118],0,i,{k:.05}),...Q(null,0,mt),...[1,-1].flatMap(o=>{let h=o>0?7:9;return[g([o*.095,.9,0],[o*.1,.52,.012],.1,.076,h,i,{fold:pt(9,.006,2)}),g([o*.1,.5,0],[o*.1,.1,-.012],.072,.05,h+1,i,{fold:J(.006,[[0,60]])}),g([o*.1,.05,-.03],[o*.108,.035,.13],.036,.03,h+1,[Mt],{k:.025})]})];return K(B([...it(e,!1),...c],t),...er(s,a))}function er(s,t,e=Se){let n=s!=="bellator",i=[I(new H(.156,.014,5,22),0,[Mt],R(0,1.04,0,Math.PI/2,0,0,1.24,1.06,1.6)),...e.shield(n?.58:.62,n?.36:.3,n?.13:.03,1,t),...e.pole(1,-.34,.3,n?1.42:1.95,n?.5:.12),I(new Rt(.05,.62,.02),0,[Mt],R(-.2,.74,0,.22,0,0)),I(new vt(.014,.014,.13,6),0,["#d6c6a2"],R(-.2,1.1,-.08,.22,0,0)),I(new ut(.026,8,6),0,["#b98c4a"],R(-.2,1.17,-.095))];return n?i.push(...zi(s==="miles"),I(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),8,[wt],R(.1,.31,.008))):i.push(I(new H(.073,.012,6,16,5.4),1,["#d8a93f"],R(0,1.485,.012,Math.PI/2-.3,0,-1.2,1,1.05,1))),i}var yt=(s,t,e,n,i,r=13,a=t+.08)=>g([0,s,0],[0,t,.005],e,n,0,i,{k:.05,flat:1.1,hem:a,fold:pt(r,.012,1)}),jt=(s=[Mt])=>I(new H(.152,.011,6,26),0,s,R(0,1.05,0,Math.PI/2,0,0,1.1,.985,1.7)),hc=(s,t,e,n)=>I(new le([[t,-.02],[t*.98,-.012],[.112,.01],[.105,.05],[.085,e],[.04,e+.02],[0,e+.025]].map(i=>new Z(...i)),22),2,n,R(0,s,-.008,-.06)),nr=(s,t,e,n,i=["#ffffff",2])=>[I(new ut(1,22,12),e,i,n.clone().multiply(R(0,0,0,0,0,0,s,s,t))),I(new H(s,.012,5,30),e,[wt],n),I(new ut(.05,10,7),e,[Be],n.clone().multiply(R(0,0,t*.8)))],Dn=(s=0)=>[I(new Rt(.045,.52,.016),0,[Mt],R(-.2,.78,0,.22,0,s)),I(new vt(.013,.013,.12,6),0,["#d6c6a2"],R(-.2,1.09,-.07,.22,0,0))],Ui=(s,t,e)=>I(new le([[.108,0],[.106,.03],[.085,t*.55],[.04,t*.92],[0,t]].map(n=>new Z(...n)),16),2,e,R(0,s,-.01,-.08)),Fi=(s,t)=>g([0,1.42,-.035],[0,s,-.04],.16,t,1,tt,{k:.04,flat:1.14,hem:s+.1,fold:fe(pt(9,.012,1.4),qt(.03,.9))}),uc=s=>[1,-1].flatMap(t=>{let e=t>0?7:9;return[g([t*.095,.9,0],[t*.1,.52,.012],.098,.074,e,s,{fold:pt(9,.006,2)}),g([t*.1,.5,0],[t*.1,.12,-.012],.07,.048,e+1,s,{fold:pt(9,.005,2)}),g([t*.1,.05,-.03],[t*.108,.035,.13],.038,.032,e+1,[Mt],{k:.025})]}),Hs=(s,t,e)=>[I(new le([[.02,0],[.05,.06],[.17,.36],[.2,.56],[.17,.68],[.08,.78],[.07,.92],[.1,1]].map(([n,i])=>new Z(n*e,i*e)),14),s,["#b9774e"],t),...[1,-1].map(n=>I(new H(.12*e,.018*e,5,10,Math.PI),s,["#a86a45"],t.clone().multiply(R(n*.09*e,.8*e,0,0,0,-n*Math.PI/2))))],Ws={rusticus:(s,t)=>K(B([...it(t,!0),...j(N),yt(1.04,.56,.148,.215,N,11),...Q(null),...ft],s),jt(["#8a7450"]),...It.rusticus()),paenula:(s,t)=>B([...it(t,!0),...j(N),...Q(tt,.4),...ft,yt(1.04,.5,.146,.22,N),g([0,1.42,0],[0,.62,0],.2,.3,1,tt,{k:.05,flat:1.12,hem:.72,fold:pt(11,.012,1.5)}),v([0,1.69,-.03],[.103,.125,.118],2,tt,{k:.02,fold:qt(.03,1.1)}),g([0,1.6,-.05],[0,1.43,-.03],.1,.15,1,tt,{k:.06})],s),himation:(s,t)=>B([...it(t),...j(N),...Q(),...ft,g([0,1.16,0],[0,.16,.01],.165,.215,0,tt,{k:.05,flat:1.08,hem:.28,fold:fe(J(.006,[[23.8,34]]),pt(9,.008,1.2))}),g([-.15,1.02,.05],[.15,1.45,.03],.09,.07,1,tt,{k:.06,fold:J(.008,[[88,-88]])}),g([.15,1.46,.01],[.13,.78,-.1],.07,.1,1,tt,{k:.05,hem:.8}),g(_t(1,0),_t(1,.32),.068,.078,3,tt,{k:.04})],s),chiton:(s,t)=>K(B([...it(t),...j(N),...Q(N,.2),g([0,1.1,0],[0,-.05,.01],.148,.235,0,N,{k:.05,flat:1.06,hem:.04,fold:pt(19,.014,1.1)}),g([0,1.24,0],[0,1.02,.005],.178,.19,0,N,{k:.04,flat:1.06,hem:1.04,fold:pt(17,.01,1.4)}),v([0,1.7,-.115],[.05,.05,.05],2,pe,{k:.03})],s),...t?[]:[I(new H(.105,.008,5,20),2,["#a33d2a"],R(0,1.72,-.02,Math.PI/2-.35,0,0,.98,1.12,1))]),punicus:(s,t)=>K(B([...it(t,!0),...j(N),...Q(N,.58),...ft,g([0,1.2,0],[0,.1,.005],.172,.225,0,N,{k:.06,flat:1.08,hem:.2,fold:pt(10,.009,1.1)}),v([0,1.585,.055],[.055,.05,.05],2,pe,{k:.02})],s),...It.punicus()),bracatus:(s,t)=>K(B([...it(t),...j(N),...Q(N,.62),yt(1.04,.64,.15,.205,N,9),...uc(["#8a7350",0]),Fi(.62,.23),g([.12,1.45,.05],[-.1,1.36,.1],.06,.07,1,tt,{k:.04}),v([0,1.62,-.07],[.08,.1,.05],2,pe,{k:.03}),v([0,1.603,.098],[.03,.008,.012],2,pe,{k:.006})],s),jt(),I(new ut(.022,8,6),1,[wt],R(.1,1.44,.1))),sagatus:(s,t)=>K(B([...it(t),...j(N),yt(1.04,.54,.146,.215,N),...Q(),...ft,Fi(.78,.2)],s),jt(["#7a2a20"]),I(new H(.193,.011,5,26),0,["#8e2f24"],R(0,.64,.003,Math.PI/2,0,0,1.1,1,1.6))),hastatus(s,t){return K(B([...it(t,!1),...j(N),yt(1.04,.5,.146,.225,N),...Q(),...ft],s),jt(),...It.hastatus())},veles(s,t){return K(B([...it(t,!0),...j(N),yt(1.04,.58,.146,.21,N,11),...Q(null),...ft,v([0,1.72,-.01],[.098,.075,.12],2,["#6e6252",0],{k:.02,fold:J(.006,[[90],[0,0,80]])}),v([0,1.69,.11],[.045,.035,.05],2,["#6e6252",0],{k:.03}),g([0,1.62,-.09],[0,1.2,-.13],.09,.1,1,["#6e6252",0],{k:.05,flat:.6}),...[1,-1].map(e=>v([e*.06,1.79,-.02],[.018,.035,.014],2,["#5a4f42",0],{k:.01}))],s),jt(),...It.veles())},baiulus:(s,t)=>K(B([...it(t),...j(N),yt(1.04,.58,.146,.215,N,11),...Q(null),...ft],s),jt(["#8a7450"]),...It.baiulus()),saccarius:(s,t)=>K(B([...it(t),...j(N),yt(1.04,.6,.146,.21,N,11),...Q(null),...ft,v([0,1.5,-.2],[.3,.17,.17],1,["#b9a67e",0],{k:.02,fold:J(.008,[[40,13]])})],s),jt(["#8a7450"])),aquaria:(s,t)=>K(B([...it(t),...j(N),...Q(N,.2),yt(1.1,.02,.15,.24,N,15,.1)],s),jt(["#8a7450"]),...It.aquaria()),corbularia:(s,t)=>K(B([...it(t,!0),...j(N),...Q(N,.3),yt(1.1,.02,.15,.24,N,15,.1),g([0,1.42,-.03],[0,.82,-.03],.165,.215,1,tt,{k:.04,flat:1.12,hem:.9,fold:pt(8,.012,1.4)}),v([0,1.67,-.03],[.098,.112,.11],2,tt,{k:.02})],s),...It.corbularia()),senex:(s,t)=>K(B([...it(t),...j(N),...Q(N,.3),...ft,yt(1.04,.3,.15,.225,N,12),Fi(.5,.24)],s),...It.senex()),italicus(s,t){return K(B([...it(t,!1),...j(N),yt(1.04,.66,.148,.2,N,10),...Q(null),...ft],s),...It.italicus())},iberus(s,t){return K(B([...it(t,!1),...j(N),yt(1.04,.6,.146,.21,N,12),...Q(),...ft],s),jt([wt]),...It.iberus())},libycus(s,t){return K(B([...it(t,!1),...j(["#d9cfb6",0]),yt(1.04,.6,.15,.21,N,10),yt(1.05,.8,.165,.19,["#d9cfb6",0],15),...Q(null),...ft,v([0,1.585,.055],[.055,.05,.05],2,pe,{k:.02})],s),...It.libycus())},pirata(s,t){return K(B([...it(t),...j(N),yt(1.04,.62,.15,.215,N,9),...Q(null),...ft,g([-.13,1.42,.06],[.12,1.08,.1],.045,.05,1,tt,{k:.03})],s),...It.pirata())}},It={rusticus:()=>[hc(1.735,.235,.1,["#c9ab68"])],punicus:()=>[Ui(1.7,.13,["#ffffff",2])],hastatus:(s=Se)=>[...s.shield(.58,.36,.13,1,R(.17,.98,.36,0,.5,0)),...s.pole(1,-.34,.3,1.42,.5),...Dn(),I(new Rt(.2,.2,.018),1,[wt],R(0,1.32,.125,-.06)),...[1,-1].map(t=>I(new Rt(.018,.3,.012),1,[Mt],R(t*.1,1.33,.1,-.1,0,t*.35))),...zi(!0),I(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),8,[wt],R(.1,.31,.008))],veles:(s=Se)=>[...s.disc(.42,.07,1,R(.2,1,.3,0,.5,0)),...Dn(),...s.pole(1,-.34,.28,1.15,.22),...s.pole(1,-.31,.33,1.1,.22)],baiulus:()=>[...Hs(1,R(-.21,1.4,-.1,.5,0,.1),.62)],aquaria:()=>[I(new H(.07,.022,6,16),2,["#cbbfa6"],R(0,1.79,-.01,Math.PI/2)),...Hs(2,R(0,1.8,-.01),.4)],corbularia:()=>[I(new vt(.15,.105,.16,14,1,!0),1,["#a88a58"],R(.25,.95,.2)),I(new H(.13,.012,5,18,Math.PI),1,["#8a6f44"],R(.25,1.02,.2,0,Math.PI/2)),...[[0,.02,"#8c9a4c"],[.06,-.03,"#a5582f"],[-.05,-.05,"#c7a55a"],[.01,.07,"#7c8a44"]].map(([s,t,e])=>I(new ut(.055,8,6),1,[e],R(.25+s,1.03,.2+t)))],senex:()=>[I(new vt(.013,.017,1.14,6),0,["#7a5c3a"],R(-.27,.56,.34,.08))],italicus:(s=Se)=>[I(new H(.158,.03,5,22),0,[wt],R(0,1.05,0,Math.PI/2,0,0,1.2,1.03,1.9)),...[[-.055,1.37],[.055,1.37],[0,1.27]].map(([t,e])=>I(new ut(.06,12,8),1,[wt],R(t,e,.115,0,0,0,1,1,.35))),...s.shield(.62,.33,.07,1,R(.17,1,.36,0,.5,0)),...s.pole(1,-.34,.3,1.95,.12),...zi(!0),...[1,-1].map(t=>I(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),t>0?8:10,[wt],R(t*.1,.31,.008)))],iberus:(s=Se)=>[I(new H(.188,.011,5,26),0,["#8e2f24"],R(0,.7,.003,Math.PI/2,0,0,1.1,1,1.6)),...s.disc(.3,.09,1,R(.24,1.05,.32,0,.5,0)),...Dn(.28),...s.pole(1,-.34,.3,1.5,.4),Ui(1.69,.12,["#6a5238"]),I(new H(.16,.009,5,18,3.1),2,["#3a2a1c"],R(0,1.7,-.02,0,Math.PI/2,0,.9,.85,1))],libycus:(s=Se)=>[I(new H(.158,.014,5,22),0,["#8e2f24"],R(0,1.08,0,Math.PI/2,0,0,1.24,1.08,1.8)),...s.disc(.46,.1,1,R(.18,1.02,.34,0,.5,0)),...s.pole(1,-.34,.3,2.1,.16),...Dn(),Ui(1.68,.21,[wt])],pirata:(s=Se)=>[I(new H(.105,.02,6,20),2,["#ffffff",2],R(0,1.72,-.015,Math.PI/2-.12,0,0,.95,1.1,1.2)),I(new H(.158,.026,5,22),0,["#ffffff",2],R(0,1.06,0,Math.PI/2,0,0,1.2,1.03,1.6)),...s.disc(.27,.05,1,R(.24,1.05,.32,0,.5,0),["#7a5a3a"]),I(new Rt(.05,.56,.012),6,[Be],R(-.47,1.32,.16,-.2))]},Se={shield:$s,disc:nr,pole:tr};function fc(){let s=rc();s.write(Un,new Float32Array(132),0);let t=s.at[4].clone().invert(),e=s.at[6].clone().invert(),n=r=>t.clone().multiply(R(.195,1.04,.43+r,0,.24));function i(r){return I(new Rt(.022,.17,r),4,[Mt],t.clone().multiply(R(.195,1.18,.43+r/2)))}return{shield(r,a,l){return[...$s(r,a,l,4,n(.072)),i(.072)]},disc(r,a,l,c,o){return[...nr(r,a,4,n(a+.046),o),i(a+.046)]},pole(r,a,l,c,o){let h=a>-.32?.021:0;return tr(6,-.161+h,.39+h,c,o).map(u=>u.applyMatrix4(e))}}}var Oi;function ir(s){return Oi??=fc(),["miles","legionary","bellator"].includes(s)?er(s,null,Oi):It[s]?.(Oi)??[]}function zi(s){let t=new le([[.128,0],[.13,.008],[.112,.014],[.108,.05],[.096,.1],[.068,.142],[.03,.165],[.022,.185],[.012,.2],[0,.202]].map(n=>new Z(...n)),20),e=t.attributes.position;for(let n=0;n<e.count;n++)e.getY(n)<.012&&e.getZ(n)<-.04&&e.setXYZ(n,e.getX(n)*1.05,e.getY(n)-.02,e.getZ(n)*1.35);return t.computeVertexNormals(),[I(t,2,[wt],R(0,1.688,-.002)),...[1,-1].map(n=>I(new ut(1,8,6),2,[wt],R(n*.078,1.62,.04,0,0,n*.1,.012,.062,.036))),...s?[-1,0,1].map(n=>I(new Me(.0075,.25,2,5),2,[n?ic:"#2a2420"],R(n*.03,2+(n?0:.02),-.01,0,0,-n*.16))):[I(new Me(.02,.1,2,6),2,["#5a3024"],R(0,1.88,-.06,-.7))]]}var Wt=(s,t=1)=>({move:[.012*w(s)*t,.004*w(s,.2)*t,0],0:[0,.05*w(s)*t,0],1:[.02*w(s,.3)*t,.04*w(s,.1)*t,0],2:[0,.16*w(s,.35)*t,0],3:[-.12,0,.06],4:[-.32,0,0],5:[-.05,0,-.06],6:[-.22,0,0]}),Un={3:[-.42,0,-.02],4:[-1.08,.1,0],5:[-.28,0,.1],6:[-1.12,-.1,0]},de=Object.freeze({stand:s=>Wt(s),listen:s=>({...Wt(s,.6),1:[.06,.03*w(s),0],2:[-.05+.05*w(s*2),.07*w(s),0],3:[-.5,0,-.12],4:[-1.5,.5,0]}),sit:s=>({...Wt(s,.7),move:[0,-.44,0],3:[-.55,0,0],4:[-.6,0,0],5:[-.55,0,0],6:[-.65,0,0],7:[-1.5,0,.05],8:[1.45,0,0],9:[-1.5,0,-.05],10:[1.45,0,0]}),cheer:s=>{let t=Math.abs(w(s));return{move:[0,.1*t,0],0:[0,0,0],1:[-.1,.12*w(s),0],2:[-.2,0,0],3:[-2.7-.25*w(s,.1),0,.3],4:[-.35*t,0,0],5:[-2.75+.25*w(s,.3),0,-.3],6:[-.4*t,0,0],7:[-.2*t,0,0],8:[.4*t,0,0],9:[-.1*t,0,0],10:[.25*t,0,0]}},acclaim:s=>({...de.cheer(s),move:[0,.04*Math.abs(w(s)),0],3:[-.45,0,0],4:[-1.3,.3,0]}),clap:s=>{let t=.5+.5*w(s*2);return{...Wt(s,.5),3:[-1.25,0,0],4:[-.75,-.15-.5*t,0],5:[-1.25,0,0],6:[-.75,.15+.5*t,0],2:[-.05,0,0]}},fist:s=>({...Wt(s,.5),1:[.08,-.18,0],2:[.05,.1*w(s),0],5:[-2.35+.35*w(s*2),0,-.25],6:[-.9+.5*w(s*2,.1),0,0],3:[-.2,0,.1],4:[-.9,0,0]}),scorn:s=>({...Wt(s,.5),0:[0,.35,0],2:[.08,.38*w(s*2),0],5:[-1.3,-.3,-.3],6:[-.3+.25*w(s*2),0,0]}),walk:s=>({move:[0,.02*Math.abs(w(s)),0],1:[.03,.08*w(s),0],3:[.45*w(s),0,.05],4:[-.35,0,0],5:[-.45*w(s),0,-.05],6:[-.35,0,0],7:[-.5*w(s),0,0],8:[.55*Math.max(0,w(s,.22)),0,0],9:[.5*w(s),0,0],10:[.55*Math.max(0,w(s,.72)),0,0]}),bear:s=>({...de.walk(s),0:[0,0,.05],1:[.08,.03*w(s),.07],2:[0,.1,-.08],5:[-2.35,0,-.32],6:[-1.15,0,0]}),stoop:s=>({...de.walk(s),move:[0,-.05+.02*Math.abs(w(s)),0],1:[.42,.03*w(s),0],2:[-.3,0,0],3:[-1.9,0,.3],4:[-1.75,0,0],5:[-1.9,0,-.3],6:[-1.75,0,0]}),balance:s=>({...de.walk(s),1:[-.02,.02*w(s),0],2:[0,0,0],3:[.18*w(s),0,.1],4:[-.3,0,0],5:[-.18*w(s),0,-.1],6:[-.3,0,0]}),basket:s=>({...de.walk(s),3:[-.02,0,.16],4:[-1.35,0,0]}),lean:s=>({...de.walk(s),move:[0,-.04,0],1:[.26,0,0],2:[-.12,0,0],5:[-.42,0,-.12],6:[-.85,0,0],7:[-.26*w(s),0,0],8:[.3*Math.max(0,w(s,.22))+.12,0,0],9:[.26*w(s),0,0],10:[.3*Math.max(0,w(s,.72))+.12,0,0]}),drive:s=>({move:[0,-.13+.025*w(s),.02],0:[.12,0,0],1:[.34+.04*w(s,.2),0,0],2:[-.38,0,0],3:[-1.05+.06*w(s),.1,0],4:[-.55,0,0],5:[-1.1+.06*w(s,.3),-.1,0],6:[-.5,0,0],7:[-.75,0,.1],8:[.85,0,0],9:[-.35,0,-.12],10:[.85,0,0]}),whip:s=>({...de.drive(s),5:[-2.5+1.1*w(s),-.1,-.2],6:[-.9+.7*w(s,.15),0,0]}),guard:s=>({...Wt(s,.7),...Un}),march:s=>({...de.walk(s),...Un}),strike:s=>{let t=Math.max(0,w(s));return{move:[0,-.05*t,.16*t],0:[.05,.25-.5*t,0],1:[.12+.28*t,.3-.55*t,0],2:[-.1-.2*t,0,0],...Un,7:[-.55*t-.12,0,.06],8:[.6*t+.1,0,0],9:[.35*t+.1,0,-.06],10:[.12,0,0]}},run:s=>({move:[0,.05*Math.abs(w(s)),.04],1:[.24,.12*w(s),0],2:[-.12,0,0],3:[.6*w(s)-.3,0,.06],4:[-1.2,0,0],5:[-.6*w(s)-.3,0,-.06],6:[-1.2,0,0],7:[-.95*w(s)-.1,0,0],8:[1.15*Math.max(0,w(s,.22))+.15,0,0],9:[.95*w(s)-.1,0,0],10:[1.15*Math.max(0,w(s,.72))+.15,0,0]}),hurl:s=>{let t=Math.sin(Math.min(1,s*1.5)*Math.PI*.5),e=1-t;return{move:[0,-.03,-.1*e+.14*t],0:[0,-.6*e+.35*t,0],1:[-.18*e+.28*t,-.3*e+.2*t,0],2:[0,.5*e,0],3:[-1.1,0,-.1],4:[-.5,0,0],5:[-2.7*e-1*t,0,-.25*e],6:[-1.35*e-.1*t,0,0],7:[-.5*t,0,.06],8:[.3*t,0,0],9:[.4*t,0,-.06],10:[.15,0,0]}},climb:s=>({move:[0,.04*Math.abs(w(s)),0],1:[.12,0,0],2:[-.45,0,0],3:[-2.2+.5*w(s),0,.1],4:[-.9,0,0],5:[-2.2-.5*w(s),0,-.1],6:[-.9,0,0],7:[-.8-.55*w(s),0,.06],8:[1.1+.4*w(s),0,0],9:[-.8+.55*w(s),0,-.06],10:[1.1-.4*w(s),0,0]}),fallen:s=>({0:[0,.2,.1],1:[.12,.25,0],2:[.3,.6,0],3:[.1,0,.95],4:[-.35,0,0],5:[.05,0,-.7],6:[-.6,0,0],7:[-.5,0,.2],8:[.9,0,0],9:[.1,0,-.25],10:[.3,0,0]}),hoe:s=>{let t=.5+.5*w(s);return{move:[0,-.04,0],0:[.2,0,0],1:[.62+.14*t,0,0],2:[-.25,0,0],3:[-1.15-.35*t,0,-.14],4:[-.35,0,0],5:[-1-.4*t,0,.1],6:[-.45,0,0],7:[-.32,0,.06],8:[.42,0,0],9:[.02,0,-.06],10:[.14,0,0]}},ride:s=>({...Wt(s,.5),move:[0,.02*Math.abs(w(s*2)),0],3:[-.6,0,0],4:[-.75,0,0],5:[-.6,0,0],6:[-.75,0,0],7:[-.95,0,.46],8:[.95,0,0],9:[-.95,0,-.46],10:[.95,0,0]}),haul:s=>({move:[0,-.05,-.14],0:[-.16,0,0],1:[-.16,0,0],2:[.1,0,0],3:[-1,0,0],4:[-.95-.08*w(s),0,0],5:[-1,0,0],6:[-.95+.08*w(s),0,0],7:[-.5,0,.1],8:[.35,0,0],9:[-.15,0,-.1],10:[.4,0,0]}),sermo:s=>({...Wt(s,.8),1:[.05,.06*w(s),0],3:[-.55,0,-.1],4:[-1.35,.4,0],5:[-.62-.1*w(s),0,-.12],6:[-1.05+.22*w(s*2),.1,0]}),contentio:s=>({...Wt(s,.8),0:[0,-.12,0],1:[.12,.16*w(s),0],3:[-.5,0,-.1],4:[-1.4,.4,0],5:[-1.42+.16*w(s*2),.15,-.25],6:[-.2+.2*w(s*2,.2),0,0],7:[-.22,0,0],8:[.18,0,0]}),amplificatio:s=>({...Wt(s),1:[-.1+.1*w(s),.2*w(s),0],2:[-.18,.1*w(s),0],3:[-1.9-.3*w(s),0,.45],4:[-.45,0,0],5:[-2.1+.35*w(s,.2),0,-.45],6:[-.5,0,0],7:[-.3,0,0],8:[.25,0,0]})});var Hi=1,sr=2,dc=4,ze=8,Fn=16,Ot=32,Ft=64,me=128,rr=256,pc={tunica:[.52,.192,Ot],rusticus:[.64,0,Ot],paenula:[.58,.285,ze|me],toga:[.24,.181,Hi],himation:[.28,.153,Hi],sagatus:[.62,.2,ze|Ot],palla:[.052,.28,Fn|ze],chiton:[.055,.131,Fn|Ot],aquaria:[.1,.142,Fn|Ot],corbularia:[.1,.205,Fn|ze],baiulus:[.66,0,Ot|Ft],saccarius:[.68,0,Ot|Ft],senex:[.38,.21,ze|Ft],punicus:[.2,.385,0],bracatus:[.72,.426,ze|me|Ot|rr],miles:[.56,.184,sr|Ft|me],legionary:[.56,.184,sr|Ft|me],hastatus:[.58,.196,Ot|Ft|me],veles:[.66,0,Ot|Ft],bellator:[.72,0,dc|Ft|me|rr],italicus:[.729,0,Ft|me],iberus:[.68,.19,Ot|Ft|me],libycus:[.68,0,Ft],pirata:[.7,0,Ft]};function ar(s,t){let e=Oe(),[n,i,r]=pc[s],a=e.tailor(t,n,i,r),l=e.garment_vertices(),c=new Float32Array(e.memory.buffer,a,l*10),o=new bt,h=0;for(let[f,d]of[["position",3],["dye",4],["tie",3]]){let p=new Float32Array(l*d);for(let m=0;m<l;m++)for(let y=0;y<d;y++)p[m*d+y]=c[m*10+h+y];o.setAttribute(f,new et(p,d)),h+=d}o.setIndex(new et(new Uint16Array(e.memory.buffer,e.garment_indices(),e.garment_count()).slice(),1)),o.computeVertexNormals();let u=ir(s);if(s==="bracatus"&&u.push(B([g([.12,1.43,.055],[-.1,1.36,.097],.044,.05,1,["#ffffff",2])],t?.019:.028)),r&Ot&&u.push(I(new Rt(.061,.039,.011),0,["#b98343"],R(0,1.055,.129)),I(new Rt(.046,.025,.009),0,["#602e16"],R(.003,1.055,.135)),I(new ut(.006,7,5),0,["#dca95e"],R(.008,1.055,.14))),["palla","toga","himation","corbularia","bracatus"].includes(s)){let f=r&Hi?.103:.081;u.push(I(new vt(.013,.016,.034,12),1,["#825325"],R(.122,1.421,f-.02,Math.PI/2))),u.push(I(new H(.022,.0045,5,16),1,["#d5a252"],R(.122,1.421,f)),I(new ut(1,12,6),1,["#774022"],R(.122,1.421,f,0,0,0,.019,.019,.011)),I(new ut(.008,8,5),1,["#efc581"],R(.122,1.421,f+.009)))}if(s==="rusticus"&&u.push(I(new H(.105,.007,5,22),2,["#7b542c"],R(0,1.761,-.009,Math.PI/2-.06))),s==="saccarius"&&u.push(B([v([0,1.5,-.2],[.3,.17,.17],1,["#b9a67e"],{fold:J(.008,[[40,13]])})],.038)),s==="veles"&&u.push(B([v([0,1.74,-.01],[.098,.075,.12],2,["#6e6252"]),v([0,1.727,.084],[.045,.035,.05],2,["#6e6252"]),g([0,1.62,-.09],[0,1.2,-.13],.09,.1,1,["#6e6252"],{flat:.6}),...[1,-1].map(f=>v([f*.06,1.79,-.02],[.018,.035,.014],2,["#5a4f42"]))],.021)),["paenula","palla","corbularia"].includes(s)){let f=fe(qt(.009,1.5),J(.003,[[95,7,0,0,Math.PI/2]]));u.push(B([v([0,1.676,-.027],[.101,.125,.119],2,["#ffffff",2],{fold:f}),g([0,1.61,-.062],[0,1.415,-.073],.103,.13,1,["#ffffff",2],{fold:f})],t?.016:.024))}return u.length?K(o,...u):o}function or(s,t=!1,{wide:e=1,jaw:n=1,nose:i=1,street:r=!1,walker:a=!1}={}){let l=Oe(),c=new bt;l.head(s,t,e,n,i,r,a);let o=(h,u=Float32Array)=>new u(l.memory.buffer,l.head_part(h),l.head_words(h)).slice();return["position","normal","uv"].forEach((h,u)=>c.setAttribute(h,new et(o(u),h==="uv"?2:3))),c.setIndex(new et(o(5,Uint16Array),1)),c.userData={skin:o(3),lids:o(4)},c}var je=["#c58f68",4],ot=["#ffffff",3],lr=["#ffffff",2],mc=["#4c3226",0],gc=["#a33d2a",0],$t=(s,t)=>J(s,[[t],[0,t*.85,t*.95]]),te=J(.003,[[0,30,0,34]]),ge=s=>[s(1),s(-1)],xc=({wide:s=1,jaw:t=1,nose:e=1})=>[v([0,1.665,.008],[.077*s,.1,.095],2,je,{k:.035}),v([0,1.603,.034],[.052*s*t,.046,.058],2,je,{k:.04}),g([0,1.676,.097],[0,1.638,.1+.014*e],.009,.0145,2,je,{k:.025}),v([0,1.69,.086],[.05*s,.008,.014],2,je,{k:.02}),...ge(n=>v([n*.032,1.67,.093],[.0135,.0075,.009],2,mc,{k:.006})),...ge(n=>v([n*.079*s,1.648,0],[.011,.028,.018],2,je,{k:.012})),v([0,1.609,.092],[.022,.006,.008],2,["#9c5a46",0],{k:.008})],be=(s,t,e=.1)=>[v([0,1.695,-.018],[.087,s,.102],2,ot,{k:.012,fold:t}),v([0,1.64,-.052],[.076,.062,.058],2,ot,{k:.02,fold:t})].concat(e>.1?[v([0,1.6,-.062],[.07,.05,.046],2,ot,{k:.025,fold:t})]:[]),cr=(s,t)=>[v([0,1.566-s*.4,.056],[.068,.042+s,.058],2,ot,{k:.02,fold:t}),...ge(e=>g([e*.073,1.645,.012],[e*.058,1.585,.048],.012,.026,2,ot,{k:.02,fold:t})),...ge(e=>v([e*.02,1.617,.098],[.022,.0065,.012],2,ot,{k:.008}))],Ee=[...ge(s=>v([s*.036,1.7,-.014],[.056,.083,.1],2,ot,{k:.006,fold:te})),...ge(s=>v([s*.066,1.655,.012],[.024,.046,.05],2,ot,{k:.015,fold:te}))],hr=[v([0,1.632,-.118],[.046,.04,.038],2,ot,{k:.015,fold:$t(.003,110)})],ur=Array.from({length:7},(s,t)=>v([(t%2?1:-1)*.006,1.6-t*.042,-.105-.012*Math.min(t,3)],[.025-t*.0015,.026,.02],t>2?1:2,ot,{k:.012})),vc=[g([0,1.74,-.04],[0,1.8,-.05],.054,.036,2,ot,{k:.015,fold:te}),...[[1.765,.056],[1.792,.048]].map(([s,t])=>v([0,s,-.045],[t,.0065,t],2,gc,{k:.003}))],yc=[v([0,1.706,-.026],[.094,.087,.108],2,lr,{k:.01,fold:fe(J(.004,[[60,0,34]]),qt(.055,.9))}),v([0,1.628,-.095],[.05,.062,.036],2,lr,{k:.03})],fr=1.2,dr=(s,t)=>t===1?s:s.map(e=>{let n=i=>[i[0]*t,1.53+(i[1]-1.53)*t,i[2]*t];return e.r?{...e,c:n(e.c),r:e.r.map(i=>i*t)}:{...e,a:n(e.a),b:e.b.map(i=>i*t),ra:e.ra*t,rb:e.rb*t}}),Xi=Object.freeze({crop:{look:0,build:{},hair:be(.086,$t(.004,95)),stands:[]},curls:{look:1,build:{wide:.98},hair:be(.098,$t(.009,78),.2),stands:[]},fringe:{look:0,build:{wide:.93,nose:1.7,jaw:.92},hair:[...be(.084,te),v([0,1.728,.058],[.062,.018,.04],2,ot,{k:.012,fold:te})],stands:[]},heavy:{look:1,build:{wide:1.05,jaw:1.09,nose:.85},hair:be(.088,$t(.005,88)),stands:[]},lean:{look:2,build:{wide:.92,jaw:.86,nose:1.8},hair:[v([0,1.66,-.05],[.081,.055,.068],2,ot,{k:.015,fold:te}),v([0,1.738,-.03],[.055,.03,.06],2,ot,{k:.012})],stands:[]},beard:{look:1,build:{nose:1.2},hair:be(.092,$t(.007,84),.2),stands:cr(.012,$t(.005,100))},greybeard:{look:2,build:{wide:.96,nose:1.4},hair:be(.084,te),stands:cr(.03,te)},knot:{look:3,build:{wide:.95},hair:Ee,stands:hr},tower:{look:4,build:{wide:.93,jaw:.9},hair:Ee,stands:vc},plait:{look:4,build:{wide:.9,jaw:.86},hair:Ee,stands:ur},kerchief:{look:3,build:{wide:.97,jaw:1.05},hair:Ee,stands:yc},crone:{look:5,build:{wide:.95,nose:1.4},hair:Ee,stands:hr},boy:{look:1,build:{wide:.97,jaw:.82,nose:.45},size:fr,hair:be(.09,$t(.006,80)),stands:[]},girl:{look:4,build:{wide:.95,jaw:.8,nose:.45},size:fr,hair:Ee,stands:ur.slice(0,4)}}),v0=Object.freeze(["#4a3324","#2a1f19","#625950","#2b201b","#3f2d21","#6c6359"]),pr=s=>{let t=Xi[s];return dr([...xc(t.build),...t.hair,...t.stands],t.size??1)},Wi=new Map,mr=Object.freeze({fringe:0,curls:1,boy:2,kerchief:3,plait:4,girl:5}),_c=s=>Object.hasOwn(mr,s);function gr(s,t){let{look:e,build:n,size:i=1}=Xi[s],r=_c(s),a=or(mr[s]??e,t,{...n,street:r,walker:!0}),l=I(a,2,["#ffffff",4],new dt().makeTranslation(0,1.53+.023*i,.005).scale(new M(i,i,i))),{dye:c}=l.attributes;l.setAttribute("uv",a.attributes.uv);for(let o=0;o<c.count;o++)c.setW(o,4+a.userData.skin[o]);return l.userData.lids=a.userData.lids,l}function xr(s,t){let e=`street/${s}/${t}`;if(!Wi.has(e)){let n=Xi[s],i=n.build.wide??1,r=n.hair.map(l=>({...l,r:[l.r[0]*i,l.r[1],l.r[2]*.94]}));if(s==="fringe"&&(r[r.length-1]=v([0,1.726,.05],[.06,.023,.039],2,ot,{k:.012,fold:te})),(s==="plait"||s==="girl")&&r.push(v([0,1.647,-.094],[.04,.049,.033],2,ot,{k:.018,fold:$t(.002,125)})),n.hair===Ee)for(let l of r.slice(2,4))l.c=[l.c[0],1.69,.035],l.r=[.017,.041,.039];let a=n.stands;if(s==="beard"||s==="greybeard"){let l=s==="greybeard"?.024:.008,c=$t(.0027,170);a=[v([0,1.54-l,.058],[.057,.029+l,.047],2,ot,{k:.01,fold:c}),...ge(o=>g([o*.066,1.629,.024],[o*.049,1.553,.067],.009,.022,2,ot,{k:.013,fold:c})),...ge(o=>g([o*.004,1.595,.102],[o*.032,1.582,.092],.007,.008,2,ot,{k:.006,fold:c}))]}Wi.set(e,B(dr([...r,...a],n.size??1),t))}return Wi.get(e)}var Mc=new Set(["rusticus","paenula","punicus","veles","palla","corbularia","miles","legionary","hastatus","bellator","italicus","iberus","libycus"]),vr={mule:[ki,1.42,1.33],ass:[ki,1.42,1.06],ox:[Gi,1.42,1.36],cattle:[Gi,1.42,1.3],sheep:[Xs,1.32,.68],goat:[qs,1.4,.72],dog:[Vi,1.3,.58],wolf:[Vi,1.3,.78],pig:[Ys,1.3,.7],hen:[Js,1.8,.4],goose:[Ks,2.22,.8]};function yr(s,t){return s.startsWith("face ")?gr(s.slice(5),t):s.startsWith("whole ")?B(pr(s.slice(6)),t?.017:.026):s.startsWith("hair ")?xr(s.slice(5),t?.009:.013):s.endsWith("+")?ar(s.slice(0,-1),t):vr[s]?vr[s][0](t?.042:.06):js(s,t?.05:.075,!Mc.has(s))}self.onmessage=({data:{key:s,fine:t}})=>{let e=yr(s,t),n=Object.entries(e.attributes).map(([i,r])=>[i,r.array,r.itemSize,r.normalized]);self.postMessage({key:s,fields:n,index:e.index.array})};})();
