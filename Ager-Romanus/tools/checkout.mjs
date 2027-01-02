import {mkdir,readFile,readdir,unlink,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

// Keep the checked-in client in modest, independently reusable Git objects.
// Standalone releases in dist still carry all the images inside the page.
const directory='Ager Romanus data';
const main='<script type="application/octet-stream" id="ager-js"';
const blocks=/(<script type="application\/octet-stream" id="(ager-(?:media-[a-f0-9]{16}|words-[a-z]+))" data-bytes="\d+" (?:data-mime="([^"]+)"|data-expanded="\d+")>)([^<]+)(?=<\/script>)/g;
const generated=/^(art|audio|world|words)-\d+\.js$/;

export function checkoutFiles(html) {
  const files=new Map(),groups=new Map();
  const stripped=html.replace(blocks,(_,tag,id,mime,bytes)=>{
    const kind=!mime?'words':mime.startsWith('image/')?'art':mime.startsWith('audio/')?'audio':'world';
    let group=groups.get(kind);
    if(!group)groups.set(kind,group={items:[],size:0,part:0});
    if(group.size && group.size+bytes.length>5_500_000)flush(kind,group);
    group.items.push([id,bytes]);
    group.size+=bytes.length;
    return tag;
  });
  function flush(kind,group) {
    // Classic scripts work from disk. Restore the packed text before the
    // offline loader installs its lazy decoders for each individual asset.
    const name=kind+'-'+String(++group.part).padStart(2,'0')+'.js';
    files.set(name,'for(const [id,bytes] of '+JSON.stringify(group.items)+')document.getElementById(id).textContent=bytes;\n');
    group.items=[];
    group.size=0;
  }
  if(!groups.size || !stripped.includes(main))throw Error('Missing offline blocks or program');
  for(const [kind,group] of groups)flush(kind,group);
  const tags=Array.from(files.keys()).sort().map(name=>
    `<script src="${encodeURI(directory)}/${name}" onerror="document.body.textContent='Keep the ${directory} folder beside the game and open it again.'"></script>`
  ).join('\n');
  return {page:stripped.replace(main,tags+main),files};
}

export async function writeCheckout(root) {
  const {page,files}=checkoutFiles(await readFile(resolve(root,'dist/Ager Romanus.html'),'utf8'));
  async function write(target,text){
    await writeFile(target,text);
    if(await readFile(target,'utf8')!==text)throw Error('Copy mismatch in '+target);
  }
  for (const [dir,name] of [['.','Ager Romanus.html'],['../Ager-Romanus-server/client','index.html']]) {
    const folder=resolve(root,dir,directory);
    await mkdir(folder,{recursive:true});
    for(const [file,text] of files)await write(resolve(folder,file),text);
    await write(resolve(root,dir,name),page);
    for(const file of await readdir(folder))if(generated.test(file)&&!files.has(file))await unlink(resolve(folder,file));
  }
}
