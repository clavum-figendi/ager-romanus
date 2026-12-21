import {ExtensionHost,parseExtension} from './extensions.js';
import {CIVIC_LEDGER} from './extension-examples.js';
import {renderExtensionPanels} from './extension-ui.js';
import {ico} from './icons.js';
const KEY='ager-romanus.ui-extensions.v1';
export class ExtensionController{
 constructor({read,dispatch,renderer,notify,download,close,refreshPanel,onOverlayChange}){
  this.onOverlayChange=onOverlayChange;this.host=new ExtensionHost({read,dispatch});this.renderer=renderer;this.notify=notify;this.download=download;this.close=close;this.refreshPanel=refreshPanel;this.active=null;this.packages=[];this.importGeneration=0;
  // Legacy oversized stored arrays are ignored as a whole, not migrated or truncated.
  // Storage stays untouched on startup; the next successful edit saves the fallback library.
  let initial=[CIVIC_LEDGER];try{const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed)&&parsed.length<=16)initial=parsed;}}catch{/* Storage is optional for play. */}
  for(const pack of initial){try{const safe=parseExtension(JSON.stringify(pack));this.host.registerDeclarative(safe);this.packages.push(safe);}catch{/* Invalid local packages never execute. */}}
  this.input=document.createElement('input');this.input.type='file';this.input.accept='.rpanel,.json';this.input.hidden=true;this.input.id='extension-file';document.body.append(this.input);
  this.input.addEventListener('change',async()=>{const generation=++this.importGeneration;try{
   const file=this.input.files?.[0];if(!file)return;if(file.size>131072)throw new Error('Extension exceeds 128 KiB');if(this.packages.length>=16)throw new Error('Remove an extension before adding another (16 limit).');const pack=parseExtension(await file.text());
   // Recheck at commit: registration, append and persistence have no await between them.
   // The host validates/rejects duplicates before mutating its registry.
   if(this.packages.length>=16)throw new Error('Remove an extension before adding another (16 limit).');this.host.registerDeclarative(pack);this.packages.push(pack);this.save();this.syncOptions();this.onOverlayChange();this.refreshPanel();this.notify('Read-only extension loaded.');
  }catch(err){this.notify(err.message,true);}finally{if(generation===this.importGeneration)this.input.value='';}});
  document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;
   if(button.dataset.action==='extension-import')this.input.click();
   else if(button.dataset.action==='extension-example')this.download(JSON.stringify(CIVIC_LEDGER,null,2),'Civic-ledger.rpanel');
   else if(button.dataset.extensionRemove){const id=button.dataset.extensionRemove;this.host.remove(id);this.packages=this.packages.filter(p=>p.id!==id);if(this.active?.startsWith(id+':')){this.clear();this.renderer.setOverlay('none');document.querySelector('#overlay-legend').hidden=true;}this.save();this.syncOptions();this.onOverlayChange();this.refreshPanel();}
   else if(button.dataset.extensionOverlay){this.close();this.selectOverlay(button.dataset.extensionOverlay);this.onOverlayChange();}
  });
  this.syncOptions();
 }
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.packages));}catch{this.notify('Extension is active, but browser storage could not persist it.',true);}}
 html(){return renderExtensionPanels(this.host);}
 syncOptions(){const select=document.querySelector('#overlay');for(const option of select.querySelectorAll('[data-extension-option]'))option.remove();for(const o of this.host.overlays()){const option=document.createElement('option');option.value='extension:'+o.id;option.textContent=o.label;option.dataset.extensionOption='true';select.append(option);}if(this.active)select.value='extension:'+this.active;}
 selectOverlay(id){const overlay=this.host.overlays().find(o=>o.id===id);if(!overlay)return false;this.active=id;this.renderer.setOverlay('none');this.renderer.setCustomOverlay(overlay.cells);document.querySelector('#overlay').value='extension:'+id;const legend=document.querySelector('#overlay-legend');legend.hidden=false;legend.removeAttribute('title');legend.removeAttribute('aria-label');// The same key as the town's own lenses: a name and a swatch for each band. Extension text goes in as text.
  const name=document.createElement('strong');name.textContent=overlay.label.replace(/^Extension:\s*/i,'').replace(/^./,c=>c.toUpperCase());
  legend.replaceChildren(name,...overlay.legend.map(c=>{const band=document.createElement('span'),swatch=document.createElement('i');if(/^#[0-9a-f]{3,8}$/i.test(c.color??''))swatch.style.background=c.color;band.append(swatch,c.label);return band;}));
  legend.insertAdjacentHTML('afterbegin',ico('puzzle',22));return true;}
 clear(){this.active=null;this.renderer.setCustomOverlay(null);}
 refresh(){if(this.active)this.selectOverlay(this.active);this.host.publish();}
}
