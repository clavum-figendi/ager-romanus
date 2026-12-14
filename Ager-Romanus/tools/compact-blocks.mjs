// Store 13 bits in two printable characters (91² > 8192). No '<' in
// raw script data and no quote or backslash escaping during transfer.
const digits=Array.from({length:94},(_,i)=>String.fromCharCode(i+33))
 .filter(c=>!['<','"','\\'].includes(c)).join('');
const values=new Int16Array(128).fill(-1);
for(let i=0;i<digits.length;i++)values[digits.charCodeAt(i)]=i;

export function pack(bytes){
 const out=new Uint8Array(Math.ceil(bytes.length*8/13)*2);
 let bits=0,n=0,j=0;
 for(let i=0;i<bytes.length;i++){
  bits|=bytes[i]<<n;
  n+=8;
  if(n>=13||i===bytes.length-1){
   do{
    const v=bits&8191;
    out[j++]=digits.charCodeAt(v%91);
    out[j++]=digits.charCodeAt(Math.floor(v/91));
    bits>>>=13;
    n-=13;
   }while(n>0&&i===bytes.length-1);
  }
 }
 return new TextDecoder().decode(out);
}

export function unpack(text,size){
 if(text.length!==Math.ceil(size*8/13)*2)throw Error('Invalid block length');
 const bytes=new Uint8Array(size);
 let bits=0,n=0,j=0;
 for(let i=0;i<text.length;i+=2){
  const a=values[text.charCodeAt(i)],b=values[text.charCodeAt(i+1)];
  const v=a+91*b;
  if(!(a>=0&&b>=0&&v<8192))throw Error('Invalid block data');
  bits|=v<<n;
  n+=13;
  while(n>=8&&j<size){
   bytes[j++]=bits&255;
   bits>>>=8;
   n-=8;
  }
 }
 return bytes;
}
