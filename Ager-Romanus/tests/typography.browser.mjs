import assert from 'node:assert/strict';import{chromium}from'playwright';
const browser=await chromium.launch();try{
 const p=await browser.newPage();await p.goto('http://127.0.0.1:4173');await p.locator('[data-action=new]').click();await p.getByRole('button',{name:/^Enter /,exact:true}).click();await p.locator('[data-panel=settings]').first().click();
 const before=await p.locator('.modal-body p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));await p.locator('#text-setting').selectOption('17');const after=await p.locator('.modal-body p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));assert.ok(after>before,'Larger text must enlarge explanatory copy, not only controls');
 const ratio=await p.evaluate(()=>{const s=getComputedStyle(document.documentElement),lum=h=>{const v=h.trim().slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};const a=lum(s.getPropertyValue('--parch')),b=lum(s.getPropertyValue('--muted'));return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);});assert.ok(ratio>=4.5,'Muted text must meet 4.5:1 on paper');
 console.log('Typography PASS: text-size control scales explanatory copy and muted text contrast is',ratio.toFixed(2));
}finally{await browser.close();}
