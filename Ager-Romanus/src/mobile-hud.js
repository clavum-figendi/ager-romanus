// A phone changes the arrangement, never the command path. Keep the existing
// clock, works catalogue and guide, including their desktop state and handlers.
import {ico} from './icons.js';
// A phone held sideways and a tablet held upright have room for the bars, but not for the guide, the works and the small
// map at once: there too the works and the guide wait behind a button. The same widths stand in styles.css.
export const PHONE='(max-width:599px),(max-width:760px) and (min-height:501px)',LYING='(min-width:600px) and (max-height:500px)',SHEETS=PHONE+','+LYING+',(min-width:761px) and (max-width:1000px)';
export function installMobileHUD(){
 const phone=matchMedia(SHEETS),body=document.body;
 const clock=document.querySelector('.clock'),guide=document.querySelector('#guide');
 if(clock.hasAttribute('data-mobile-hud'))return;
 clock.setAttribute('data-mobile-hud','');
 const tray=document.createElement('nav');tray.setAttribute('data-mobile-tray','');tray.setAttribute('aria-label','Phone controls');
 const controls=[['build','workshop','Build','construction-categories'],['guide','chronicle','Guide','guide'],['time','clepsydra','Speed','calendar-speeds']];
 clock.querySelector('.speeds').id='calendar-speeds';
 tray.innerHTML=controls.map(([id,icon,label,target])=>`<button data-sheet="${id}" aria-controls="${target}" aria-expanded="false">${ico(icon,23)}<span>${label}</span></button>`).join('');
 clock.append(tray);
 const hint=tray.querySelector('[data-sheet="guide"]');
 function show(sheet=''){
  const previous=body.dataset.sheet;
  if(previous==='build'&&sheet!=='build'&&!document.querySelector('#build-flyout').hidden)document.querySelector('[data-action="close-catalogue"]').click();
  if(sheet)body.dataset.sheet=sheet;else delete body.dataset.sheet;
  for(const button of tray.children)button.setAttribute('aria-expanded',String(button.dataset.sheet===sheet));
 }
 function update(){
  // Goals already has a permanent place on the administration rail.
  hint.hidden=guide.hidden;
  if(guide.hidden&&body.dataset.sheet==='guide')show();
 }
 new MutationObserver(update).observe(guide,{attributes:true,attributeFilter:['hidden']});update();
 tray.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-sheet]');if(!button||!tray.contains(button))return;
  show(body.dataset.sheet===button.dataset.sheet?'':button.dataset.sheet);button.focus({preventScroll:true});
 });
 document.addEventListener('click',ev=>{
  if(!phone.matches||!body.dataset.sheet||tray.contains(ev.target))return;
  // A press inside a page, a scene or a card says nothing about the sheet beneath: the guide is still there when it closes.
  if(ev.target.closest('.stage,dialog,#modal-backdrop,#answer-card,.about-card'))return;
  if(ev.target.closest('[data-category],#build-flyout :not(button),[data-action="close-catalogue"]')&&!ev.target.closest('[data-tool]'))return;
  if(ev.target.closest('.guide')&&!ev.target.closest('button'))return;
  show();
 },true);
 document.addEventListener('keydown',ev=>{if(phone.matches&&ev.key==='Escape'&&body.dataset.sheet)show();});
 phone.addEventListener('change',()=>show());
}
if(typeof window!=='undefined')window.installMobileHUD=installMobileHUD;
