import {createServer} from 'node:http';
import {readFile,stat,lstat,realpath} from 'node:fs/promises';
import {resolve,extname,sep,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=await realpath(resolve(process.argv[2]||'.'));
// Like the hosted build, the source page needs a self-contained worker.
// A worker cannot see the document's import map. Bundle only our own sources,
// never a directory passed in for static file serving.
const source=!process.argv[2]&&root===resolve(fileURLToPath(new URL('../',import.meta.url)));
const types={'.webp':'image/webp','.wasm':'application/wasm','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const raw=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(source&&raw==='/street-shapes.bundle.js'){
   const {backgroundScript}=await import('./lean-media.mjs');
   const worker=await backgroundScript(root,'stage/shape-worker');
   res.writeHead(200,{'Content-Type':types['.js'],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(worker);
   return;
  }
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
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(source&&path===resolve(root,'index.html')?body.toString().replace('<html ','<html data-sculpt="/street-shapes.bundle.js" '):body);
 }catch{res.writeHead(404).end('Not found');}
});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Ager Romanus at http://127.0.0.1:'+server.address().port));
