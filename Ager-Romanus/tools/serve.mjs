import {createServer} from 'node:http';
import {readFile,stat,lstat,realpath} from 'node:fs/promises';
import {resolve,extname,sep,relative} from 'node:path';
const root=await realpath(resolve(process.argv[2]||'.'));
const types={'.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const raw=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const path=resolve(root,'.'+(raw==='/'?'/index.html':raw));
  if(!path.startsWith(root+sep)||raw.includes('/.')||path.includes('node_modules')){res.writeHead(403).end();return;}
  // Local development only: the served tree must not be concurrently mutated
  // by untrusted users (component checks and readFile are not atomic).
  let component=root;
  for(const part of relative(root,path).split(sep)){
   component=resolve(component,part);
   if((await lstat(component)).isSymbolicLink()){res.writeHead(403).end();return;}
  }
  if(!(await stat(path)).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(path));
 }catch{res.writeHead(404).end('Not found');}
});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Ager Romanus at http://127.0.0.1:'+server.address().port));
