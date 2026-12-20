import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  // Exercise native touch capture on the actual bar, independent of GPU support.
  await page.evaluate(async () => {
    const {bindWalkStick} = await import('/src/walk-stick.js');
    const bar = document.querySelector('#walk-bar').cloneNode(true);
    document.querySelector('#walk-bar').replaceWith(bar);
    document.body.classList.add('walk');
    bar.hidden = false;
    bar.style.zIndex = '999999';
    document.querySelector('#walk-place').textContent = 'The street by the forum';
    window.moves = [];
    bindWalkStick(document.querySelector('#walk-stick'),(key,down)=>moves.push([key,down]));
  });
  const session = await page.context().newCDPSession(page);
  const box = await page.locator('#walk-stick').boundingBox();
  assert.ok(box && box.x >= 0 && box.y+box.height <= 844);
  const touch = (type,dx,dy) => session.send('Input.dispatchTouchEvent',{type,
    touchPoints:dx == null ? [] : [{x:box.x+box.width/2+dx,y:box.y+box.height/2+dy}]});
  await touch('touchStart',-34,0);
  await touch('touchMove',0,-70);
  await touch('touchCancel');
  await page.waitForFunction(()=>moves.length===4,null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>moves),[['left',true],['left',false],['forward',true],['forward',false]]);
  await page.setViewportSize({width:320,height:568});
  assert.ok(await page.locator('#walk-bar').evaluate(el=>el.scrollWidth<=el.clientWidth));
} finally { await browser.close(); }
