// Decode only bounded, local raster assets. Check dimensions before invoking an image decoder.
export function assetImageURL(asset){
 if(!asset||!['image/png','image/webp'].includes(asset.mediaType)||typeof asset.data!=='string'||asset.data.length>500000||!/^[A-Za-z0-9+/]*={0,2}$/.test(asset.data))return null;
 try{const b=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),v=new DataView(b.buffer),ascii=(at,len)=>String.fromCharCode(...b.slice(at,at+len));let width=0,height=0;
 if(asset.mediaType==='image/png'){if(b.length<24||b[0]!==137||ascii(1,7)!=='PNG\r\n\x1a\n'||ascii(12,4)!=='IHDR')return null;width=v.getUint32(16);height=v.getUint32(20);}
 else{if(b.length<30||ascii(0,4)!=='RIFF'||ascii(8,4)!=='WEBP')return null;const kind=ascii(12,4);if(kind==='VP8X'){width=1+b[24]+b[25]*256+b[26]*65536;height=1+b[27]+b[28]*256+b[29]*65536;}else if(kind==='VP8L'&&b[20]===47){width=1+(b[21]|(b[22]&63)<<8);height=1+((b[22]>>6)|(b[23]<<2)|(b[24]&15)<<10);}else if(kind==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42){width=v.getUint16(26,true)&16383;height=v.getUint16(28,true)&16383;}else return null;}
 if(width<1||height<1||width>2048||height>2048||width*height>2097152)return null;
 return 'data:'+asset.mediaType+';base64,'+asset.data;
 }catch{return null;}
}
