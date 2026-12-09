import {zipSync,Inflate,strToU8,strFromU8} from 'fflate';
import {validatePack} from './content.js';
export {resolveContent} from './content.js';
const PACK_LIMITS=Object.freeze({compressed:8*1024*1024,uncompressed:4*1024*1024,entries:2});
function check(ok,message){if(!ok)throw new Error('Invalid rmod ZIP: '+message);}
function crc32(data){let crc=0xffffffff;for(const b of data){crc^=b;for(let n=0;n<8;n++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
// Inspect the central directory BEFORE inflation. ZIP64, encrypted archives,
// symlinks, extra files, duplicate names and multi-volume archives are rejected.
function inspect(bytes){
 check(bytes instanceof Uint8Array&&bytes.length>=22&&bytes.length<=PACK_LIMITS.compressed,'compressed size');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}}
 check(end>=0,'end directory');check(u16(end+4)===0&&u16(end+6)===0&&u16(end+8)===2&&u16(end+10)===2,'entry count / multi-volume');
 const offset=u32(end+16),size=u32(end+12);check(offset+size===end,'central directory bounds');
 let p=offset,total=0;const entries=[],names=new Set();
 for(let n=0;n<2;n++){
  check(p+46<=end&&u32(p)===0x02014b50,'directory record');const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),uncompressed=u32(p+24),nl=u16(p+28),el=u16(p+30),cl=u16(p+32),local=u32(p+42);
  check(p+46+nl+el+cl<=end,'directory length');const name=strFromU8(bytes.subarray(p+46,p+46+nl));
  check(['manifest.json','content.json'].includes(name)&&!names.has(name),'unsafe, duplicate or unexpected entry');names.add(name);
  check((flags&~0x080e)===0&&!(flags&1)&&[0,8].includes(method),'unsupported compression/encryption');
  check((u32(p+38)>>>16&0xf000)!==0xa000&&u16(p+34)===0,'symlink / volume');
  total+=uncompressed;check(total<=PACK_LIMITS.uncompressed&&compressed<=PACK_LIMITS.compressed,'uncompressed size limit');
  check(local+30<=offset&&u32(local)===0x04034b50,'local header');const lnl=u16(local+26),lel=u16(local+28),start=local+30+lnl+lel;
  check(u16(local+6)===flags&&u16(local+8)===method&&start+compressed<=offset,'local header mismatch / bounds');
  check(strFromU8(bytes.subarray(local+30,local+30+lnl))===name,'local filename mismatch');
  if(!(flags&8))check(u32(local+14)===crc&&u32(local+18)===compressed&&u32(local+22)===uncompressed,'local size/checksum mismatch');
  entries.push({name,crc,uncompressed,local,start,compressed,method,flags,end:start+compressed});p+=46+nl+el+cl;
 }
 check(p===end,'directory trailing data');entries.sort((a,b)=>a.local-b.local);check(entries[0].local===0,'leading data');
 for(let i=0;i<entries.length;i++){const e=entries[i],limit=entries[i+1]?.local??offset;let tail=e.end;if(e.flags&8){if(tail+4<=limit&&u32(tail)===0x08074b50)tail+=4;check(tail+12===limit&&u32(tail)===e.crc&&u32(tail+4)===e.compressed&&u32(tail+8)===e.uncompressed,'data descriptor');tail+=12;}check(tail===limit,'overlapping entries / hidden data');}return entries;
}
function inflateBounded(bytes,e){
 const compressed=bytes.subarray(e.start,e.end);if(e.method===0){check(compressed.length===e.uncompressed,'stored entry length');return compressed;}
 const chunks=[];let length=0;const stream=new Inflate((chunk)=>{length+=chunk.length;check(length<=e.uncompressed&&length<=PACK_LIMITS.uncompressed,'inflated length limit');chunks.push(chunk);});
 // Never feed a whole archive to an allocating inflater: bound each emitted
 // chunk even when the attacker lies in both ZIP uncompressed-size headers.
 try{for(let i=0;i<compressed.length;i+=512)stream.push(compressed.subarray(i,i+512),i+512>=compressed.length);}catch(error){throw new Error('Invalid rmod ZIP: inflated data/length: '+error.message);}
 check(length===e.uncompressed,'inflated length mismatch');const result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
export function readContentPack(bytes){
 const entries=inspect(bytes),files={};for(const e of entries){files[e.name]=inflateBounded(bytes,e);check(crc32(files[e.name])===e.crc,'entry CRC/length');}
 let pack;try{pack={manifest:JSON.parse(strFromU8(files['manifest.json'])),content:JSON.parse(strFromU8(files['content.json']))};}catch{throw new Error('Invalid rmod ZIP: JSON');}
 validatePack(pack);return pack;
}
export function writeContentPack(pack){
 validatePack(pack);const manifest=strToU8(JSON.stringify(pack.manifest)),content=strToU8(JSON.stringify(pack.content));check(manifest.length+content.length<=PACK_LIMITS.uncompressed,'uncompressed size limit');
 const bytes=zipSync({'manifest.json':[manifest,{mtime:new Date('2000-01-01T00:00:00Z')}],'content.json':[content,{mtime:new Date('2000-01-01T00:00:00Z')}]},{level:6});inspect(bytes);return bytes;
}
