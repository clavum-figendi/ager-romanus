import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('public paths cannot traverse file, directory or hidden-target symlinks',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'ager-static-')),root=join(dir,'web');await mkdir(root);
 t.after(()=>rm(dir,{recursive:true,force:true}));
 // Artificial public/private markers only; never inspect real secrets.
 await writeFile(join(root,'index.html'),'public marker');await writeFile(join(dir,'outside.txt'),'outside marker');
 await mkdir(join(root,'.hidden'));await writeFile(join(root,'.hidden','marker.txt'),'hidden marker');
 await symlink('../outside.txt',join(root,'file-link.txt'));await symlink('..',join(root,'directory-link'));
 await symlink('.hidden/marker.txt',join(root,'hidden-file.txt'));await symlink('.hidden',join(root,'hidden-directory'));
 await symlink('index.html',join(root,'inside-link.html'));
 const child=spawn(process.execPath,[new URL('../tools/serve.mjs',import.meta.url).pathname,root],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
 t.after(async()=>{if(child.exitCode===null){child.kill();await once(child,'exit');}});
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timed out')),5000);child.once('error',reject);child.stdout.on('data',chunk=>{const m=/:([0-9]+)/.exec(String(chunk));if(m){clearTimeout(timer);resolve(Number(m[1]));}});});
 assert.equal(await (await fetch(`http://127.0.0.1:${port}/`)).text(),'public marker');
 for(const path of ['/file-link.txt','/directory-link/outside.txt','/hidden-file.txt','/hidden-directory/marker.txt','/inside-link.html','/.hidden/marker.txt']){
  const response=await fetch(`http://127.0.0.1:${port}${path}`);assert.equal(response.status,403,path+' must be denied');
 }
});
