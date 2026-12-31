self.WebAssembly&&!WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))&&importScripts("ab90759418c5b9df.js");(()=>{var us=1;var fs=3;var Jn=0,Kn=1,jn=2,Qn=3,$n=4,ti=5,ei=6,ni=7,ds=0,ps=1,ms=2;var gi=1,xi=2,vi=3,yi=4,_i=5,Mi=6,Si=7;var bi=300;var gs=302;var ii=1e3,We=1001,si=1002;var xs=1006;var vs=1008;var ys=1009;var wi=1015;var Ti=1023;var qe=2300,fn=2301,cn=2302,ri=2303,ai=2400,oi=2401,li=2402;var Ei="",Nt="srgb",ci="srgb-linear",hi="linear",hn="srgb";var _s=35044;var Xe=2e3,ui=2001;function Mr(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Sr(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function fi(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var ji={},dn=null;function Ms(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function ht(...s){s=Ms(s);let t="THREE."+s.shift();if(dn)dn("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function $(...s){s=Ms(s);let t="THREE."+s.shift();if(dn)dn("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function un(...s){let t=s.join(" ");t in ji||(ji[t]=!0,ht(...s))}var br={[Jn]:Jn,[jn]:ei,[$n]:$n,[Qn]:ti,[Kn]:Kn,[ei]:jn,[ni]:ni,[ti]:Qn},_e=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,t);t.target=null}}},gt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Sc=Math.PI/180,wr=180/Math.PI;function Pn(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(gt[s&255]+gt[s>>8&255]+gt[s>>16&255]+gt[s>>24&255]+"-"+gt[t&255]+gt[t>>8&255]+"-"+gt[t>>16&15|64]+gt[t>>24&255]+"-"+gt[e&63|128]+gt[e>>8&255]+"-"+gt[e>>16&255]+gt[e>>24&255]+gt[n&255]+gt[n>>8&255]+gt[n>>16&255]+gt[n>>24&255]).toLowerCase()}function k(s,t,e){return Math.max(t,Math.min(e,s))}function Tr(s,t){return(s%t+t)%t}function zn(s,t,e){return(1-e)*s+e*t}function Ai(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Er(s,t){if(t.constructor===Float32Array)return s;let e=Ai(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Ar(s,t){if(t.constructor===Float32Array)return s;let e=Ai(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var Z=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(k(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*i+t.x,this.y=r*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Vt=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,a,l){let c=n[i+0],o=n[i+1],h=n[i+2],u=n[i+3],f=r[a+0],d=r[a+1],p=r[a+2],m=r[a+3];if(u!==m||c!==f||o!==d||h!==p){let y=c*f+o*d+h*p+u*m;y<0&&(f=-f,d=-d,p=-p,m=-m,y=-y);let x=1-l;if(y<.9995){let _=Math.acos(y),E=Math.sin(_);x=Math.sin(x*_)/E,l=Math.sin(l*_)/E,c=c*x+f*l,o=o*x+d*l,h=h*x+p*l,u=u*x+m*l}else{c=c*x+f*l,o=o*x+d*l,h=h*x+p*l,u=u*x+m*l;let _=1/Math.sqrt(c*c+o*o+h*h+u*u);c*=_,o*=_,h*=_,u*=_}}t[e]=c,t[e+1]=o,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,a){let l=n[i],c=n[i+1],o=n[i+2],h=n[i+3],u=r[a],f=r[a+1],d=r[a+2],p=r[a+3];return t[e]=l*p+h*u+c*d-o*f,t[e+1]=c*p+h*f+o*u-l*d,t[e+2]=o*p+h*d+l*f-c*u,t[e+3]=h*p-l*u-c*f-o*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,a=t._order,l=Math.cos,c=Math.sin,o=l(n/2),h=l(i/2),u=l(r/2),f=c(n/2),d=c(i/2),p=c(r/2);switch(a){case"XYZ":this._x=f*h*u+o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u-f*d*p;break;case"YXZ":this._x=f*h*u+o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u+f*d*p;break;case"ZXY":this._x=f*h*u-o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u-f*d*p;break;case"ZYX":this._x=f*h*u-o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u+f*d*p;break;case"YZX":this._x=f*h*u+o*d*p,this._y=o*d*u+f*h*p,this._z=o*h*p-f*d*u,this._w=o*h*u-f*d*p;break;case"XZY":this._x=f*h*u-o*d*p,this._y=o*d*u-f*h*p,this._z=o*h*p+f*d*u,this._w=o*h*u+f*d*p;break;default:ht("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],a=e[1],l=e[5],c=e[9],o=e[2],h=e[6],u=e[10],f=n+l+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-o)*d,this._z=(a-i)*d}else if(n>l&&n>u){let d=2*Math.sqrt(1+n-l-u);this._w=(h-c)/d,this._x=.25*d,this._y=(i+a)/d,this._z=(r+o)/d}else if(l>u){let d=2*Math.sqrt(1+l-n-u);this._w=(r-o)/d,this._x=(i+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-l);this._w=(a-i)/d,this._x=(r+o)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(k(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,l=e._x,c=e._y,o=e._z,h=e._w;return this._x=n*h+a*l+i*o-r*c,this._y=i*h+a*c+r*l-n*o,this._z=r*h+a*o+n*c-i*l,this._w=a*h-n*l-i*c-r*o,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,a=t._w,l=this.dot(t);l<0&&(n=-n,i=-i,r=-r,a=-a,l=-l);let c=1-e;if(l<.9995){let o=Math.acos(l),h=Math.sin(o);c=Math.sin(c*o)/h,e=Math.sin(e*o)/h,this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this._onChangeCallback()}else this._x=this._x*c+n*e,this._y=this._y*c+i*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},M=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Qi.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Qi.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,a=t.y,l=t.z,c=t.w,o=2*(a*i-l*n),h=2*(l*e-r*i),u=2*(r*n-a*e);return this.x=e+c*o+a*u-l*h,this.y=n+c*h+l*o-r*u,this.z=i+c*u+r*h-a*o,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this.z=k(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this.z=k(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,a=e.x,l=e.y,c=e.z;return this.x=i*c-r*l,this.y=r*a-n*c,this.z=n*l-i*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return kn.copy(this).projectOnVector(t),this.sub(kn)}reflect(t){return this.sub(kn.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(k(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},kn=new M,Qi=new Vt,O=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,a,l,c,o){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,l,c,o)}set(t,e,n,i,r,a,l,c,o){let h=this.elements;return h[0]=t,h[1]=i,h[2]=l,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=o,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],l=n[3],c=n[6],o=n[1],h=n[4],u=n[7],f=n[2],d=n[5],p=n[8],m=i[0],y=i[3],x=i[6],_=i[1],E=i[4],b=i[7],w=i[2],A=i[5],L=i[8];return r[0]=a*m+l*_+c*w,r[3]=a*y+l*E+c*A,r[6]=a*x+l*b+c*L,r[1]=o*m+h*_+u*w,r[4]=o*y+h*E+u*A,r[7]=o*x+h*b+u*L,r[2]=f*m+d*_+p*w,r[5]=f*y+d*E+p*A,r[8]=f*x+d*b+p*L,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8];return e*a*h-e*l*o-n*r*h+n*l*c+i*r*o-i*a*c}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8],u=h*a-l*o,f=l*c-h*r,d=o*r-a*c,p=e*u+n*f+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=u*m,t[1]=(i*o-h*n)*m,t[2]=(l*n-i*a)*m,t[3]=f*m,t[4]=(h*e-i*c)*m,t[5]=(i*r-l*e)*m,t[6]=d*m,t[7]=(n*c-o*e)*m,t[8]=(a*e-n*r)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,a,l){let c=Math.cos(r),o=Math.sin(r);return this.set(n*c,n*o,-n*(c*a+o*l)+a+t,-i*o,i*c,-i*(-o*a+c*l)+l+e,0,0,1),this}scale(t,e){return un("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Gn.makeScale(t,e)),this}rotate(t){return un("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Gn.makeRotation(-t)),this}translate(t,e){return un("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Gn.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Gn=new O,$i=new O().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ts=new O().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Rr(){let s={enabled:!0,workingColorSpace:ci,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===hn&&(i.r=Kt(i.r),i.g=Kt(i.g),i.b=Kt(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===hn&&(i.r=Ne(i.r),i.g=Ne(i.g),i.b=Ne(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Ei?hi:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[ci]:{primaries:t,whitePoint:n,transfer:hi,toXYZ:$i,fromXYZ:ts,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Nt},outputColorSpaceConfig:{drawingBufferColorSpace:Nt}},[Nt]:{primaries:t,whitePoint:n,transfer:hn,toXYZ:$i,fromXYZ:ts,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Nt}}}),s}var Dt=Rr();function Kt(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Ne(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Te,pn=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Te===void 0&&(Te=fi("canvas")),Te.width=t.width,Te.height=t.height;let i=Te.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Te}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=fi("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=Kt(r[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Kt(e[n]/255)*255):e[n]=Kt(e[n]);return{data:e,width:t.width,height:t.height}}else return ht("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Cr=0,mn=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Cr++}),this.uuid=Pn(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,l=i.length;a<l;a++)i[a].isDataTexture?r.push(Vn(i[a].image)):r.push(Vn(i[a]))}else r=Vn(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function Vn(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?pn.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(ht("Texture: Unable to serialize Texture."),{})}var Pr=0,Hn=new M,Ue=class s extends _e{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=We,i=We,r=xs,a=vs,l=Ti,c=ys,o=s.DEFAULT_ANISOTROPY,h=Ei){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pr++}),this.uuid=Pn(),this.name="",this.source=new mn(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=o,this.format=l,this.internalFormat=null,this.type=c,this.offset=new Z(0,0),this.repeat=new Z(1,1),this.center=new Z(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new O,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Hn).x}get height(){return this.source.getSize(Hn).y}get depth(){return this.source.getSize(Hn).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){ht(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){ht(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==bi)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ii:t.x=t.x-Math.floor(t.x);break;case We:t.x=t.x<0?0:1;break;case si:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ii:t.y=t.y-Math.floor(t.y);break;case We:t.y=t.y<0?0:1;break;case si:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ue.DEFAULT_IMAGE=null;Ue.DEFAULT_MAPPING=bi;Ue.DEFAULT_ANISOTROPY=1;var di=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*i+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,c=t.elements,o=c[0],h=c[4],u=c[8],f=c[1],d=c[5],p=c[9],m=c[2],y=c[6],x=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-m)<.01&&Math.abs(p-y)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+m)<.1&&Math.abs(p+y)<.1&&Math.abs(o+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let E=(o+1)/2,b=(d+1)/2,w=(x+1)/2,A=(h+f)/4,L=(u+m)/4,D=(p+y)/4;return E>b&&E>w?E<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(E),i=A/n,r=L/n):b>w?b<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(b),n=A/i,r=D/i):w<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(w),n=L/r,i=D/r),this.set(n,i,r,e),this}let _=Math.sqrt((y-p)*(y-p)+(u-m)*(u-m)+(f-h)*(f-h));return Math.abs(_)<.001&&(_=1),this.x=(y-p)/_,this.y=(u-m)/_,this.z=(f-h)/_,this.w=Math.acos((o+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=k(this.x,t.x,e.x),this.y=k(this.y,t.y,e.y),this.z=k(this.z,t.z,e.z),this.w=k(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=k(this.x,t,e),this.y=k(this.y,t,e),this.z=k(this.z,t,e),this.w=k(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(k(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var dt=class s{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y)}set(t,e,n,i,r,a,l,c,o,h,u,f,d,p,m,y){let x=this.elements;return x[0]=t,x[4]=e,x[8]=n,x[12]=i,x[1]=r,x[5]=a,x[9]=l,x[13]=c,x[2]=o,x[6]=h,x[10]=u,x[14]=f,x[3]=d,x[7]=p,x[11]=m,x[15]=y,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Ee.setFromMatrixColumn(t,0).length(),r=1/Ee.setFromMatrixColumn(t,1).length(),a=1/Ee.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,a=Math.cos(n),l=Math.sin(n),c=Math.cos(i),o=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=a*h,d=a*u,p=l*h,m=l*u;e[0]=c*h,e[4]=-c*u,e[8]=o,e[1]=d+p*o,e[5]=f-m*o,e[9]=-l*c,e[2]=m-f*o,e[6]=p+d*o,e[10]=a*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,p=o*h,m=o*u;e[0]=f+m*l,e[4]=p*l-d,e[8]=a*o,e[1]=a*u,e[5]=a*h,e[9]=-l,e[2]=d*l-p,e[6]=m+f*l,e[10]=a*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,p=o*h,m=o*u;e[0]=f-m*l,e[4]=-a*u,e[8]=p+d*l,e[1]=d+p*l,e[5]=a*h,e[9]=m-f*l,e[2]=-a*o,e[6]=l,e[10]=a*c}else if(t.order==="ZYX"){let f=a*h,d=a*u,p=l*h,m=l*u;e[0]=c*h,e[4]=p*o-d,e[8]=f*o+m,e[1]=c*u,e[5]=m*o+f,e[9]=d*o-p,e[2]=-o,e[6]=l*c,e[10]=a*c}else if(t.order==="YZX"){let f=a*c,d=a*o,p=l*c,m=l*o;e[0]=c*h,e[4]=m-f*u,e[8]=p*u+d,e[1]=u,e[5]=a*h,e[9]=-l*h,e[2]=-o*h,e[6]=d*u+p,e[10]=f-m*u}else if(t.order==="XZY"){let f=a*c,d=a*o,p=l*c,m=l*o;e[0]=c*h,e[4]=-u,e[8]=o*h,e[1]=f*u+m,e[5]=a*h,e[9]=d*u-p,e[2]=p*u-d,e[6]=l*h,e[10]=m*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Ir,t,Lr)}lookAt(t,e,n){let i=this.elements;return Et.subVectors(t,e),Et.lengthSq()===0&&(Et.z=1),Et.normalize(),ne.crossVectors(n,Et),ne.lengthSq()===0&&(Math.abs(n.z)===1?Et.x+=1e-4:Et.z+=1e-4,Et.normalize(),ne.crossVectors(n,Et)),ne.normalize(),tn.crossVectors(Et,ne),i[0]=ne.x,i[4]=tn.x,i[8]=Et.x,i[1]=ne.y,i[5]=tn.y,i[9]=Et.y,i[2]=ne.z,i[6]=tn.z,i[10]=Et.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,a=n[0],l=n[4],c=n[8],o=n[12],h=n[1],u=n[5],f=n[9],d=n[13],p=n[2],m=n[6],y=n[10],x=n[14],_=n[3],E=n[7],b=n[11],w=n[15],A=i[0],L=i[4],D=i[8],S=i[12],I=i[1],U=i[5],F=i[9],V=i[13],X=i[2],z=i[6],at=i[10],It=i[14],Bt=i[3],q=i[7],lt=i[11],St=i[15];return r[0]=a*A+l*I+c*X+o*Bt,r[4]=a*L+l*U+c*z+o*q,r[8]=a*D+l*F+c*at+o*lt,r[12]=a*S+l*V+c*It+o*St,r[1]=h*A+u*I+f*X+d*Bt,r[5]=h*L+u*U+f*z+d*q,r[9]=h*D+u*F+f*at+d*lt,r[13]=h*S+u*V+f*It+d*St,r[2]=p*A+m*I+y*X+x*Bt,r[6]=p*L+m*U+y*z+x*q,r[10]=p*D+m*F+y*at+x*lt,r[14]=p*S+m*V+y*It+x*St,r[3]=_*A+E*I+b*X+w*Bt,r[7]=_*L+E*U+b*z+w*q,r[11]=_*D+E*F+b*at+w*lt,r[15]=_*S+E*V+b*It+w*St,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],a=t[1],l=t[5],c=t[9],o=t[13],h=t[2],u=t[6],f=t[10],d=t[14],p=t[3],m=t[7],y=t[11],x=t[15],_=c*d-o*f,E=l*d-o*u,b=l*f-c*u,w=a*d-o*h,A=a*f-c*h,L=a*u-l*h;return e*(m*_-y*E+x*b)-n*(p*_-y*w+x*A)+i*(p*E-m*w+x*L)-r*(p*b-m*A+y*L)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],a=t[5],l=t[9],c=t[2],o=t[6],h=t[10];return e*(a*h-l*o)-n*(r*h-l*c)+i*(r*o-a*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],a=t[4],l=t[5],c=t[6],o=t[7],h=t[8],u=t[9],f=t[10],d=t[11],p=t[12],m=t[13],y=t[14],x=t[15],_=e*l-n*a,E=e*c-i*a,b=e*o-r*a,w=n*c-i*l,A=n*o-r*l,L=i*o-r*c,D=h*m-u*p,S=h*y-f*p,I=h*x-d*p,U=u*y-f*m,F=u*x-d*m,V=f*x-d*y,X=_*V-E*F+b*U+w*I-A*S+L*D;if(X===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let z=1/X;return t[0]=(l*V-c*F+o*U)*z,t[1]=(i*F-n*V-r*U)*z,t[2]=(m*L-y*A+x*w)*z,t[3]=(f*A-u*L-d*w)*z,t[4]=(c*I-a*V-o*S)*z,t[5]=(e*V-i*I+r*S)*z,t[6]=(y*b-p*L-x*E)*z,t[7]=(h*L-f*b+d*E)*z,t[8]=(a*F-l*I+o*D)*z,t[9]=(n*I-e*F-r*D)*z,t[10]=(p*A-m*b+x*_)*z,t[11]=(u*b-h*A-d*_)*z,t[12]=(l*S-a*U-c*D)*z,t[13]=(e*U-n*S+i*D)*z,t[14]=(m*E-p*w-y*_)*z,t[15]=(h*w-u*E+f*_)*z,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,a=t.x,l=t.y,c=t.z,o=r*a,h=r*l;return this.set(o*a+n,o*l-i*c,o*c+i*l,0,o*l+i*c,h*l+n,h*c-i*a,0,o*c-i*l,h*c+i*a,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,a){return this.set(1,n,r,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,a=e._y,l=e._z,c=e._w,o=r+r,h=a+a,u=l+l,f=r*o,d=r*h,p=r*u,m=a*h,y=a*u,x=l*u,_=c*o,E=c*h,b=c*u,w=n.x,A=n.y,L=n.z;return i[0]=(1-(m+x))*w,i[1]=(d+b)*w,i[2]=(p-E)*w,i[3]=0,i[4]=(d-b)*A,i[5]=(1-(f+x))*A,i[6]=(y+_)*A,i[7]=0,i[8]=(p+E)*L,i[9]=(y-_)*L,i[10]=(1-(f+m))*L,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=Ee.set(i[0],i[1],i[2]).length(),l=Ee.set(i[4],i[5],i[6]).length(),c=Ee.set(i[8],i[9],i[10]).length();r<0&&(a=-a),kt.copy(this);let o=1/a,h=1/l,u=1/c;return kt.elements[0]*=o,kt.elements[1]*=o,kt.elements[2]*=o,kt.elements[4]*=h,kt.elements[5]*=h,kt.elements[6]*=h,kt.elements[8]*=u,kt.elements[9]*=u,kt.elements[10]*=u,e.setFromRotationMatrix(kt),n.x=a,n.y=l,n.z=c,this}makePerspective(t,e,n,i,r,a,l=Xe,c=!1){let o=this.elements,h=2*r/(e-t),u=2*r/(n-i),f=(e+t)/(e-t),d=(n+i)/(n-i),p,m;if(c)p=r/(a-r),m=a*r/(a-r);else if(l===Xe)p=-(a+r)/(a-r),m=-2*a*r/(a-r);else if(l===ui)p=-a/(a-r),m=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return o[0]=h,o[4]=0,o[8]=f,o[12]=0,o[1]=0,o[5]=u,o[9]=d,o[13]=0,o[2]=0,o[6]=0,o[10]=p,o[14]=m,o[3]=0,o[7]=0,o[11]=-1,o[15]=0,this}makeOrthographic(t,e,n,i,r,a,l=Xe,c=!1){let o=this.elements,h=2/(e-t),u=2/(n-i),f=-(e+t)/(e-t),d=-(n+i)/(n-i),p,m;if(c)p=1/(a-r),m=a/(a-r);else if(l===Xe)p=-2/(a-r),m=-(a+r)/(a-r);else if(l===ui)p=-1/(a-r),m=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return o[0]=h,o[4]=0,o[8]=0,o[12]=f,o[1]=0,o[5]=u,o[9]=0,o[13]=d,o[2]=0,o[6]=0,o[10]=p,o[14]=m,o[3]=0,o[7]=0,o[11]=0,o[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Ee=new M,kt=new dt,Ir=new M(0,0,0),Lr=new M(1,1,1),ne=new M,tn=new M,Et=new M,es=new dt,ns=new Vt,ae=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],a=i[4],l=i[8],c=i[1],o=i[5],h=i[9],u=i[2],f=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(k(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,o),this._z=0);break;case"YXZ":this._x=Math.asin(-k(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(l,d),this._z=Math.atan2(c,o)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(k(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,o)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-k(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,o));break;case"YZX":this._z=Math.asin(k(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,o),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(l,d));break;case"XZY":this._z=Math.asin(-k(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,o),this._y=Math.atan2(l,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:ht("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return es.makeRotationFromQuaternion(t),this.setFromRotationMatrix(es,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return ns.setFromEuler(this),this.setFromQuaternion(ns,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ae.DEFAULT_ORDER="XYZ";var gn=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Dr=0,is=new M,Ae=new Vt,Zt=new dt,en=new M,ke=new M,Nr=new M,Ur=new Vt,ss=new M(1,0,0),rs=new M(0,1,0),as=new M(0,0,1),os={type:"added"},Fr={type:"removed"},Re={type:"childadded",child:null},Wn={type:"childremoved",child:null},Me=class s extends _e{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Dr++}),this.uuid=Pn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new M,e=new ae,n=new Vt,i=new M(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new dt},normalMatrix:{value:new O}}),this.matrix=new dt,this.matrixWorld=new dt,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new gn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ae.setFromAxisAngle(t,e),this.quaternion.multiply(Ae),this}rotateOnWorldAxis(t,e){return Ae.setFromAxisAngle(t,e),this.quaternion.premultiply(Ae),this}rotateX(t){return this.rotateOnAxis(ss,t)}rotateY(t){return this.rotateOnAxis(rs,t)}rotateZ(t){return this.rotateOnAxis(as,t)}translateOnAxis(t,e){return is.copy(t).applyQuaternion(this.quaternion),this.position.add(is.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ss,t)}translateY(t){return this.translateOnAxis(rs,t)}translateZ(t){return this.translateOnAxis(as,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Zt.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?en.copy(t):en.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),ke.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Zt.lookAt(ke,en,this.up):Zt.lookAt(en,ke,this.up),this.quaternion.setFromRotationMatrix(Zt),i&&(Zt.extractRotation(i.matrixWorld),Ae.setFromRotationMatrix(Zt),this.quaternion.premultiply(Ae.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?($("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(os),Re.child=t,this.dispatchEvent(Re),Re.child=null):$("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Fr),Wn.child=t,this.dispatchEvent(Wn),Wn.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Zt.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Zt.multiply(t.parent.matrixWorld)),t.applyMatrix4(Zt),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(os),Re.child=t,this.dispatchEvent(Re),Re.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ke,t,Nr),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ke,Ur,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,l=r.length;a<l;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(l=>({...l,boundingBox:l.boundingBox?l.boundingBox.toJSON():void 0,boundingSphere:l.boundingSphere?l.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(l=>({...l})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(l,c){return l[c.uuid]===void 0&&(l[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){let c=l.shapes;if(Array.isArray(c))for(let o=0,h=c.length;o<h;o++){let u=c[o];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let l=[];for(let c=0,o=this.material.length;c<o;c++)l.push(r(t.materials,this.material[c]));i.material=l}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let l=0;l<this.children.length;l++)i.children.push(this.children[l].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let l=0;l<this.animations.length;l++){let c=this.animations[l];i.animations.push(r(t.animations,c))}}if(e){let l=a(t.geometries),c=a(t.materials),o=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),d=a(t.animations),p=a(t.nodes);l.length>0&&(n.geometries=l),c.length>0&&(n.materials=c),o.length>0&&(n.textures=o),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function a(l){let c=[];for(let o in l){let h=l[o];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Me.DEFAULT_UP=new M(0,1,0);Me.DEFAULT_MATRIX_AUTO_UPDATE=!0;Me.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ss={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ie={h:0,s:0,l:0},nn={h:0,s:0,l:0};function Xn(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var rt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Nt){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Dt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Dt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Dt.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Dt.workingColorSpace){if(t=Tr(t,1),e=k(e,0,1),n=k(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=Xn(a,r,t+1/3),this.g=Xn(a,r,t),this.b=Xn(a,r,t-1/3)}return Dt.colorSpaceToWorking(this,i),this}setStyle(t,e=Nt){function n(r){r!==void 0&&parseFloat(r)<1&&ht("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=i[1],l=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:ht("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);ht("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Nt){let n=Ss[t.toLowerCase()];return n!==void 0?this.setHex(n,e):ht("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Kt(t.r),this.g=Kt(t.g),this.b=Kt(t.b),this}copyLinearToSRGB(t){return this.r=Ne(t.r),this.g=Ne(t.g),this.b=Ne(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Nt){return Dt.workingToColorSpace(xt.copy(this),t),Math.round(k(xt.r*255,0,255))*65536+Math.round(k(xt.g*255,0,255))*256+Math.round(k(xt.b*255,0,255))}getHexString(t=Nt){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Dt.workingColorSpace){Dt.workingToColorSpace(xt.copy(this),e);let n=xt.r,i=xt.g,r=xt.b,a=Math.max(n,i,r),l=Math.min(n,i,r),c,o,h=(l+a)/2;if(l===a)c=0,o=0;else{let u=a-l;switch(o=h<=.5?u/(a+l):u/(2-a-l),a){case n:c=(i-r)/u+(i<r?6:0);break;case i:c=(r-n)/u+2;break;case r:c=(n-i)/u+4;break}c/=6}return t.h=c,t.s=o,t.l=h,t}getRGB(t,e=Dt.workingColorSpace){return Dt.workingToColorSpace(xt.copy(this),e),t.r=xt.r,t.g=xt.g,t.b=xt.b,t}getStyle(t=Nt){Dt.workingToColorSpace(xt.copy(this),t);let e=xt.r,n=xt.g,i=xt.b;return t!==Nt?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(ie),this.setHSL(ie.h+t,ie.s+e,ie.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ie),t.getHSL(nn);let n=zn(ie.h,nn.h,e),i=zn(ie.s,nn.s,e),r=zn(ie.l,nn.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},xt=new rt;rt.NAMES=Ss;var oe=class{constructor(t=new M(1/0,1/0,1/0),e=new M(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Gt.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Gt.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Gt.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,l=r.count;a<l;a++)t.isMesh===!0?t.getVertexPosition(a,Gt):Gt.fromBufferAttribute(r,a),Gt.applyMatrix4(t.matrixWorld),this.expandByPoint(Gt);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),sn.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),sn.copy(n.boundingBox)),sn.applyMatrix4(t.matrixWorld),this.union(sn)}let i=t.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Gt),Gt.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ge),rn.subVectors(this.max,Ge),Ce.subVectors(t.a,Ge),Pe.subVectors(t.b,Ge),Ie.subVectors(t.c,Ge),se.subVectors(Pe,Ce),re.subVectors(Ie,Pe),ve.subVectors(Ce,Ie);let e=[0,-se.z,se.y,0,-re.z,re.y,0,-ve.z,ve.y,se.z,0,-se.x,re.z,0,-re.x,ve.z,0,-ve.x,-se.y,se.x,0,-re.y,re.x,0,-ve.y,ve.x,0];return!qn(e,Ce,Pe,Ie,rn)||(e=[1,0,0,0,1,0,0,0,1],!qn(e,Ce,Pe,Ie,rn))?!1:(an.crossVectors(se,re),e=[an.x,an.y,an.z],qn(e,Ce,Pe,Ie,rn))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Gt).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Gt).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Jt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Jt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Jt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Jt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Jt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Jt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Jt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Jt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Jt),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Jt=[new M,new M,new M,new M,new M,new M,new M,new M],Gt=new M,sn=new oe,Ce=new M,Pe=new M,Ie=new M,se=new M,re=new M,ve=new M,Ge=new M,rn=new M,an=new M,ye=new M;function qn(s,t,e,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){ye.fromArray(s,r);let l=i.x*Math.abs(ye.x)+i.y*Math.abs(ye.y)+i.z*Math.abs(ye.z),c=t.dot(ye),o=e.dot(ye),h=n.dot(ye);if(Math.max(-Math.max(c,o,h),Math.min(c,o,h))>l)return!1}return!0}var st=new M,on=new Z,Or=0,et=class extends _e{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Or++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=_s,this.updateRanges=[],this.gpuType=wi,this.version=0,this._normalizationScale=t!==void 0?Ai(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)on.fromBufferAttribute(this,e),on.applyMatrix3(t),this.setXY(e,on.x,on.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyMatrix3(t),this.setXYZ(e,st.x,st.y,st.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyMatrix4(t),this.setXYZ(e,st.x,st.y,st.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.applyNormalMatrix(t),this.setXYZ(e,st.x,st.y,st.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)st.fromBufferAttribute(this,e),st.transformDirection(t),this.setXYZ(e,st.x,st.y,st.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Er(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Ar(t,this.array)}};var xn=class extends et{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var vn=class extends et{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var nt=class extends et{constructor(t,e,n){super(new Float32Array(t),e,n)}},Br=new oe,Ve=new M,Yn=new M,yn=class{constructor(t=new M,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Br.setFromPoints(t).getCenter(n);let i=0;for(let r=0,a=t.length;r<a;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ve.subVectors(t,this.center);let e=Ve.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Ve,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Yn.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ve.copy(t.center).add(Yn)),this.expandByPoint(Ve.copy(t.center).sub(Yn))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},zr=0,Lt=new dt,Zn=new Me,Le=new M,At=new oe,He=new oe,ct=new M,bt=class s extends _e{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:zr++}),this.uuid=Pn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Mr(t)?vn:xn)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new O().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Lt.makeRotationFromQuaternion(t),this.applyMatrix4(Lt),this}rotateX(t){return Lt.makeRotationX(t),this.applyMatrix4(Lt),this}rotateY(t){return Lt.makeRotationY(t),this.applyMatrix4(Lt),this}rotateZ(t){return Lt.makeRotationZ(t),this.applyMatrix4(Lt),this}translate(t,e,n){return Lt.makeTranslation(t,e,n),this.applyMatrix4(Lt),this}scale(t,e,n){return Lt.makeScale(t,e,n),this.applyMatrix4(Lt),this}lookAt(t){return Zn.lookAt(t),Zn.updateMatrix(),this.applyMatrix4(Zn.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Le).negate(),this.translate(Le.x,Le.y,Le.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let a=t[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new nt(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&ht("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new oe);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){$("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new M(-1/0,-1/0,-1/0),new M(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];At.setFromBufferAttribute(r),this.morphTargetsRelative?(ct.addVectors(this.boundingBox.min,At.min),this.boundingBox.expandByPoint(ct),ct.addVectors(this.boundingBox.max,At.max),this.boundingBox.expandByPoint(ct)):(this.boundingBox.expandByPoint(At.min),this.boundingBox.expandByPoint(At.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&$('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new yn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){$("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new M,1/0);return}if(t){let n=this.boundingSphere.center;if(At.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let l=e[r];He.setFromBufferAttribute(l),this.morphTargetsRelative?(ct.addVectors(At.min,He.min),At.expandByPoint(ct),ct.addVectors(At.max,He.max),At.expandByPoint(ct)):(At.expandByPoint(He.min),At.expandByPoint(He.max))}At.getCenter(n);let i=0;for(let r=0,a=t.count;r<a;r++)ct.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(ct));if(e)for(let r=0,a=e.length;r<a;r++){let l=e[r],c=this.morphTargetsRelative;for(let o=0,h=l.count;o<h;o++)ct.fromBufferAttribute(l,o),c&&(Le.fromBufferAttribute(t,o),ct.add(Le)),i=Math.max(i,n.distanceToSquared(ct))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&$('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){$("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new et(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let l=[],c=[],o=new Uint8Array(n.count);for(let S=0;S<n.count;S++)l[S]=new M,c[S]=new M;let h=new M,u=new M,f=new M,d=new Z,p=new Z,m=new Z,y=new M,x=new M;function _(S,I,U){o[S]=o[I]=o[U]=1,h.fromBufferAttribute(n,S),u.fromBufferAttribute(n,I),f.fromBufferAttribute(n,U),d.fromBufferAttribute(r,S),p.fromBufferAttribute(r,I),m.fromBufferAttribute(r,U),u.sub(h),f.sub(h),p.sub(d),m.sub(d);let F=1/(p.x*m.y-m.x*p.y);isFinite(F)&&(y.copy(u).multiplyScalar(m.y).addScaledVector(f,-p.y).multiplyScalar(F),x.copy(f).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(F),l[S].add(y),l[I].add(y),l[U].add(y),c[S].add(x),c[I].add(x),c[U].add(x))}let E=this.groups;E.length===0&&(E=[{start:0,count:t.count}]);for(let S=0,I=E.length;S<I;++S){let U=E[S],F=U.start,V=U.count;for(let X=F,z=F+V;X<z;X+=3)_(t.getX(X+0),t.getX(X+1),t.getX(X+2))}let b=new M,w=new M,A=new M,L=new M;function D(S){A.fromBufferAttribute(i,S),L.copy(A);let I=l[S];b.copy(I),b.sub(A.multiplyScalar(A.dot(I))).normalize(),w.crossVectors(L,I);let F=w.dot(c[S])<0?-1:1;a.setXYZW(S,b.x,b.y,b.z,F)}for(let S=0,I=n.count;S<I;++S)o[S]&&D(S);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new et(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let i=new M,r=new M,a=new M,l=new M,c=new M,o=new M,h=new M,u=new M;if(t)for(let f=0,d=t.count;f<d;f+=3){let p=t.getX(f+0),m=t.getX(f+1),y=t.getX(f+2);i.fromBufferAttribute(e,p),r.fromBufferAttribute(e,m),a.fromBufferAttribute(e,y),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),l.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.fromBufferAttribute(n,y),l.add(h),c.add(h),o.add(h),n.setXYZ(p,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z),n.setXYZ(y,o.x,o.y,o.z)}else for(let f=0,d=e.count;f<d;f+=3)i.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(i,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ct.fromBufferAttribute(t,e),ct.normalize(),t.setXYZ(e,ct.x,ct.y,ct.z)}toNonIndexed(){function t(l,c){let o=l.array,h=l.itemSize,u=l.normalized,f=new o.constructor(c.length*h),d=0,p=0;for(let m=0,y=c.length;m<y;m++){l.isInterleavedBufferAttribute?d=c[m]*l.data.stride+l.offset:d=c[m]*h;for(let x=0;x<h;x++)f[p++]=o[d++]}return new et(f,h,u)}if(this.index===null)return ht("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let l in i){let c=i[l],o=t(c,n);e.setAttribute(l,o)}let r=this.morphAttributes;for(let l in r){let c=[],o=r[l];for(let h=0,u=o.length;h<u;h++){let f=o[h],d=t(f,n);c.push(d)}e.morphAttributes[l]=c}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let l=0,c=a.length;l<c;l++){let o=a[l];e.addGroup(o.start,o.count,o.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let o in c)c[o]!==void 0&&(t[o]=c[o]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let o=n[c];t.data.attributes[c]=o.toJSON(t.data)}let i={},r=!1;for(let c in this.morphAttributes){let o=this.morphAttributes[c],h=[];for(let u=0,f=o.length;u<f;u++){let d=o[u];h.push(d.toJSON(t.data))}h.length>0&&(i[c]=h,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let l=this.boundingSphere;return l!==null&&(t.data.boundingSphere=l.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let o in i){let h=i[o];this.setAttribute(o,h.clone(e))}let r=t.morphAttributes;for(let o in r){let h=[],u=r[o];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[o]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let o=0,h=a.length;o<h;o++){let u=a[o];this.addGroup(u.start,u.count,u.materialIndex)}let l=t.boundingBox;l!==null&&(this.boundingBox=l.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Rt=class s extends bt{constructor(t=1,e=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};let l=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);let c=[],o=[],h=[],u=[],f=0,d=0;p("z","y","x",-1,-1,n,e,t,a,r,0),p("z","y","x",1,-1,n,e,-t,a,r,1),p("x","z","y",1,1,t,n,e,i,a,2),p("x","z","y",1,-1,t,n,-e,i,a,3),p("x","y","z",1,-1,t,e,n,i,r,4),p("x","y","z",-1,-1,t,e,-n,i,r,5),this.setIndex(c),this.setAttribute("position",new nt(o,3)),this.setAttribute("normal",new nt(h,3)),this.setAttribute("uv",new nt(u,2));function p(m,y,x,_,E,b,w,A,L,D,S){let I=b/L,U=w/D,F=b/2,V=w/2,X=A/2,z=L+1,at=D+1,It=0,Bt=0,q=new M;for(let lt=0;lt<at;lt++){let St=lt*U-V;for(let Xt=0;Xt<z;Xt++){let zt=Xt*I-F;q[m]=zt*_,q[y]=St*E,q[x]=X,o.push(q.x,q.y,q.z),q[m]=0,q[y]=0,q[x]=A>0?1:-1,h.push(q.x,q.y,q.z),u.push(Xt/L),u.push(1-lt/D),It+=1}}for(let lt=0;lt<D;lt++)for(let St=0;St<L;St++){let Xt=f+St+z*lt,zt=f+St+z*(lt+1),$e=f+(St+1)+z*(lt+1),ee=f+(St+1)+z*lt;c.push(Xt,zt,ee),c.push(zt,$e,ee),Bt+=6}l.addGroup(d,Bt,S),d+=Bt,f+=It}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Se=class s extends bt{constructor(t=1,e=1,n=4,i=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:t,height:e,capSegments:n,radialSegments:i,heightSegments:r},e=Math.max(0,e),n=Math.max(1,Math.floor(n)),i=Math.max(3,Math.floor(i)),r=Math.max(1,Math.floor(r));let a=[],l=[],c=[],o=[],h=e/2,u=Math.PI/2*t,f=e,d=2*u+f,p=n*2+r,m=i+1,y=new M,x=new M;for(let _=0;_<=p;_++){let E=0,b=0,w=0,A=0;if(_<=n){let S=_/n,I=S*Math.PI/2;b=-h-t*Math.cos(I),w=t*Math.sin(I),A=-t*Math.cos(I),E=S*u}else if(_<=n+r){let S=(_-n)/r;b=-h+S*e,w=t,A=0,E=u+S*f}else{let S=(_-n-r)/n,I=S*Math.PI/2;b=h+t*Math.sin(I),w=t*Math.cos(I),A=t*Math.sin(I),E=u+f+S*u}let L=Math.max(0,Math.min(1,E/d)),D=0;_===0?D=.5/i:_===p&&(D=-.5/i);for(let S=0;S<=i;S++){let I=S/i,U=I*Math.PI*2,F=Math.sin(U),V=Math.cos(U);x.x=-w*V,x.y=b,x.z=w*F,l.push(x.x,x.y,x.z),y.set(-w*V,A,w*F),y.normalize(),c.push(y.x,y.y,y.z),o.push(I+D,L)}if(_>0){let S=(_-1)*m;for(let I=0;I<i;I++){let U=S+I,F=S+I+1,V=_*m+I,X=_*m+I+1;a.push(U,F,V),a.push(F,X,V)}}}this.setIndex(a),this.setAttribute("position",new nt(l,3)),this.setAttribute("normal",new nt(c,3)),this.setAttribute("uv",new nt(o,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}};var vt=class s extends bt{constructor(t=1,e=1,n=1,i=32,r=1,a=!1,l=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:l,thetaLength:c};let o=this;i=Math.floor(i),r=Math.floor(r);let h=[],u=[],f=[],d=[],p=0,m=[],y=n/2,x=0;_(),a===!1&&(t>0&&E(!0),e>0&&E(!1)),this.setIndex(h),this.setAttribute("position",new nt(u,3)),this.setAttribute("normal",new nt(f,3)),this.setAttribute("uv",new nt(d,2));function _(){let b=new M,w=new M,A=0,L=(e-t)/n;for(let D=0;D<=r;D++){let S=[],I=D/r,U=I*(e-t)+t;for(let F=0;F<=i;F++){let V=F/i,X=V*c+l,z=Math.sin(X),at=Math.cos(X);w.x=U*z,w.y=-I*n+y,w.z=U*at,u.push(w.x,w.y,w.z),b.set(z,L,at).normalize(),f.push(b.x,b.y,b.z),d.push(V,1-I),S.push(p++)}m.push(S)}for(let D=0;D<i;D++)for(let S=0;S<r;S++){let I=m[S][D],U=m[S+1][D],F=m[S+1][D+1],V=m[S][D+1];(t>0||S!==0)&&(h.push(I,U,V),A+=3),(e>0||S!==r-1)&&(h.push(U,F,V),A+=3)}o.addGroup(x,A,0),x+=A}function E(b){let w=p,A=new Z,L=new M,D=0,S=b===!0?t:e,I=b===!0?1:-1;for(let F=1;F<=i;F++)u.push(0,y*I,0),f.push(0,I,0),d.push(.5,.5),p++;let U=p;for(let F=0;F<=i;F++){let X=F/i*c+l,z=Math.cos(X),at=Math.sin(X);L.x=S*at,L.y=y*I,L.z=S*z,u.push(L.x,L.y,L.z),f.push(0,I,0),A.x=z*.5+.5,A.y=at*.5*I+.5,d.push(A.x,A.y),p++}for(let F=0;F<i;F++){let V=w+F,X=U+F;b===!0?h.push(X,X+1,V):h.push(X+1,X,V),D+=3}o.addGroup(x,D,b===!0?1:2),x+=D}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Ye=class s extends vt{constructor(t=1,e=1,n=32,i=1,r=!1,a=0,l=Math.PI*2){super(0,t,e,n,i,r,a,l),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:a,thetaLength:l}}static fromJSON(t){return new s(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var le=class s extends bt{constructor(t=[new Z(0,-.5),new Z(.5,0),new Z(0,.5)],e=12,n=0,i=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:i},e=Math.floor(e),i=k(i,0,Math.PI*2);let r=[],a=[],l=[],c=[],o=[],h=1/e,u=new M,f=new Z,d=new M,p=new M,m=new M,y=0,x=0;for(let _=0;_<=t.length-1;_++)switch(_){case 0:y=t[_+1].x-t[_].x,x=t[_+1].y-t[_].y,d.x=x*1,d.y=-y,d.z=x*0,m.copy(d),d.normalize(),c.push(d.x,d.y,d.z);break;case t.length-1:m.normalize(),c.push(m.x,m.y,m.z);break;default:y=t[_+1].x-t[_].x,x=t[_+1].y-t[_].y,d.x=x*1,d.y=-y,d.z=x*0,p.copy(d),d.x+=m.x,d.y+=m.y,d.z+=m.z,d.normalize(),c.push(d.x,d.y,d.z),m.copy(p)}for(let _=0;_<=e;_++){let E=n+_*h*i,b=Math.sin(E),w=Math.cos(E);for(let A=0;A<=t.length-1;A++){u.x=t[A].x*b,u.y=t[A].y,u.z=t[A].x*w,a.push(u.x,u.y,u.z),f.x=_/e,f.y=A/(t.length-1),l.push(f.x,f.y);let L=c[3*A+0]*b,D=c[3*A+1],S=c[3*A+0]*w;o.push(L,D,S)}}for(let _=0;_<e;_++)for(let E=0;E<t.length-1;E++){let b=E+_*t.length,w=b,A=b+t.length,L=b+t.length+1,D=b+1;r.push(w,A,D),r.push(L,D,A)}this.setIndex(r),this.setAttribute("position",new nt(a,3)),this.setAttribute("uv",new nt(l,2)),this.setAttribute("normal",new nt(o,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.points,t.segments,t.phiStart,t.phiLength)}};var ut=class s extends bt{constructor(t=1,e=32,n=16,i=0,r=Math.PI*2,a=0,l=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:i,phiLength:r,thetaStart:a,thetaLength:l},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(a+l,Math.PI),o=0,h=[],u=new M,f=new M,d=[],p=[],m=[],y=[];for(let x=0;x<=n;x++){let _=[],E=x/n,b=a+E*l,w=t*Math.cos(b),A=Math.sqrt(t*t-w*w),L=0;x===0&&a===0?L=.5/e:x===n&&c===Math.PI&&(L=-.5/e);for(let D=0;D<=e;D++){let S=D/e,I=i+S*r;u.x=-A*Math.cos(I),u.y=w,u.z=A*Math.sin(I),p.push(u.x,u.y,u.z),f.copy(u).normalize(),m.push(f.x,f.y,f.z),y.push(S+L,1-E),_.push(o++)}h.push(_)}for(let x=0;x<n;x++)for(let _=0;_<e;_++){let E=h[x][_+1],b=h[x][_],w=h[x+1][_],A=h[x+1][_+1];(x!==0||a>0)&&d.push(E,b,A),(x!==n-1||c<Math.PI)&&d.push(b,w,A)}this.setIndex(d),this.setAttribute("position",new nt(p,3)),this.setAttribute("normal",new nt(m,3)),this.setAttribute("uv",new nt(y,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var H=class s extends bt{constructor(t=1,e=.4,n=12,i=48,r=Math.PI*2,a=0,l=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:i,arc:r,thetaStart:a,thetaLength:l},n=Math.floor(n),i=Math.floor(i);let c=[],o=[],h=[],u=[],f=new M,d=new M,p=new M;for(let m=0;m<=n;m++){let y=a+m/n*l;for(let x=0;x<=i;x++){let _=x/i*r;d.x=(t+e*Math.cos(y))*Math.cos(_),d.y=(t+e*Math.cos(y))*Math.sin(_),d.z=e*Math.sin(y),o.push(d.x,d.y,d.z),f.x=t*Math.cos(_),f.y=t*Math.sin(_),p.subVectors(d,f).normalize(),h.push(p.x,p.y,p.z),u.push(x/i),u.push(m/n)}}for(let m=1;m<=n;m++)for(let y=1;y<=i;y++){let x=(i+1)*m+y-1,_=(i+1)*(m-1)+y-1,E=(i+1)*(m-1)+y,b=(i+1)*m+y;c.push(x,_,b),c.push(_,E,b)}this.setIndex(c),this.setAttribute("position",new nt(o,3)),this.setAttribute("normal",new nt(h,3)),this.setAttribute("uv",new nt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};function bs(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(ls(i))i.isRenderTargetTexture?(ht("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(ls(i[0])){let r=[];for(let a=0,l=i.length;a<l;a++)r[a]=i[a].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function wt(s){let t={};for(let e=0;e<s.length;e++){let n=bs(s[e]);for(let i in n)t[i]=n[i]}return t}function ls(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function De(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function ln(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var ce=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<i)){for(let l=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===l)break;if(r=i,i=e[++n],t<i)break t}a=e.length;break e}if(!(t>=r)){let l=e[1];t<l&&(n=2,r=l);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(i=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let l=n+a>>>1;t<e[l]?a=l:n=l+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let a=0;a!==i;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},_n=class extends ce{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ai,endingEnd:ai}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,a=t+1,l=i[r],c=i[a];if(l===void 0)switch(this.getSettings_().endingStart){case oi:r=t,l=2*e-n;break;case li:r=i.length-2,l=e+i[r]-i[r+1];break;default:r=t,l=n}if(c===void 0)switch(this.getSettings_().endingEnd){case oi:a=t,c=2*n-e;break;case li:a=1,c=n+i[1]-i[0];break;default:a=t-1,c=e}let o=(n-e)*.5,h=this.valueSize;this._weightPrev=o/(e-l),this._weightNext=o/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),m=p*p,y=m*p,x=-f*y+2*f*m-f*p,_=(1+f)*y+(-1.5-2*f)*m+(-.5+f)*p+1,E=(-1-d)*y+(1.5+d)*m+.5*p,b=d*y-d*m;for(let w=0;w!==l;++w)r[w]=x*a[h+w]+_*a[o+w]+E*a[c+w]+b*a[u+w];return r}},Mn=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=(n-e)/(i-e),u=1-h;for(let f=0;f!==l;++f)r[f]=a[o+f]*u+a[c+f]*h;return r}},Sn=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},bn=class extends ce{interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=t*l,o=c-l,h=this.inTangents,u=this.outTangents;if(!h||!u){let p=(n-e)/(i-e),m=1-p;for(let y=0;y!==l;++y)r[y]=a[o+y]*m+a[c+y]*p;return r}let f=l*2,d=t-1;for(let p=0;p!==l;++p){let m=a[o+p],y=a[c+p],x=d*f+p*2,_=u[x],E=u[x+1],b=t*f+p*2,w=h[b],A=h[b+1],L=Gr(n,e,_,w,i);r[p]=ws(L,m,E,A,y)}return r}};function ws(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function kr(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function Gr(s,t,e,n,i){let r=(s-t)/(i-t);for(let a=0;a<8;a++){let l=ws(r,t,e,n,i)-s;if(Math.abs(l)<1e-10)break;let c=kr(r,t,e,n,i);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-l/c))}return r}var Ct=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=De(e,this.TimeBufferType),this.values=De(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:De(t.times,Array),values:De(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),ln(t.settings)&&(n.settings={inTangents:De(t.settings.inTangents,Array),outTangents:De(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Sn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Mn(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new _n(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new bn(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case qe:e=this.InterpolantFactoryMethodDiscrete;break;case fn:e=this.InterpolantFactoryMethodLinear;break;case cn:e=this.InterpolantFactoryMethodSmooth;break;case ri:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return ht("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return qe;case this.InterpolantFactoryMethodLinear:return fn;case this.InterpolantFactoryMethodSmooth:return cn;case this.InterpolantFactoryMethodBezier:return ri}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;ln(this.settings)&&(cs(this.settings.inTangents,t),cs(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;ln(this.settings)&&(hs(this.settings.inTangents,t),hs(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,a=i-1;for(;r!==i&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==i){r>=a&&(a=Math.max(a,1),r=a-1);let l=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*l,a*l)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&($("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&($("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let l=0;l!==r;l++){let c=n[l];if(typeof c=="number"&&isNaN(c)){$("KeyframeTrack: Time is not a valid number.",this,l,c),t=!1;break}if(a!==null&&a>c){$("KeyframeTrack: Out of order keys.",this,l,c,a),t=!1;break}a=c}if(i!==void 0&&Sr(i))for(let l=0,c=i.length;l!==c;++l){let o=i[l];if(isNaN(o)){$("KeyframeTrack: Value is not a valid number.",this,l,o),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===cn,r=t.length-1,a=1;for(let l=1;l<r;++l){let c=!1,o=t[l],h=t[l+1];if(o!==h&&(l!==1||o!==t[0]))if(i)c=!0;else{let u=l*n,f=u-n,d=u+n;for(let p=0;p!==n;++p){let m=e[u+p];if(m!==e[f+p]||m!==e[d+p]){c=!0;break}}}if(c){if(l!==a){t[a]=t[l];let u=l*n,f=a*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++a}}if(r>0){t[a]=t[r];for(let l=r*n,c=a*n,o=0;o!==n;++o)e[c+o]=e[l+o];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,ln(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function cs(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function hs(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Ct.prototype.ValueTypeName="";Ct.prototype.TimeBufferType=Float32Array;Ct.prototype.ValueBufferType=Float32Array;Ct.prototype.DefaultInterpolation=fn;var he=class extends Ct{constructor(t,e,n){super(t,e,n)}};he.prototype.ValueTypeName="bool";he.prototype.ValueBufferType=Array;he.prototype.DefaultInterpolation=qe;he.prototype.InterpolantFactoryMethodLinear=void 0;he.prototype.InterpolantFactoryMethodSmooth=void 0;var wn=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};wn.prototype.ValueTypeName="color";var Tn=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};Tn.prototype.ValueTypeName="number";var En=class extends ce{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=(n-e)/(i-e),o=t*l;for(let h=o+l;o!==h;o+=4)Vt.slerpFlat(r,0,a,o-l,a,o,c);return r}},Ze=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new En(this.times,this.values,this.getValueSize(),t)}};Ze.prototype.ValueTypeName="quaternion";Ze.prototype.InterpolantFactoryMethodSmooth=void 0;var ue=class extends Ct{constructor(t,e,n){super(t,e,n)}};ue.prototype.ValueTypeName="string";ue.prototype.ValueBufferType=Array;ue.prototype.DefaultInterpolation=qe;ue.prototype.InterpolantFactoryMethodLinear=void 0;ue.prototype.InterpolantFactoryMethodSmooth=void 0;var An=class extends Ct{constructor(t,e,n,i){super(t,e,n,i)}};An.prototype.ValueTypeName="vector";var Rn=class{constructor(t,e,n){let i=this,r=!1,a=0,l=0,c,o=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){l++,r===!1&&i.onStart!==void 0&&i.onStart(h,a,l),r=!0},this.itemEnd=function(h){a++,i.onProgress!==void 0&&i.onProgress(h,a,l),a===l&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return o.push(h,u),this},this.removeHandler=function(h){let u=o.indexOf(h);return u!==-1&&o.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=o.length;u<f;u+=2){let d=o[u],p=o[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Ts=new Rn,Cn=class{constructor(t){this.manager=t!==void 0?t:Ts,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Cn.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ri="\\[\\]\\.:\\/",Vr=new RegExp("["+Ri+"]","g"),Ci="[^"+Ri+"]",Hr="[^"+Ri.replace("\\.","")+"]",Wr=/((?:WC+[\/:])*)/.source.replace("WC",Ci),Xr=/(WCOD+)?/.source.replace("WCOD",Hr),qr=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ci),Yr=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ci),Zr=new RegExp("^"+Wr+Xr+qr+Yr+"$"),Jr=["material","materials","bones","map"],pi=class{constructor(t,e,n){let i=n||Y.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},Y=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Vr,"")}static parseTrackName(t){let e=Zr.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Jr.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let l=r[a];if(l.name===e||l.uuid===e)return l;let c=n(l.children);if(c)return c}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){ht("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let o=e.objectIndex;switch(n){case"materials":if(!t.material){$("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){$("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){$("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===o){o=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){$("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){$("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){$("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(o!==void 0){if(t[o]===void 0){$("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[o]}}let a=t[i];if(a===void 0){let o=e.nodeName;$("PropertyBinding: Trying to update property for track: "+o+"."+i+" but it wasn't found.",t);return}let l=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?l=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(l=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){$("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){$("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][l]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Y.Composite=pi;Y.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Y.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Y.prototype.GetterByBindingType=[Y.prototype._getValue_direct,Y.prototype._getValue_array,Y.prototype._getValue_arrayElement,Y.prototype._getValue_toArray];Y.prototype.SetterByBindingTypeAndVersioning=[[Y.prototype._setValue_direct,Y.prototype._setValue_direct_setNeedsUpdate,Y.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_array,Y.prototype._setValue_array_setNeedsUpdate,Y.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_arrayElement,Y.prototype._setValue_arrayElement_setNeedsUpdate,Y.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Y.prototype._setValue_fromArray,Y.prototype._setValue_fromArray_setNeedsUpdate,Y.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var bc=new Float32Array(1);var mi=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?ht("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var ia=`#ifdef USE_ALPHAHASH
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
#endif`,wa=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ta=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Ea=`#define PI 3.141592653589793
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
#endif`,Pa=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ia=`#ifdef USE_EMISSIVEMAP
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,ja=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Qa=`varying vec3 vViewPosition;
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
#endif`,wo=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,To=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Eo=`#ifdef USE_NORMALMAP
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
#endif`,Po=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Io=`#ifdef OPAQUE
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,jo=`#ifdef USE_TRANSMISSION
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
#endif`,Qo=`#ifdef USE_TRANSMISSION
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
}`,wl=`#define NORMAL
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
}`,Tl=`#define PHONG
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
}`,El=`#define PHONG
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
}`,Pl=`#define TOON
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
}`,Il=`uniform float size;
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
}`,G={alphahash_fragment:ia,alphahash_pars_fragment:sa,alphamap_fragment:ra,alphamap_pars_fragment:aa,alphatest_fragment:oa,alphatest_pars_fragment:la,aomap_fragment:ca,aomap_pars_fragment:ha,batching_pars_vertex:ua,batching_vertex:fa,begin_vertex:da,beginnormal_vertex:pa,bsdfs:ma,iridescence_fragment:ga,bumpmap_pars_fragment:xa,clipping_planes_fragment:va,clipping_planes_pars_fragment:ya,clipping_planes_pars_vertex:_a,clipping_planes_vertex:Ma,color_fragment:Sa,color_pars_fragment:ba,color_pars_vertex:wa,color_vertex:Ta,common:Ea,defaultnormal_vertex:Aa,displacementmap_pars_vertex:Ra,displacementmap_vertex:Ca,emissivemap_fragment:Pa,emissivemap_pars_fragment:Ia,colorspace_fragment:La,colorspace_pars_fragment:Da,envmap_fragment:Na,envmap_common_pars_fragment:Ua,envmap_pars_fragment:Fa,envmap_pars_vertex:Oa,envmap_physical_pars_fragment:Za,envmap_vertex:Ba,fog_vertex:za,fog_pars_vertex:ka,fog_fragment:Ga,fog_pars_fragment:Va,gradientmap_pars_fragment:Ha,lightmap_pars_fragment:Wa,lights_lambert_fragment:Xa,lights_lambert_pars_fragment:qa,lights_pars_begin:Ya,lights_toon_fragment:Ja,lights_toon_pars_fragment:Ka,lights_phong_fragment:ja,lights_phong_pars_fragment:Qa,lights_physical_fragment:$a,lights_physical_pars_fragment:to,lights_fragment_begin:eo,lights_fragment_maps:no,lights_fragment_end:io,lightprobes_pars_fragment:so,logdepthbuf_fragment:ro,logdepthbuf_pars_fragment:ao,logdepthbuf_pars_vertex:oo,logdepthbuf_vertex:lo,map_fragment:co,map_pars_fragment:ho,map_particle_fragment:uo,map_particle_pars_fragment:fo,metalnessmap_fragment:po,metalnessmap_pars_fragment:mo,morphinstance_vertex:go,morphcolor_vertex:xo,morphnormal_vertex:vo,morphtarget_pars_vertex:yo,morphtarget_vertex:_o,normal_fragment_begin:Mo,normal_fragment_maps:So,normal_pars_fragment:bo,normal_pars_vertex:wo,normal_vertex:To,normalmap_pars_fragment:Eo,clearcoat_normal_fragment_begin:Ao,clearcoat_normal_fragment_maps:Ro,clearcoat_pars_fragment:Co,iridescence_pars_fragment:Po,opaque_fragment:Io,packing:Lo,premultiplied_alpha_fragment:Do,project_vertex:No,dithering_fragment:Uo,dithering_pars_fragment:Fo,roughnessmap_fragment:Oo,roughnessmap_pars_fragment:Bo,shadowmap_pars_fragment:zo,shadowmap_pars_vertex:ko,shadowmap_vertex:Go,shadowmask_pars_fragment:Vo,skinbase_vertex:Ho,skinning_pars_vertex:Wo,skinning_vertex:Xo,skinnormal_vertex:qo,specularmap_fragment:Yo,specularmap_pars_fragment:Zo,tonemapping_fragment:Jo,tonemapping_pars_fragment:Ko,transmission_fragment:jo,transmission_pars_fragment:Qo,uv_pars_fragment:$o,uv_pars_vertex:tl,uv_vertex:el,worldpos_vertex:nl,background_vert:il,background_frag:sl,backgroundCube_vert:rl,backgroundCube_frag:al,cube_vert:ol,cube_frag:ll,depth_vert:cl,depth_frag:hl,distance_vert:ul,distance_frag:fl,equirect_vert:dl,equirect_frag:pl,linedashed_vert:ml,linedashed_frag:gl,meshbasic_vert:xl,meshbasic_frag:vl,meshlambert_vert:yl,meshlambert_frag:_l,meshmatcap_vert:Ml,meshmatcap_frag:Sl,meshnormal_vert:bl,meshnormal_frag:wl,meshphong_vert:Tl,meshphong_frag:El,meshphysical_vert:Al,meshphysical_frag:Rl,meshtoon_vert:Cl,meshtoon_frag:Pl,points_vert:Il,points_frag:Ll,shadow_vert:Dl,shadow_frag:Nl,sprite_vert:Ul,sprite_frag:Fl},C={common:{diffuse:{value:new rt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new O},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new O}},envmap:{envMap:{value:null},envMapRotation:{value:new O},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new O}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new O}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new O},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new O},normalScale:{value:new Z(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new O},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new O}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new O}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new O}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new rt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new rt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0},uvTransform:{value:new O}},sprite:{diffuse:{value:new rt(16777215)},opacity:{value:1},center:{value:new Z(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new O},alphaMap:{value:null},alphaMapTransform:{value:new O},alphaTest:{value:0}}},Es={basic:{uniforms:wt([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.fog]),vertexShader:G.meshbasic_vert,fragmentShader:G.meshbasic_frag},lambert:{uniforms:wt([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.fog,C.lights,{emissive:{value:new rt(0)},envMapIntensity:{value:1}}]),vertexShader:G.meshlambert_vert,fragmentShader:G.meshlambert_frag},phong:{uniforms:wt([C.common,C.specularmap,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.fog,C.lights,{emissive:{value:new rt(0)},specular:{value:new rt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:G.meshphong_vert,fragmentShader:G.meshphong_frag},standard:{uniforms:wt([C.common,C.envmap,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.roughnessmap,C.metalnessmap,C.fog,C.lights,{emissive:{value:new rt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag},toon:{uniforms:wt([C.common,C.aomap,C.lightmap,C.emissivemap,C.bumpmap,C.normalmap,C.displacementmap,C.gradientmap,C.fog,C.lights,{emissive:{value:new rt(0)}}]),vertexShader:G.meshtoon_vert,fragmentShader:G.meshtoon_frag},matcap:{uniforms:wt([C.common,C.bumpmap,C.normalmap,C.displacementmap,C.fog,{matcap:{value:null}}]),vertexShader:G.meshmatcap_vert,fragmentShader:G.meshmatcap_frag},points:{uniforms:wt([C.points,C.fog]),vertexShader:G.points_vert,fragmentShader:G.points_frag},dashed:{uniforms:wt([C.common,C.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:G.linedashed_vert,fragmentShader:G.linedashed_frag},depth:{uniforms:wt([C.common,C.displacementmap]),vertexShader:G.depth_vert,fragmentShader:G.depth_frag},normal:{uniforms:wt([C.common,C.bumpmap,C.normalmap,C.displacementmap,{opacity:{value:1}}]),vertexShader:G.meshnormal_vert,fragmentShader:G.meshnormal_frag},sprite:{uniforms:wt([C.sprite,C.fog]),vertexShader:G.sprite_vert,fragmentShader:G.sprite_frag},background:{uniforms:{uvTransform:{value:new O},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:G.background_vert,fragmentShader:G.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new O}},vertexShader:G.backgroundCube_vert,fragmentShader:G.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:G.cube_vert,fragmentShader:G.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:G.equirect_vert,fragmentShader:G.equirect_frag},distance:{uniforms:wt([C.common,C.displacementmap,{referencePosition:{value:new M},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:G.distance_vert,fragmentShader:G.distance_frag},shadow:{uniforms:wt([C.lights,C.fog,{color:{value:new rt(0)},opacity:{value:1}}]),vertexShader:G.shadow_vert,fragmentShader:G.shadow_frag}};Es.physical={uniforms:wt([Es.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new O},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new O},clearcoatNormalScale:{value:new Z(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new O},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new O},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new O},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new O},sheen:{value:0},sheenColor:{value:new rt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new O},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new O},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new O},transmissionSamplerSize:{value:new Z},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new O},attenuationDistance:{value:0},attenuationColor:{value:new rt(0)},specularColor:{value:new rt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new O},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new O},anisotropyVector:{value:new Z},anisotropyMap:{value:null},anisotropyMapTransform:{value:new O}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag};var Ol=new O;Ol.set(-1,0,0,0,1,0,0,0,1);var Gm={[gi]:"LINEAR_TONE_MAPPING",[xi]:"REINHARD_TONE_MAPPING",[vi]:"CINEON_TONE_MAPPING",[yi]:"ACES_FILMIC_TONE_MAPPING",[Mi]:"AGX_TONE_MAPPING",[Si]:"NEUTRAL_TONE_MAPPING",[_i]:"CUSTOM_TONE_MAPPING"};var Vm=new Float32Array(16),Hm=new Float32Array(9),Wm=new Float32Array(4);var Xm={[gi]:"Linear",[xi]:"Reinhard",[vi]:"Cineon",[yi]:"ACESFilmic",[Mi]:"AgX",[Si]:"Neutral",[_i]:"Custom"};var qm={[us]:"SHADOWMAP_TYPE_PCF",[fs]:"SHADOWMAP_TYPE_VSM"};var Ym={[gs]:"ENVMAP_MODE_REFRACTION"};var Zm={[ds]:"ENVMAP_BLENDING_MULTIPLY",[ps]:"ENVMAP_BLENDING_MIX",[ms]:"ENVMAP_BLENDING_ADD"};var Bl=new O;Bl.set(-1,0,0,0,1,0,0,0,1);var Jm=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var Ut=Uint8Array,Fe=Uint16Array,zl=Int32Array,As=new Ut([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Rs=new Ut([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),kl=new Ut([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Cs=function(s,t){for(var e=new Fe(31),n=0;n<31;++n)e[n]=t+=1<<s[n-1];for(var i=new zl(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)i[r]=r-e[n]<<5|n;return{b:e,r:i}},Ps=Cs(As,2),Is=Ps.b,Gl=Ps.r;Is[28]=258,Gl[258]=28;var Ls=Cs(Rs,0),Vl=Ls.b,jm=Ls.r,Li=new Fe(32768);for(W=0;W<32768;++W)jt=(W&43690)>>1|(W&21845)<<1,jt=(jt&52428)>>2|(jt&13107)<<2,jt=(jt&61680)>>4|(jt&3855)<<4,Li[W]=((jt&65280)>>8|(jt&255)<<8)>>1;var jt,W,Je=(function(s,t,e){for(var n=s.length,i=0,r=new Fe(t);i<n;++i)s[i]&&++r[s[i]-1];var a=new Fe(t);for(i=1;i<t;++i)a[i]=a[i-1]+r[i-1]<<1;var l;if(e){l=new Fe(1<<t);var c=15-t;for(i=0;i<n;++i)if(s[i])for(var o=i<<4|s[i],h=t-s[i],u=a[s[i]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)l[Li[u]>>c]=o}else for(l=new Fe(n),i=0;i<n;++i)s[i]&&(l[i]=Li[a[s[i]-1]++]>>15-s[i]);return l}),Ke=new Ut(288);for(W=0;W<144;++W)Ke[W]=8;var W;for(W=144;W<256;++W)Ke[W]=9;var W;for(W=256;W<280;++W)Ke[W]=7;var W;for(W=280;W<288;++W)Ke[W]=8;var W,Ds=new Ut(32);for(W=0;W<32;++W)Ds[W]=5;var W;var Hl=Je(Ke,9,1);var Wl=Je(Ds,5,1),Pi=function(s){for(var t=s[0],e=1;e<s.length;++e)s[e]>t&&(t=s[e]);return t},Ht=function(s,t,e){var n=t/8|0;return(s[n]|s[n+1]<<8)>>(t&7)&e},Ii=function(s,t){var e=t/8|0;return(s[e]|s[e+1]<<8|s[e+2]<<16)>>(t&7)},Xl=function(s){return(s+7)/8|0},ql=function(s,t,e){return(t==null||t<0)&&(t=0),(e==null||e>s.length)&&(e=s.length),new Ut(s.subarray(t,e))};var Yl=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Qt=function(s,t,e){var n=new Error(t||Yl[s]);if(n.code=s,Error.captureStackTrace&&Error.captureStackTrace(n,Qt),!e)throw n;return n},Zl=function(s,t,e,n){var i=s.length,r=n?n.length:0;if(!i||t.f&&!t.l)return e||new Ut(0);var a=!e,l=a||t.i!=2,c=t.i;a&&(e=new Ut(i*3));var o=function(Zi){var Ji=e.length;if(Zi>Ji){var Ki=new Ut(Math.max(Ji*2,Zi));Ki.set(e),e=Ki}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,p=t.d,m=t.m,y=t.n,x=i*8;do{if(!d){h=Ht(s,u,1);var _=Ht(s,u+1,3);if(u+=3,_)if(_==1)d=Hl,p=Wl,m=9,y=5;else if(_==2){var A=Ht(s,u,31)+257,L=Ht(s,u+10,15)+4,D=A+Ht(s,u+5,31)+1;u+=14;for(var S=new Ut(D),I=new Ut(19),U=0;U<L;++U)I[kl[U]]=Ht(s,u+U*3,7);u+=L*3;for(var F=Pi(I),V=(1<<F)-1,X=Je(I,F,1),U=0;U<D;){var z=X[Ht(s,u,V)];u+=z&15;var E=z>>4;if(E<16)S[U++]=E;else{var at=0,It=0;for(E==16?(It=3+Ht(s,u,3),u+=2,at=S[U-1]):E==17?(It=3+Ht(s,u,7),u+=3):E==18&&(It=11+Ht(s,u,127),u+=7);It--;)S[U++]=at}}var Bt=S.subarray(0,A),q=S.subarray(A);m=Pi(Bt),y=Pi(q),d=Je(Bt,m,1),p=Je(q,y,1)}else Qt(1);else{var E=Xl(u)+4,b=s[E-4]|s[E-3]<<8,w=E+b;if(w>i){c&&Qt(0);break}l&&o(f+b),e.set(s.subarray(E,w),f),t.b=f+=b,t.p=u=w*8,t.f=h;continue}if(u>x){c&&Qt(0);break}}l&&o(f+131072);for(var lt=(1<<m)-1,St=(1<<y)-1,Xt=u;;Xt=u){var at=d[Ii(s,u)&lt],zt=at>>4;if(u+=at&15,u>x){c&&Qt(0);break}if(at||Qt(2),zt<256)e[f++]=zt;else if(zt==256){Xt=u,d=null;break}else{var $e=zt-254;if(zt>264){var U=zt-257,ee=As[U];$e=Ht(s,u,(1<<ee)-1)+Is[U],u+=ee}var On=p[Ii(s,u)&St],Bn=On>>4;On||Qt(3),u+=On&15;var q=Vl[Bn];if(Bn>3){var ee=Rs[Bn];q+=Ii(s,u)&(1<<ee)-1,u+=ee}if(u>x){c&&Qt(0);break}l&&o(f+131072);var qi=f+$e;if(f<q){var Yi=r-q,_r=Math.min(q,qi);for(Yi+f<0&&Qt(3);f<_r;++f)e[f]=n[Yi+f]}for(;f<qi;++f)e[f]=e[f-q]}}t.l=d,t.p=Xt,t.b=f,t.f=h,d&&(h=1,t.m=m,t.d=p,t.n=y)}while(!h);return f!=e.length&&a?ql(e,0,f):e.subarray(0,f)};var Jl=new Ut(0);function Ns(s,t){return Zl(s,{i:2},t&&t.out,t&&t.dictionary)}var Kl=typeof TextDecoder<"u"&&new TextDecoder,jl=0;try{Kl.decode(Jl,{stream:!0}),jl=1}catch{}var Ql=s=>Uint8Array.fromBase64?.(s)??Uint8Array.from(atob(s),t=>t.charCodeAt(0)),$l=(s,t)=>new WebAssembly.Module(Ns(Ql(globalThis.AGER_PLAIN?.[t]??s))),Us=(s,t,e)=>new WebAssembly.Instance($l(s,t),e).exports;var Fs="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";var tc,Oe=()=>tc??=Us(Fs,"street");var g=(s,t,e,n,i,r,a)=>({a:s,b:[t[0]-s[0],t[1]-s[1],t[2]-s[2]],ra:e,rb:n,bone:i,dye:r,k:.05,...a}),v=(s,t,e,n,i)=>({c:s,r:t,bone:e,dye:n,k:.05,...i}),J=(s,t,e=1e9)=>({ripples:[{deep:s,from:e,waves:t.map(n=>[0,1,2,3,4].map(i=>n[i]??0))}]}),qt=(s,t)=>({ripples:[],lean:[t,s]}),fe=(...s)=>({ripples:s.flatMap(t=>t.ripples),lean:s.find(t=>t.lean)?.lean}),je=new rt,Os={ripples:[]},Bs=21,zs=3,ks=5,Gs=.09,Vs=(s,t)=>new et(t>65535?Uint32Array.from(s):Uint16Array.from(s),1);function B(s,t,e=Gs){let n=Gs/e,i=p=>p.map(m=>m*n),r=Oe(),a=s.reduce((p,{fold:m=Os})=>m.ripples.reduce((y,x)=>y+zs+ks*x.waves.length,p+Bs),0),l=r.clay_input(a),c=new Float32Array(r.memory.buffer,l,a),o=0;for(let p of s){let{ripples:m,lean:[y,x]=[0,0]}=p.fold??Os;je.set(p.dye[0]),c.set(p.r?[1,...i([...p.c,...p.r]),0,0]:[0,...i([...p.a,...p.b,p.ra,p.rb])],o),c.set([p.r?1:p.flat??1,(p.hem??-1e9)*n,p.k*n,y,x*n,p.bone,je.r,je.g,je.b,p.dye[1]??0,.2,m.length],o+9),o+=Bs;for(let{deep:_,from:E,waves:b}of m){c.set([_*n,E*n,b.length],o),o+=zs;for(let[w,A,L,D,S]of b)c.set([w/n,A/n,L/n,D,S],o),o+=ks}}let h=r.clay(s.length,t*n),u=(p,m)=>new Float32Array(r.memory.buffer,r.clay_part(p),h*m).slice(),f=u(0,3),d=u(3,3);if(n!==1){for(let p=0;p<f.length;p++)f[p]/=n;for(let p=2;p<d.length;p+=3)d[p]=.5*(2*d[p])**(1/n)}return Di(f,u(1,3),u(2,4),d,Vs(new Uint32Array(r.memory.buffer,r.clay_faces(),r.clay_corners()),h))}function Di(s,t,e,n,i){let r=new bt;return r.setAttribute("position",new et(s,3)),r.setAttribute("normal",new et(t,3)),r.setAttribute("dye",new et(e,4)),r.setAttribute("tie",new et(n,3)),r.setIndex(i),r}function P(s,t,e,n){n&&s.applyMatrix4(n);let{position:i,normal:r}=s.attributes,a=i.count,{r:l,g:c,b:o}=je.set(e[0]),h=[l,c,o,e[1]??0],u=new Float32Array(a*4),f=new Float32Array(a*3);for(let d=0;d<a;d++)u.set(h,d*4),f[d*3]=f[d*3+1]=t;return Di(i.array,r.array,u,f,s.index?.clone()??Vs({length:a,[Symbol.iterator]:()=>Array(a).keys()},a))}function K(...s){let t=(l,c)=>{let o=new Float32Array(s.reduce((u,f)=>u+f.attributes[l].count,0)*c),h=0;for(let u of s)o.set(u.attributes[l].array,h),h+=u.attributes[l].array.length;return o},e=s.reduce((l,c)=>l+c.attributes.position.count,0),n=new(e>65535?Uint32Array:Uint16Array)(s.reduce((l,c)=>l+c.index.count,0)),i=0,r=0;for(let l of s){for(let c of l.index.array)n[r++]=c+i;i+=l.attributes.position.count}let a=Di(t("position",3),t("normal",3),t("dye",4),t("tie",3),new et(n,1));for(let l of s)l.dispose();return a}var R=(s,t,e,n=0,i=0,r=0,a=1,l=a,c=a)=>new dt().compose(new M(s,t,e),new Vt().setFromEuler(new ae(n,i,r)),new M(a,l,c)),ec=[0,0,0],Ln=class{constructor(t){this.bones=t,this.at=t.map(()=>new dt),this.turn=new dt,this.euler=new ae,this.back=new dt}write(t,e,n){this.bones.forEach(([i,[r,a,l],c=0],o)=>{let h=this.at[o],u=t[o]??ec,f=o?this.bones[i][2]??0:0;u.isQuaternion?h.makeRotationFromQuaternion(u):h.makeRotationFromEuler(this.euler.set(...u)),c&&h.multiply(this.turn.makeRotationZ(-c)),f&&h.premultiply(this.turn.makeRotationZ(f)),h.setPosition(r+(o?0:t.move?.[0]??0),a+(o?0:t.move?.[1]??0),l+(o?0:t.move?.[2]??0)),h.multiply(this.back.makeTranslation(-r,-a,-l)),t.fixed?.[o]?h.copy(t.fixed[o]):o&&h.premultiply(this.at[i]);let d=h.elements;for(let p=0;p<3;p++)for(let m=0;m<4;m++)e[n+(o*3+p)*4+m]=d[m*4+p]})}};var nc=Math.PI*2,T=(s,t=0)=>Math.sin((s+t)*nc),Mt="#5a3420",Be="#6b6a66",Tt="#a07f4c",ic="#6d1f18";function ki(s=.036){let t=["#ffffff",1],e=["#ffffff",2],n=["#3a3029",0],i=["#ffffff",3],r=["#8a7a72",1],a=[1,-1].flatMap(c=>{let o=c>0?3:6,h=c>0?9:12,u=c*.13;return[g([u*.95,1.12,.44],[u*1.05,.84,.5],.15,.1,o,t,{k:.1}),g([u,.84,.5],[u,.57,.505],.085,.056,o,t),v([u,.56,.51],[.052,.062,.056],o+1,t),g([u,.54,.505],[u,.25,.5],.038,.034,o+1,t),v([u,.22,.5],[.043,.048,.047],o+1,i),g([u,.2,.505],[u,.1,.55],.034,.04,o+2,i,{k:.03}),g([u,.085,.555],[u,.03,.575],.042,.056,o+2,n,{k:.012,hem:.005}),v([u*.95,1.08,-.5],[.15,.26,.24],h,t,{k:.12}),g([u*1.08,.92,-.47],[u*1.08,.6,-.61],.13,.06,h,t,{k:.08}),v([u*1.08,.57,-.63],[.045,.06,.062],h+1,t),g([u*1.08,.54,-.62],[u*1.08,.25,-.6],.042,.036,h+1,t),v([u*1.08,.22,-.6],[.044,.048,.048],h+1,i),g([u*1.08,.2,-.595],[u*1.08,.1,-.55],.035,.04,h+2,i,{k:.03}),g([u*1.08,.085,-.545],[u*1.08,.03,-.525],.042,.055,h+2,n,{k:.012,hem:.005})]}),l=J(.012,[[0,70]]);return K(B([v([0,1.09,.1],[.25,.285,.5],0,t,{k:.1}),v([0,1.15,-.26],[.225,.225,.34],0,t,{k:.1}),v([0,1.12,.4],[.235,.3,.28],0,t,{k:.12}),v([0,1.02,.56],[.17,.19,.16],0,t,{k:.12}),v([0,1.16,-.48],[.255,.275,.32],0,t,{k:.12}),g([0,1.38,.36],[0,1.26,-.04],.06,.1,0,t,{k:.1}),g([0,1.26,-.04],[0,1.3,-.46],.1,.12,0,t,{k:.1}),g([0,1.16,.56],[0,1.62,.9],.2,.105,1,t,{k:.14,flat:.72}),g([0,1.34,.5],[0,1.7,.88],.11,.06,1,t,{k:.1,flat:.7}),g([0,1.44,.5],[0,1.8,.92],.055,.045,1,e,{k:.03,flat:.5,fold:l}),g([0,1.8,.95],[0,1.76,1.05],.035,.02,2,e,{k:.025}),v([0,1.66,1],[.092,.125,.13],2,t,{k:.08}),g([0,1.64,1.03],[0,1.41,1.27],.088,.054,2,t,{k:.06,flat:.82}),v([0,1.39,1.29],[.05,.055,.058],2,r,{k:.04}),...[1,-1].flatMap(c=>[g([c*.055,1.76,.95],[c*.068,1.86,.965],.03,.008,2,t,{k:.02}),v([c*.075,1.65,1.065],[.014,.017,.02],2,["#120c08",0],{k:.008}),v([c*.03,1.4,1.33],[.012,.014,.01],2,["#2a1d18",0],{k:.01})]),g([0,1.26,-.76],[0,1.1,-.93],.055,.06,15,e,{k:.04}),g([0,1.1,-.93],[0,.78,-.94],.062,.018,15,e,{k:.04,fold:J(.008,[[90,30]])}),...a],s),P(new H(.2,.018,5,22),0,[Mt],R(0,1.17,.52,.62,0,0,1.12,1.5,1.4)),P(new H(.278,.014,5,26),0,[Mt],R(0,1.1,.24,0,0,0,1,1.1,1.6)),P(new H(.082,.009,4,14),2,[Mt],R(0,1.545,1.13,-.78,0,0,.95,1.08,1)),P(new H(.104,.009,4,14),2,[Mt],R(0,1.69,1,-.45,0,0,.92,1.22,1)),P(new ut(.026,8,6),0,[Tt],R(0,1.02,.73,0,0,0,1,1,.5)))}function Gi(s=.045){let t=["#ffffff",1],e=["#ffffff",2],n=["#e8dcc0",0],i=["#2e2620",0],r=["#5b4a40",0];return B([v([0,1.02,.06],[.31,.33,.56],0,t,{k:.12}),v([0,1.08,-.34],[.28,.29,.4],0,t,{k:.12}),v([0,1.1,.44],[.27,.32,.3],0,e,{k:.14}),v([0,1.36,.36],[.13,.12,.26],0,e,{k:.14}),v([0,.82,-.02],[.27,.2,.46],0,t,{k:.1}),g([0,1.18,.6],[0,1.34,.96],.2,.13,1,e,{k:.14,flat:.75}),g([0,.98,.66],[0,1.14,.96],.07,.05,1,e,{k:.1,flat:.4}),v([0,1.4,1.02],[.125,.13,.15],2,e,{k:.07}),g([0,1.37,1.06],[0,1.16,1.32],.11,.075,2,t,{k:.06}),v([0,1.13,1.35],[.082,.066,.06],2,r,{k:.03}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.16;return[g([a*.09,1.5,1],[a*.27,1.58,1.04],.034,.026,2,n,{k:.02}),g([a*.27,1.58,1.04],[a*.35,1.78,1.12],.026,.008,2,n,{k:.015}),g([a*.12,1.42,.98],[a*.26,1.38,.94],.038,.018,2,t,{k:.03,flat:1.6}),v([a*.09,1.37,1.15],[.017,.02,.022],2,["#120c08",0],{k:.008}),v([a*.038,1.14,1.4],[.016,.012,.01],2,["#1c1512",0],{k:.008}),g([o*.9,1,.46],[o,.58,.5],.15,.07,l,e,{k:.1}),v([o,.55,.51],[.062,.07,.064],l+1,t),g([o,.52,.505],[o,.2,.5],.046,.04,l+1,t),g([o,.2,.5],[o,.1,.53],.045,.048,l+2,t,{k:.03}),g([o,.08,.535],[o,.03,.55],.052,.064,l+2,i,{k:.012,hem:.005}),v([o*.9,1,-.56],[.15,.28,.23],c,t,{k:.12}),g([o,.82,-.52],[o,.56,-.62],.13,.066,c,t,{k:.08}),v([o,.54,-.63],[.052,.07,.066],c+1,t),g([o,.5,-.62],[o,.2,-.6],.046,.04,c+1,t),g([o,.2,-.595],[o,.1,-.565],.044,.048,c+2,t,{k:.03}),g([o,.08,-.56],[o,.03,-.545],.05,.062,c+2,i,{k:.012,hem:.005})]}),g([0,1.3,-.74],[0,.7,-.84],.035,.018,15,t,{k:.03}),v([0,.6,-.85],[.04,.11,.04],15,["#2a211c",0],{k:.03})],s)}function Xs(s=.06){let t=["#ffffff",1],e=["#ffffff",2],n=["#2e2620",0],i=J(.022,[[34,11],[0,31,9],[7,0,33]]);return B([v([0,1.02,.02],[.36,.36,.62],0,t,{k:.1,fold:i}),v([0,1.06,.46],[.31,.33,.28],0,t,{k:.12,fold:i}),v([0,1.04,-.5],[.33,.33,.28],0,t,{k:.12,fold:i}),g([0,1.16,.62],[0,1.44,.9],.24,.16,1,t,{k:.12,fold:i}),v([0,1.52,1],[.115,.13,.15],2,e,{k:.06}),g([0,1.5,1.04],[0,1.3,1.3],.1,.062,2,e,{k:.05}),v([0,1.66,.94],[.12,.07,.12],2,t,{k:.05,fold:i}),...[1,-1].flatMap(r=>{let a=r>0?3:6,l=r>0?9:12,c=r*.17;return[g([r*.1,1.55,.98],[r*.29,1.46,.95],.045,.02,2,e,{k:.03}),v([r*.085,1.52,1.12],[.02,.022,.022],2,["#0e0a08",0],{k:.008}),g([c,.8,.46],[c,.52,.5],.09,.055,a,e,{k:.06}),g([c,.52,.5],[c,.12,.51],.05,.045,a+1,e),g([c,.12,.51],[c,.03,.54],.05,.06,a+2,n,{k:.02,hem:.005}),g([c,.82,-.52],[c,.52,-.6],.11,.058,l,e,{k:.06}),g([c,.52,-.6],[c,.12,-.59],.05,.045,l+1,e),g([c,.12,-.59],[c,.03,-.56],.05,.06,l+2,n,{k:.02,hem:.005})]}),g([0,1.14,-.76],[0,.62,-.88],.09,.05,15,t,{k:.06,fold:i})],s)}function qs(s=.06){let t=["#ffffff",1],e=["#ffffff",2],n=["#6a5c4a",0],i=["#2e2620",0],r=J(.012,[[9,46],[0,0,38]]);return B([v([0,1.06,.02],[.27,.32,.56],0,t,{k:.1,fold:r}),v([0,1.1,.42],[.24,.3,.26],0,t,{k:.12,fold:r}),v([0,1.1,-.46],[.25,.28,.26],0,t,{k:.12,fold:r}),g([0,1.38,.3],[0,1.36,-.5],.05,.05,0,e,{k:.06}),g([0,1.22,.6],[0,1.68,.88],.16,.1,1,t,{k:.12,flat:.75}),v([0,1.76,.96],[.095,.115,.14],2,t,{k:.06}),g([0,1.74,1],[0,1.52,1.28],.085,.05,2,e,{k:.05}),g([0,1.5,1.18],[0,1.26,1.16],.035,.012,2,e,{k:.03}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.14;return[g([a*.05,1.86,.92],[a*.1,2.12,.72],.036,.026,2,n,{k:.015}),g([a*.1,2.12,.72],[a*.16,2.08,.46],.026,.008,2,n,{k:.01}),g([a*.09,1.76,.92],[a*.28,1.7,.9],.034,.014,2,t,{k:.02}),v([a*.075,1.74,1.08],[.018,.02,.02],2,["#0e0a08",0],{k:.008}),g([o,.86,.44],[o,.54,.5],.085,.046,l,t,{k:.06}),g([o,.54,.5],[o,.1,.52],.036,.03,l+1,e),g([o,.1,.52],[o,.03,.54],.038,.042,l+2,i,{k:.01,hem:.005}),g([o,.9,-.5],[o,.56,-.6],.1,.05,c,t,{k:.06}),g([o,.56,-.6],[o,.1,-.56],.038,.032,c+1,e),g([o,.1,-.555],[o,.03,-.54],.038,.042,c+2,i,{k:.01,hem:.005})]}),g([0,1.28,-.7],[0,1.5,-.82],.05,.025,15,e,{k:.04})],s)}function Vi(s=.055){let t=["#ffffff",1],e=["#ffffff",2];return B([v([0,1.02,.3],[.25,.32,.36],0,t,{k:.12}),v([0,1.08,-.3],[.19,.23,.42],0,t,{k:.14}),g([0,1.18,.54],[0,1.52,.84],.19,.14,1,t,{k:.12}),v([0,1.58,.96],[.135,.13,.17],2,t,{k:.07}),g([0,1.53,1.05],[0,1.45,1.36],.085,.055,2,e,{k:.05}),v([0,1.48,1.41],[.032,.028,.024],2,["#120c08",0],{k:.01}),...[1,-1].flatMap(n=>{let i=n>0?3:6,r=n>0?9:12,a=n*.13;return[g([n*.09,1.67,.9],[n*.17,1.78,.84],.045,.015,2,t,{k:.02}),v([n*.06,1.6,1.1],[.018,.02,.018],2,["#0e0a08",0],{k:.008}),g([a,.84,.42],[a,.5,.48],.085,.052,i,t,{k:.06}),g([a,.5,.48],[a,.1,.5],.045,.036,i+1,e),g([a,.06,.5],[a,.04,.58],.045,.04,i+2,e,{k:.02}),g([a,.92,-.52],[a,.54,-.58],.11,.055,r,t,{k:.07}),g([a,.54,-.58],[a,.1,-.6],.042,.036,r+1,e),g([a,.06,-.59],[a,.04,-.51],.045,.04,r+2,e,{k:.02})]}),g([0,1.18,-.7],[0,1.24,-1.14],.055,.025,15,t,{k:.04})],s)}function Ys(s=.055){let t=["#ffffff",1],e=["#ffffff",2],n=["#2e2620",0],i=["#b98a78",0],r=J(.01,[[0,7,52],[31,0,9]]);return B([v([0,.92,.02],[.34,.37,.66],0,t,{k:.1,fold:r}),v([0,.95,.46],[.31,.35,.3],0,t,{k:.12,fold:r}),v([0,.94,-.48],[.33,.35,.3],0,t,{k:.12,fold:r}),g([0,1.26,.5],[0,1.24,-.5],.06,.05,0,e,{k:.05}),g([0,1,.6],[0,1.08,.9],.29,.22,1,t,{k:.12,fold:r}),v([0,1.1,1.02],[.2,.21,.22],2,t,{k:.08}),g([0,1.05,1.14],[0,.92,1.48],.13,.085,2,t,{k:.06}),g([0,.915,1.48],[0,.905,1.53],.09,.092,2,i,{k:.02}),...[1,-1].flatMap(a=>{let l=a>0?3:6,c=a>0?9:12,o=a*.18;return[g([a*.13,1.25,.98],[a*.24,1.12,1.18],.07,.03,2,t,{k:.03,flat:.45}),v([a*.11,1.13,1.2],[.018,.02,.02],2,["#0e0a08",0],{k:.008}),g([o,.72,.44],[o,.42,.48],.11,.07,l,t,{k:.07}),g([o,.42,.48],[o,.1,.5],.058,.048,l+1,t),g([o,.1,.5],[o,.03,.53],.05,.055,l+2,n,{k:.015,hem:.005}),g([o,.74,-.5],[o,.42,-.57],.14,.075,c,t,{k:.07}),g([o,.42,-.57],[o,.1,-.57],.058,.048,c+1,t),g([o,.1,-.57],[o,.03,-.54],.05,.055,c+2,n,{k:.015,hem:.005})]}),g([0,1.08,-.76],[.05,.98,-.86],.026,.02,15,t,{k:.03}),g([.05,.98,-.86],[-.03,.92,-.9],.02,.014,15,t,{k:.02})],s)}var Zs=(s,{neck:t,bill:e,foot:n,comb:i})=>{let r=["#ffffff",1],a=["#ffffff",2],l=["#ffffff",3],c=[e,0],o=[n,0],h=J(.012,[[0,12,44],[38,0,8]]),u=1.2+t,f=.97;return B([v([0,1.06,.34],[.29,.3,.46],0,r,{k:.1,fold:h}),v([0,1.02,.62],[.23,.26,.22],0,r,{k:.1,fold:h}),g([0,1.16,0],[0,i?1.52:1.2,i?-.32:-.36],.15,.07,15,a,{k:.1,flat:.55,fold:h}),g([0,1.18,.66],[0,u,f-.04],i?.17:.13,.085,1,l,{k:.1,fold:h}),v([0,u+.05,f],[.09,.1,.12],2,l,{k:.04}),g([0,u+.03,f+.08],[0,u-.01,f+(i?.22:.28)],.04,i?.012:.03,2,c,{k:.015,flat:i?1:1.6}),...i?[g([0,u+.15,f-.05],[0,u+.13,f+.1],.035,.024,2,["#b3261f",0],{k:.02,flat:.5}),v([0,u-.06,f+.1],[.02,.045,.03],2,["#b3261f",0],{k:.015})]:[],...[1,-1].flatMap(d=>{let p=d>0?3:6,m=d*.13;return[v([d*.24,1.08,.26],[.075,.21,.36],0,a,{k:.04,fold:h}),v([d*.07,u+.07,f+.05],[.014,.016,.016],2,["#0e0a08",0],{k:.006}),g([m,.86,.42],[m,.56,.44],.1,.045,p,r,{k:.06}),g([m,.56,.44],[m,.1,.47],.03,.026,p+1,o),...[-.09,0,.09].map(y=>g([m,.05,.47],[m+y,.03,.63-Math.abs(y)*.4],.026,.016,p+2,o,{k:.012})),g([m,.05,.47],[m,.03,.36],.022,.014,p+2,o,{k:.012})]})],s)},Js=(s=.04)=>Zs(s,{neck:.44,bill:"#c9963c",foot:"#c79a45",comb:!0}),Ks=(s=.04)=>Zs(s,{neck:.86,bill:"#d9853a",foot:"#cf7a33",comb:!1});var sc=[[0,[0,.95,0]],[0,[0,1.08,0]],[1,[0,1.5,0]],[1,[.19,1.43,0],.62],[3,[.352,1.227,0],.62],[1,[-.19,1.43,0],-.62],[5,[-.352,1.227,0],-.62],[0,[.095,.92,0]],[7,[.1,.5,.01]],[0,[-.095,.92,0]],[9,[-.1,.5,.01]]],rc=()=>new Ln(sc),mt=["#c58f68",4],N=["#ffffff",1],tt=["#ffffff",2],pe=["#ffffff",3],pt=(s,t,e)=>J(t,[[0,2.2,0,s]],e),js=s=>[v([0,1.655,.012],[.077,.108,.095],2,mt,{k:.04}),g([0,1.585,.035],[0,1.565,.066],.046,.03,2,mt,{k:.04}),g([0,1.67,.1],[0,1.632,.114],.01,.016,2,mt,{k:.03}),...[1,-1].flatMap(t=>[v([t*.033,1.668,.09],[.015,.01,.012],2,["#5b3a28",0],{k:.01}),v([t*.079,1.645,.005],[.012,.028,.018],2,mt,{k:.015})]),...s?[]:[v([0,1.694,-.018],[.087,.09,.102],2,pe,{k:.012,fold:J(.005,[[95],[0,80,90]])}),v([0,1.625,-.055],[.072,.07,.055],2,pe,{k:.02})]],Bi=[g([0,1.42,-.012],[0,1.57,.012],.066,.056,1,mt,{k:.04})],_t=(s,t,e=0)=>[s*(.19+Math.sin(.67)*t),1.43-Math.cos(.67)*t,e],ac=.031,Nn=!1,oc=s=>B([1,-1].flatMap(t=>{let e=t>0?4:6,n=Math.cos(.67),i=Math.sin(.67),r=(l,c,o=0)=>{let[h,u]=_t(t,l);return[h-t*n*c,u-i*c,o+.012]},a=mt;return[g(r(.47,0),r(.525,0),.029,.027,e,a,{k:.02}),v(r(.555,0),[.034,.034,.0165],e,a,{k:.022}),v(r(.535,.012,-.008),[.022,.026,.014],e,a,{k:.02}),...[[-.026,.062,.0083],[-.009,.074,.0092],[.009,.078,.0095],[.026,.07,.0092]].flatMap(([l,c,o])=>{let h=r(.578,l,.002),u=r(.578+c*.52,l*1.08,-.004),f=r(.578+c*.97,l*1.05,-.02);return[g(h,u,o*1.06,o,e,a,{k:.006}),g(u,f,o,o*.82,e,a,{k:.006})]}),g(r(.525,.026,-.004),r(.562,.05,-.01),.0125,.011,e,a,{k:.012}),g(r(.562,.05,-.01),r(.598,.056,-.014),.0108,.0088,e,a,{k:.006})]}),s),j=(s=N,t=.3,e=N)=>[1,-1].flatMap(n=>{let i=n>0?3:5;return[v([n*.172,1.42,0],[.075,.055,.068],i,e,{k:.07}),g(_t(n,.02),_t(n,.27),.055,.043,i,mt,{k:.03}),...s?[g(_t(n,0),_t(n,t*.72),.06,.064,i,s,{k:.03})]:[],g(_t(n,.27),_t(n,.5,.012),.043,.029,i+1,mt,{k:.03}),...Nn?[]:[v(_t(n,.575,.015),[.036,.05,.024],i+1,mt,{k:.03}),g(_t(n,.53,.035),_t(n,.59,.055),.013,.01,i+1,mt,{k:.015})]]}),ft=[1,-1].flatMap(s=>{let t=s>0?7:9;return[g([s*.095,.9,0],[s*.1,.52,.012],.085,.056,t,mt),v([s*.1,.5,.016],[.05,.058,.054],t+1,mt),g([s*.1,.48,0],[s*.1,.1,-.012],.05,.032,t+1,mt),v([s*.1,.37,-.024],[.045,.1,.045],t+1,mt),g([s*.1,.05,-.03],[s*.108,.035,.13],.036,.03,t+1,[Mt],{k:.025})]}),Q=s=>[v([0,1.29,-.004],[.178,.215,.116],1,s,{k:.06}),v([0,1.06,0],[.156,.17,.112],0,s,{k:.08})],it=(s,t)=>s?Bi:[...Bi,...js(t)],Ni=new Map;function Qs(s,t,e=!1){let n=`${s}/${t}/${e}`;if(!Ni.has(n)){Nn=e&&t<ac;let i=lc(s,t,e);Ni.set(n,Nn?K(i,oc(Math.max(.0062,t*.3))):i),Nn=!1}return Ni.get(n)}function lc(s,t,e){return s==="tunica"?K(B([...it(e),...Q(N),g([0,1.04,0],[0,.42,.005],.146,.235,0,N,{k:.05,flat:1.1,hem:.52,fold:pt(13,.012,1)}),...j(),...ft],t),P(new H(.152,.011,6,26),0,[Mt],R(0,1.05,0,Math.PI/2,0,0,1.1,.985,1.7))):s==="toga"?B([...it(e),...Q(N),...j(),...ft,g([0,1.12,0],[0,.1,.01],.16,.26,0,tt,{k:.05,flat:1.08,hem:.24,fold:pt(9,.014,1.2)}),g([-.14,1.08,.05],[.14,1.44,.035],.078,.062,1,tt,{k:.05,fold:J(.007,[[95,-95]])}),g([-.15,1.04,.02],[.1,.92,.11],.07,.08,0,tt,{k:.06,fold:J(.006,[[90,90]])}),g([.14,1.45,.02],[.05,1,-.12],.068,.075,1,tt,{k:.06}),g(_t(1,-.03),_t(1,.28),.072,.082,3,tt,{k:.04}),g(_t(1,.28),_t(1,.46,.01),.08,.07,4,tt,{k:.04,fold:J(.008,[[60,0,110]])})],t):s==="palla"?B([...it(e,!0),...Q(N),...j(tt,.42),g([0,1.1,0],[0,-.05,.01],.15,.27,0,N,{k:.05,flat:1.06,hem:.04,fold:pt(15,.013,1.05)}),g([0,1.4,-.03],[0,.5,-.03],.165,.245,1,tt,{k:.04,flat:1.12,hem:.62,fold:fe(pt(8,.012,1.4),qt(.05,.9))}),v([0,1.68,-.03],[.1,.118,.112],2,tt,{k:.02,fold:qt(.02,1.1)}),g([0,1.6,-.06],[0,1.42,-.05],.098,.13,1,tt,{k:.05,fold:qt(.01,.9)}),v([0,1.7,.02],[.083,.078,.084],2,pe,{k:.012})],t):Object.hasOwn(Ws,s)?Ws[s](t,e):s==="miles"||s==="legionary"||s==="bellator"?cc(s,t,e):K(B([...Bi,...js(!0),v([0,1.695,-.012],[.09,.092,.108],2,[Mt],{k:.008}),...Q(N),g([0,1.02,0],[0,.5,.005],.148,.235,0,N,{k:.06,flat:1.1,hem:.62,fold:pt(12,.012,1)}),...j(null),...ft],t),...[1.02,1.07,1.12,1.17,1.22,1.27,1.32].map((n,i)=>P(new H(.17-Math.abs(i-5)*.004,.013,5,20),i<2?0:1,[Mt],R(0,n,0,Math.PI/2,0,0,1.06,.72,1))),P(new H(.05,.008,4,10,2.2),0,[Be],R(-.17,.98,.08,0,1.2,0)))}function $s(s,t,e,n,i){let r=new ut(1,22,14),a=r.attributes.position;for(let h=0;h<a.count;h++){let u=a.getX(h),f=a.getY(h),d=a.getZ(h);a.setXYZ(h,u*t,f*s,d*.022-u*u*e)}r.computeVertexNormals();let l=new H(1,.02,5,34),c=l.attributes.position;for(let h=0;h<c.count;h++){let u=c.getX(h),f=c.getY(h),d=c.getZ(h);c.setXYZ(h,u*t,f*s,d*.9-Math.min(1,u*u)*e)}l.computeVertexNormals();let o=new H(.55,.028,4,26);if(n===4){let h=o.attributes.position;for(let u=0;u<h.count;u++)h.setZ(u,h.getZ(u)-(h.getX(u)**2-.28)*e/.3+.012);o.computeVertexNormals()}return[P(r,n,["#ffffff",2],i),P(l,n,[Tt],i),P(new Se(.017,s*1.5,3,7),n,["#c9a66a"],i.clone().multiply(R(0,0,.024))),P(new ut(.075,12,8),n,[Be],i.clone().multiply(R(0,0,.02,0,0,0,1,1.35,.62))),P(o,n,["#c9a66a"],i.clone().multiply(R(0,0,.014-e*.28,0,0,0,t,s,.3)))]}var tr=(s,t,e,n,i)=>[P(new vt(.013,.015,n,6),s,["#8a6a44"],R(t,n/2+.02,e)),P(new vt(.006,.008,i,5),s,[Be],R(t,n+i/2,e)),P(new Ye(.02,.1,6),s,[Be],R(t,n+i+.04,e,0,0,0,1,1,.45))];function cc(s,t,e){let n=s!=="bellator",i=["#ffffff",1],r=n?["#6f7074",0]:mt,a=R(.17,n?.98:1,.36,0,.5,0),l=J(.0035,[[0,260],[0,0,0,40]]),c=n?[...Q(N),g([0,1.04,0],[0,.5,.005],.146,.225,0,N,{k:.05,flat:1.1,hem:.56,fold:pt(13,.012,1)}),v([0,1.29,-.002],[.187,.222,.127],1,r,{k:.05,fold:l}),g([0,1.1,0],[0,.74,.003],.158,.19,0,r,{k:.05,flat:1.12,hem:.77,fold:l}),...j(),...ft]:[...Q(mt),v([0,.96,0],[.16,.13,.118],0,i,{k:.05}),...j(null,0,mt),...[1,-1].flatMap(o=>{let h=o>0?7:9;return[g([o*.095,.9,0],[o*.1,.52,.012],.1,.076,h,i,{fold:pt(9,.006,2)}),g([o*.1,.5,0],[o*.1,.1,-.012],.072,.05,h+1,i,{fold:J(.006,[[0,60]])}),g([o*.1,.05,-.03],[o*.108,.035,.13],.036,.03,h+1,[Mt],{k:.025})]})];return K(B([...it(e,!1),...c],t),...er(s,a))}function er(s,t,e=be){let n=s!=="bellator",i=[P(new H(.156,.014,5,22),0,[Mt],R(0,1.04,0,Math.PI/2,0,0,1.24,1.06,1.6)),...e.shield(n?.58:.62,n?.36:.3,n?.13:.03,1,t),...e.pole(1,-.34,.3,n?1.42:1.95,n?.5:.12),P(new Rt(.05,.62,.02),0,[Mt],R(-.2,.74,0,.22,0,0)),P(new vt(.014,.014,.13,6),0,["#d6c6a2"],R(-.2,1.1,-.08,.22,0,0)),P(new ut(.026,8,6),0,["#b98c4a"],R(-.2,1.17,-.095))];return n?i.push(...zi(s==="miles"),P(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),8,[Tt],R(.1,.31,.008))):i.push(P(new H(.073,.012,6,16,5.4),1,["#d8a93f"],R(0,1.485,.012,Math.PI/2-.3,0,-1.2,1,1.05,1))),i}var yt=(s,t,e,n,i,r=13,a=t+.08)=>g([0,s,0],[0,t,.005],e,n,0,i,{k:.05,flat:1.1,hem:a,fold:pt(r,.012,1)}),$t=(s=[Mt])=>P(new H(.152,.011,6,26),0,s,R(0,1.05,0,Math.PI/2,0,0,1.1,.985,1.7)),hc=(s,t,e,n)=>P(new le([[t,-.02],[t*.98,-.012],[.112,.01],[.105,.05],[.085,e],[.04,e+.02],[0,e+.025]].map(i=>new Z(...i)),22),2,n,R(0,s,-.008,-.06)),nr=(s,t,e,n,i=["#ffffff",2])=>[P(new ut(1,22,12),e,i,n.clone().multiply(R(0,0,0,0,0,0,s,s,t))),P(new H(s,.012,5,30),e,[Tt],n),P(new ut(.05,10,7),e,[Be],n.clone().multiply(R(0,0,t*.8)))],Dn=(s=0)=>[P(new Rt(.045,.52,.016),0,[Mt],R(-.2,.78,0,.22,0,s)),P(new vt(.013,.013,.12,6),0,["#d6c6a2"],R(-.2,1.09,-.07,.22,0,0))],Ui=(s,t,e)=>P(new le([[.108,0],[.106,.03],[.085,t*.55],[.04,t*.92],[0,t]].map(n=>new Z(...n)),16),2,e,R(0,s,-.01,-.08)),Fi=(s,t)=>g([0,1.42,-.035],[0,s,-.04],.16,t,1,tt,{k:.04,flat:1.14,hem:s+.1,fold:fe(pt(9,.012,1.4),qt(.03,.9))}),uc=s=>[1,-1].flatMap(t=>{let e=t>0?7:9;return[g([t*.095,.9,0],[t*.1,.52,.012],.098,.074,e,s,{fold:pt(9,.006,2)}),g([t*.1,.5,0],[t*.1,.12,-.012],.07,.048,e+1,s,{fold:pt(9,.005,2)}),g([t*.1,.05,-.03],[t*.108,.035,.13],.038,.032,e+1,[Mt],{k:.025})]}),Hs=(s,t,e)=>[P(new le([[.02,0],[.05,.06],[.17,.36],[.2,.56],[.17,.68],[.08,.78],[.07,.92],[.1,1]].map(([n,i])=>new Z(n*e,i*e)),14),s,["#b9774e"],t),...[1,-1].map(n=>P(new H(.12*e,.018*e,5,10,Math.PI),s,["#a86a45"],t.clone().multiply(R(n*.09*e,.8*e,0,0,0,-n*Math.PI/2))))],Ws={rusticus:(s,t)=>K(B([...it(t,!0),...Q(N),yt(1.04,.56,.148,.215,N,11),...j(null),...ft],s),$t(["#8a7450"]),...Pt.rusticus()),paenula:(s,t)=>B([...it(t,!0),...Q(N),...j(tt,.4),...ft,yt(1.04,.5,.146,.22,N),g([0,1.42,0],[0,.62,0],.2,.3,1,tt,{k:.05,flat:1.12,hem:.72,fold:pt(11,.012,1.5)}),v([0,1.69,-.03],[.103,.125,.118],2,tt,{k:.02,fold:qt(.03,1.1)}),g([0,1.6,-.05],[0,1.43,-.03],.1,.15,1,tt,{k:.06})],s),himation:(s,t)=>B([...it(t),...Q(N),...j(),...ft,g([0,1.16,0],[0,.16,.01],.165,.215,0,tt,{k:.05,flat:1.08,hem:.28,fold:fe(J(.006,[[23.8,34]]),pt(9,.008,1.2))}),g([-.15,1.02,.05],[.15,1.45,.03],.09,.07,1,tt,{k:.06,fold:J(.008,[[88,-88]])}),g([.15,1.46,.01],[.13,.78,-.1],.07,.1,1,tt,{k:.05,hem:.8}),g(_t(1,0),_t(1,.32),.068,.078,3,tt,{k:.04})],s),chiton:(s,t)=>K(B([...it(t),...Q(N),...j(N,.2),g([0,1.1,0],[0,-.05,.01],.148,.235,0,N,{k:.05,flat:1.06,hem:.04,fold:pt(19,.014,1.1)}),g([0,1.24,0],[0,1.02,.005],.178,.19,0,N,{k:.04,flat:1.06,hem:1.04,fold:pt(17,.01,1.4)}),v([0,1.7,-.115],[.05,.05,.05],2,pe,{k:.03})],s),...t?[]:[P(new H(.105,.008,5,20),2,["#a33d2a"],R(0,1.72,-.02,Math.PI/2-.35,0,0,.98,1.12,1))]),punicus:(s,t)=>K(B([...it(t,!0),...Q(N),...j(N,.58),...ft,g([0,1.2,0],[0,.1,.005],.172,.225,0,N,{k:.06,flat:1.08,hem:.2,fold:pt(10,.009,1.1)}),v([0,1.585,.055],[.055,.05,.05],2,pe,{k:.02})],s),...Pt.punicus()),bracatus:(s,t)=>K(B([...it(t),...Q(N),...j(N,.62),yt(1.04,.64,.15,.205,N,9),...uc(["#8a7350",0]),Fi(.62,.23),g([.12,1.45,.05],[-.1,1.36,.1],.06,.07,1,tt,{k:.04}),v([0,1.62,-.07],[.08,.1,.05],2,pe,{k:.03}),v([0,1.603,.098],[.03,.008,.012],2,pe,{k:.006})],s),$t(),P(new ut(.022,8,6),1,[Tt],R(.1,1.44,.1))),sagatus:(s,t)=>K(B([...it(t),...Q(N),yt(1.04,.54,.146,.215,N),...j(),...ft,Fi(.78,.2)],s),$t(["#7a2a20"]),P(new H(.193,.011,5,26),0,["#8e2f24"],R(0,.64,.003,Math.PI/2,0,0,1.1,1,1.6))),hastatus(s,t){return K(B([...it(t,!1),...Q(N),yt(1.04,.5,.146,.225,N),...j(),...ft],s),$t(),...Pt.hastatus())},veles(s,t){return K(B([...it(t,!0),...Q(N),yt(1.04,.58,.146,.21,N,11),...j(null),...ft,v([0,1.72,-.01],[.098,.075,.12],2,["#6e6252",0],{k:.02,fold:J(.006,[[90],[0,0,80]])}),v([0,1.69,.11],[.045,.035,.05],2,["#6e6252",0],{k:.03}),g([0,1.62,-.09],[0,1.2,-.13],.09,.1,1,["#6e6252",0],{k:.05,flat:.6}),...[1,-1].map(e=>v([e*.06,1.79,-.02],[.018,.035,.014],2,["#5a4f42",0],{k:.01}))],s),$t(),...Pt.veles())},baiulus:(s,t)=>K(B([...it(t),...Q(N),yt(1.04,.58,.146,.215,N,11),...j(null),...ft],s),$t(["#8a7450"]),...Pt.baiulus()),saccarius:(s,t)=>K(B([...it(t),...Q(N),yt(1.04,.6,.146,.21,N,11),...j(null),...ft,v([0,1.5,-.2],[.3,.17,.17],1,["#b9a67e",0],{k:.02,fold:J(.008,[[40,13]])})],s),$t(["#8a7450"])),aquaria:(s,t)=>K(B([...it(t),...Q(N),...j(N,.2),yt(1.1,.02,.15,.24,N,15,.1)],s),$t(["#8a7450"]),...Pt.aquaria()),corbularia:(s,t)=>K(B([...it(t,!0),...Q(N),...j(N,.3),yt(1.1,.02,.15,.24,N,15,.1),g([0,1.42,-.03],[0,.82,-.03],.165,.215,1,tt,{k:.04,flat:1.12,hem:.9,fold:pt(8,.012,1.4)}),v([0,1.67,-.03],[.098,.112,.11],2,tt,{k:.02})],s),...Pt.corbularia()),senex:(s,t)=>K(B([...it(t),...Q(N),...j(N,.3),...ft,yt(1.04,.3,.15,.225,N,12),Fi(.5,.24)],s),...Pt.senex()),italicus(s,t){return K(B([...it(t,!1),...Q(N),yt(1.04,.66,.148,.2,N,10),...j(null),...ft],s),...Pt.italicus())},iberus(s,t){return K(B([...it(t,!1),...Q(N),yt(1.04,.6,.146,.21,N,12),...j(),...ft],s),$t([Tt]),...Pt.iberus())},libycus(s,t){return K(B([...it(t,!1),...Q(["#d9cfb6",0]),yt(1.04,.6,.15,.21,N,10),yt(1.05,.8,.165,.19,["#d9cfb6",0],15),...j(null),...ft,v([0,1.585,.055],[.055,.05,.05],2,pe,{k:.02})],s),...Pt.libycus())},pirata(s,t){return K(B([...it(t),...Q(N),yt(1.04,.62,.15,.215,N,9),...j(null),...ft,g([-.13,1.42,.06],[.12,1.08,.1],.045,.05,1,tt,{k:.03})],s),...Pt.pirata())}},Pt={rusticus:()=>[hc(1.735,.235,.1,["#c9ab68"])],punicus:()=>[Ui(1.7,.13,["#ffffff",2])],hastatus:(s=be)=>[...s.shield(.58,.36,.13,1,R(.17,.98,.36,0,.5,0)),...s.pole(1,-.34,.3,1.42,.5),...Dn(),P(new Rt(.2,.2,.018),1,[Tt],R(0,1.32,.125,-.06)),...[1,-1].map(t=>P(new Rt(.018,.3,.012),1,[Mt],R(t*.1,1.33,.1,-.1,0,t*.35))),...zi(!0),P(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),8,[Tt],R(.1,.31,.008))],veles:(s=be)=>[...s.disc(.42,.07,1,R(.2,1,.3,0,.5,0)),...Dn(),...s.pole(1,-.34,.28,1.15,.22),...s.pole(1,-.31,.33,1.1,.22)],baiulus:()=>[...Hs(1,R(-.21,1.4,-.1,.5,0,.1),.62)],aquaria:()=>[P(new H(.07,.022,6,16),2,["#cbbfa6"],R(0,1.79,-.01,Math.PI/2)),...Hs(2,R(0,1.8,-.01),.4)],corbularia:()=>[P(new vt(.15,.105,.16,14,1,!0),1,["#a88a58"],R(.25,.95,.2)),P(new H(.13,.012,5,18,Math.PI),1,["#8a6f44"],R(.25,1.02,.2,0,Math.PI/2)),...[[0,.02,"#8c9a4c"],[.06,-.03,"#a5582f"],[-.05,-.05,"#c7a55a"],[.01,.07,"#7c8a44"]].map(([s,t,e])=>P(new ut(.055,8,6),1,[e],R(.25+s,1.03,.2+t)))],senex:()=>[P(new vt(.013,.017,1.14,6),0,["#7a5c3a"],R(-.27,.56,.34,.08))],italicus:(s=be)=>[P(new H(.158,.03,5,22),0,[Tt],R(0,1.05,0,Math.PI/2,0,0,1.2,1.03,1.9)),...[[-.055,1.37],[.055,1.37],[0,1.27]].map(([t,e])=>P(new ut(.06,12,8),1,[Tt],R(t,e,.115,0,0,0,1,1,.35))),...s.shield(.62,.33,.07,1,R(.17,1,.36,0,.5,0)),...s.pole(1,-.34,.3,1.95,.12),...zi(!0),...[1,-1].map(t=>P(new vt(.047,.038,.34,10,1,!0,-1.8,3.6),t>0?8:10,[Tt],R(t*.1,.31,.008)))],iberus:(s=be)=>[P(new H(.188,.011,5,26),0,["#8e2f24"],R(0,.7,.003,Math.PI/2,0,0,1.1,1,1.6)),...s.disc(.3,.09,1,R(.24,1.05,.32,0,.5,0)),...Dn(.28),...s.pole(1,-.34,.3,1.5,.4),Ui(1.69,.12,["#6a5238"]),P(new H(.16,.009,5,18,3.1),2,["#3a2a1c"],R(0,1.7,-.02,0,Math.PI/2,0,.9,.85,1))],libycus:(s=be)=>[P(new H(.158,.014,5,22),0,["#8e2f24"],R(0,1.08,0,Math.PI/2,0,0,1.24,1.08,1.8)),...s.disc(.46,.1,1,R(.18,1.02,.34,0,.5,0)),...s.pole(1,-.34,.3,2.1,.16),...Dn(),Ui(1.68,.21,[Tt])],pirata:(s=be)=>[P(new H(.105,.02,6,20),2,["#ffffff",2],R(0,1.72,-.015,Math.PI/2-.12,0,0,.95,1.1,1.2)),P(new H(.158,.026,5,22),0,["#ffffff",2],R(0,1.06,0,Math.PI/2,0,0,1.2,1.03,1.6)),...s.disc(.27,.05,1,R(.24,1.05,.32,0,.5,0),["#7a5a3a"]),P(new Rt(.05,.56,.012),6,[Be],R(-.47,1.32,.16,-.2))]},be={shield:$s,disc:nr,pole:tr};function fc(){let s=rc();s.write(Un,new Float32Array(132),0);let t=s.at[4].clone().invert(),e=s.at[6].clone().invert(),n=r=>t.clone().multiply(R(.195,1.04,.43+r,0,.24));function i(r){return P(new Rt(.022,.17,r),4,[Mt],t.clone().multiply(R(.195,1.18,.43+r/2)))}return{shield(r,a,l){return[...$s(r,a,l,4,n(.072)),i(.072)]},disc(r,a,l,c,o){return[...nr(r,a,4,n(a+.046),o),i(a+.046)]},pole(r,a,l,c,o){let h=a>-.32?.021:0;return tr(6,-.161+h,.39+h,c,o).map(u=>u.applyMatrix4(e))}}}var Oi;function ir(s){return Oi??=fc(),["miles","legionary","bellator"].includes(s)?er(s,null,Oi):Pt[s]?.(Oi)??[]}function zi(s){let t=new le([[.128,0],[.13,.008],[.112,.014],[.108,.05],[.096,.1],[.068,.142],[.03,.165],[.022,.185],[.012,.2],[0,.202]].map(n=>new Z(...n)),20),e=t.attributes.position;for(let n=0;n<e.count;n++)e.getY(n)<.012&&e.getZ(n)<-.04&&e.setXYZ(n,e.getX(n)*1.05,e.getY(n)-.02,e.getZ(n)*1.35);return t.computeVertexNormals(),[P(t,2,[Tt],R(0,1.688,-.002)),...[1,-1].map(n=>P(new ut(1,8,6),2,[Tt],R(n*.078,1.62,.04,0,0,n*.1,.012,.062,.036))),...s?[-1,0,1].map(n=>P(new Se(.0075,.25,2,5),2,[n?ic:"#2a2420"],R(n*.03,2+(n?0:.02),-.01,0,0,-n*.16))):[P(new Se(.02,.1,2,6),2,["#5a3024"],R(0,1.88,-.06,-.7))]]}var Wt=(s,t=1)=>({move:[.012*T(s)*t,.004*T(s,.2)*t,0],0:[0,.05*T(s)*t,0],1:[.02*T(s,.3)*t,.04*T(s,.1)*t,0],2:[0,.16*T(s,.35)*t,0],3:[-.12,0,.06],4:[-.32,0,0],5:[-.05,0,-.06],6:[-.22,0,0]}),Un={3:[-.42,0,-.02],4:[-1.08,.1,0],5:[-.28,0,.1],6:[-1.12,-.1,0]},de=Object.freeze({stand:s=>Wt(s),listen:s=>({...Wt(s,.6),1:[.06,.03*T(s),0],2:[-.05+.05*T(s*2),.07*T(s),0],3:[-.5,0,-.12],4:[-1.5,.5,0]}),sit:s=>({...Wt(s,.7),move:[0,-.44,0],3:[-.55,0,0],4:[-.6,0,0],5:[-.55,0,0],6:[-.65,0,0],7:[-1.5,0,.05],8:[1.45,0,0],9:[-1.5,0,-.05],10:[1.45,0,0]}),cheer:s=>{let t=Math.abs(T(s));return{move:[0,.1*t,0],0:[0,0,0],1:[-.1,.12*T(s),0],2:[-.2,0,0],3:[-2.7-.25*T(s,.1),0,.3],4:[-.35*t,0,0],5:[-2.75+.25*T(s,.3),0,-.3],6:[-.4*t,0,0],7:[-.2*t,0,0],8:[.4*t,0,0],9:[-.1*t,0,0],10:[.25*t,0,0]}},acclaim:s=>({...de.cheer(s),move:[0,.04*Math.abs(T(s)),0],3:[-.45,0,0],4:[-1.3,.3,0]}),clap:s=>{let t=.5+.5*T(s*2);return{...Wt(s,.5),3:[-1.25,0,0],4:[-.75,-.15-.5*t,0],5:[-1.25,0,0],6:[-.75,.15+.5*t,0],2:[-.05,0,0]}},fist:s=>({...Wt(s,.5),1:[.08,-.18,0],2:[.05,.1*T(s),0],5:[-2.35+.35*T(s*2),0,-.25],6:[-.9+.5*T(s*2,.1),0,0],3:[-.2,0,.1],4:[-.9,0,0]}),scorn:s=>({...Wt(s,.5),0:[0,.35,0],2:[.08,.38*T(s*2),0],5:[-1.3,-.3,-.3],6:[-.3+.25*T(s*2),0,0]}),walk:s=>({move:[0,.02*Math.abs(T(s)),0],1:[.03,.08*T(s),0],3:[.45*T(s),0,.05],4:[-.35,0,0],5:[-.45*T(s),0,-.05],6:[-.35,0,0],7:[-.5*T(s),0,0],8:[.55*Math.max(0,T(s,.22)),0,0],9:[.5*T(s),0,0],10:[.55*Math.max(0,T(s,.72)),0,0]}),bear:s=>({...de.walk(s),0:[0,0,.05],1:[.08,.03*T(s),.07],2:[0,.1,-.08],5:[-2.35,0,-.32],6:[-1.15,0,0]}),stoop:s=>({...de.walk(s),move:[0,-.05+.02*Math.abs(T(s)),0],1:[.42,.03*T(s),0],2:[-.3,0,0],3:[-1.9,0,.3],4:[-1.75,0,0],5:[-1.9,0,-.3],6:[-1.75,0,0]}),balance:s=>({...de.walk(s),1:[-.02,.02*T(s),0],2:[0,0,0],3:[.18*T(s),0,.1],4:[-.3,0,0],5:[-.18*T(s),0,-.1],6:[-.3,0,0]}),basket:s=>({...de.walk(s),3:[-.02,0,.16],4:[-1.35,0,0]}),lean:s=>({...de.walk(s),move:[0,-.04,0],1:[.26,0,0],2:[-.12,0,0],5:[-.42,0,-.12],6:[-.85,0,0],7:[-.26*T(s),0,0],8:[.3*Math.max(0,T(s,.22))+.12,0,0],9:[.26*T(s),0,0],10:[.3*Math.max(0,T(s,.72))+.12,0,0]}),drive:s=>({move:[0,-.13+.025*T(s),.02],0:[.12,0,0],1:[.34+.04*T(s,.2),0,0],2:[-.38,0,0],3:[-1.05+.06*T(s),.1,0],4:[-.55,0,0],5:[-1.1+.06*T(s,.3),-.1,0],6:[-.5,0,0],7:[-.75,0,.1],8:[.85,0,0],9:[-.35,0,-.12],10:[.85,0,0]}),whip:s=>({...de.drive(s),5:[-2.5+1.1*T(s),-.1,-.2],6:[-.9+.7*T(s,.15),0,0]}),guard:s=>({...Wt(s,.7),...Un}),march:s=>({...de.walk(s),...Un}),strike:s=>{let t=Math.max(0,T(s));return{move:[0,-.05*t,.16*t],0:[.05,.25-.5*t,0],1:[.12+.28*t,.3-.55*t,0],2:[-.1-.2*t,0,0],...Un,7:[-.55*t-.12,0,.06],8:[.6*t+.1,0,0],9:[.35*t+.1,0,-.06],10:[.12,0,0]}},run:s=>({move:[0,.05*Math.abs(T(s)),.04],1:[.24,.12*T(s),0],2:[-.12,0,0],3:[.6*T(s)-.3,0,.06],4:[-1.2,0,0],5:[-.6*T(s)-.3,0,-.06],6:[-1.2,0,0],7:[-.95*T(s)-.1,0,0],8:[1.15*Math.max(0,T(s,.22))+.15,0,0],9:[.95*T(s)-.1,0,0],10:[1.15*Math.max(0,T(s,.72))+.15,0,0]}),hurl:s=>{let t=Math.sin(Math.min(1,s*1.5)*Math.PI*.5),e=1-t;return{move:[0,-.03,-.1*e+.14*t],0:[0,-.6*e+.35*t,0],1:[-.18*e+.28*t,-.3*e+.2*t,0],2:[0,.5*e,0],3:[-1.1,0,-.1],4:[-.5,0,0],5:[-2.7*e-1*t,0,-.25*e],6:[-1.35*e-.1*t,0,0],7:[-.5*t,0,.06],8:[.3*t,0,0],9:[.4*t,0,-.06],10:[.15,0,0]}},climb:s=>({move:[0,.04*Math.abs(T(s)),0],1:[.12,0,0],2:[-.45,0,0],3:[-2.2+.5*T(s),0,.1],4:[-.9,0,0],5:[-2.2-.5*T(s),0,-.1],6:[-.9,0,0],7:[-.8-.55*T(s),0,.06],8:[1.1+.4*T(s),0,0],9:[-.8+.55*T(s),0,-.06],10:[1.1-.4*T(s),0,0]}),fallen:s=>({0:[0,.2,.1],1:[.12,.25,0],2:[.3,.6,0],3:[.1,0,.95],4:[-.35,0,0],5:[.05,0,-.7],6:[-.6,0,0],7:[-.5,0,.2],8:[.9,0,0],9:[.1,0,-.25],10:[.3,0,0]}),hoe:s=>{let t=.5+.5*T(s);return{move:[0,-.04,0],0:[.2,0,0],1:[.62+.14*t,0,0],2:[-.25,0,0],3:[-1.15-.35*t,0,-.14],4:[-.35,0,0],5:[-1-.4*t,0,.1],6:[-.45,0,0],7:[-.32,0,.06],8:[.42,0,0],9:[.02,0,-.06],10:[.14,0,0]}},ride:s=>({...Wt(s,.5),move:[0,.02*Math.abs(T(s*2)),0],3:[-.6,0,0],4:[-.75,0,0],5:[-.6,0,0],6:[-.75,0,0],7:[-.95,0,.46],8:[.95,0,0],9:[-.95,0,-.46],10:[.95,0,0]}),haul:s=>({move:[0,-.05,-.14],0:[-.16,0,0],1:[-.16,0,0],2:[.1,0,0],3:[-1,0,0],4:[-.95-.08*T(s),0,0],5:[-1,0,0],6:[-.95+.08*T(s),0,0],7:[-.5,0,.1],8:[.35,0,0],9:[-.15,0,-.1],10:[.4,0,0]}),sermo:s=>({...Wt(s,.8),1:[.05,.06*T(s),0],3:[-.55,0,-.1],4:[-1.35,.4,0],5:[-.62-.1*T(s),0,-.12],6:[-1.05+.22*T(s*2),.1,0]}),contentio:s=>({...Wt(s,.8),0:[0,-.12,0],1:[.12,.16*T(s),0],3:[-.5,0,-.1],4:[-1.4,.4,0],5:[-1.42+.16*T(s*2),.15,-.25],6:[-.2+.2*T(s*2,.2),0,0],7:[-.22,0,0],8:[.18,0,0]}),amplificatio:s=>({...Wt(s),1:[-.1+.1*T(s),.2*T(s),0],2:[-.18,.1*T(s),0],3:[-1.9-.3*T(s),0,.45],4:[-.45,0,0],5:[-2.1+.35*T(s,.2),0,-.45],6:[-.5,0,0],7:[-.3,0,0],8:[.25,0,0]})});var Hi=1,sr=2,dc=4,ze=8,Fn=16,Ot=32,Ft=64,me=128,rr=256,pc={tunica:[.52,.192,Ot],rusticus:[.64,0,Ot],paenula:[.58,.285,ze|me],toga:[.24,.181,Hi],himation:[.28,.153,Hi],sagatus:[.62,.2,ze|Ot],palla:[.052,.28,Fn|ze],chiton:[.055,.131,Fn|Ot],aquaria:[.1,.142,Fn|Ot],corbularia:[.1,.205,Fn|ze],baiulus:[.66,0,Ot|Ft],saccarius:[.68,0,Ot|Ft],senex:[.38,.21,ze|Ft],punicus:[.2,.385,0],bracatus:[.72,.426,ze|me|Ot|rr],miles:[.56,.184,sr|Ft|me],legionary:[.56,.184,sr|Ft|me],hastatus:[.58,.196,Ot|Ft|me],veles:[.66,0,Ot|Ft],bellator:[.72,0,dc|Ft|me|rr],italicus:[.729,0,Ft|me],iberus:[.68,.19,Ot|Ft|me],libycus:[.68,0,Ft],pirata:[.7,0,Ft]};function ar(s,t){let e=Oe(),[n,i,r]=pc[s],a=e.tailor(t,n,i,r),l=e.garment_vertices(),c=new Float32Array(e.memory.buffer,a,l*10),o=new bt,h=0;for(let[f,d]of[["position",3],["dye",4],["tie",3]]){let p=new Float32Array(l*d);for(let m=0;m<l;m++)for(let y=0;y<d;y++)p[m*d+y]=c[m*10+h+y];o.setAttribute(f,new et(p,d)),h+=d}o.setIndex(new et(new Uint16Array(e.memory.buffer,e.garment_indices(),e.garment_count()).slice(),1)),o.computeVertexNormals();let u=ir(s);if(s==="bracatus"&&u.push(B([g([.12,1.43,.055],[-.1,1.36,.097],.044,.05,1,["#ffffff",2])],t?.019:.028)),r&Ot&&u.push(P(new Rt(.061,.039,.011),0,["#b98343"],R(0,1.055,.129)),P(new Rt(.046,.025,.009),0,["#602e16"],R(.003,1.055,.135)),P(new ut(.006,7,5),0,["#dca95e"],R(.008,1.055,.14))),["palla","toga","himation","corbularia","bracatus"].includes(s)){let f=r&Hi?.103:.081;u.push(P(new vt(.013,.016,.034,12),1,["#825325"],R(.122,1.421,f-.02,Math.PI/2))),u.push(P(new H(.022,.0045,5,16),1,["#d5a252"],R(.122,1.421,f)),P(new ut(1,12,6),1,["#774022"],R(.122,1.421,f,0,0,0,.019,.019,.011)),P(new ut(.008,8,5),1,["#efc581"],R(.122,1.421,f+.009)))}if(s==="rusticus"&&u.push(P(new H(.105,.007,5,22),2,["#7b542c"],R(0,1.761,-.009,Math.PI/2-.06))),s==="saccarius"&&u.push(B([v([0,1.5,-.2],[.3,.17,.17],1,["#b9a67e"],{fold:J(.008,[[40,13]])})],.038)),s==="veles"&&u.push(B([v([0,1.74,-.01],[.098,.075,.12],2,["#6e6252"]),v([0,1.727,.084],[.045,.035,.05],2,["#6e6252"]),g([0,1.62,-.09],[0,1.2,-.13],.09,.1,1,["#6e6252"],{flat:.6}),...[1,-1].map(f=>v([f*.06,1.79,-.02],[.018,.035,.014],2,["#5a4f42"]))],.021)),["paenula","palla","corbularia"].includes(s)){let f=fe(qt(.009,1.5),J(.003,[[95,7,0,0,Math.PI/2]]));u.push(B([v([0,1.676,-.027],[.101,.125,.119],2,["#ffffff",2],{fold:f}),g([0,1.61,-.062],[0,1.415,-.073],.103,.13,1,["#ffffff",2],{fold:f})],t?.016:.024))}return u.length?K(o,...u):o}function or(s,t=!1,{wide:e=1,jaw:n=1,nose:i=1,street:r=!1,walker:a=!1}={}){let l=Oe(),c=new bt;l.head(s,t,e,n,i,r,a);let o=(h,u=Float32Array)=>new u(l.memory.buffer,l.head_part(h),l.head_words(h)).slice();return["position","normal","uv"].forEach((h,u)=>c.setAttribute(h,new et(o(u),h==="uv"?2:3))),c.setIndex(new et(o(5,Uint16Array),1)),c.userData={skin:o(3),lids:o(4)},c}var Qe=["#c58f68",4],ot=["#ffffff",3],lr=["#ffffff",2],mc=["#4c3226",0],gc=["#a33d2a",0],Yt=(s,t)=>J(s,[[t],[0,t*.85,t*.95]]),te=J(.003,[[0,30,0,34]]),xe=s=>[s(1),s(-1)],xc=({wide:s=1,jaw:t=1,nose:e=1})=>[v([0,1.665,.008],[.077*s,.1,.095],2,Qe,{k:.035}),v([0,1.603,.034],[.052*s*t,.046,.058],2,Qe,{k:.04}),g([0,1.676,.097],[0,1.638,.1+.014*e],.009,.0145,2,Qe,{k:.025}),v([0,1.69,.086],[.05*s,.008,.014],2,Qe,{k:.02}),...xe(n=>v([n*.032,1.67,.093],[.0135,.0075,.009],2,mc,{k:.006})),...xe(n=>v([n*.079*s,1.648,0],[.011,.028,.018],2,Qe,{k:.012})),v([0,1.609,.092],[.022,.006,.008],2,["#9c5a46",0],{k:.008})],ge=(s,t,e=.1)=>[v([0,1.695,-.018],[.087,s,.102],2,ot,{k:.012,fold:t}),v([0,1.64,-.052],[.076,.062,.058],2,ot,{k:.02,fold:t})].concat(e>.1?[v([0,1.6,-.062],[.07,.05,.046],2,ot,{k:.025,fold:t})]:[]),cr=(s,t)=>[v([0,1.566-s*.4,.056],[.068,.042+s,.058],2,ot,{k:.02,fold:t}),...xe(e=>g([e*.073,1.645,.012],[e*.058,1.585,.048],.012,.026,2,ot,{k:.02,fold:t})),...xe(e=>v([e*.02,1.617,.098],[.022,.0065,.012],2,ot,{k:.008}))],we=[...xe(s=>v([s*.036,1.7,-.014],[.056,.083,.1],2,ot,{k:.006,fold:te})),...xe(s=>v([s*.066,1.655,.012],[.024,.046,.05],2,ot,{k:.015,fold:te}))],hr=[v([0,1.632,-.118],[.046,.04,.038],2,ot,{k:.015,fold:Yt(.003,110)})],ur=Array.from({length:7},(s,t)=>v([(t%2?1:-1)*.006,1.6-t*.042,-.105-.012*Math.min(t,3)],[.025-t*.0015,.026,.02],t>2?1:2,ot,{k:.012})),vc=[g([0,1.74,-.04],[0,1.8,-.05],.054,.036,2,ot,{k:.015,fold:te}),...[[1.765,.056],[1.792,.048]].map(([s,t])=>v([0,s,-.045],[t,.0065,t],2,gc,{k:.003}))],yc=[v([0,1.706,-.026],[.094,.087,.108],2,lr,{k:.01,fold:fe(J(.004,[[60,0,34]]),qt(.055,.9))}),v([0,1.628,-.095],[.05,.062,.036],2,lr,{k:.03})],fr=1.2,dr=(s,t)=>t===1?s:s.map(e=>{let n=i=>[i[0]*t,1.53+(i[1]-1.53)*t,i[2]*t];return e.r?{...e,c:n(e.c),r:e.r.map(i=>i*t)}:{...e,a:n(e.a),b:e.b.map(i=>i*t),ra:e.ra*t,rb:e.rb*t}}),Xi=Object.freeze({crop:{look:0,build:{},hair:ge(.086,Yt(.004,95)),stands:[]},curls:{look:1,build:{wide:.98},hair:ge(.098,Yt(.009,78),.2),stands:[]},fringe:{look:0,build:{wide:.93,nose:1.7,jaw:.92},hair:[...ge(.084,te),v([0,1.728,.058],[.062,.018,.04],2,ot,{k:.012,fold:te})],stands:[]},heavy:{look:1,build:{wide:1.05,jaw:1.09,nose:.85},hair:ge(.088,Yt(.005,88)),stands:[]},lean:{look:2,build:{wide:.92,jaw:.86,nose:1.8},hair:[v([0,1.66,-.05],[.081,.055,.068],2,ot,{k:.015,fold:te}),v([0,1.738,-.03],[.055,.03,.06],2,ot,{k:.012})],stands:[]},beard:{look:1,build:{nose:1.2},hair:ge(.092,Yt(.007,84),.2),stands:cr(.012,Yt(.005,100))},greybeard:{look:2,build:{wide:.96,nose:1.4},hair:ge(.084,te),stands:cr(.03,te)},knot:{look:3,build:{wide:.95},hair:we,stands:hr},tower:{look:4,build:{wide:.93,jaw:.9},hair:we,stands:vc},plait:{look:4,build:{wide:.9,jaw:.86},hair:we,stands:ur},kerchief:{look:3,build:{wide:.97,jaw:1.05},hair:we,stands:yc},crone:{look:5,build:{wide:.95,nose:1.4},hair:we,stands:hr},youth:{look:1,build:{wide:.95,jaw:.9,nose:.9},hair:ge(.093,Yt(.007,82)),stands:[]},boy:{look:1,build:{wide:.97,jaw:.82,nose:.45},size:fr,hair:ge(.09,Yt(.006,80)),stands:[]},girl:{look:4,build:{wide:.95,jaw:.8,nose:.45},size:fr,hair:we,stands:ur.slice(0,4)}}),v0=Object.freeze(["#4a3324","#2a1f19","#625950","#2b201b","#3f2d21","#6c6359"]),pr=s=>{let t=Xi[s];return dr([...xc(t.build),...t.hair,...t.stands],t.size??1)},Wi=new Map,mr=Object.freeze({fringe:0,curls:1,boy:2,youth:2,kerchief:3,plait:4,girl:5}),_c=s=>Object.hasOwn(mr,s);function gr(s,t){let{look:e,build:n,size:i=1}=Xi[s],r=_c(s),a=or(mr[s]??e,t,{...n,street:r,walker:!0}),l=P(a,2,["#ffffff",4],new dt().makeTranslation(0,1.53+.023*i,.005).scale(new M(i,i,i))),{dye:c}=l.attributes;l.setAttribute("uv",a.attributes.uv);for(let o=0;o<c.count;o++)c.setW(o,4+a.userData.skin[o]);return l.userData.lids=a.userData.lids,l}function xr(s,t){let e=`street/${s}/${t}`;if(!Wi.has(e)){let n=Xi[s],i=n.build.wide??1,r=n.hair.map(l=>({...l,r:[l.r[0]*i,l.r[1],l.r[2]*.94]}));if(s==="fringe"&&(r[r.length-1]=v([0,1.726,.05],[.06,.023,.039],2,ot,{k:.012,fold:te})),(s==="plait"||s==="girl")&&r.push(v([0,1.647,-.094],[.04,.049,.033],2,ot,{k:.018,fold:Yt(.002,125)})),n.hair===we)for(let l of r.slice(2,4))l.c=[l.c[0],1.69,.035],l.r=[.017,.041,.039];let a=n.stands;if(s==="beard"||s==="greybeard"){let l=s==="greybeard"?.024:.008,c=Yt(.0027,170);a=[v([0,1.54-l,.058],[.057,.029+l,.047],2,ot,{k:.01,fold:c}),...xe(o=>g([o*.066,1.629,.024],[o*.049,1.553,.067],.009,.022,2,ot,{k:.013,fold:c})),...xe(o=>g([o*.004,1.595,.102],[o*.032,1.582,.092],.007,.008,2,ot,{k:.006,fold:c}))]}Wi.set(e,B(dr([...r,...a],n.size??1),t))}return Wi.get(e)}var Mc=new Set(["rusticus","paenula","punicus","veles","palla","corbularia","miles","legionary","hastatus","bellator","italicus","iberus","libycus"]),vr={mule:[ki,1.42,1.33],ass:[ki,1.42,1.06],ox:[Gi,1.42,1.36],cattle:[Gi,1.42,1.3],sheep:[Xs,1.32,.68],goat:[qs,1.4,.72],dog:[Vi,1.3,.58],wolf:[Vi,1.3,.78],pig:[Ys,1.3,.7],hen:[Js,1.8,.4],goose:[Ks,2.22,.8]};function yr(s,t){return s.startsWith("face ")?gr(s.slice(5),t):s.startsWith("whole ")?B(pr(s.slice(6)),t?.017:.026):s.startsWith("hair ")?xr(s.slice(5),t?.009:.013):s.endsWith("+")?ar(s.slice(0,-1),t):vr[s]?vr[s][0](t?.042:.06):Qs(s,t?.05:.075,!Mc.has(s))}self.onmessage=({data:{key:s,fine:t}})=>{let e=yr(s,t),n=Object.entries(e.attributes).map(([i,r])=>[i,r.array,r.itemSize,r.normalized]);self.postMessage({key:s,fields:n,index:e.index.array})};})();
