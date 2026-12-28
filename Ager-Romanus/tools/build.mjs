import {syncHinterlandStyles} from './hinterland-styles.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {pack} from './compact-blocks.mjs';
import {build} from 'esbuild';
import {validateContent} from './validate.mjs';
import {backgroundScript,leanMedia,mediaBlocks,soundsBeside} from './lean-media.mjs';
import {creditsMarkdown} from '../src/credits.js';
export function assembleHTML(html,css,js,media=''){
 html=html.replace(/<script\s+type="importmap">[\s\S]*?<\/script>/g,'');
 return html.replace('<link rel="stylesheet" href="styles.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="src/main.js"></script>',()=>`${media}<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`);
}
/** Puts the font files a stylesheet names into it, so that the single page needs no other file. */
export async function embedFonts(css,root){
 const files=[...new Set([...css.matchAll(/url\("(assets\/fonts\/[\w.-]+\.woff2)"\)/g)].map(m=>m[1]))];
 const data=await Promise.all(files.map(f=>readFile(resolve(root,f),'base64')));
 return files.reduce((text,f,i)=>text.replaceAll(`"${f}"`,`"data:font/woff2;base64,${data[i]}"`),css);
}
export async function buildGame({candidateOnly=false,full=process.argv.includes('--full-media')||process.env.AGER_FULL_MEDIA==='1'}={}){
 await validateContent();
 if (!candidateOnly) await syncHinterlandStyles();
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),lean=leanMedia({root,full});
 const result=await build({entryPoints:[resolve(root,'src/main.js')],bundle:true,format:'iife',target:'es2022',write:false,minify:true,legalComments:'inline',define:{AGER_RELEASE:'true'},plugins:[lean.plugin]});
 const [html,sheet]=await Promise.all(['index.html','styles.css'].map(p=>readFile(resolve(root,p),'utf8')));
 const dawn='assets/plates/ostia-dawn.webp';
 const dawnBytes=await readFile(resolve(root,dawn),'base64');
 const css=(await embedFonts(sheet,root)).replace(dawn,()=>`data:image/webp;base64,${dawnBytes}`);
 const licenses=[creditsMarkdown(),...await Promise.all(['LICENSE','docs/licenses/fflate.txt','docs/licenses/three.txt','docs/licenses/geography.txt','docs/licenses/regional-geography.txt','docs/licenses/0ad-audio.txt','docs/licenses/0ad-art.txt','docs/licenses/frontier-art.txt','docs/licenses/hinterland-art.md','docs/licenses/eb-garamond.txt','docs/licenses/cabin.txt'].map(p=>readFile(resolve(root,p),'utf8')))];
 const loader=await build({entryPoints:[resolve(root,'tools/offline-loader.mjs')],bundle:true,format:'iife',target:'es2022',write:false,minify:true});
 function block(id,bytes){
  const data=deflateRawSync(bytes,{level:9});
  return `<script type="application/octet-stream" id="${id}" data-bytes="${data.length}" data-expanded="${bytes.length}">${pack(data)}</script>`;
 }
 const wasm=resolve(root,'src/wasm/ager_core.wasm');
 const core=existsSync(wasm)?block('ager-wasm-core',await readFile(wasm)):'';
 const blocks=mediaBlocks(lean.media,true,lean.apart)+core+block('ager-background',await backgroundScript(root))+block('ager-sculpt',await backgroundScript(root,'stage/shape-worker'))+block('ager-js',result.outputFiles[0].contents);
 // Keep the large raw-text blocks in a single-byte HTML document.
 // Only convert markup and CSS, never scan the packed payloads.
 const ascii=markup=>markup.replace(/[^\x00-\x7f]/gu,c=>'&#'+c.codePointAt(0)+';');
 const styles=css.replace(/[^\x00-\x7f]/gu,c=>'\\'+c.codePointAt(0).toString(16)+' ');
 const credits=ascii(licenses.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;'));
 const output=assembleHTML(ascii(html),styles,loader.outputFiles[0].text,blocks)
  .replace('</body>',()=>'<pre hidden id="ager-licenses">Credits and licences of everything in this file\n'+credits+'</pre>\n</body>');
 if (candidateOnly) return output;
 await mkdir(resolve(root,'dist'),{recursive:true});
 const dest=resolve(root,'dist/Ager Romanus.html');await writeFile(dest,output);
 const sounds=soundsBeside(lean.apart);await writeFile(resolve(root,'dist/Ager Romanus sounds.js'),sounds);
 const serverBuild=await build({entryPoints:[resolve(root,'src/server.js')],bundle:true,platform:'node',format:'esm',target:'node22',write:false,legalComments:'inline'});
 const serverOutput=serverBuild.outputFiles[0].text,serverDest=resolve(root,'dist/Ager-Romanus-server.mjs');await writeFile(serverDest,serverOutput);
 const hash=createHash('sha256').update(output).digest('hex');
 const soundsHash=createHash('sha256').update(sounds).digest('hex'),serverHash=createHash('sha256').update(serverOutput).digest('hex');
 await writeFile(resolve(root,'dist/SHA256SUMS.txt'),`${hash}  Ager Romanus.html\n${soundsHash}  Ager Romanus sounds.js\n${serverHash}  Ager-Romanus-server.mjs\n`);
 console.log(`Offline game built: ${dest}\n${Buffer.byteLength(output)} bytes, ${Buffer.byteLength(sounds)} of sounds beside it (${full?'full':'lean'} media, script ${Buffer.byteLength(result.outputFiles[0].text)} bytes)\nSHA256 ${hash}`);
 return dest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) await buildGame();
